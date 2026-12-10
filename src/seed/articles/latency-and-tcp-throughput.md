---
title: "Why Your Fast WAN Link Copies Files Slowly: Latency and TCP"
slug: latency-and-tcp-throughput
excerpt: "A 1 Gbps link between London and New York can still copy a file at a few megabits per second. The culprits are round-trip time, the TCP window and packet loss. Here's the maths, and what to do about it."
inShort: "A single TCP stream can’t go faster than its window size divided by the round-trip time, so long links copy slowly even when the bandwidth is high. The bandwidth-delay product gives the window needed to fill the link, and because even small packet loss caps throughput, parallel streams are the practical workaround."
category: networking
tags: [performance, troubleshooting]
seoTitle: "Latency and TCP Throughput Explained | Techies Help"
metaDescription: "Why high latency slows single TCP streams: round-trip time, the bandwidth-delay product, TCP window limits, packet loss (Mathis), and parallel streams."
relatedApp: latency-throughput-calculator
keyTakeaways:
  - "A single TCP stream can't go faster than its window size divided by the round-trip time."
  - "The bandwidth-delay product tells you the window needed to fill the link: bandwidth × RTT."
  - "Even small packet loss caps throughput on long links; parallel streams are the practical workaround."
faqs:
  - question: "How much latency does distance add?"
    answer: "Light in fibre travels at about two-thirds of its speed in a vacuum, so roughly 1 ms of round-trip time per 100 km of cable path. Real routes are longer than the straight line."
  - question: "Does a bigger link help?"
    answer: "Only if something else isn't the limit. If one stream is window- or loss-limited, a 10 Gbps link copies a single file no faster than a 1 Gbps one."
  - question: "Which tools use parallel streams?"
    answer: "robocopy /MT, AzCopy, the AWS CLI's S3 transfers, rclone and iperf3 -P all use several connections at once."
---

# Why Your Fast WAN Link Copies Files Slowly: Latency and TCP

A team buys a 1 Gbps link to the data centre on another continent, starts a migration, and sees 20 Mbit/s. The link isn't broken. A single TCP connection is limited by how long data takes to go there and back.

> **Work it out:** The free [Latency & TCP Throughput Calculator](https://techieshelp.com/apps/latency-throughput-calculator) estimates RTT from distance, shows what limits one TCP stream, and works out transfer times and how many streams you need.

## Round-trip time comes from distance

Light in fibre covers about 200,000 km a second, which works out to roughly **1 ms of round-trip time per 100 km** of cable. Cables don't follow straight lines, and routers add a little, so typical RTTs are:

- within a city or cloud region: 1–2 ms
- London to Frankfurt: around 15 ms
- London to New York: around 70–80 ms
- London to Singapore: around 160–180 ms

You can't buy your way below physics.

## Limit 1: the TCP window

TCP only sends a window's worth of data before waiting for acknowledgement. So one stream's maximum is:

**throughput ≤ window ÷ RTT**

With an old 64 KB window and a 75 ms RTT: 65,536 bytes × 8 ÷ 0.075 s ≈ **7 Mbit/s**, whatever the link speed.

Modern operating systems use window scaling and auto-tuning, so windows grow to several megabytes. But firewalls, proxies, old devices or application buffers can still cap them.

## The bandwidth-delay product

To fill a link, the window must hold all the data in flight:

**BDP = bandwidth × RTT**

1 Gbps × 75 ms = 75 Mbit ≈ **9.4 MB** of window. Anything smaller and one stream can't use the full link.

## Limit 2: packet loss

TCP slows down when packets are lost. The Mathis formula estimates the ceiling:

**throughput ≈ (MSS ÷ RTT) × (1.22 ÷ √loss)**

With a 1,460-byte MSS, 75 ms RTT and 0.1% loss: (1,460 × 8 ÷ 0.075) × (1.22 ÷ 0.0316) ≈ **6 Mbit/s**. Loss that's harmless on a LAN is crippling across an ocean. Modern congestion control such as BBR copes better, but loss still hurts.

## What to do about it

- **Use parallel streams.** Ten streams at 50 Mbit/s each fill 500 Mbit/s. Use robocopy `/MT`, AzCopy, rclone or your backup tool's concurrency settings.
- **Check window scaling** isn't being stripped by a firewall or proxy.
- **Fix loss** before buying bandwidth: check for errors on interfaces and congested links.
- **Move the data closer:** seed a migration with a physical transfer device (Azure Data Box, AWS Snowball) and sync the changes over the network.

## Test it

`iperf3 -c server -t 30` measures one stream; `iperf3 -c server -P 8` measures eight. If eight streams are much faster than one, latency or loss is your limit, not bandwidth.

**[Open the Latency & TCP Throughput Calculator →](https://techieshelp.com/apps/latency-throughput-calculator)**

Estimating how long a copy takes at full speed? Use the [Bandwidth & Transfer Time Calculator](https://techieshelp.com/apps/bandwidth-calculator). Capturing traffic to look for retransmissions? Build a filter with the [Packet Capture Filter Builder](https://techieshelp.com/apps/packet-capture-filter-builder).
