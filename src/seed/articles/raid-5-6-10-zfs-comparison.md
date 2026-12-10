---
title: "RAID 5 vs RAID 6 vs RAID 10 vs ZFS: Capacity, Fault Tolerance and Rebuild Risk With Big Drives"
slug: raid-5-6-10-zfs-comparison
excerpt: "With 20 TB drives, choosing a RAID level is no longer just about usable space. Rebuild times and unrecoverable read errors decide whether your array survives a failure. Here's how the common layouts compare, and why RAID 5 is now risky."
inShort: "RAID 5 on large hard drives is risky, because one unrecoverable read error during a long rebuild can lose the array. RAID 6, RAID 10 or ZFS RAID-Z2 are safer defaults, and RAID is never a backup: deletion, corruption and ransomware affect every copy at once."
category: infrastructure
tags: [storage]
seoTitle: "RAID 5 vs 6 vs 10 vs ZFS With Big Drives | Techies Help"
metaDescription: "Compare RAID 5, 6, 10 and ZFS RAID-Z for usable capacity, fault tolerance and rebuild risk, and why RAID 5 on large hard drives is now a real gamble."
relatedApp: raid-calculator
keyTakeaways:
  - "RAID 5 on large hard drives is risky: one unrecoverable read error during a rebuild can lose the array."
  - "RAID 6, RAID 10 or ZFS RAID-Z2 are safer defaults for large drives."
  - "RAID isn't a backup. Deletion, corruption and ransomware affect every copy at once."
faqs:
  - question: "Is RAID 5 still safe?"
    answer: "With large hard drives, it's risky: rebuilding means reading every other drive in full, and a single unrecoverable read error during that time can lose the array. RAID 6, RAID 10 or RAID-Z2 are safer choices."
  - question: "Why does my 12 TB drive show as 10.9 TB?"
    answer: "Drives are sold in decimal terabytes (10^12 bytes) but most operating systems show binary tebibytes (2^40 bytes). 12 TB is 10.9 TiB."
  - question: "Is RAID a backup?"
    answer: "No. RAID keeps you running when a drive fails, but deletion, corruption, ransomware or losing the whole server affect every copy at once."
---

# RAID 5 vs RAID 6 vs RAID 10 vs ZFS: Choosing With Big Drives

For years, RAID 5 was the default answer: good capacity, one drive of protection, decent performance. Buy five disks, lose one to parity, done.

Then drives got enormous. A 20 TB hard drive takes well over a day to rebuild, and during that time every other drive in the array has to be read from end to end without a single error. With big drives, the maths behind RAID 5 stopped working, but plenty of NAS boxes and servers are still set up that way.

