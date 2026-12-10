---
title: "Rack Planning: Space, Power Feeds, Weight and Heat"
slug: rack-planning-power-weight-heat
excerpt: "A rack that looks half empty can still be out of power, over its weight rating or one feed failure away from tripping a breaker. Here's how to plan a rack elevation properly."
inShort: "Plan rack power for a feed failure, so each feed can carry the whole rack if the other fails. Put heavy kit at the bottom within the rack’s static and dynamic weight ratings, and allow for heat: every watt in becomes about 3.41 BTU/h out."
category: infrastructure
tags: [datacentre]
seoTitle: "Rack Planning: Power, Weight and Heat | Techies Help"
metaDescription: "How to plan a server rack: U positions, A and B power feeds and failover load, weight limits, heat output in BTU/h, and documenting the finished layout."
relatedApp: rack-elevation-planner
keyTakeaways:
  - "Plan power for a feed failure: each feed must carry the whole rack's load if the other fails."
  - "Put heavy kit at the bottom and keep within the rack's static and dynamic weight ratings."
  - "Every watt in becomes heat out: about 3.41 BTU/h per watt."
faqs:
  - question: "What is a U?"
    answer: "A rack unit: 44.45 mm (1.75 inches) of vertical space. A standard full-height rack is 42U, and 45U and 47U racks are common in data centres."
  - question: "How full should a rack be?"
    answer: "Usually power or cooling runs out before space does. Plan to keep some U free for growth and airflow management, and fill gaps with blanking panels."
  - question: "What about single-power-supply devices?"
    answer: "Feed them from a rack-mounted automatic transfer switch, or accept that they go down if their feed fails, and record that risk."
---

# Rack Planning: Space, Power Feeds, Weight and Heat

Rack space is the easiest thing to see and the least likely to run out first. Power, cooling and weight usually hit their limits earlier, and the worst problems only appear when something fails.

> **Plan a rack:** The free [Rack Elevation Planner](https://techieshelp.com/apps/rack-elevation-planner) places equipment by U position and shows power per feed (including failover), weight, heat and a printable elevation.

## Space: the elevation

Draw the rack from the front, U by U, with every device at its real position. Conventions that help:

- **Heavy at the bottom:** UPS units, storage shelves and large servers low down.
- **Network at the top** (or middle, for shorter cable runs to both halves).
- **Leave gaps deliberately** and fill them with blanking panels so hot air doesn't recirculate to the front.
- **Number U from the bottom**, and record it the same way everywhere.

## Power: plan for a feed failure

Most racks have two power feeds, A and B, from separate distribution. Dual-PSU devices share load across both. The trap: in normal running each feed carries about half the load, so a rack drawing 6 kW looks like 3 kW per feed. If feed A fails, feed B carries all 6 kW.

**Rule:** each feed must be able to carry the whole rack's load on its own, within the circuit's safe continuous limit (commonly taken as 80% of the breaker rating).

A 32 A single-phase feed at 230 V is about 7.4 kW at full rating, or roughly 5.9 kW at 80%. That's the real budget for the whole rack.

## Weight

Racks have a static load rating (standing still) and a lower dynamic rating (being moved with kit inside). Modern servers and storage are heavy: a loaded 2U server can be 25–35 kg and a disk shelf more. Check:

- total weight against the rack's rating
- the floor's loading, especially on raised floors
- that the rack isn't top-heavy, which is dangerous when sliding out a server on rails

## Heat

All the electrical power ends up as heat. **BTU/h = watts × 3.412**, so a 5 kW rack produces about 17,000 BTU/h. Cooling must remove that, plus a margin, from every rack in the room. Typical air-cooled racks manage 5–15 kW; higher densities need containment or liquid cooling.

## Document it

Keep the elevation with the asset register: device, U position, power draw, PSUs and feed, and network connections. Update it whenever kit moves; an out-of-date rack diagram leads to unplugging the wrong thing.

**[Open the Rack Elevation Planner →](https://techieshelp.com/apps/rack-elevation-planner)**

Sizing the room rather than one rack? Use the [Server Room Power & Cooling Calculator](https://techieshelp.com/apps/power-cooling-calculator).
