---
title: "Storage IOPS, Throughput and RAID Write Penalty Explained"
slug: storage-iops-throughput-raid-penalty
excerpt: "IOPS and MB/s are two sides of the same number, linked by block size. Add RAID's write penalty and VM limits and you can size storage that actually performs. Here's how."
inShort: "Throughput in MB/s is IOPS times block size, so small random I/O needs IOPS and large sequential I/O needs throughput. RAID writes cost 2 back-end I/Os on RAID 1 and 10, 4 on RAID 5 and 6 on RAID 6, and in the cloud the VM’s own cap can be lower than the disk’s."
category: infrastructure
tags: [storage, performance]
seoTitle: "Storage IOPS and RAID Write Penalty | Techies Help"
metaDescription: "How storage performance works: IOPS vs throughput and block size, RAID 1, 5, 6 and 10 write penalties, disks needed, and sizing cloud disks with VM limits."
relatedApp: storage-iops-calculator
keyTakeaways:
  - "Throughput (MB/s) = IOPS × block size; small random I/O needs IOPS, large sequential I/O needs throughput."
  - "RAID write penalty: 2 for RAID 1/10, 4 for RAID 5, 6 for RAID 6."
  - "In the cloud, the VM or instance has its own IOPS and throughput cap that can be lower than the disk's."
faqs:
  - question: "How many IOPS does a hard drive do?"
    answer: "Roughly 75–100 for a 7,200 rpm drive, around 140 for 10k and 180 for 15k. SSDs deliver tens of thousands to hundreds of thousands."
  - question: "Why is RAID 5 slow for writes?"
    answer: "Each small write needs four disk operations: read old data, read old parity, write new data, write new parity."
  - question: "What about latency?"
    answer: "Latency matters as much as IOPS for databases. Premium cloud SSDs typically give low single-digit milliseconds; local NVMe is sub-millisecond."
---

# Storage IOPS, Throughput and RAID Write Penalty Explained

Storage performance problems usually come from sizing for capacity and hoping performance follows. A few conversions let you size for both.

> **Calculate it:** The free [Storage IOPS & Throughput Calculator](https://techieshelp.com/apps/storage-iops-calculator) converts IOPS and throughput, applies RAID write penalties, works out disk counts and compares Azure, AWS and Google disk options.

## IOPS vs throughput

They're linked by block (I/O) size:

**Throughput (MB/s) = IOPS × block size**

- 5,000 IOPS at 8 KB = about 40 MB/s (typical database random I/O)
- 500 IOPS at 1 MB = about 500 MB/s (backup or video, sequential)

A disk that does 5,000 IOPS may still be too slow for backups, and one that does 500 MB/s may struggle with a busy database. Know your workload's block size and read/write mix.

## Typical workload profiles

| Workload | Block size | Pattern |
|---|---|---|
| OLTP database | 8–16 KB | Random, read-heavy, latency-sensitive |
| Database logs | 4–64 KB | Sequential writes |
| File server | 32–64 KB | Mixed |
| VDI | 4–16 KB | Random, write-heavy at boot and login |
| Backup | 256 KB–1 MB | Sequential |

## RAID write penalty

Reads come straight off the disks. Writes cost extra operations:

| RAID | Write penalty |
|---|---|
| 0 | 1 |
| 1 / 10 | 2 |
| 5 | 4 |
| 6 | 6 |

**Back-end IOPS = read IOPS + (write IOPS × penalty)**

A workload needing 2,000 IOPS at 70% read and 30% write on RAID 5: 1,400 + (600 × 4) = **3,800 back-end IOPS**. On 10k drives at about 140 IOPS each, that's 28 drives, far more than capacity alone would suggest. On RAID 10 it's 1,400 + 1,200 = 2,600, or 19 drives. This is why write-heavy workloads sit on RAID 10 or SSD.

## Cloud disks

Cloud disks are sized differently:

- **Azure Premium SSD (v1):** performance comes with the disk size tier.
- **Azure Premium SSD v2 and AWS gp3:** IOPS and throughput are set separately from size, from a baseline of 3,000 IOPS and 125 MB/s.
- **Google Hyperdisk:** performance is provisioned independently too.

The catch is the **VM or instance limit**: each VM size has a maximum total disk IOPS and throughput. A disk provisioned for 20,000 IOPS on a VM capped at 6,400 delivers 6,400. Always check both.

## Measure before you buy

Use Performance Monitor (Windows: Disk Transfers/sec and Disk Bytes/sec), `iostat -x` on Linux, or your SAN's statistics over a busy week. Size for the 95th percentile, not the average.

**[Open the Storage IOPS & Throughput Calculator →](https://techieshelp.com/apps/storage-iops-calculator)**

Choosing a RAID level? See the [RAID Calculator](https://techieshelp.com/apps/raid-calculator). Moving cold data to cheaper storage? Try the [Storage Lifecycle Tiering Savings](https://techieshelp.com/apps/storage-lifecycle-savings) calculator.
