---
title: "Fibre Link Loss Budgets: Will This Optic Reach?"
slug: fibre-link-loss-budget
excerpt: "A fibre link works if its total loss stays within what the optics can tolerate. Here's how to add up cable, connector and splice loss, the reach of common SR and LR optics, and copper Ethernet distance limits."
inShort: "Fibre link loss is cable length times attenuation, plus loss for each connector pair and splice, and it must stay within what the optics tolerate with some margin. Short-reach multimode optics have budgets of only a couple of dB, and copper Ethernet is limited to 100 m per channel, with Cat6A needed for 10GBASE-T at that length."
category: infrastructure
tags: [networking, datacentre]
seoTitle: "Fibre Link Loss Budgets Explained | Techies Help"
metaDescription: "How to calculate a fibre link loss budget: cable, connector and splice loss, multimode vs single-mode reach for SR and LR optics, and copper limits."
relatedApp: link-budget-calculator
keyTakeaways:
  - "Link loss = cable length × attenuation + connector pairs × loss each + splices × loss each."
  - "Short-reach multimode optics have tight budgets: a couple of dB, so extra patch panels matter."
  - "Copper Ethernet is limited to 100 m per channel for most speeds; Cat6A is the cabling for 10GBASE-T at 100 m."
faqs:
  - question: "What's the difference between OM3, OM4, OM5 and OS2?"
    answer: "OM3, OM4 and OM5 are multimode grades with increasing bandwidth, used for short runs inside buildings. OS2 is single-mode fibre for longer runs, campus links and anything beyond a few hundred metres."
  - question: "How much loss does a connector add?"
    answer: "Typically 0.3–0.5 dB per mated pair for good factory-terminated connectors; standards allow up to 0.75 dB. Dirty connectors add much more."
  - question: "Can I mix multimode and single-mode?"
    answer: "No. The optics and fibre type must match, and a link must be the same fibre type end to end."
---

# Fibre Link Loss Budgets: Will This Optic Reach?

Fibre links fail in two ways: the cable is too long for the optic, or there's too much loss along the way from connectors, splices and dirty ends. A quick loss budget tells you before you buy the optics.

> **Check a link:** The free [Fibre & Copper Link Budget Calculator](https://techieshelp.com/apps/link-budget-calculator) adds up cable, connector and splice loss against common SR, LR and ER optics and gives a clear works, marginal or over-budget verdict.

## Adding up the loss

**Total loss = (length × attenuation) + (connector pairs × loss each) + (splices × loss each)**

Typical planning values:

| Item | Multimode (850 nm) | Single-mode (1310 nm) |
|---|---|---|
| Cable | about 3.0–3.5 dB/km | about 0.4 dB/km |
| Mated connector pair | 0.3–0.75 dB | 0.3–0.75 dB |
| Fusion splice | about 0.1–0.3 dB | about 0.1–0.3 dB |

**Example:** 150 m of OM4 with four connector pairs (two patch panels plus the equipment ends) and no splices: 0.15 × 3.5 + 4 × 0.5 = 0.53 + 2.0 = **2.5 dB**. That's close to the limit of short-reach 10G optics, so one more patch panel could push it over.

## Reach of common optics

| Optic | Fibre | Typical reach |
|---|---|---|
| 1000BASE-SX | OM3 / OM4 | about 550 m |
| 1000BASE-LX | OS2 | 10 km |
| 10GBASE-SR | OM3 / OM4 | 300 m / 400 m |
| 10GBASE-LR | OS2 | 10 km |
| 10GBASE-ER | OS2 | 40 km |
| 25GBASE-SR | OM3 / OM4 | 70 m / 100 m |
| 100GBASE-SR4 | OM3 / OM4 | 70 m / 100 m |
| 100GBASE-LR4 | OS2 | 10 km |

Higher speeds on multimode have much shorter reach. For new building backbones, single-mode is often the better long-term choice.

## Margin

Leave at least 1–3 dB of margin for ageing, repairs and dirty connectors. A link that's exactly on budget on day one will fail after the first re-patch.

## Clean before you test

Contaminated connectors are the most common cause of fibre faults. Inspect with a scope and clean with a proper cleaner every time you connect. Then test with a light source and power meter, or an OTDR for longer runs, and record the results.

## Copper Ethernet limits

| Category | Speeds | Distance |
|---|---|---|
| Cat5e | 1 Gbps (2.5 Gbps) | 100 m |
| Cat6 | 10 Gbps | up to 55 m |
| Cat6A | 10 Gbps | 100 m |
| Cat8 | 25 / 40 Gbps | 30 m |

The 100 m is the whole channel, including patch leads at both ends.

**[Open the Fibre & Copper Link Budget Calculator →](https://techieshelp.com/apps/link-budget-calculator)**

Planning the racks the links connect? Use the [Rack Elevation Planner](https://techieshelp.com/apps/rack-elevation-planner).
