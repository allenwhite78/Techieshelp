---
title: "Wi-Fi, BLE, Zigbee, Thread, LoRaWAN or Cellular? Choosing an IoT Radio"
slug: choosing-iot-wireless-protocol
excerpt: "There's no best IoT wireless technology, only the best fit for range, power, data and infrastructure. Here's how the main options compare and the questions that narrow the choice quickly."
inShort: "Range and power source rule out most IoT radios before anything else. Mesh networks such as Zigbee, Thread and Z-Wave suit buildings, LoRaWAN and cellular suit sites and wide areas, and new UK cellular products should use LTE-M, NB-IoT or Cat 1 rather than 2G or 3G."
category: iot
tags: [lorawan, mqtt]
seoTitle: "How to Choose an IoT Wireless Protocol | Techies Help"
metaDescription: "Compare Wi-Fi, Wi-Fi HaLow, Bluetooth LE, Zigbee, Thread, Z-Wave, LoRaWAN, NB-IoT, LTE-M and Cat 1 on range, power, data rate, cost and infrastructure."
relatedApp: iot-protocol-selector
keyTakeaways:
  - "Range and power source rule out most options before anything else."
  - "Mesh networks (Zigbee, Thread, Z-Wave) suit buildings; LoRaWAN and cellular suit sites and wide areas."
  - "In the UK, design new cellular products around LTE-M, NB-IoT or Cat 1, not 2G or 3G."
faqs:
  - question: "What is Matter?"
    answer: "A smart home application standard backed by Apple, Google, Amazon, Samsung and others. It runs over Thread, Wi-Fi and Ethernet, uses Bluetooth LE for setup, and lets certified devices work across platforms."
  - question: "Do I need my own LoRaWAN gateway?"
    answer: "Not always. Community networks such as The Things Network and some operators provide coverage, but for reliable coverage on your own site a gateway is inexpensive and under your control."
  - question: "Can Bluetooth LE reach further than one room?"
    answer: "With the Coded PHY (long range) mode, BLE can reach hundreds of metres in open space at lower data rates, and Bluetooth Mesh can relay across a building. Both need support on every device involved."
---

# Wi-Fi, BLE, Zigbee, Thread, LoRaWAN or Cellular? Choosing an IoT Radio

Picking the radio is one of the first and hardest decisions in an IoT project, because it fixes battery life, running costs and what infrastructure you need. Asking a few questions in the right order narrows the field quickly.

> **Get a shortlist:** The free [IoT Wireless Protocol Selector](https://techieshelp.com/apps/iot-protocol-selector) asks about range, power, data and infrastructure and explains which options fit and why.

## 1. How far?

- **A room:** Bluetooth LE is ideal, and every phone has it.
- **A building:** Mesh networks shine. Zigbee, Thread and Z-Wave pass messages device to device through walls, and Wi-Fi uses the access points you already have.
- **A site of a few kilometres:** LoRaWAN covers a farm or industrial estate from one or two gateways. Wi-Fi HaLow reaches about a kilometre at much higher data rates, but has a smaller ecosystem.
- **A region or country:** Use a mobile network (NB-IoT, LTE-M or LTE Cat 1) or public LoRaWAN coverage where it exists.

## 2. What powers it?

On mains or PoE, almost anything works and Wi-Fi or Ethernet is simplest. For **years on a battery**, Wi-Fi usually drops out: joining a network and keeping it up costs too much energy. BLE, Zigbee, Thread, Z-Wave, LoRaWAN and NB-IoT with power saving mode are all designed for it.

## 3. How much data?

LoRaWAN sends tens of bytes at a time, a few times an hour. Zigbee and Thread manage 250 kbps shared across the mesh. Video and audio need Wi-Fi, Ethernet or LTE Cat 1. Firmware updates matter too: pushing a 500 KB update over LoRaWAN is slow and uses a lot of airtime.

## 4. How fast must it react?

LoRaWAN Class A devices only listen briefly after sending, and NB-IoT devices sleep for long periods, so commands may wait minutes. For seconds, mesh networks and Wi-Fi are fine. For real-time control under 100 ms, use wired Ethernet.

## 5. Whose infrastructure?

- **Existing Wi-Fi:** easiest, but corporate networks with 802.1X are awkward for small devices. Give IoT its own SSID and VLAN.
- **Your own gateways or hubs:** LoRaWAN gateways, Zigbee coordinators or Thread border routers.
- **A mobile operator:** no infrastructure to run, but a SIM and monthly fee per device, and you depend on their coverage.
- **The user's phone:** BLE, with the app as the gateway.

## Quick comparison

| Technology | Typical range | Data rate | Battery life |
| --- | --- | --- | --- |
| Wi-Fi | 30–50 m indoors | Tens of Mbps and up | Months at best |
| Bluetooth LE | 10–50 m | Up to 2 Mbps | Years |
| Zigbee / Thread | 10–30 m per hop, mesh | 250 kbps | Years |
| LoRaWAN | 2–5 km urban, 15 km+ rural | Up to about 11 kbps | Years |
| NB-IoT | Mobile coverage, deep indoor | Tens of kbps | Years with PSM |
| LTE-M | Mobile coverage | About 1 Mbps | Years with PSM |

## UK notes

UK 3G networks have been switched off and 2G will close by 2033 at the latest, so avoid 2G and 3G modules in new designs. LoRaWAN uses the 863–870 MHz band with duty-cycle limits, and Z-Wave devices sold for the UK use 868.42 MHz. Consumer connectable products sold in the UK must also meet the PSTI security requirements, whichever radio they use.

## Then size it

Once you have a shortlist, work out data use with the [sensor data volume calculator](https://techieshelp.com/apps/iot-data-volume), and battery life with the [battery calculator](https://techieshelp.com/apps/iot-battery-calculator) before you commit to hardware.
