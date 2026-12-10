---
title: "DSCP and QoS Markings Explained: EF, AF41 and Teams Traffic"
slug: dscp-qos-markings-explained
excerpt: "QoS only works if traffic is marked consistently and every hop honours the marking. Here's how DSCP, ToS and CoS relate, the standard classes, and Microsoft's recommended markings for Teams."
inShort: "DSCP is the top six bits of the IP ToS byte, so multiply DSCP by 4 to get the ToS value. Voice uses EF (46), interactive video AF41 (34) and network control CS6 (48), and marking only works if every switch, router and WAN link honours or re-marks it end to end."
category: networking
tags: [qos, teams]
seoTitle: "DSCP and QoS Markings Explained | Techies Help"
metaDescription: "DSCP, ToS and CoS explained: EF, AF and CS classes, converting between markings, RFC 4594 classes, and recommended QoS markings for Microsoft Teams."
relatedApp: dscp-qos-reference
keyTakeaways:
  - "DSCP is the top six bits of the IP ToS byte: multiply DSCP by 4 to get the ToS value."
  - "Voice uses EF (46), interactive video AF41 (34), and network control CS6 (48)."
  - "Marking is useless unless the switches, routers and WAN honour or re-mark it end to end."
faqs:
  - question: "Does QoS help over the internet?"
    answer: "Not much. Internet providers generally ignore or reset DSCP. QoS helps on your LAN, Wi-Fi and private WAN links where you control every hop, especially on congested uplinks."
  - question: "What is the difference between DSCP and CoS?"
    answer: "DSCP is in the IP header and survives routing. CoS is a 3-bit field in the 802.1Q VLAN tag and only exists on trunk links within a layer 2 network."
  - question: "Should I trust markings from PCs?"
    answer: "Only for traffic you expect, such as Teams on its configured ports. Otherwise anyone can mark their downloads as voice. Trust phones and known apps, and re-mark the rest."
---

# DSCP and QoS Markings Explained: EF, AF41 and Teams Traffic

When a network link is busy, quality of service (QoS) decides which packets go first. Voice and video calls suffer badly from delay and jitter, so they're usually prioritised. That depends on traffic being **marked** and every device on the path **acting on** the mark.

> **Convert and look up markings:** The free [QoS & DSCP Reference](https://techieshelp.com/apps/dscp-qos-reference) converts DSCP, ToS and CoS values, lists the standard classes and Teams recommendations, and gives marking examples for Windows, Cisco and Linux.

## DSCP, ToS and CoS

- **ToS byte:** an 8-bit field in the IPv4 header (Traffic Class in IPv6).
- **DSCP:** the top six bits of that byte, values 0–63. **ToS = DSCP × 4.** So EF (46) is ToS 184, or 0xB8.
- **IP precedence:** the old top three bits; the CS classes map onto it (CS5 = precedence 5).
- **CoS:** a separate 3-bit priority in the 802.1Q VLAN tag, values 0–7, used on switch trunks.

## The standard classes

| Name | DSCP | Typical use |
|---|---|---|
| EF | 46 | Voice media |
| AF41 | 34 | Interactive video |
| AF31 | 26 | Streaming video or business-critical data |
| AF21 | 18 | Transactional data, Teams screen sharing |
| CS3 | 24 | Call signalling |
| CS6 | 48 | Network control (routing protocols) |
| CS0 / default | 0 | Best effort |
| CS1 or LE | 8 or 1 | Scavenger: bulk traffic that can wait |

AF classes have three drop precedences (AF41, AF42, AF43): under congestion, AFx3 is dropped before AFx1. RFC 4594 gives the full recommended set.

## Microsoft Teams

Microsoft recommends separate source port ranges per media type on clients, each with its own marking:

| Media | Ports (UDP) | DSCP |
|---|---|---|
| Audio | 50000–50019 | 46 (EF) |
| Video | 50020–50039 | 34 (AF41) |
| Screen sharing | 50040–50059 | 18 (AF21) |

Configure the port ranges in the Teams admin centre meeting settings, then mark on Windows with a Group Policy QoS policy matching the Teams executable and source ports. Check Microsoft's current Teams QoS guidance when you implement it, as client support varies by platform.

## Marking examples

**Windows (PowerShell, for testing):**

```powershell
New-NetQosPolicy -Name "Teams Audio" -AppPathNameMatchCondition "ms-teams.exe" -IPProtocolMatchCondition UDP -IPSrcPortStartMatchCondition 50000 -IPSrcPortEndMatchCondition 50019 -DSCPAction 46
```

**Linux (nftables):**

```text
nft add rule inet mangle output udp sport 50000-50019 ip dscp set ef
```

**Check it's marked:** `tcpdump -v -n 'udp portrange 50000-50019'` shows `tos 0xb8` for EF.

## Make it work end to end

1. **Mark** at the source (endpoint or access switch).
2. **Trust** the marking at the access switch only for expected traffic; re-mark everything else to 0.
3. **Queue** on every congested interface: a priority queue for EF (with a limit), bandwidth guarantees for AF classes.
4. **Carry it across the WAN:** make sure your provider's MPLS or SD-WAN maps your markings to their classes.
5. **Wi-Fi:** WMM maps DSCP to wireless access categories; voice should land in AC_VO.

**[Open the QoS & DSCP Reference →](https://techieshelp.com/apps/dscp-qos-reference)**

Planning Wi-Fi for calls? Use the [Wi-Fi Channel & Capacity Planner](https://techieshelp.com/apps/wifi-planner). Checking the markings in a capture? Build the filter with the [Packet Capture Filter Builder](https://techieshelp.com/apps/packet-capture-filter-builder).
