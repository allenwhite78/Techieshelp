---
title: "How Long Will It Take to Copy? Bandwidth, Bits vs Bytes and Realistic Transfer Times"
slug: data-transfer-time-bandwidth-calculation
excerpt: "A 10 TB migration over a 1 Gbit/s link sounds like a day's work. In practice it's nearer two. Here's how to calculate realistic transfer times, why copies run slower than the link speed, and when shipping a disk beats the network."
inShort: "Divide a link speed in bits by 8 to get bytes, so 1 Gbit/s is at most 125 MB/s, and plan on using only 70 to 80% of it in practice. That makes 10 TB over 1 Gbit/s nearer two days than one, and a one-off migration that would take more than about a week is often faster on an offline transfer device."
category: networking
tags: [networking, backup]
seoTitle: "How Long Will a Data Transfer Take? | Techies Help"
metaDescription: "Calculate realistic transfer times: bits vs bytes, GB vs GiB, protocol overhead and latency, with worked examples and when to ship a disk instead."
relatedApp: bandwidth-calculator
keyTakeaways:
  - "Link speeds are in bits; file sizes are in bytes. Divide by 8: 1 Gbit/s is at most 125 MB/s."
  - "Plan on using 70–80% of a link in practice, less on busy or long-distance links."
  - "If a one-off migration would take more than about a week over the network, an offline transfer device is often faster."
faqs:
  - question: "Why is my copy slower than the link speed?"
    answer: "Links are sold in bits per second (1 Gbit/s is 125 MB/s), protocols add 5–10% overhead, other traffic shares the link, and over long distances TCP throughput is limited by latency and window size. Disk speed and file counts matter too."
  - question: "What is the difference between GB and GiB?"
    answer: "A GB is 1,000,000,000 bytes and a GiB is 1,073,741,824 bytes. Disk makers and cloud bills use GB and TB; Windows shows GiB and TiB but labels them GB and TB."
  - question: "When should I ship data instead?"
    answer: "For one-off migrations that would take more than about a week over the network, an offline device such as Azure Data Box or AWS Snowball is often faster and cheaper."
---

# How Long Will It Take to Copy? Realistic Transfer Times

"We've got a gigabit link, so moving the 10 TB file server over the weekend is fine." It's a sentence that has ruined many weekends.

Transfer time estimates go wrong for the same few reasons every time: bits confused with bytes, decimal confused with binary, and the assumption that a link delivers its full rated speed for days on end. Get the arithmetic right and you can plan migrations, backups and replication with confidence.

> **Calculate it properly:** The free [Bandwidth & Transfer Time Calculator](https://techieshelp.com/apps/bandwidth-calculator) works out transfer time, the link speed you need or how much fits in a window, allowing for overhead and realistic link usage.

## Mistake 1: bits vs bytes

Network links are sold in **bits** per second. File sizes are measured in **bytes**. There are 8 bits in a byte.

| Link | Maximum throughput |
|---|---|
| 100 Mbit/s | 12.5 MB/s |
| 1 Gbit/s | 125 MB/s |
| 10 Gbit/s | 1.25 GB/s |

So a "gigabit" link moves at most 125 megabytes a second, before anything else slows it down.

## Mistake 2: GB vs GiB

Storage vendors and cloud bills use decimal units: **1 GB = 1,000,000,000 bytes**. Windows (and some other tools) uses binary units, **1 GiB = 1,073,741,824 bytes**, but labels them "GB".

That's why a 12 TB drive shows up as about 10.9 TB in Windows, and why "10 TB" in File Explorer is actually about 11 TB of data to move. At large sizes, the difference is 7–10%.

## Mistake 3: assuming 100% of the link

Real transfers never reach the rated speed:

- **Protocol overhead.** Ethernet, IP, TCP and the application protocol (SMB, HTTPS, rsync) take 5–10% of the link.
- **Shared links.** Users, backups and replication are using the same link. Taking all of it during working hours won't be popular.
- **Latency.** Over long distances, a single TCP stream's throughput is limited by the round-trip time and the TCP window. A single stream between London and Sydney may manage a fraction of a 1 Gbit/s link. Multiple parallel streams help.
- **The endpoints.** Disks, CPU, antivirus scanning and especially **millions of small files** can be the real bottleneck. Copying a million 10 KB files is far slower than one 10 GB file.

A sensible planning assumption is **70–80% of the link** on a quiet local link, and less on busy or long-distance ones.

## Worked example

10 TB (decimal) over a 1 Gbit/s link, using 75% of it after overhead:

```text
10 TB = 10,000,000 MB = 80,000,000 Mbit
Effective speed = 1,000 Mbit/s × 0.75 = 750 Mbit/s
Time = 80,000,000 ÷ 750 = 106,667 seconds ≈ 29.6 hours
```

Almost 30 hours, assuming nothing goes wrong. That isn't a weekend job once you add verification, a final delta sync and a rollback window.

## Working it the other way round

The same arithmetic answers other planning questions:

- **What link do I need?** To copy 2 TB of nightly backups in a 6-hour window at 75% efficiency, you need about 990 Mbit/s. A 1 Gbit/s link will barely make it.
- **How much fits in my window?** A 500 Mbit/s link at 75% for an 8-hour window moves about 1.35 TB.

## When to ship a disk instead

There's an old line that you should "never underestimate the bandwidth of a van full of hard drives". It's still true. For large one-off migrations, cloud providers offer offline transfer devices such as **Azure Data Box** and **AWS Snowball**: they ship you a rugged storage appliance, you copy the data locally at full speed, and post it back.

As a rough rule, if a one-off transfer would take **more than about a week** over the network, an offline device is often faster, and it doesn't saturate your link. For ongoing replication, you need the bandwidth anyway.

## Practical tips for big copies

- **Seed, then sync.** Copy the bulk ahead of time, then run incremental syncs, so cutover only moves the last changes.
- **Use multiple streams.** Robocopy's `/MT` option or parallel rsync jobs make better use of high-latency links.
- **Throttle during the day** to keep users happy, and run flat out overnight.
- **Verify.** Compare file counts and checksums before you decommission the source.

## How the Bandwidth & Transfer Time Calculator helps

The [Bandwidth & Transfer Time Calculator](https://techieshelp.com/apps/bandwidth-calculator) does all of this for you:

- **Any two give the third:** transfer time, the link speed you need, or how much data fits in a window.
- **Realistic numbers:** allows for protocol overhead and how much of the link you can actually use.
- **Bits, bytes, GB and GiB:** link speeds in Mbit/s or Gbit/s, sizes in decimal or binary units, so the maths matches your bill and your file explorer.
- **Compare links:** the same transfer on 100 Mbit/s to 100 Gbit/s, and when shipping disks would be faster.

## Plan with real numbers

A transfer estimate takes 30 seconds to calculate properly. Getting it wrong can cost you a weekend, a cutover or a project deadline.

**[Open the Bandwidth & Transfer Time Calculator →](https://techieshelp.com/apps/bandwidth-calculator)**

Ready to copy? Build the command with the [Robocopy & Rsync Command Builder](https://techieshelp.com/apps/robocopy-rsync-builder), and check the results with the [Hash, Checksum & Encoding Suite](https://techieshelp.com/apps/hash-encoding-suite). Sizing backup windows? Use the [Backup Retention & Bandwidth Calculator](https://techieshelp.com/apps/backup-retention-calculator).
