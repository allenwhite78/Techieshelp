---
title: "IPv6 Address Planning for IPv4 People: /48s, /64s and Nibble Boundaries"
slug: ipv6-address-planning-guide
excerpt: "IPv6 planning feels strange because the habits of IPv4, saving every address, are exactly wrong. Here's how to carve up a /48 or /56 sensibly, why every LAN should be a /64, and how nibble-aligned plans make addresses readable."
inShort: "Make every IPv6 LAN or VLAN a /64, because smaller subnets break SLAAC and other features. A /48 holds 65,536 /64 networks, so plan for structure and readability rather than saving addresses, with boundaries on 4-bit nibbles so site and VLAN numbers are whole hex digits."
category: networking
tags: [subnetting, networking]
seoTitle: "IPv6 Address Planning: /48s, /64s, Nibbles | Techies Help"
metaDescription: "How to carve up an IPv6 /48 or /56 into sites and VLANs, why every LAN should be a /64, and how nibble-aligned plans keep addresses readable."
relatedApp: ipv6-planner
keyTakeaways:
  - "Every LAN or VLAN should be a /64. Smaller subnets break SLAAC and other IPv6 features."
  - "A /48 holds 65,536 /64 networks. You're planning for readability and structure, not saving addresses."
  - "Put boundaries on 4-bit nibbles so site and VLAN numbers are readable whole hex digits."
faqs:
  - question: "Why should every LAN be a /64?"
    answer: "IPv6 stateless address autoconfiguration (SLAAC) and several other features assume a 64-bit interface ID. Smaller subnets break them, and there's no shortage of /64s."
  - question: "What does nibble-aligned mean?"
    answer: "Making prefix boundaries fall on multiples of 4 bits, so each boundary is a whole hex digit. Site 3 of a /48 split into /52s then reads 2001:db8:abcd:3000::/52."
  - question: "How much IPv6 space should an organisation get?"
    answer: "Common practice is a /48 per site or organisation from a provider or RIR, which holds 65,536 /64 networks. Some ISPs give a /56 (256 networks) to small sites."
---

# IPv6 Address Planning for IPv4 People

Most engineers learned networking in a world of scarcity. Every IPv4 address mattered, subnets were sized to the last host, and a spare /24 was something to guard jealously.

Bring those habits to IPv6 and you'll design a bad network. IPv6 planning isn't about conserving addresses. There are more than enough. It's about **structure**: building a plan that's simple, readable and summarises cleanly into your routing.

> **Plan your allocation:** The free [IPv6 Address Planner](https://techieshelp.com/apps/ipv6-planner) splits a /48 or /56 into nibble-aligned site prefixes and /64 networks, checks it fits, and exports the plan as CSV.

## The numbers that matter

An IPv6 address is 128 bits, written as eight groups of four hex digits:

```text
2001:0db8:abcd:0012:0000:0000:0000:0001
└── routing prefix ─┘└sub┘└── interface ID ──┘
     (from ISP/RIR)   net      (64 bits)
```

The key sizes:

| Prefix | Contains | Typical use |
|---|---|---|
| /32 | 65,536 /48s | An ISP or large organisation's RIR allocation |
| /48 | 65,536 /64s | One organisation or large site |
| /56 | 256 /64s | A small site or home connection |
| /64 | 18 quintillion addresses | One LAN or VLAN |

If you have a /48, you can give every VLAN in every office its own /64 and still use a tiny fraction of your space.

## Rule 1: every LAN is a /64

This is the rule people most want to break, and shouldn't. **Stateless address autoconfiguration (SLAAC)**, privacy addresses and several other IPv6 mechanisms assume a 64-bit interface ID. Use a /80 or /96 on a LAN to "save space" and devices fail to configure themselves.

The only common exception is **point-to-point links** between routers, where a /127 is recommended (RFC 6164). Many networks still reserve a full /64 for each link and use a /127 from it.

## Rule 2: align on nibbles

Each hex digit represents four bits, a **nibble**. If your prefix boundaries fall on multiples of four bits, every level of your hierarchy is a whole hex digit and can be read straight from the address.

Split a /48 into /52s for sites and the site number is one hex digit:

```text
2001:db8:abcd::/48          organisation
2001:db8:abcd:1000::/52     site 1 (London)
2001:db8:abcd:2000::/52     site 2 (Manchester)
2001:db8:abcd:3000::/52     site 3 (Leeds)
```

Each /52 holds 4,096 /64s. Then VLANs within a site:

```text
2001:db8:abcd:3010::/64     Leeds, VLAN 10 (users)
2001:db8:abcd:3020::/64     Leeds, VLAN 20 (voice)
2001:db8:abcd:3100::/64     Leeds, VLAN 100 (servers)
```

An engineer seeing `2001:db8:abcd:3020::1a4` knows it's in Leeds, on the voice VLAN, without looking anything up. Compare that with a non-aligned /50 split, where the site number straddles a hex digit and every address needs a calculator.

## Rule 3: encode meaning, but not too much

A common pattern is to use the 16 bits of the subnet field as **site, function and VLAN**: perhaps one digit for site, one for function (users, servers, management, DMZ) and two for VLAN. Keep it simple enough that people actually follow it, and leave unused values at each level for growth.

Some teams mirror their IPv4 VLAN numbers in the IPv6 subnet ID (VLAN 120 becomes `:0120:`), which makes dual-stack troubleshooting much easier.

## Writing addresses correctly

IPv6 addresses have rules for compression (RFC 5952):

- Drop leading zeros in each group: `0db8` becomes `db8`.
- Replace **one** run of consecutive all-zero groups with `::`, choosing the longest.
- Use lowercase.

`2001:0DB8:0000:0000:0000:0000:0000:0001` becomes `2001:db8::1`. Consistent formatting matters for searching logs, configs and documentation.

## Recognise the address types

- `2000::/3` — global unicast (public addresses)
- `fe80::/10` — link-local, on every interface
- `fc00::/7` — unique local addresses (ULA), the rough equivalent of RFC 1918
- `ff00::/8` — multicast
- `2001:db8::/32` — documentation only, never routed (used in examples like these)

## How the IPv6 Address Planner helps

The [IPv6 Address Planner](https://techieshelp.com/apps/ipv6-planner) builds a clean plan from your allocation:

- **Nibble-aligned:** site boundaries fall on whole hex digits, so the site number is readable in every address.
- **Sites and VLANs:** splits a /48 or /56 into per-site prefixes and /64 networks, and tells you if it won't fit.
- **Address checker:** compresses and expands any address following RFC 5952, and tells you what type it is.
- **CSV export** for your IPAM or documentation.

## Plan for structure, not scarcity

You'll never run out of IPv6 addresses. You can absolutely end up with a plan nobody understands. Spend an hour on structure before the first router is configured.

**[Open the IPv6 Address Planner →](https://techieshelp.com/apps/ipv6-planner)**

Still planning the IPv4 side of a dual-stack network? Use the [CIDR & Subnet Planner](https://techieshelp.com/apps/cidr-subnet-planner) and check for clashes with the [VNet / VPC Address Overlap Checker](https://techieshelp.com/apps/address-overlap-checker).
