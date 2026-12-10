---
title: "How Much Backup Storage Do You Need? GFS Retention, Change Rates and the 3-2-1 Rule"
slug: backup-storage-retention-gfs-3-2-1
excerpt: "Backup storage estimates are usually guesses, and they're usually wrong. Here's how retention schemes, daily change rates, deduplication and off-site copies add up, and how to check your backups will finish in the window."
inShort: "Backup storage depends on data size, daily change rate, retention scheme and data reduction such as dedupe or block cloning. GFS retention keeps daily, weekly, monthly and yearly restore points without storing every day for years, and the 3-2-1-1-0 rule adds an immutable or offline copy and tested restores."
category: infrastructure
tags: [backup, storage, cost]
seoTitle: "Backup Storage: GFS Retention and 3-2-1 | Techies Help"
metaDescription: "Estimate backup storage from data size, change rate, GFS retention and dedupe, check your backups finish in the window, and apply the 3-2-1-1-0 rule."
relatedApp: backup-retention-calculator
keyTakeaways:
  - "Backup storage depends on four things: data size, daily change rate, retention scheme and data reduction."
  - "GFS retention keeps daily, weekly, monthly and yearly restore points without storing every day for years."
  - "Follow 3-2-1-1-0: three copies, two media, one off-site, one immutable or offline, zero errors in restore tests."
faqs:
  - question: "What is GFS retention?"
    answer: "Grandfather-father-son: keep recent daily backups, plus weekly, monthly and yearly ones for longer. It gives many restore points without keeping every day for years."
  - question: "What is the 3-2-1 backup rule?"
    answer: "Keep three copies of your data, on two different types of media, with one copy off-site. Many now add a 1 for an immutable or offline copy and a 0 for zero errors in restore tests."
  - question: "What daily change rate should I use?"
    answer: "Measure it from your backup software if you can. As a guide, file servers change 1–3% a day, general VMs 2–5%, and busy databases or mail servers more."
---

# How Much Backup Storage Do You Need?

"How much storage do we need for backups?" is a question that's usually answered with "about three times the data, probably", followed by an urgent purchase order eight months later when the repository fills up.

Backup storage isn't hard to estimate, but it depends on four numbers that are often guessed: how much data you have, how much changes each day, how long you keep it, and how well it compresses and deduplicates. Get those right and you can size the repository, the off-site copy and the network link with confidence.

> **Size it properly:** The free [Backup Retention & Bandwidth Calculator](https://techieshelp.com/apps/backup-retention-calculator) estimates storage for your retention policy, including off-site copies and a year of growth, and shows how long the first full and each daily incremental will take over your link.

## The four inputs

### 1. Protected data size

The amount of data you're backing up: the *used* space on VMs, file shares, databases and SaaS data, not the provisioned disk size.

### 2. Daily change rate

The percentage of data that changes each day, which sets the size of each incremental backup. Measure it from your backup software's job reports if you can. As a rough guide:

| Workload | Typical daily change |
|---|---|
| File servers | 1–3% |
| General-purpose VMs | 2–5% |
| Busy databases, mail servers | 5–10% or more |

### 3. Retention

How many restore points you keep, and for how long. This usually has the biggest effect on storage.

### 4. Data reduction

Compression and deduplication typically reduce backup data by **1.5:1 to 3:1** for general workloads, more for VDI and similar data, and much less for data that's already compressed or encrypted, such as media, archives and encrypted databases.

## GFS retention

Keeping a daily backup for seven years would be enormous. **Grandfather-father-son (GFS)** retention keeps many restore points for recent history and fewer for older history:

- **Daily** (son): the last 14–30 days
- **Weekly** (father): the last 4–12 weeks
- **Monthly** (grandfather): the last 12 months
- **Yearly:** 7 years, if compliance requires it

You get fine-grained restores for recent mistakes and long-term points for audits, without storing every day forever.

## Full copies vs block cloning

How your backup system stores weekly, monthly and yearly fulls makes a huge difference:

- **Separate full copies.** Each retained full is a complete copy of the data. Long GFS retention becomes very expensive.
- **Synthetic fulls with block cloning or dedupe.** Filesystems such as **ReFS** and **XFS** (with reflink), dedupe appliances and most cloud backup targets create "new" fulls by referencing existing blocks. A retained full then costs roughly the size of the changes since the last one, not the whole dataset.

The same retention policy can need several times more storage on a plain NTFS or ext4 repository than on ReFS or XFS with block cloning.

## A worked example

10 TB of VMs, 3% daily change, 2:1 data reduction, 14 dailies, 4 weeklies and 12 monthlies, with block cloning:

```text
First full:          10 TB ÷ 2           = 5.0 TB
Daily incrementals:  10 TB × 3% ÷ 2      = 0.15 TB each
14 dailies:          14 × 0.15           = 2.1 TB
Weekly + monthly fulls (block cloned, roughly the change since the last one):
                     ≈ 16 × (≈0.5–1 TB)  ≈ 8–16 TB
Total (primary):                         ≈ 15–23 TB
```

Then add the **off-site copy**, which may have different retention, and **growth**, typically 10–30% a year. The answer is rarely "three times the data", and it's often more.

## Will it finish in time?

Storage is half the problem. The other half is the **backup window**:

- **The first full** has to move all the reduced data. 5 TB over a 1 Gbit/s link at 75% efficiency takes around 15 hours. Over a 100 Mbit/s link to an off-site target, it takes about six days, which is why many cloud backup services let you ship the first full on a disk.
- **Daily incrementals** must reliably finish overnight, every night, including after a busy month-end.

## The 3-2-1 rule, updated

The classic rule: keep **three** copies of your data, on **two** different media, with **one** off-site. Ransomware has added two more:

- **1** copy that's **immutable or offline**, which attackers can't delete or encrypt, even with admin credentials. Object lock in S3 or Azure Blob storage, hardened Linux repositories, tape, or an immutable cloud backup service.
- **0** errors in **restore tests**. A backup you've never restored is a hope, not a backup.

Ransomware operators target backup consoles and repositories first. The immutable copy is what gets you back.

## How the Backup Retention & Bandwidth Calculator helps

The [Backup Retention & Bandwidth Calculator](https://techieshelp.com/apps/backup-retention-calculator) turns your policy into numbers:

- **GFS or simple retention:** daily, weekly, monthly and yearly restore points, or just "keep N days".
- **Storage-aware:** models block cloning and dedupe (ReFS, XFS, appliances, cloud) as well as separate full copies.
- **Transfer windows:** how long the first full and each daily incremental take over your link.
- **3-2-1 ready:** adds an off-site copy and a year of growth.

## Size it before you buy it

Running out of backup storage means either shortening retention in a hurry or failing backups. Both get noticed at the worst possible time. Ten minutes of sums now avoids both.

**[Open the Backup Retention & Bandwidth Calculator →](https://techieshelp.com/apps/backup-retention-calculator)**

Choosing disks for the repository? Compare layouts with the [RAID Capacity & Fault Tolerance Estimator](https://techieshelp.com/apps/raid-calculator). Working out recovery targets? The [HA & DR Planner](https://techieshelp.com/apps/ha-dr-planner) turns RTO and RPO into a strategy.
