---
title: "MTU and MSS Explained: Why Your VPN Works for Ping but Not for File Copies"
slug: mtu-mss-clamping-vpn-tunnels
excerpt: "Ping works, small web pages load, but file copies hang and some sites never finish loading. It's almost always MTU. Here's how tunnel overhead works, why path MTU discovery fails, and how to set the right MSS clamp."
inShort: "When ping works over a VPN but file copies hang, it’s almost always MTU: every tunnel layer adds headers, and path MTU discovery fails when firewalls block ICMP. Clamping the TCP MSS on the tunnel makes both ends send segments small enough from the start."
category: networking
tags: [networking, troubleshooting]
seoTitle: "MTU and MSS Clamping for VPN Tunnels | Techies Help"
metaDescription: "Why VPNs pass ping but stall on file copies: tunnel overhead, path MTU discovery black holes, and how to test and set the right TCP MSS clamp."
relatedApp: mtu-mss-calculator
keyTakeaways:
  - "Every tunnel layer (IPsec, GRE, VXLAN, WireGuard, PPPoE) adds headers that reduce the space for data."
  - "Path MTU discovery relies on ICMP messages that firewalls often block, which black-holes large packets."
  - "Clamping TCP MSS on the tunnel makes both ends send small enough segments from the start."
faqs:
  - question: "What is the difference between MTU and MSS?"
    answer: "MTU is the largest IP packet a link carries, including headers. MSS is the largest TCP payload, so it's the MTU minus the IP and TCP headers: 40 bytes for IPv4 and 60 for IPv6."
  - question: "Why clamp MSS rather than rely on path MTU discovery?"
    answer: "Path MTU discovery needs ICMP 'fragmentation needed' messages, which firewalls often block. Clamping the MSS makes both ends send small enough segments from the start."
  - question: "What MSS should I use for an Azure VPN?"
    answer: "Microsoft recommends clamping TCP MSS to 1350 on traffic through Azure VPN gateways, which leaves room for IPsec, NAT traversal and PPPoE on most connections."
---

# MTU and MSS Explained: Why Your VPN Works for Ping but Not File Copies

It's one of networking's most confusing fault patterns. The new site-to-site VPN is up. Ping works. SSH works. Small web pages load. But file copies stall at a few kilobytes, some HTTPS sites never finish loading, and RDP connects and then freezes.

When small things work and big things don't, the answer is almost always **MTU**.

