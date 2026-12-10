---
title: "OT Network Segmentation with Purdue and IEC 62443"
slug: ot-network-segmentation-purdue-iec62443
excerpt: "Industrial control systems were designed for isolated networks, and many of their protocols have no authentication at all. Segmentation keeps IT threats away from the controllers that run physical processes. Here's how the Purdue model and IEC 62443 zones and conduits fit together, and the rules that matter most."
inShort: "Nothing in IT should talk directly to anything in OT: route data through an industrial DMZ using the Purdue model’s levels and IEC 62443 zones and conduits. Keep unauthenticated industrial protocols such as Modbus and S7 inside control zones, define and log every conduit, and deny everything else."
category: iot
tags: [ot, firewall, networking]
seoTitle: "OT Segmentation: Purdue Model and IEC 62443 | Techies Help"
metaDescription: "How to segment OT networks with the Purdue model and IEC 62443 zones and conduits: the industrial DMZ, allowed flows, remote access and safety."
relatedApp: ot-segmentation-planner
keyTakeaways:
  - "Nothing in IT should talk directly to anything in OT: route data through an industrial DMZ."
  - "Industrial protocols like Modbus and S7 have no authentication, so keep them inside control zones."
  - "Define every conduit explicitly, log it, and deny everything else."
faqs:
  - question: "Is the Purdue model still relevant with cloud and IIoT?"
    answer: "Its layering is still the clearest way to reason about OT risk. Cloud and IIoT connections should be treated as conduits, terminating in the DMZ or through a gateway, rather than direct links from devices to the internet."
  - question: "What are IEC 62443 security levels?"
    answer: "SL 1 to SL 4 describe protection against increasingly capable attackers, from casual misuse to sophisticated, well-resourced attacks. Each zone gets a target level, and conduits need controls to match."
  - question: "Can vendors have remote access to OT systems?"
    answer: "Yes, through a jump host in the industrial DMZ with multi-factor authentication, per-session approval, time limits and session recording, never through direct VPNs into control networks."
---

# OT Network Segmentation with Purdue and IEC 62443

Operational technology runs physical processes: water treatment, manufacturing lines, building systems, energy. Its protocols were built for isolated networks, where anything that can reach a controller is trusted. Connecting those networks to IT and the internet without strong segmentation is how ransomware stops factories.

> **Plan yours:** The free [OT Network Segmentation Planner](https://techieshelp.com/apps/ot-segmentation-planner) places zones on Purdue levels, checks each flow, and produces a flow matrix, firewall outline and zones-and-conduits document.

## The Purdue model

The Purdue reference model layers industrial networks:

- **Level 0:** sensors and actuators
- **Level 1:** controllers: PLCs, RTUs and safety systems
- **Level 2:** supervisory control: HMIs, SCADA, engineering workstations
- **Level 3:** site operations: historians, MES, patching and domain services for OT
- **Level 3.5:** the industrial DMZ between OT and IT
- **Levels 4 and 5:** enterprise IT, and the internet and cloud

The key idea: traffic flows between adjacent levels, and IT and OT meet only in the DMZ.

## Zones and conduits

IEC 62443 groups assets into **zones** with the same security needs, and allows communication only through defined **conduits**. Each zone gets a target security level from SL 1 to SL 4, and each conduit needs controls that match the higher of the zones it connects.

A practical design keeps controllers, HMIs, historians and safety systems in separate zones, even when they share a Purdue level.

## Rules that matter most

1. **No direct IT-to-OT flows.** Reports should read a historian replica in the DMZ, not poll PLCs.
2. **Keep insecure protocols inside.** Modbus/TCP, S7, DNP3 and EtherNet/IP have no authentication. If they cross the control network boundary, anyone who reaches them can change setpoints. Use OPC UA with security, or a historian, at the boundary.
3. **Broker remote access.** Vendors and staff connect to a hardened jump host in the DMZ with MFA, and from there to specific systems for approved sessions that are recorded.
4. **Isolate safety systems.** Safety instrumented systems should talk only to their own control layer, read-only wherever possible.
5. **Deny by default.** Every conduit is an explicit rule with logging; everything else is blocked.

## Getting started

Start with an inventory: you can't segment what you don't know about. Passive monitoring tools can discover assets and flows without disturbing the process. Then document the flows you actually need, design zones and conduits, and tighten firewalls in stages during planned maintenance windows, watching logs for anything you missed.

Segmentation won't stop every attack, but it turns one compromised laptop in the office into a contained IT incident instead of a plant shutdown.
