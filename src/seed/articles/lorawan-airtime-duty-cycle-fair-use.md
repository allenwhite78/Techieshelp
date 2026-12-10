---
title: "LoRaWAN Airtime, Duty Cycle and Fair Use Explained"
slug: lorawan-airtime-duty-cycle-fair-use
excerpt: "How often can a LoRaWAN sensor send? It depends on the spreading factor, the payload size, the regional duty cycle and, on The Things Network, a fair-use limit. Here's how time on air is calculated and how to design within the limits."
inShort: "How often a LoRaWAN sensor can send depends on time on air, which roughly doubles with each step up in spreading factor, and on regional rules: most European channels allow a 1% duty cycle. Design for the slowest data rate your furthest device will use, keep payloads to a few bytes, and check The Things Network’s fair-use limit."
category: iot
tags: [lorawan, iot]
seoTitle: "LoRaWAN Airtime, Duty Cycle & Fair Use | Techies Help"
metaDescription: "How LoRa time on air is calculated, what the EU868 1% duty cycle and The Things Network fair-use policy allow, and how to size payloads and intervals."
relatedApp: lorawan-airtime
keyTakeaways:
  - "Each step up in spreading factor roughly doubles time on air in exchange for more range."
  - "In Europe most channels allow 1% duty cycle: one second of transmission needs 99 seconds of silence."
  - "Design for the slowest data rate your furthest device will use, and keep payloads to a few bytes."
faqs:
  - question: "What spreading factor will my device use?"
    answer: "With adaptive data rate (ADR), the network picks the fastest rate that still reaches a gateway reliably: SF7 near gateways, up to SF12 at the edge of coverage. Fixed devices settle on one; moving devices should usually turn ADR off and use a conservative rate."
  - question: "Do downlinks count towards the duty cycle?"
    answer: "Downlinks are sent by the gateway, which has its own duty-cycle limit shared between every device it serves. That's why networks limit downlinks and why confirmed uplinks, which each need a downlink, are discouraged."
  - question: "Can I ignore fair use on a private network?"
    answer: "The fair-use policy is The Things Network's rule. On your own network server it doesn't apply, but the legal duty cycle in your region still does."
---

# LoRaWAN Airtime, Duty Cycle and Fair Use Explained

LoRaWAN trades speed for range and battery life. A sensor can reach a gateway kilometres away on a coin cell, but only if it sends small messages rarely. How rarely depends on three things: how long each message is on air, the regional duty-cycle rules, and the network's fair-use policy.

> **Calculate it:** The free [LoRaWAN Airtime & Duty-Cycle Calculator](https://techieshelp.com/apps/lorawan-airtime) shows time on air for every data rate, checks your interval against duty cycle, dwell time and fair use, and recommends a data rate.

## Time on air

LoRa sends symbols, and each symbol lasts 2^SF ÷ bandwidth. At spreading factor 7 and 125 kHz a symbol takes about 1 ms; at SF12 it takes about 33 ms. A message is a preamble (8 symbols plus 4.25 more for sync) followed by the header and payload, whose symbol count Semtech's formula works out from the payload size, coding rate and CRC.

LoRaWAN adds 13 bytes of its own (header, device address, frame counter, port and integrity check) to whatever your application sends. For a 10-byte reading that's 23 bytes on air:

- **SF7:** about 62 ms
- **SF9:** about 206 ms
- **SF12:** about 1.5 seconds

Each step up in spreading factor roughly doubles the airtime and gains about 2.5 dB of sensitivity, which is where the extra range comes from.

## Duty cycle (Europe)

In the EU868 band, the radio rules limit how much of the time a device may transmit. Most LoRaWAN channels sit in sub-bands with a **1% duty cycle**: after a 1.5-second SF12 message, the device must stay quiet on that sub-band for nearly 2.5 minutes. One sub-band allows only 0.1%, and the 869.5 MHz band used for downlinks allows 10%.

North America has no duty cycle in US915, but each uplink must stay under **400 ms of dwell time**, which rules out SF11 and SF12 and limits the slowest rate to 11-byte payloads.

## The Things Network fair use

The Things Network adds its own limits to keep a shared network usable: **30 seconds of uplink airtime per device per day** and **10 downlinks**. A 10-byte message at SF7 fits about 480 times a day (every 3 minutes); at SF12 only about 20 times (every 72 minutes).

## Designing within the limits

1. **Size for the worst case.** A device at the edge of coverage will run at SF11–SF12. If your plan only works at SF7, those devices will break it.
2. **Keep payloads tiny.** Pack readings as integers (a temperature as a 2-byte value in hundredths of a degree), not JSON. At the slowest data rates the maximum payload is 51 bytes in Europe and 11 in the US.
3. **Send only what changed.** Report on change with a heartbeat, rather than every minute.
4. **Avoid confirmed uplinks.** Each one needs a downlink, and downlinks are scarce.
5. **Add gateways.** More gateways mean devices can use faster data rates, which saves airtime and battery for everyone.
