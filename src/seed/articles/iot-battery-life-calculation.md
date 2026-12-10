---
title: "How to Calculate Battery Life for an IoT Sensor"
slug: iot-battery-life-calculation
excerpt: "A sensor that should last five years dies in eight months. Almost always, the maths was missing something: sleep current, receive windows, self-discharge or the cold. Here's how to work out battery life properly."
inShort: "Average current is the charge used in each phase of a wake cycle divided by the cycle length, and sleep current often dominates: a few extra microamps can halve battery life. Allow 20% derating, include self-discharge, and plan for ten years at most whatever the maths says."
category: iot
tags: [iot, lorawan]
seoTitle: "How to Calculate IoT Battery Life | Techies Help"
metaDescription: "Work out IoT battery life from sleep, active and radio currents, self-discharge and derating, and choose between coin, lithium AA and Li-SOCl2 cells."
relatedApp: iot-battery-calculator
keyTakeaways:
  - "Average current = the charge used in each phase of a wake cycle, divided by the cycle length."
  - "Sleep current often dominates: a few extra microamps from a regulator or sensor can halve battery life."
  - "Allow 20% derating, include self-discharge, and plan for 10 years at most whatever the maths says."
faqs:
  - question: "How do I measure sleep current?"
    answer: "Use a power profiler or a source-measure unit that can resolve microamps and capture bursts. A normal multimeter misses the short transmit peaks and may not resolve a few microamps accurately."
  - question: "Does temperature affect battery life?"
    answer: "Yes. Alkaline cells lose much of their capacity below 0 °C; lithium chemistries cope better. Heat increases self-discharge. Increase derating for outdoor or refrigerated sites."
  - question: "Why use lithium thionyl chloride cells?"
    answer: "They have very high capacity for their size and lose only about 1% a year, which suits 10-year meters and sensors. They don't like high pulse currents, so radios usually need a capacitor or hybrid layer capacitor alongside."
---

# How to Calculate Battery Life for an IoT Sensor

Most battery-powered sensors spend over 99% of their lives asleep. That's what makes years of life possible, and it's also why the estimate goes wrong: tiny currents over long periods add up, and short bursts of radio activity cost more than they look.

> **Calculate it:** The free [IoT Battery Life Calculator](https://techieshelp.com/apps/iot-battery-calculator) works out average current and life for common batteries and radios, compares send intervals, and tells you the interval you need for a target life.

## Step 1: the charge in each phase

A typical wake cycle has four phases: **sleep**, **active** (wake up, read the sensor, process), **transmit** and **receive** (LoRaWAN receive windows, acknowledgements or a cellular network attach). For each one, multiply current by time:

- Sleep: 2.5 µA for nearly 15 minutes
- Active: 5 mA for 300 ms
- Transmit: 120 mA for 62 ms (a LoRa message at SF7)
- Receive: 11 mA for 200 ms

Add them up and divide by the cycle length to get the **average current**. In this example it's about 15 µA. The transmit bursts use more than half the charge, and the sleep current about a sixth.

## Step 2: usable capacity

A battery's rated capacity is measured under ideal conditions. Take off **derating** for temperature, ageing and the voltage at which your device stops working (20% is a sensible start). Then subtract **self-discharge**: about 1% a year for lithium thionyl chloride, 2–3% for alkaline, and 1–2% a month for rechargeable lithium-ion.

Life in years = usable capacity ÷ (average current × hours in a year + yearly self-discharge).

## Step 3: check the peaks

The average isn't the whole story. A CR2032 coin cell is rated for small currents; ask it for 120 mA during a radio burst and its voltage sags, the brown-out detector trips and the device resets. Lithium thionyl chloride cells have a similar problem after long periods idle (passivation). The usual fixes are a large capacitor or a hybrid layer capacitor that supplies the burst, lower transmit power, or a different cell.

## Where the battery really goes

- **Sleep current** is the silent killer. Voltage regulators, sensors left powered, pull-up resistors and indicator LEDs often draw more than the microcontroller. Measure the whole board, not the datasheet.
- **The radio** dominates when messages are frequent or slow. At LoRa SF12 a message is on air for 1.5 seconds instead of 62 ms; a device at the edge of coverage can use twenty times the energy of one near a gateway.
- **Retries** after failed sends, network joins and firmware updates all add up.
- **Self-discharge** dominates very low-power designs: a device averaging 5 µA on a 2,600 mAh cell that loses 1% a year spends over a third of its battery on self-discharge.

## Designing for a target life

Work backwards: decide the life you need, then find the longest send interval, smallest payload and lowest sleep current that reach it. Report on change with a periodic heartbeat rather than on a fixed short interval, and plan maintenance for 10 years at most; beyond that, seals, components and the cells themselves age regardless of the maths.
