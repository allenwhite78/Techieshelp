---
title: "tcpdump and Wireshark Filters: Capture Only What You Need"
slug: tcpdump-and-wireshark-filters
excerpt: "Capture filters and display filters use different languages, and mixing them up is the most common packet capture mistake. Here's BPF for tcpdump, Wireshark display filters, and pktmon on Windows."
inShort: "Capture filters, written in BPF for tcpdump, decide what’s recorded, while Wireshark display filters decide what’s shown, and the two use different syntax. Filter at capture time on busy links so the capture doesn’t fill the disk, and use SYN-only and RST-only filters to see connection attempts and refusals."
category: networking
tags: [troubleshooting]
seoTitle: "tcpdump and Wireshark Filters Explained | Techies Help"
metaDescription: "Packet capture filters explained: BPF capture filters for tcpdump, Wireshark display filters, SYN and RST filters, tshark, and pktmon on Windows."
relatedApp: packet-capture-filter-builder
keyTakeaways:
  - "Capture filters (BPF) decide what's recorded; display filters decide what's shown. They use different syntax."
  - "Filter at capture time on busy links, or the capture fills the disk and drops packets."
  - "SYN-only and RST-only filters quickly show connection attempts and refusals."
faqs:
  - question: "Why does my Wireshark display filter not work in tcpdump?"
    answer: "tcpdump uses BPF syntax (host 192.0.2.10 and port 443). Wireshark display filters use field names (ip.addr == 192.0.2.10 && tcp.port == 443)."
  - question: "Can I capture on Windows without installing Wireshark?"
    answer: "Yes. pktmon is built into Windows 10, 11 and Server 2019 onwards, and can convert its output to pcapng for Wireshark."
  - question: "Is it safe to share a capture?"
    answer: "Captures can contain passwords, cookies and personal data. Capture only what you need, use -s to limit packet size if payloads aren't needed, and share carefully."
---

# tcpdump and Wireshark Filters: Capture Only What You Need

A packet capture settles arguments: the firewall did drop it, the server did reset the connection. But capture everything on a busy server and you get gigabytes of noise and dropped packets. Filters fix that, if you use the right kind.

> **Build the filter:** The free [Packet Capture Filter Builder](https://techieshelp.com/apps/packet-capture-filter-builder) turns hosts, ports and flags into tcpdump, Wireshark capture and display filters, tshark and pktmon commands, each explained.

## Two kinds of filter

- **Capture filters** use BPF (Berkeley Packet Filter) syntax. They decide what gets written to the capture. tcpdump, tshark and Wireshark's capture options use them.
- **Display filters** are Wireshark's own language. They hide or show packets already captured.

| Goal | Capture filter (BPF) | Display filter (Wireshark) |
|---|---|---|
| One host | `host 192.0.2.10` | `ip.addr == 192.0.2.10` |
| Source only | `src host 192.0.2.10` | `ip.src == 192.0.2.10` |
| One port | `port 443` | `tcp.port == 443` |
| Host and port | `host 192.0.2.10 and port 443` | `ip.addr == 192.0.2.10 && tcp.port == 443` |
| Exclude SSH | `not port 22` | `!(tcp.port == 22)` |
| DNS | `udp port 53` | `dns` |

## tcpdump essentials

```bash
sudo tcpdump -i eth0 -nn -s 0 -w /tmp/web.pcap 'host 192.0.2.10 and port 443'
```

- `-i` interface (`any` for all on Linux)
- `-nn` no name or port lookups (faster, clearer)
- `-w` write to a file for Wireshark
- `-c 1000` stop after 1,000 packets
- `-C 100 -W 5` rotate five files of 100 MB, so a long capture can't fill the disk

Always exclude your own SSH session when capturing remotely: `and not port 22`.

## Finding connection problems

- **Connection attempts (SYN only):** `'tcp[tcpflags] & (tcp-syn|tcp-ack) == tcp-syn'`. Lots of SYNs with no replies means something in the path drops them.
- **Refusals (RST):** `'tcp[tcpflags] & tcp-rst != 0'`. A reset straight after a SYN means nothing is listening, or a firewall is rejecting.
- In Wireshark: `tcp.flags.syn == 1 && tcp.flags.ack == 0`, `tcp.flags.reset == 1`, and `tcp.analysis.retransmission` for loss.

## Windows: pktmon

Built into Windows 10, 11 and Server 2019 onwards:

```powershell
pktmon filter add -i 192.0.2.10 -p 443
pktmon start --capture --pkt-size 0
# reproduce the problem
pktmon stop
pktmon etl2pcap PktMon.etl -o capture.pcapng
pktmon filter remove
```

## Captures contain data

A capture can include credentials, session cookies and personal data, even in partly encrypted traffic. Capture only the hosts and ports you need, delete captures when done, and share them as you would any sensitive log.

**[Open the Packet Capture Filter Builder →](https://techieshelp.com/apps/packet-capture-filter-builder)**

Working out whether latency limits throughput? Use the [Latency & TCP Throughput Calculator](https://techieshelp.com/apps/latency-throughput-calculator). Checking the firewall rules? Try the [Firewall Rule & NAT Translator](https://techieshelp.com/apps/firewall-rule-translator).
