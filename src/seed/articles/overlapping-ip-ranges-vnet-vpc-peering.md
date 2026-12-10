---
title: "Overlapping IP Ranges: Why VNet Peering and VPNs Fail, and How to Catch It Early"
slug: overlapping-ip-ranges-vnet-vpc-peering
excerpt: "Two networks with the same address range can't be peered, and VPNs between them need awkward NAT. Here's why overlaps happen, the hidden ranges that cause them (Docker, Kubernetes, CGNAT), and how to find a clean range before you build."
inShort: "Azure and AWS refuse to peer networks whose address spaces overlap, and VPNs between overlapping ranges need NAT. Hidden defaults such as Docker’s 172.17.0.0/16, Kubernetes service ranges and CGNAT space cause many clashes, so check a central plan before you build."
category: networking
tags: [subnetting, azure, aws]
seoTitle: "Overlapping IP Ranges: VNet & VPC Peering | Techies Help"
metaDescription: "Why overlapping address spaces break VNet peering, VPC peering and VPNs, the hidden Docker, Kubernetes and CGNAT ranges, and how to find a clean range."
relatedApp: address-overlap-checker
keyTakeaways:
  - "Azure and AWS refuse to peer networks whose address spaces overlap, and VPNs between overlapping ranges need NAT."
  - "Hidden defaults such as Docker's 172.17.0.0/16, Kubernetes service ranges and CGNAT space cause many hard-to-diagnose clashes."
  - "Two CIDR blocks never partly overlap: they're separate, identical, or one contains the other."
faqs:
  - question: "Why can't overlapping VNets be peered?"
    answer: "Routing needs every destination to be unique. Azure and AWS refuse to peer networks whose address spaces overlap, and VPNs between overlapping ranges need NAT, which adds complexity and breaks some protocols."
  - question: "Can two CIDR ranges partly overlap?"
    answer: "No. Two CIDR blocks are either completely separate, identical, or one sits entirely inside the other."
  - question: "Why check against Docker and Kubernetes ranges?"
    answer: "Docker's default bridge (172.17.0.0/16) and Kubernetes service ranges are created automatically. If your corporate network uses the same range, hosts and pods can't reach those destinations, and the cause is hard to spot."
---

# Overlapping IP Ranges: Why Peering and VPNs Fail

It always comes up at the worst moment. The project to connect the new cloud environment to the data centre is scheduled for Saturday night. The VPN tunnel comes up, but nothing routes. Or the Azure portal refuses to create a VNet peering. Or, more confusingly, *some* things work and others don't.

The cause is usually an **address overlap**: two networks using the same IP range. And it's usually discovered after both networks are full of servers.

> **Check before you connect:** The free [VNet / VPC Address Overlap Checker](https://techieshelp.com/apps/address-overlap-checker) finds every overlap across your VNets, VPCs, on-premises sites and VPN peers, checks for clashes with common defaults and suggests free ranges.

## Why overlaps break things

Routing depends on every destination being **unique**. If `10.0.1.0/24` exists in your Azure VNet and also in your Leeds office, a router can't know which one you mean.

So:

- **Azure VNet peering** and **AWS VPC peering** refuse to connect networks with overlapping address spaces.
- **Transit Gateway, Virtual WAN and hub routing** either reject the routes or prefer one, making the other unreachable.
- **Site-to-site VPNs** need **NAT** to translate one side's addresses. That works, but it adds complexity, makes troubleshooting harder and breaks protocols that embed IP addresses, such as some SIP, FTP and Active Directory traffic.

Fixing an overlap properly means **re-addressing** one network, which in the cloud usually means redeploying everything in it.

## How overlaps happen

- **Everyone's favourite range.** `10.0.0.0/16` is the default in countless tutorials, templates and portals. Two teams following the same quick start end up with identical VNets.
- **Acquisitions and mergers.** Two companies that each chose `10.0.0.0/8` sensibly, on their own, now need to connect.
- **Home networks.** VPN users on `192.168.0.0/24` or `192.168.1.0/24` can't reach company resources in the same range.
- **Shadow IT.** A dev team's sandbox VNet, created without asking anyone, becomes something that needs connecting.
- **No central IP plan.** Nobody owns the list of what's allocated.

## The hidden ranges

Some of the most confusing overlaps involve ranges nobody chose, because software creates them automatically:

| Range | Used by |
|---|---|
| `172.17.0.0/16` | Docker's default bridge network |
| `10.96.0.0/12` | Default Kubernetes service range (kubeadm) |
| `10.0.0.0/16` | AKS default service CIDR, and many quick-start VNets |
| `172.31.0.0/16` | AWS default VPC in every region |
| `100.64.0.0/10` | Carrier-grade NAT (CGNAT), used by some ISPs, mobile networks and Tailscale |
| `169.254.0.0/16` | Link-local, including cloud metadata services |

If your corporate network uses `172.17.x.x`, any server running Docker can't reach those addresses: traffic goes to the local bridge instead. The symptoms look like a firewall problem, and teams lose days on it.

## A quick fact about CIDR overlaps

Two CIDR blocks can't *partly* overlap. They're either **completely separate**, **identical**, or **one entirely contains the other**. `10.20.0.0/16` contains `10.20.5.0/24`. `10.20.0.0/16` and `10.21.0.0/16` are separate. That makes overlap checking reliable, as long as you have the full list.

## Prevent it with a central plan

1. **Keep one register** of every allocated range: cloud VNets and VPCs, offices, data centres, VPN pools, partner networks and container platforms. An IPAM tool is ideal; a well-kept spreadsheet is fine.
2. **Allocate from blocks per region and environment**, such as `10.100.0.0/14` for UK South production.
3. **Check every new range against the register** before you create anything.
4. **Avoid the defaults above** for anything that will ever be connected.
5. **Pick less common ranges for VPN client pools**, since you can't control what users have at home.

## How the VNet / VPC Address Overlap Checker helps

The [VNet / VPC Address Overlap Checker](https://techieshelp.com/apps/address-overlap-checker) catches problems before they become outages:

- **Finds every overlap:** paste VNets, VPCs, on-premises sites and VPN peers, and see which ranges contain or duplicate each other.
- **Checks common defaults:** flags clashes with Docker, the AWS default VPC, Kubernetes and AKS service ranges, CGNAT and link-local.
- **Suggests free space:** finds the next free block of any size in `10/8`, `172.16/12` or `192.168/16`.
- **A shareable report** you can copy, download or share as a link.

Paste your ranges one per line, with a name in any order, such as `hub-vnet 10.0.0.0/16`.

## Check first, connect second

Running an overlap check takes a minute. Re-addressing a production network takes weeks. Make it a standard step before any new VNet, VPC, peering or VPN.

**[Open the VNet / VPC Address Overlap Checker →](https://techieshelp.com/apps/address-overlap-checker)**

Found a clean range? Carve it into subnets with the [CIDR & Subnet Planner](https://techieshelp.com/apps/cidr-subnet-planner). Building a VPN to it? The [MTU & MSS Calculator](https://techieshelp.com/apps/mtu-mss-calculator) works out the tunnel overhead.
