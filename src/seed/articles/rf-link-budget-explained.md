---
title: "RF Link Budgets: Will the Signal Reach?"
slug: rf-link-budget-explained
excerpt: "Whether a LoRa sensor reaches the gateway or a Bluetooth device works across the house comes down to a simple sum in decibels. Here's how a link budget works, what fade margin to aim for, and why walls, height and frequency matter more than transmit power."
inShort: "Link margin is transmit power plus antenna gains, minus losses, path loss and receiver sensitivity, all in decibels. Aim for at least 10 dB of margin, more in busy or changing environments, and raise or move antennas, because transmit power is capped by law and height usually gains more."
category: iot
tags: [lorawan, wifi]
seoTitle: "RF Link Budgets and Wireless Range Explained | Techies Help"
metaDescription: "How to work out a wireless link budget: EIRP, path loss, receiver sensitivity and fade margin, and why walls, height and frequency decide range."
relatedApp: rf-link-budget
keyTakeaways:
  - "Link margin = transmit power + antenna gains − losses − path loss − receiver sensitivity."
  - "Aim for at least 10 dB of margin, more in busy or changing environments."
  - "Antenna height and position usually gain more than extra transmit power, which is capped by law."
faqs:
  - question: "What does dBm mean?"
    answer: "Decibels relative to one milliwatt. 0 dBm is 1 mW, 10 dBm is 10 mW, 20 dBm is 100 mW. Every 3 dB doubles or halves the power."
  - question: "Why is receiver sensitivity negative?"
    answer: "It's a very small power: −130 dBm is a ten-thousandth of a billionth of a milliwatt. More negative is better, meaning the receiver can decode weaker signals."
  - question: "How accurate are range estimates?"
    answer: "Rough. Real environments vary by 10 dB or more, which can halve or double the range. Use the estimate to choose an approach, then confirm with a site survey."
---

# RF Link Budgets: Will the Signal Reach?

Every wireless link, from a Bluetooth sensor to a LoRaWAN meter, works if the signal arriving at the receiver is stronger than the weakest signal the receiver can decode. A link budget adds up the gains and losses along the way to see how much headroom you have.

> **Calculate yours:** The free [RF Link Budget & Range Estimator](https://techieshelp.com/apps/rf-link-budget) works out margin and range for LoRa, Bluetooth LE, Zigbee, Thread and Wi-Fi, including walls and UK/EU power limits.

## The sum

All in decibels, so everything adds and subtracts:

`Received power = transmit power + transmit antenna gain − cable loss − path loss + receive antenna gain − cable loss`

`Link margin = received power − receiver sensitivity`

If the margin is positive, the link works on paper. If it's comfortably positive, it works in practice.

## Path loss

Signals weaken with distance. In free space, loss rises by 6 dB every time the distance doubles. Real environments are worse: buildings, terrain and people absorb and scatter signals, so loss rises faster. Engineers model this with a path loss exponent: 2 for free space, around 2.8 for suburbs, 3 to 3.5 indoors, and nearly 4 in a metal-filled factory.

Walls add fixed losses on top: a few dB for plasterboard or glass, 6–10 dB for brick, 10–15 dB for concrete, and 20 dB or more for metal-coated glass.

## Frequency matters

Higher frequencies lose more over the same distance and penetrate walls less well. That's why 868 MHz LoRa reaches kilometres while 2.4 GHz Wi-Fi struggles through two brick walls.

## Receiver sensitivity

Slower data rates can be decoded at lower signal levels. LoRa's spreading factors show this clearly: SF12 is around 14 dB more sensitive than SF7, roughly tripling range, at the cost of much longer airtime per message.

## Fade margin

The real path changes constantly as people move, doors open, vehicles pass and weather changes. A fade margin keeps the link working through those dips: at least 10 dB for fixed links, and 15–20 dB where the environment changes a lot.

## Power is capped, height isn't

Regulators limit radiated power: about 25 mW ERP (around 16 dBm EIRP) in the main EU868 LoRa sub-band and 100 mW EIRP at 2.4 GHz in the UK and EU. Within those limits, the cheapest gains come from:

- **Height:** getting antennas above roofs and obstacles. For long links, keep the Fresnel zone, the ellipse around the line of sight, mostly clear.
- **Better antennas** at the fixed end, such as a gateway.
- **Fewer walls:** moving the gateway or adding a repeater or mesh node.
- **Slower data rates** where the application allows.

## Then survey

Use the budget to pick an approach, then measure. A handheld test device or the RSSI and SNR reported by your gateway will tell you more than any model.