> **Work out the right values:** The free [MTU & MSS Calculator](https://techieshelp.com/apps/mtu-mss-calculator) stacks tunnel overheads for IPsec, GRE, VXLAN, WireGuard, PPPoE and more, and gives you the effective MTU, the MSS clamp and the commands to test and apply it.

## MTU and MSS in one minute

**MTU (Maximum Transmission Unit)** is the largest IP packet a link can carry, **including** IP and higher-layer headers. On standard Ethernet it's 1500 bytes.

**MSS (Maximum Segment Size)** is the largest chunk of **TCP data** in one segment. It's the MTU minus the IP and TCP headers:

- IPv4: 1500 − 20 (IP) − 20 (TCP) = **1460**
- IPv6: 1500 − 40 (IP) − 20 (TCP) = **1440**

Each side of a TCP connection advertises its MSS when the connection starts, and they agree to use the smaller.

## What tunnels do to it

Every tunnel wraps your packet in extra headers, and those headers have to fit inside the underlying link's MTU. So the space left for your original packet shrinks. Typical overheads:

| Encapsulation | Approximate overhead |
|---|---|
| PPPoE | 8 bytes |
| MPLS (per label) | 4 bytes |
| GRE | 24 bytes |
| VXLAN | 50 bytes |
| WireGuard (IPv4) | 60 bytes |
| IPsec ESP (AES-GCM, tunnel mode) | ~56–73 bytes |
| IPsec with NAT traversal | +8 bytes (UDP 4500) |

Stack them, such as IPsec over a PPPoE broadband line, and the effective MTU drops below 1400. IPsec padding also varies with packet size and cipher, so the safe approach is to plan for the **worst case**.

## Why it breaks, and why ping still works

When a packet is too big for the next link, one of two things should happen:

1. The router **fragments** it, if the packet allows. Most TCP traffic sets the **Don't Fragment (DF)** bit, so this usually doesn't happen.
2. The router **drops** it and sends back an **ICMP "fragmentation needed"** message (ICMPv6 "packet too big"), telling the sender to use smaller packets. This is **path MTU discovery (PMTUD)**.

The problem: **firewalls often block ICMP**. The sender never hears that its packets are too big, keeps sending them, and they vanish. That's a **PMTUD black hole**.

Ping works because default pings are tiny. The TCP handshake works because it's tiny too. The first full-size data packet is where it all stops.

## Finding the real MTU

Send pings with the DF bit set and increase the size until they fail:

```powershell
# Windows: -f sets Don't Fragment, -l sets payload size
ping 10.50.0.10 -f -l 1372
```

```bash
# Linux
ping -M do -s 1372 10.50.0.10
# macOS
ping -D -s 1372 10.50.0.10
```

The payload size excludes 28 bytes of IPv4 and ICMP headers, so a successful 1372-byte ping means the path MTU is at least 1400.

## The fix: MSS clamping

Rather than relying on ICMP, configure the tunnel endpoint or firewall to **rewrite the MSS** in TCP handshakes passing through it. Both ends then agree to send small enough segments from the start, and nothing needs to be fragmented or dropped.

```text
! Cisco IOS, on the tunnel interface
ip tcp adjust-mss 1350
```

```bash
# Linux (iptables)
iptables -t mangle -A FORWARD -p tcp --tcp-flags SYN,RST SYN -j TCPMSS --set-mss 1350
```

For **Azure VPN gateways**, Microsoft recommends clamping TCP MSS to **1350** on your on-premises device. AWS gives similar guidance for its site-to-site VPNs. These values leave room for IPsec, NAT traversal and PPPoE on most connections.

MSS clamping only fixes TCP. UDP traffic, such as some VoIP and VPN-in-VPN setups, still needs a correct interface MTU or working PMTUD.

## Jumbo frames

On data centre networks with jumbo frames (MTU 9000), the same logic applies, but in your favour: VXLAN overlays fit comfortably. Just make sure **every** device on the path supports the larger MTU. One switch port at 1500 silently drops jumbo traffic.

## How the MTU & MSS Calculator helps

The [MTU & MSS Calculator](https://techieshelp.com/apps/mtu-mss-calculator) takes the guesswork out:

- **Every common encapsulation:** PPPoE, MPLS, GRE, IP-in-IP, VXLAN, Geneve, IPsec (GCM and CBC, with NAT traversal), WireGuard and OpenVPN, stacked in any combination.
- **MTU and MSS:** effective MTU, TCP MSS for IPv4 and IPv6, and the largest ping that gets through without fragmenting.
- **Ready-made commands:** ping tests for Windows, Linux and macOS, plus Cisco, iptables, nftables, Juniper and Windows MTU and MSS commands.
- **Worst case by design:** overheads use the worst case to avoid fragmentation and black-holed packets.

## When big things fail, check MTU first

The next time a VPN "works but doesn't", skip the hours of packet captures. Calculate the effective MTU, test it with a DF ping, and clamp the MSS.

**[Open the MTU & MSS Calculator →](https://techieshelp.com/apps/mtu-mss-calculator)**

Building the VPN? Check address spaces don't clash with the [VNet / VPC Address Overlap Checker](https://techieshelp.com/apps/address-overlap-checker), and estimate transfer times over it with the [Bandwidth & Transfer Time Calculator](https://techieshelp.com/apps/bandwidth-calculator).
