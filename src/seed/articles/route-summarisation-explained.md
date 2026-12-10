---
title: "Route Summarisation: Fewer Routes Without Attracting Extra Traffic"
slug: route-summarisation-explained
excerpt: "Summarising routes keeps routing tables small and VPN configs simple, but a summary that's too broad attracts traffic for networks you don't own. Here's how to summarise exactly and when a supernet is fine."
inShort: "A summary route covers several networks with one prefix by keeping only the bits they share. An exact summary covers only your networks, while a single broad supernet may include addresses you don’t own and can black-hole or misdirect traffic, especially across VPNs and cloud peerings."
category: networking
tags: [routing, subnetting]
seoTitle: "Route Summarisation Explained | Techies Help"
metaDescription: "How route summarisation works: finding the common prefix, exact summaries vs a single supernet, the address space a broad summary attracts, and examples."
relatedApp: route-summarisation-calculator
keyTakeaways:
  - "A summary route covers several networks with one prefix by keeping only the bits they share."
  - "An exact summary covers only your networks; a single supernet may include addresses you don't own."
  - "Over-broad summaries can black-hole or misdirect traffic, especially across VPNs and cloud peerings."
faqs:
  - question: "Why summarise at all?"
    answer: "Fewer routes mean smaller routing tables, simpler VPN and firewall configs, faster convergence, and less churn when a single subnet changes."
  - question: "Can networks that aren't contiguous be summarised?"
    answer: "Not exactly into one route. You either use several summary routes, or one supernet that also covers the gaps."
  - question: "Do cloud providers limit routes?"
    answer: "Yes. Azure VPN gateways, AWS Site-to-Site VPN and transit gateways all have limits on the number of routes they accept, which summarisation helps you stay under."
---

# Route Summarisation: Fewer Routes Without Attracting Extra Traffic

As networks grow, the list of subnets you need to advertise or route grows with them. Route summarisation (also called aggregation or supernetting) replaces a list of networks with fewer, shorter prefixes.

> **Summarise a list:** The free [Route Summarisation Calculator](https://techieshelp.com/apps/route-summarisation-calculator) finds the exact minimal set of summaries for your networks, shows the single covering supernet and how much extra space it would attract, and outputs router-ready commands.

## How it works

Write the networks in binary and keep the bits they share. Four contiguous /24s:

```text
10.20.0.0/24  →  00001010.00010100.000000 00.00000000
10.20.1.0/24  →  00001010.00010100.000000 01.00000000
10.20.2.0/24  →  00001010.00010100.000000 10.00000000
10.20.3.0/24  →  00001010.00010100.000000 11.00000000
```

The first 22 bits match, so the summary is **10.20.0.0/22**, covering exactly those four networks.

## Exact summaries vs a supernet

Real address plans aren't always tidy. Take:

- 10.20.0.0/24
- 10.20.1.0/24
- 10.20.2.0/24
- 10.20.4.0/24

The **exact summary** is three routes: 10.20.0.0/23, 10.20.2.0/24 and 10.20.4.0/24. The **single supernet** is 10.20.0.0/21, which also covers 10.20.3.0, 10.20.5.0, 10.20.6.0 and 10.20.7.0: four /24s you didn't list.

Whether that's acceptable depends on who owns those addresses.

## When a broad summary is fine

- The extra space is reserved for this site and unused.
- Traffic to unused addresses will simply be dropped at the destination.
- It's a default-like route to a central hub that owns everything in the range.

## When it causes problems

- The extra space is used somewhere else. Traffic for 10.20.5.0/24 now follows your summary to the wrong place.
- Across a VPN or cloud peering, a broad summary can conflict with or override a more specific route the other side expects.
- Overlapping summaries from two sites make routing depend on prefix length alone, which is easy to get wrong.

Remember that the longest (most specific) prefix always wins, so a more specific route elsewhere still takes priority over your summary.

## Plan addresses for summarisation

Give each site, region or VNet a block on a clean boundary (a /16 per region, a /20 per site) and allocate its subnets from inside it. Then each site summarises to a single route without attracting anything else.

**[Open the Route Summarisation Calculator →](https://techieshelp.com/apps/route-summarisation-calculator)**

Planning the address blocks in the first place? Use the [CIDR & Subnet Planner](https://techieshelp.com/apps/cidr-subnet-planner). Sending the summaries over a VPN? Match both ends with the [IPsec VPN Tunnel Config Builder](https://techieshelp.com/apps/vpn-tunnel-builder).
