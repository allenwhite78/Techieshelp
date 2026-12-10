---
title: "KB vs KiB: Why Your 1 TB Drive Shows 931 GB"
slug: kb-vs-kib-data-sizes-explained
excerpt: "Disk makers count in powers of 1,000, Windows counts in powers of 1,024 and network speeds are in bits. Here's how decimal and binary units, bits and bytes, and number bases fit together."
inShort: "kB, MB, GB and TB are powers of 1,000, while KiB, MiB, GiB and TiB are powers of 1,024. Windows shows binary sizes with decimal labels, which is why a 1 TB disk appears as 931 GB, and a lower-case b means bits, so 100 Mbps is 12.5 MB/s at best."
category: dev-utilities
tags: [storage, networking]
seoTitle: "KB vs KiB: Data Sizes Explained | Techies Help"
metaDescription: "Why a 1 TB drive shows 931 GB: decimal vs binary units (GB vs GiB), bits vs bytes for network speeds, and converting between hex, binary and decimal."
relatedApp: data-size-converter
keyTakeaways:
  - "kB, MB, GB, TB are powers of 1,000; KiB, MiB, GiB, TiB are powers of 1,024."
  - "Windows shows binary sizes with decimal labels, which is why a 1 TB disk appears as 931 GB."
  - "A lower-case b means bits: 100 Mbps is 12.5 MB/s at best."
faqs:
  - question: "Which units do cloud providers bill in?"
    answer: "It varies. Azure and AWS bill many storage and transfer services in GiB or TiB but often label them GB; check the provider's pricing notes for the service you're using."
  - question: "Is a kilobyte 1,000 or 1,024 bytes?"
    answer: "Under the SI and IEC standards a kilobyte (kB) is 1,000 bytes and a kibibyte (KiB) is 1,024. Older software still uses KB for 1,024."
  - question: "Why does my download run at a fraction of my broadband speed?"
    answer: "Broadband is sold in megabits per second; downloads show megabytes per second. Divide by eight, then allow for protocol overhead."
---

# KB vs KiB: Why Your 1 TB Drive Shows 931 GB

Buy a 1 TB drive, plug it into Windows, and it shows 931 GB. Nothing is missing. The drive maker and Windows are using different units with similar names.

> **Convert instantly:** The free [Data Size & Number Base Converter](https://techieshelp.com/apps/data-size-converter) shows decimal and binary units side by side, converts bits and bytes, and handles hex, binary, octal and IPv4 integers.

## Decimal vs binary units

| Decimal (SI) | Bytes | Binary (IEC) | Bytes |
|---|---|---|---|
| 1 kB | 1,000 | 1 KiB | 1,024 |
| 1 MB | 1,000² | 1 MiB | 1,024² |
| 1 GB | 1,000³ | 1 GiB | 1,024³ |
| 1 TB | 1,000⁴ | 1 TiB | 1,024⁴ |

Each step up, the gap widens: a GiB is about 7.4% bigger than a GB, a TiB about 10% bigger than a TB.

## The "missing" space

The drive maker sells 1 TB = 1,000,000,000,000 bytes. Windows divides by 1,024⁴ and labels the answer "GB": 1,000,000,000,000 ÷ 1,073,741,824 ≈ **931**. macOS has used decimal units since 2009, so the same drive shows 1 TB there.

The same thing affects RAM (always binary), virtual disk sizes (often binary), and cloud quotas (check the documentation).

## Bits vs bytes

- **b** = bit, **B** = byte, and a byte is 8 bits.
- Network speeds are in bits: 100 Mbps, 1 Gbps, 10 Gbps.
- File sizes and transfer rates in apps are usually in bytes: MB/s.

So a 1 Gbps link moves at most 125 MB/s, and in practice around 110–118 MB/s after TCP/IP overhead. A 50 GB backup over 1 Gbps takes at least seven minutes, not 50 seconds.

## Number bases

Engineers meet the same number in several forms:

- **Hex** for memory addresses, MAC addresses, colour codes and error codes: `0x80070005`.
- **Binary** for subnet masks and permission bits: `11111111.11111111.11111111.00000000`.
- **Octal** for Unix permissions: `chmod 750`.

An IPv4 address is a 32-bit number. `192.0.2.10` is 3,221,225,994 in decimal, which is how some databases and logs store it. Some systems store it as a signed 32-bit value, which makes it negative above 127.255.255.255.

## Quick rules of thumb

- GB to GiB: multiply by about 0.93.
- TB to TiB: multiply by about 0.91.
- Mbps to MB/s: divide by 8.
- Hex digit = 4 bits; two hex digits = 1 byte.

**[Open the Data Size & Number Base Converter →](https://techieshelp.com/apps/data-size-converter)**

Planning storage performance? Try the [Storage IOPS & Throughput Calculator](https://techieshelp.com/apps/storage-iops-calculator). Working out transfer time over a WAN? Use the [Latency & TCP Throughput Calculator](https://techieshelp.com/apps/latency-throughput-calculator).