> **Compare layouts with your drives:** The free [RAID Capacity & Fault Tolerance Estimator](https://techieshelp.com/apps/raid-calculator) shows usable space, failure tolerance, relative speed and rebuild risk for RAID 0, 1, 5, 6, 10, 50, 60 and ZFS RAID-Z.

## The common layouts

| Layout | Usable capacity (n drives) | Survives | Notes |
|---|---|---|---|
| RAID 0 | n | 0 failures | Striping only. Speed, no protection |
| RAID 1 | 1 drive (of 2) | 1 failure | Mirror. Simple and reliable |
| RAID 5 | n − 1 | 1 failure | Single parity |
| RAID 6 | n − 2 | 2 failures | Double parity |
| RAID 10 | n ÷ 2 | 1 per mirror pair | Striped mirrors. Fast rebuilds |
| RAID 50 / 60 | Groups of 5 / 6 striped | 1 / 2 per group | For large arrays |
| ZFS RAID-Z1 / Z2 / Z3 | n − 1 / 2 / 3 | 1 / 2 / 3 failures | Parity plus checksums |

## The rebuild problem

When a drive fails in a RAID 5 array, the controller rebuilds its contents onto a replacement by reading **every sector of every remaining drive**. Two things can go wrong.

**A second drive fails during the rebuild.** Drives in the same array are often the same age, from the same batch, and the rebuild is the heaviest workload they'll ever do. A rebuild that takes 24–48 hours is a long window.

**An unrecoverable read error (URE).** Hard drives have a rated error rate: typically **one unreadable sector per 10¹⁴ bits read** for desktop drives and **10¹⁵** for enterprise and NAS drives. 10¹⁴ bits is about 12.5 TB. Rebuilding a RAID 5 of five 16 TB drives means reading 64 TB from the survivors. At a 10¹⁴ rating, the spec sheet suggests you should *expect* to hit errors.

With single parity, there's no redundancy left during a rebuild, so a URE means lost data, and with some controllers, a failed array.

Real-world error rates are usually better than the worst-case specs, but the trend is clear: **as drives get bigger, single-parity RAID gets riskier.**

## Safer choices

- **RAID 6 / RAID-Z2:** two drives of parity. A URE or a second failure during rebuild is survivable. The usual default for large-capacity arrays.
- **RAID 10:** mirrors rebuild by copying one drive, not reading the whole array, so rebuilds are faster and less risky. Best for performance and databases, at the cost of half your raw capacity.
- **RAID-Z3:** triple parity for very large arrays or very large drives.

## Performance in one paragraph

**Reads** scale well on all striped layouts. **Writes** are where they differ: RAID 5 and 6 must read and recalculate parity for small random writes (the "write penalty": roughly 4 I/Os per write for RAID 5 and 6 for RAID 6), while RAID 10 only writes to two drives. For databases and VMs with heavy random writes, RAID 10 is noticeably faster. For large sequential files, such as backups, media and archives, parity RAID is fine.

## Why ZFS is different

ZFS combines the RAID layer with the filesystem. Two features matter here:

- **Checksums on every block.** ZFS can tell when data is silently corrupted and repair it from parity or a mirror, which hardware RAID can't.
- **Rebuilds (resilvers) only copy used data**, not the whole drive, so a half-empty pool resilvers much faster.

Regular **scrubs** read and verify everything, finding bad sectors before a rebuild depends on them.

## TB vs TiB

Your 12 TB drive shows up as 10.9 TB in the operating system because drives are sold in **decimal** terabytes (10¹² bytes) and most operating systems display **binary** tebibytes (2⁴⁰ bytes), while still labelling them "TB". Plan capacity in the units your OS will show.

## RAID is not a backup

RAID protects you from **drive failure**. It does nothing about:

- accidental deletion or overwrites,
- file corruption from software bugs,
- ransomware, which encrypts every copy at once,
- a failed controller, fire, flood or theft.

You still need backups, ideally following the 3-2-1 rule, with at least one copy offline or immutable.

## How the RAID Capacity & Fault Tolerance Estimator helps

The [RAID Capacity & Fault Tolerance Estimator](https://techieshelp.com/apps/raid-calculator) puts the trade-offs side by side:

- **Every common layout:** RAID 0, 1, 5, 6, 10, 50 and 60, and ZFS RAID-Z1/2/3 and 3-way mirrors.
- **TB and TiB:** usable capacity as sold and as your operating system will show it.
- **Rebuild risk:** the chance of an unrecoverable read error while rebuilding, from your drives' rated error rate.
- **Speed and tolerance:** how many failures each layout survives, and rough read and write multiples.

## Choose for the rebuild, not the day you install it

Every array looks fine on day one. Choose the layout you'd trust during a 30-hour rebuild with a failed drive.

**[Open the RAID Capacity & Fault Tolerance Estimator →](https://techieshelp.com/apps/raid-calculator)**

Then size the backups that protect it with the [Backup Retention & Bandwidth Calculator](https://techieshelp.com/apps/backup-retention-calculator), and make sure it stays powered through an outage with the [UPS Runtime & Power Load Estimator](https://techieshelp.com/apps/ups-runtime-estimator).
