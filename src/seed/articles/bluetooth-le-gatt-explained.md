---
title: "Bluetooth LE GATT Explained: Services, Characteristics and Notifications"
slug: bluetooth-le-gatt-explained
excerpt: "Every Bluetooth LE sensor, tracker and wearable exposes its data the same way: services containing characteristics you can read, write or subscribe to. Here's how GATT works and how to explore a device from your browser."
inShort: "A Bluetooth LE device exposes services, and each service contains characteristics with a UUID, properties and a value you can read, write or subscribe to. Standard services use 16-bit assigned numbers such as 0x180F for Battery, and notifications push new values so sensors can stream data without being polled."
category: iot
tags: [troubleshooting]
seoTitle: "Bluetooth LE GATT Explained | Techies Help"
metaDescription: "How Bluetooth LE GATT works: services, characteristics, UUIDs, properties, notifications and data formats, and exploring devices with Web Bluetooth."
relatedApp: ble-explorer
keyTakeaways:
  - "A BLE device exposes services; each service contains characteristics with a UUID, properties and a value."
  - "Standard services use 16-bit assigned numbers such as 0x180F (Battery); custom ones use 128-bit UUIDs."
  - "Notifications push new values to you, which is how sensors stream data without being polled."
faqs:
  - question: "What is the difference between notify and indicate?"
    answer: "Both push values from the device. Indications are acknowledged by the receiver, so they're reliable but slower; notifications aren't acknowledged."
  - question: "Why are values little-endian?"
    answer: "The Bluetooth specification uses little-endian byte order for multi-byte numbers, so 0x5C 0x08 is 0x085C, which is 2140, or 21.40 °C for the Temperature characteristic."
  - question: "Is BLE the same as classic Bluetooth?"
    answer: "No. Bluetooth Low Energy is a separate protocol designed for small, low-power devices. Audio headsets and keyboards often use classic Bluetooth or the HID profile, which browsers don't expose."
---

# Bluetooth LE GATT Explained: Services, Characteristics and Notifications

Bluetooth Low Energy (BLE) powers sensors, fitness trackers, smart locks and countless maker projects. Once connected, they all present their data the same way, through the Generic Attribute Profile, or GATT.

> **Explore a device:** The free [Web Bluetooth BLE Explorer](https://techieshelp.com/apps/ble-explorer) connects from Chrome or Edge, lists services and characteristics with their names, decodes common values, and lets you read, write and subscribe.

## Services and characteristics

A BLE device acting as a GATT server exposes **services**, each a group of related **characteristics**:

- **Battery service (0x180F)** contains **Battery Level (0x2A19)**, a single byte from 0 to 100.
- **Environmental Sensing (0x181A)** contains **Temperature (0x2A6E)** and **Humidity (0x2A6F)**.
- **Device Information (0x180A)** contains manufacturer, model, serial number and firmware revision strings.

Standard services and characteristics use 16-bit numbers assigned by the Bluetooth SIG. Custom ones use full 128-bit UUIDs, such as the Nordic UART Service, `6e400001-b5a3-f393-e0a9-e50e24dcca9e`, which many boards use as a wireless serial port.

## Properties

Each characteristic says what you can do with it:

- **Read:** fetch the current value.
- **Write:** send a value and get an acknowledgement.
- **Write without response:** send faster, with no acknowledgement.
- **Notify / indicate:** the device pushes new values when they change.

## Reading values

Values are raw bytes. Standard characteristics define their format: Temperature is a signed 16-bit number in hundredths of a degree, little-endian, so the bytes `5C 08` mean 21.40 °C. Heart Rate Measurement starts with a flags byte that says whether the rate is 8 or 16 bits and what follows. Custom characteristics are whatever the firmware author decided, so check their documentation.

## Exploring from the browser

The Web Bluetooth API lets a page connect to a BLE device after you choose it in a browser prompt. It works in Chrome, Edge and Opera on Windows, macOS, ChromeOS and Android, but not in Firefox, Safari or on iPhone.

Two things trip people up:

1. **Services must be listed up front.** For privacy, a page can only access services it names before connecting. If a custom service doesn't appear, add its UUID and reconnect.
2. **Some services are blocked.** Browsers block HID (keyboards and mice) and a few others for security.

## Troubleshooting

If a device doesn't appear, make sure it's advertising and not already connected to a phone app; many devices accept only one connection. If reads fail, the characteristic may need pairing. If the connection drops, the device may have gone to sleep to save battery.
