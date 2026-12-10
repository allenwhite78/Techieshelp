---
title: "Cloud VM Size Equivalents: Matching AWS, Azure and Google Cloud Instances"
slug: cloud-vm-size-equivalents-aws-azure-gcp
excerpt: "An m5.xlarge, a D4s_v5 and an e2-standard-4 are roughly the same machine, but the names hide it. Here's how instance naming works in each cloud, how to find equivalents, and the traps in comparing vCPUs."
inShort: "Compare cloud VMs by vCPU, memory, memory per vCPU and processor type rather than by name. General purpose sizes have about 4 GiB per vCPU, compute optimised about 2 and memory optimised about 8, and an Intel or AMD vCPU is usually a hyper-thread while an Arm vCPU is a full core."
category: infrastructure
tags: [azure, aws, gcp, cost]
seoTitle: "VM Size Equivalents: AWS vs Azure vs GCP | Techies Help"
metaDescription: "How AWS, Azure and Google Cloud name their VM sizes, how to find equivalent instances across clouds, and why a vCPU on Arm isn't the same as a vCPU on x86."
relatedApp: vm-size-converter
keyTakeaways:
  - "Compare VMs by vCPU, memory, memory-per-vCPU ratio and processor type, not by name."
  - "General purpose sizes have about 4 GiB per vCPU, compute optimised about 2, and memory optimised about 8."
  - "A vCPU on Intel or AMD is usually a hyper-thread; on Graviton, Ampere and Google's Arm sizes it's a full core."
faqs:
  - question: "What is the Azure equivalent of an AWS t3.medium?"
    answer: "A t3.medium is a burstable 2 vCPU, 4 GiB instance. The closest Azure size is a burstable Standard_B2ls_v2 (2 vCPU, 4 GiB), and in Google Cloud an e2-medium."
  - question: "Why do cloud VM sizes have so many letters?"
    answer: "The letters encode the family, generation and features: for example in Azure's D4ds_v5, D is the family, 4 the vCPUs, d a local temp disk, s premium storage support and v5 the generation."
  - question: "Are equivalent VM sizes the same price across clouds?"
    answer: "Rarely exactly. List prices are close for comparable sizes, but regional pricing, discounts, licensing and storage differ, so compare in each provider's calculator for your region."
---

# Cloud VM Size Equivalents Across AWS, Azure and Google Cloud

Multi-cloud conversations stall on a surprisingly basic question: "What's the Azure version of this?" An AWS m5.xlarge, an Azure Standard_D4s_v5 and a Google e2-standard-4 are, for most purposes, the same machine: 4 vCPUs and 16 GiB of memory. The names just don't tell you that.

> **Convert a size:** The free [cloud VM size converter](https://techieshelp.com/apps/vm-size-converter) shows the closest AWS, Azure and Google Cloud sizes for any vCPU and memory, or for an instance name you paste in.

## How each cloud names its sizes

**AWS** uses `family generation attributes . size`. In `m7i.xlarge`, `m` is general purpose, `7` the generation, `i` Intel, and `xlarge` the size. Sizes double as you go up: `large` is 2 vCPU, `xlarge` 4, `2xlarge` 8, `4xlarge` 16 and so on. Common families are `m` (general), `c` (compute), `r` (memory) and `t` (burstable). A `g` attribute means Graviton (Arm), `a` AMD, and `d` a local NVMe disk.

**Azure** uses `Standard_ family vCPUs attributes _version`. In `Standard_D4s_v5`, `D` is general purpose, `4` the vCPU count, `s` premium storage support and `v5` the generation. Families include D (general), F (compute), E (memory), B (burstable) and M (very large memory). An `a` means AMD, `p` Arm, `d` a local temp disk and `l` low memory.

**Google Cloud** uses `series-type-vCPUs`. In `n2-standard-4`, `n2` is the series, `standard` the memory ratio and `4` the vCPUs. The types are `standard` (4 GiB per vCPU on most series), `highmem` (8 GiB) and `highcpu` (1 GiB). E2 is the cost-optimised series, and T2A and C4A are Arm.

## Matching sizes: think in ratios

The quickest way to find an equivalent is the **memory-per-vCPU ratio**:

| Ratio | Family | AWS | Azure | Google Cloud |
| --- | --- | --- | --- | --- |
| about 2 GiB per vCPU | Compute optimised | C | F | highcpu (1 GiB), C series |
| about 4 GiB per vCPU | General purpose | M | D | standard |
| about 8 GiB per vCPU | Memory optimised | R | E | highmem |

Once you know the family, match the vCPU count and round **up** to the next size that meets both CPU and memory. Rounding down to save money is how migrations end up with mysteriously slow databases.

Burstable sizes (AWS T, Azure B, Google E2 shared-core) are a special case. They're cheap because you only get full CPU while you have credits. They suit small web servers, build agents and dev boxes with low average CPU, and suit nothing that runs flat out.

## The vCPU trap

A vCPU isn't the same unit everywhere.

On most **Intel and AMD** sizes, a vCPU is one **hyper-thread**: half of a physical core. Two vCPUs share one core.

On **Arm** sizes (AWS Graviton, Azure's Ampere-based Dpsv5 and Epsv5, Google T2A and C4A), each vCPU is a **full physical core**. A 4 vCPU Graviton instance often does as much work as a 6 or 8 vCPU x86 instance for web and container workloads, usually for less money.

So when you compare Arm and x86, benchmark with your own workload rather than matching vCPU counts. Check, too, that every dependency, agent and container image has an Arm build.

## Things the size doesn't tell you

Two instances with the same vCPU and memory can still behave very differently. Before you commit, compare:

- **Disk throughput and IOPS limits.** Every size has a cap on attached-disk performance, often lower than the disks themselves can deliver.
- **Network bandwidth.** Smaller sizes get a fraction of the bandwidth, and some only burst to the headline figure.
- **Local temporary storage.** Some sizes include fast local SSD (AWS `d`, Azure `d`) that's ideal for tempdb or caches but is lost on deallocation.
- **Licensing.** Windows Server and SQL Server licences are charged per core, which makes over-sizing expensive, and Azure Hybrid Benefit or licence mobility can change the comparison.
- **Regional availability.** The newest generations don't reach every region at once.

## Size from usage, not from the old server

The most common mistake in a migration is copying the on-premises spec. Physical servers are bought for five years of growth and often run at 10–20% CPU. Measure peak CPU and memory over a month, size to that plus sensible headroom, and keep an eye on the first weeks after the move. Cloud sizes can be changed in minutes; there's no need to buy for the future.

Working on a whole estate? The [migration wave planner](https://techieshelp.com/apps/migration-wave-planner) helps you choose a strategy for each application and group them into waves.
