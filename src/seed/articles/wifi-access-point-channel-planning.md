---
title: "Planning Office Wi-Fi: How Many Access Points, and Which Channels"
slug: wifi-access-point-channel-planning
excerpt: "Wi-Fi problems are rarely about signal strength. They come from too few access points for the number of devices, channels that are too wide, and neighbouring APs fighting over the same airtime. Here's how to size and plan a network across 2.4, 5 and 6 GHz."
inShort: "Size office Wi-Fi for the largest of coverage, capacity and client count, and in busy offices capacity usually wins. Use 20 MHz channels 1, 6 and 11 at 2.4 GHz and 40 MHz at 5 GHz in most offices, and remember 6 GHz needs Wi-Fi 6E or 7 devices and WPA3."
category: networking
tags: [networking]
seoTitle: "Wi-Fi Access Point & Channel Planning | Techies Help"
metaDescription: "How many Wi-Fi access points you need for coverage, capacity and clients, and how to plan 2.4, 5 and 6 GHz channels for UK, EU and US offices."
relatedApp: wifi-planner
keyTakeaways:
  - "Size for the largest of coverage, capacity and client count; in busy offices capacity usually wins."
  - "Use 20 MHz at 2.4 GHz on channels 1, 6 and 11, and 40 MHz at 5 GHz in most offices."
  - "6 GHz gives clean, wide channels, but only Wi-Fi 6E and 7 devices can use it and it needs WPA3."
faqs:
  - question: "How many devices can one Wi-Fi access point handle?"
    answer: "Vendors quote hundreds, but for good performance plan on 25 to 50 active clients per radio. Above that, airtime contention makes everything slow even when the signal is strong."
  - question: "Should I use DFS channels?"
    answer: "Usually yes. DFS channels add most of the 5 GHz band, which matters when you have more than a few APs. The catch is that radar detection can force an AP to move channel, so avoid them only if you're near an airport or weather radar and see frequent channel changes."
  - question: "Is 6 GHz Wi-Fi worth it?"
    answer: "For new deployments, yes. It has far more clean spectrum than 5 GHz, with no DFS and no legacy devices slowing it down. Plan the AP count for 5 GHz, though, as many clients still don't support 6 GHz."
---

# Planning Office Wi-Fi: Access Points and Channels

When people say "the Wi-Fi is slow", the signal is usually fine. The problem is airtime: too many devices sharing too few radios, channels set too wide so neighbouring access points overlap, and the 2.4 GHz band shouting over everything. Good Wi-Fi comes from planning the number of APs and their channels together.

> **Plan yours:** The free [Wi-Fi channel and capacity planner](https://techieshelp.com/apps/wifi-planner) estimates the APs you need for coverage, capacity and client count, and assigns non-overlapping 2.4, 5 and 6 GHz channels across floors for the UK, EU or US.

## Three ways to count access points

Work out all three and use the largest.

**Coverage.** How many APs it takes to give every area a good signal (around −67 dBm at 5 GHz for voice and video). Walls matter more than distance: an open-plan floor might need one AP per 200–250 m², cellular offices one per 150 m², and classrooms or hotel rooms one per room.

**Capacity.** Peak demand divided by what an AP can really deliver. Count the devices (people × devices each), the share active at once, and what each needs: 1–4 Mbps for office work and video calls, more for video streaming. Then compare with realistic throughput per radio, which is far below the advertised figure: a 40 MHz 5 GHz radio might carry 250–300 Mbps of real traffic shared between all its clients.

**Client count.** Even with modest traffic, too many clients on one radio makes everything slow. Plan for 25–50 active clients per radio.

In meeting rooms, lecture theatres and open-plan floors, capacity or client count usually decides the number, not coverage.

## Channels at 2.4 GHz

Only channels **1, 6 and 11** don't overlap at 20 MHz, in every region. Never use 40 MHz at 2.4 GHz in a business. With APs placed for 5 GHz coverage, 2.4 GHz cells overlap heavily, so it's normal to turn some 2.4 GHz radios off (or set them as monitors) and keep transmit power low. Keep 2.4 GHz for older devices, printers and IoT.

## Channels at 5 GHz

5 GHz has many more channels, but wider channels use them up fast:

| Width | UK (with DFS) | EU (with DFS) | US (with DFS) |
| --- | --- | --- | --- |
| 20 MHz | 24 | 19 | 25 |
| 40 MHz | 11 | 9 | 12 |
| 80 MHz | 5 | 4 | 6 |
| 160 MHz | 2 | 2 | 2 |

The UK also allows channels 149–165 (5725–5850 MHz) indoors at low power, which most of the EU doesn't. Without **DFS** channels (52–144), you're left with just four 20 MHz channels in the EU. DFS channels require the AP to watch for radar and move if it detects any; channels 120–128 overlap weather radar in the UK and EU and need a ten-minute check before use.

**40 MHz suits most offices**: enough speed per client, and enough channels that neighbouring APs don't share. Use 20 MHz in very dense areas, and 80 MHz only with few APs.

## Channels at 6 GHz

6 GHz is the big change. The UK and EU allow the lower 500 MHz (5925–6425 MHz) indoors, giving six 80 MHz channels or three 160 MHz channels, with no DFS and no legacy devices. The US has the full 1,200 MHz. Use the **preferred scanning channels** (5, 21, 37, 53, 69, 85…) as primary channels so clients find networks quickly.

Two catches: only Wi-Fi 6E and Wi-Fi 7 devices can use it, and it requires **WPA3**. Plan AP numbers for 5 GHz, and treat 6 GHz as extra capacity that grows as devices are replaced.

## Assigning channels

Neighbouring APs, including those directly above and below on the next floor, should be on different channels. In a regular grid you need at least four channels to avoid every neighbour clash. Where you can't, narrow the channels or lower transmit power so cells overlap less, rather than turning power up.

## Then survey

Planning tools give you a budget and a starting design. Before you buy, model the building in a predictive design tool with real wall materials, and after installation do a validation survey. Interference from neighbours, lifts, kitchens and metal racking only shows up on site.

Need to estimate how long large transfers will take over the new network? The [bandwidth and transfer time calculator](https://techieshelp.com/apps/bandwidth-calculator) helps.
