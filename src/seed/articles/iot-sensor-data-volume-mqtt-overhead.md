---
title: "How Much Data Does an IoT Sensor Really Use?"
slug: iot-sensor-data-volume-mqtt-overhead
excerpt: "A temperature reading is a few bytes, but sending it securely over MQTT can take hundreds. Here's where the overhead comes from, why it matters for cellular plans and cloud bills, and how batching and compact payloads cut it."
inShort: "For small IoT messages, headers, encryption and acknowledgements usually outweigh the sensor data, and each reconnect adds a TLS handshake of several kilobytes. Batching readings and using a compact payload format are the biggest savings."
category: iot
tags: [mqtt, storage]
seoTitle: "IoT Sensor Data Usage and MQTT Overhead | Techies Help"
metaDescription: "Why a small sensor reading costs hundreds of bytes over MQTT with TLS, what keep-alives and reconnects add, and how batching and CBOR cut data."
relatedApp: iot-data-volume
keyTakeaways:
  - "For small messages, headers, encryption and acknowledgements usually outweigh the sensor data."
  - "Reconnecting devices pay for a TLS handshake each time, often several kilobytes."
  - "Batching readings and using a compact payload format are the biggest savings."
faqs:
  - question: "Is MQTT more efficient than HTTP for IoT?"
    answer: "Yes, for frequent small messages. MQTT keeps one connection open with a two-byte fixed header, while each HTTP request carries hundreds of bytes of headers."
  - question: "How do Azure IoT Hub and AWS IoT Core count messages?"
    answer: "Both meter messages in size blocks: Azure IoT Hub paid tiers count 4 KB blocks and AWS IoT Core bills in 5 KB increments. Batching small readings into one message below those sizes reduces the count."
  - question: "What is CBOR?"
    answer: "Concise Binary Object Representation, a binary format with the same data model as JSON. It is typically less than half the size of the equivalent JSON and is widely supported on microcontrollers."
---

# How Much Data Does an IoT Sensor Really Use?

A sensor that reports temperature and humidity every minute sends perhaps a dozen bytes of real data. Over MQTT with TLS, the same reading can cost three or four hundred bytes once everything around it is counted. That difference decides which cellular plan you need and what the cloud bill looks like.

> **Size your fleet:** The free [Sensor Data Volume Calculator](https://techieshelp.com/apps/iot-data-volume) breaks down every byte per message, compares protocols and batching, and sizes time-series storage.

## Where the bytes go

For one MQTT message over TLS on IPv4:

| Layer | Bytes (approx.) |
| --- | --- |
| Payload (JSON, 4 values) | 82 |
| MQTT header and topic | 38–40 |
| TLS 1.3 record | 22 |
| TCP/IP headers | 52 |
| TCP ACK from the broker | 52 |
| With QoS 1: PUBACK and its ACKs | about 180 more |

The payload is only a fraction. QoS 1 adds a PUBACK packet, which has its own TCP/IP and TLS overhead and is acknowledged in turn.

## Keep-alives and reconnects

MQTT clients send a ping when the connection has been idle for the keep-alive period. A device reporting every minute with a five-minute keep-alive never pings; one reporting hourly pings eleven times between messages.

Reconnects are more expensive. A full TLS handshake with a typical server certificate chain is around 5 KB, more with client certificates. Battery devices that sleep and reconnect every time they wake can spend most of their data on handshakes. TLS session resumption and keeping connections open help a lot.

## Choosing the format

| Format | Four values plus timestamp |
| --- | --- |
| JSON | about 80 bytes |
| CBOR or MessagePack | about 35 bytes |
| Packed binary | about 12 bytes |

JSON is easy to debug and fine for mains-powered devices on Wi-Fi. On cellular or LoRaWAN, CBOR or a packed binary layout pays for itself quickly. LoRaWAN in EU868 allows only 51 bytes at its slowest data rates, so JSON is rarely an option there.

## Batching

Sending ten readings in one message spreads the fixed overhead across all ten. Data use per reading drops sharply, at the cost of latency: the newest reading waits until the batch is full. For telemetry that feeds daily reports, batching every five or ten minutes is usually fine. Alarms can still be sent at once.

## Storage

Sensor data compresses very well in time-series databases, often to a few bytes per value, because readings change slowly and arrive at regular intervals. A sensible retention plan keeps:

- raw readings for weeks
- one-minute roll-ups (min, max, mean, count) for a year
- hourly roll-ups for several years

That is usually far smaller than keeping everything raw, and dashboards query roll-ups faster anyway.

## Check on a real SIM

These figures are estimates. TCP options, delayed ACKs, certificate sizes and operator rounding all change the real numbers. Before committing to a data plan, run a device on a real SIM for a few days and read the usage from the operator portal.
