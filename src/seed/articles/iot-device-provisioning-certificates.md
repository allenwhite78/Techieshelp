---
title: "Provisioning IoT Devices: Certificates, Keys and Policies"
slug: iot-device-provisioning-certificates
excerpt: "Every connected device needs an identity the cloud can trust and permissions limited to what it does. Here's how X.509 certificates and symmetric keys work for Azure IoT Hub and AWS IoT Core, how to scale beyond a handful of devices, and the mistakes that let one compromised device affect the rest."
inShort: "Give every IoT device its own identity and never share one key or certificate across a fleet. X.509 certificates with keys in a secure element are the strongest option for production, and each device’s permissions should be scoped to its own topics and state."
category: iot
tags: [certificates, azure, aws]
seoTitle: "IoT Device Provisioning: Certificates & Keys | Techies Help"
metaDescription: "How to give IoT devices secure identities: X.509 certificates vs symmetric keys, CAs, SAS tokens, automatic provisioning and least privilege."
relatedApp: iot-provisioning-helper
keyTakeaways:
  - "Give every device its own identity; never share one key or certificate across a fleet."
  - "X.509 certificates with keys in a secure element are the strongest option for production."
  - "Scope permissions to the device's own topics and state."
faqs:
  - question: "How long should device certificates last?"
    answer: "Long enough to avoid constant renewal, short enough to limit exposure; one to three years is common. Plan over-the-air renewal before the first ones expire."
  - question: "What is a secure element?"
    answer: "A small tamper-resistant chip that generates and stores the device's private key and signs with it, so the key can't be read out even with physical access."
  - question: "What's the difference between DPS and IoT Hub?"
    answer: "The Device Provisioning Service registers devices automatically when they first connect and assigns them to the right IoT hub, so you don't have to pre-register each one."
---

# Provisioning IoT Devices: Certificates, Keys and Policies

When a device connects to Azure IoT Hub or AWS IoT Core, the platform needs to know which device it is and what it may do. Getting identity and permissions right at the start is far easier than fixing them across a deployed fleet.

> **Generate the commands:** The free [IoT Device Provisioning Helper](https://techieshelp.com/apps/iot-provisioning-helper) writes OpenSSL and CLI commands for both platforms, and makes SAS tokens and DPS keys in your browser.

## Two ways to prove identity

**Symmetric keys.** The device and the platform share a secret. On Azure, the device signs a short-lived SAS token with it and uses that as its MQTT password. Simple, but every device stores a secret that, if extracted, lets an attacker impersonate it.

**X.509 certificates.** The device holds a private key and a certificate signed by a CA the platform trusts. The private key never leaves the device, ideally generated inside a secure element. This is the recommended approach for production.

## Using your own CA

With a CA, you register one CA certificate with the platform, then sign a certificate for each device:

1. Create a root CA and keep its key offline.
2. Generate a key on each device (or in the factory) and a certificate signing request with the device ID as the common name.
3. Sign it with the CA.
4. Register the CA once; devices are trusted when their certificate chains to it.

EC P-256 keys are smaller and faster than RSA on microcontrollers.

## Scaling: automatic provisioning

Registering thousands of devices by hand doesn't scale. Azure's Device Provisioning Service and AWS IoT fleet provisioning let devices register themselves on first connection using a CA-signed certificate or a group key. With a symmetric-key group enrollment in DPS, each device's key is derived from the group key and its own registration ID, so no two devices share a key.

## Least privilege

A device should only publish its own telemetry, receive its own commands and read its own state. On AWS IoT, policy variables such as `${iot:Connection.Thing.ThingName}` scope permissions per device with one shared policy. Azure IoT Hub fixes each device to its own topics automatically.

Without this, one compromised device can publish fake data for others, or send commands to the whole fleet.

## Plan for the long term

- **Renewal:** certificates expire. Build over-the-air renewal into the firmware from day one.
- **Revocation:** know how you'll disable a single lost or compromised device.
- **Manufacturing:** decide who generates keys and how they get into devices without being exposed.
- **Inventory:** keep a record of device IDs, certificate serials and expiry dates.
