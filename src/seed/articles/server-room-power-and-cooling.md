---
title: "Server Room Power and Cooling: Watts, kVA, BTU/h and Amps"
slug: server-room-power-and-cooling
excerpt: "Sizing a UPS, PDUs or air conditioning starts with the same number: how much power the kit really draws. Here's how to turn equipment lists into watts, kVA, BTU/h and amps per phase."
inShort: "Real power draw is often 30 to 60% of a PSU’s nameplate rating, so start from measured or typical load. Then kVA is kW divided by power factor, BTU/h is watts times 3.412 and one ton of cooling is about 3.5 kW, and PDUs and circuits should run at about 80% of their rating, allowing for A+B failover."
category: infrastructure
tags: [datacentre]
seoTitle: "Server Room Power and Cooling Calculations | Techies Help"
metaDescription: "Calculate server room power and cooling: real vs nameplate watts, kVA and power factor, BTU/h and tons, single and three-phase amps, PDU limits."
relatedApp: power-cooling-calculator
keyTakeaways:
  - "Nameplate PSU ratings overstate real draw; measured or typical load is often 30–60% of the nameplate."
  - "kVA = kW ÷ power factor; BTU/h = W × 3.412; one ton of cooling is about 3.5 kW."
  - "Size PDUs and circuits to about 80% of their rating for continuous load, and for A+B failover."
faqs:
  - question: "Should I size from nameplate figures?"
    answer: "Not directly, or you'll oversize everything. Use measured figures from existing PDUs, the vendor's power calculator, or a realistic percentage of the nameplate, then add growth."
  - question: "What's the difference between kW and kVA?"
    answer: "kW is real power that does work and becomes heat. kVA is apparent power, which includes the effect of power factor. UPS units are rated in both; the kW rating is usually the limit."
  - question: "How do I calculate three-phase current?"
    answer: "For a balanced load, amps per phase = watts ÷ (√3 × line voltage × power factor). On a 400 V supply, that's roughly watts ÷ 693 at unity power factor."
---

# Server Room Power and Cooling: Watts, kVA, BTU/h and Amps

Whether you're specifying a UPS, ordering PDUs or briefing a cooling engineer, the starting point is the same: how much power does the equipment actually draw? Get that right and the rest is arithmetic.

> **Add it up:** The free [Server Room Power & Cooling Calculator](https://techieshelp.com/apps/power-cooling-calculator) totals your equipment and gives watts, kVA, BTU/h, cooling kW and tons, amps per phase and how many PDUs you need.

## Step 1: real power, not nameplate

A server with two 800 W power supplies doesn't draw 1,600 W. The nameplate is the maximum the PSU can deliver; real draw is usually far lower. Better sources, in order:

1. **Measured** draw from metered PDUs or iDRAC/iLO.
2. **Vendor power calculators** for your exact configuration.
3. **Typical figures:** for example 200–500 W for a 1U/2U server under normal load, 50–150 W for an access switch.

Then add a growth allowance, typically 20–30%.

## Step 2: kW and kVA

UPS units and generators are rated in kVA and kW.

**kVA = kW ÷ power factor**

Modern server PSUs have a power factor close to 0.95–0.99. A 6 kW load at 0.95 is about 6.3 kVA. Choose a UPS whose **kW** rating covers the load with headroom, not just its kVA.

## Step 3: heat

Every watt drawn becomes heat:

- **BTU/h = W × 3.412**
- **Cooling kW = load kW** (plus lighting, people and the UPS's own losses)
- **1 ton of cooling = 12,000 BTU/h ≈ 3.52 kW**

A 6 kW room needs about 20,500 BTU/h, or 1.7 tons, of cooling before redundancy. For resilience, plan N+1 cooling units so one can fail or be serviced.

## Step 4: amps

**Single phase:** amps = watts ÷ (voltage × power factor). At 230 V, 6 kW is about 26 A at unity power factor.

**Three phase (balanced):** amps per phase = watts ÷ (√3 × 400 V × power factor), about 8.7 A per phase for 6 kW.

## Step 5: PDUs and circuits

Don't plan to run circuits or PDUs at 100%. A common rule is **80% for continuous load**. A 32 A PDU then has a working budget of about 25.6 A, or 5.9 kW at 230 V.

With A+B feeds, each side must carry the **whole** load if the other fails. So a rack drawing 5 kW needs each feed sized for 5 kW, not 2.5 kW.

## Keep the numbers current

Record the design figures and compare them with measured load every few months. Server rooms fill gradually, and the first sign of trouble shouldn't be a tripped breaker or an overheated switch.

**[Open the Server Room Power & Cooling Calculator →](https://techieshelp.com/apps/power-cooling-calculator)**

Laying out the racks themselves? Use the [Rack Elevation Planner](https://techieshelp.com/apps/rack-elevation-planner).
