---
title: "UPS Sizing Made Simple: VA vs Watts, Real Runtime and Time to Shut Down Safely"
slug: ups-sizing-runtime-va-watts
excerpt: "A UPS that's the wrong size either trips on overload or gives you two minutes instead of twenty. Here's how to add up your load, choose between VA and watts, estimate realistic runtime and plan a clean shutdown."
inShort: "Size a UPS on watts as well as VA and stay below 80% of either rating for headroom. Halving the load usually more than doubles the runtime, and runtime should be planned around a clean shutdown rather than riding out the whole outage."
category: infrastructure
tags: [high-availability]
seoTitle: "UPS Sizing: VA vs Watts and Real Runtime | Techies Help"
metaDescription: "Size a UPS properly: add up the real load, VA vs watts, headroom, realistic runtime with aged batteries, and planning for a clean, safe shutdown in time."
relatedApp: ups-runtime-estimator
keyTakeaways:
  - "Size on watts as well as VA, and stay below 80% of either rating for headroom."
  - "Halving the load usually more than doubles the runtime."
  - "Plan runtime around a clean shutdown, not around riding out the whole outage."
faqs:
  - question: "What is the difference between VA and watts?"
    answer: "VA (volt-amperes) is apparent power; watts is the real power your kit uses. A UPS has both ratings, and the ratio is its power factor (often 0.9). Size on watts, and don't exceed either."
  - question: "Why does runtime drop so much at high load?"
    answer: "Batteries deliver less of their energy when drained quickly (the Peukert effect), and the inverter wastes more. Halving the load usually more than doubles the runtime."
  - question: "How often should UPS batteries be replaced?"
    answer: "Sealed lead-acid batteries typically last 3–5 years, less in warm rooms. Lithium-ion batteries in newer units last 8–10 years. Run the UPS self-test regularly."
---

# UPS Sizing Made Simple: VA, Watts and Real Runtime

A UPS is one of those things nobody thinks about until the power goes out. Then everyone finds out at once whether it was sized properly.

The two common failures are opposite. Either the UPS is **too small**, so it overloads and drops everything the moment it switches to battery, or the runtime is far shorter than anyone assumed, and the servers lose power mid-write while someone is still looking for the shutdown procedure.

> **Size it in minutes:** The free [UPS Runtime & Power Load Estimator](https://techieshelp.com/apps/ups-runtime-estimator) adds up your equipment, recommends a UPS rating with headroom, and estimates runtime with new and aged batteries.

## VA vs watts

Every UPS has two ratings, and you mustn't exceed either:

- **VA (volt-amperes)** is *apparent* power: voltage times current.
- **Watts** is *real* power: what your equipment actually uses.

The ratio between them is the **power factor**. Modern UPSs are typically rated at a power factor of **0.9 or 1.0**, so a 3000 VA unit might support 2700 W. Older and cheaper units can be 0.6, so a "1500 VA" UPS might only support 900 W.

Modern IT equipment with power-factor-corrected supplies draws close to its wattage in VA. So in practice: **size on watts**, and check the VA rating too.

## Step 1: add up the real load

List everything that will be plugged into the UPS:

- servers and storage,
- switches, routers and firewalls,
- the hypervisor hosts' management network,
- monitors and KVMs, if they're on it.

Use **measured** power wherever you can. Nameplate ratings and PSU sizes are maximums: a server with two 800 W supplies might draw 250 W in normal use. Good sources of real numbers:

- the server's management controller (iDRAC, iLO, XClarity), which reports live power draw,
- metered PDUs,
- the UPS's own load display, if you're replacing one.

If you only have nameplate figures, you'll oversize, which is safer than undersizing.

## Step 2: choose a rating with headroom

Don't run a UPS near 100%. Aim for **no more than 80%** of its watt rating at your normal load. That leaves room for start-up surges, fans spinning up under heat, and the server you'll inevitably add next year.

```text
Measured load: 2,100 W
÷ 0.8 headroom  = 2,625 W needed
→ a 3000 VA / 2700 W UPS fits
```

## Step 3: estimate runtime realistically

Runtime depends on battery capacity, load and inverter efficiency, and it's **not linear**:

- **Batteries deliver less energy when drained quickly.** This is the Peukert effect, and it's strong in lead-acid batteries.
- **Inverters waste more at high load.**

The result: **halving the load usually more than doubles the runtime.** A UPS that gives 6 minutes at full load might give 15 at half load.

Also allow for:

- **Battery age.** A three-year-old lead-acid battery may deliver 60–80% of its original runtime.
- **Temperature.** Every 8–10°C above 25°C roughly halves lead-acid battery life.
- **Usable capacity.** UPSs shut off before batteries are fully drained, to protect them.

Manufacturers publish runtime charts for each model. Use them, and then be pessimistic.

## Step 4: plan the shutdown, not the ride-through

For most server rooms, the UPS's job isn't to keep everything running through a long outage. That's what generators are for. Its job is to:

1. **Ride through short blips**, which are most outages, lasting seconds to a few minutes.
2. **Give enough time for a clean, automated shutdown** if the outage goes on.

So work backwards:

```text
Time to shut down all VMs and hosts cleanly:    8 minutes
Wait before starting shutdown (ride-through):   5 minutes
Safety margin with aged batteries:              ×1.5
Required runtime:                               ≈ 20 minutes
```

Then **automate** it. Network management cards and agents (such as PowerChute, NUT or vendor plugins for vCenter and Hyper-V) can shut down VMs and hosts in order when the battery reaches a threshold. A shutdown procedure that relies on someone being on site at 3am isn't a procedure.

## Maintain it

- **Run self-tests** monthly or quarterly, and do a real runtime test once a year if you can.
- **Replace batteries** on schedule: typically **3–5 years** for sealed lead-acid, less in warm rooms, and **8–10 years** for lithium-ion.
- **Watch the load** as equipment is added. Most UPS overloads happen because of creep, not original design.

## How the UPS Runtime & Power Load Estimator helps

The [UPS Runtime & Power Load Estimator](https://techieshelp.com/apps/ups-runtime-estimator) brings it together:

- **Load from your kit:** list devices and quantities to get the total load.
- **UPS sizing:** recommends a standard VA rating with headroom at your power factor.
- **Realistic runtime:** accounts for inverter losses, usable capacity and faster drain at high load, with new and aged batteries.
- **Overload warnings:** flags loads above 80% and 100% of the UPS rating.

## Find out before the power does

Power cuts don't give notice. Check your UPS can carry the load, and that the runtime covers a clean shutdown with batteries that aren't new any more.

**[Open the UPS Runtime & Power Load Estimator →](https://techieshelp.com/apps/ups-runtime-estimator)**

Planning the hosts the UPS will protect? The [VM Consolidation & Right-sizing Calculator](https://techieshelp.com/apps/vm-rightsizing-calculator) works out how many you need. Weighing up on-premises against cloud? The [Cloud vs On-Premises TCO Estimator](https://techieshelp.com/apps/cloud-vs-onprem-tco) includes power and cooling.
