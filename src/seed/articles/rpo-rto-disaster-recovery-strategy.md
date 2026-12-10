---
title: "RPO and RTO in Practice: Choosing the Right Disaster Recovery Strategy Without Overspending"
slug: rpo-rto-disaster-recovery-strategy
excerpt: "Every workload owner says they need zero downtime and zero data loss, right up until they see the bill. Here's how to turn RPO and RTO into the cheapest DR strategy that actually meets them."
inShort: "RTO is how long you can be down and RPO is how much data, measured in time, you can afford to lose. Choose the cheapest of the four DR strategies (backup and restore, pilot light, warm standby or active-active) that meets them, and remember that availability multiplies along a chain: three components at 99.9% give about 99.7%."
category: architecture
tags: [high-availability, backup, cost]
seoTitle: "RPO and RTO: Choosing a DR Strategy | Techies Help"
metaDescription: "Turn RPO and RTO targets into the cheapest disaster recovery strategy that meets them: backup and restore, pilot light, warm standby or active-active."
relatedApp: ha-dr-planner
keyTakeaways:
  - "RTO is how long you can be down. RPO is how much data, measured in time, you can afford to lose."
  - "The four classic DR strategies are backup and restore, pilot light, warm standby and active-active. Each step up costs a lot more."
  - "Composite availability multiplies: three components at 99.9% give about 99.7%, not 99.9%."
faqs:
  - question: "What is the difference between RTO and RPO?"
    answer: "RTO (recovery time objective) is how long a system can be down. RPO (recovery point objective) is how much recent data you can afford to lose, measured in time."
  - question: "What is pilot light vs warm standby?"
    answer: "Pilot light keeps data replicated with the rest of the system switched off, so it must be started and scaled during a disaster. Warm standby keeps a smaller, fully working copy running all the time, so recovery takes minutes."
  - question: "How often should DR be tested?"
    answer: "At least once a year for every strategy, and more often for critical workloads. An untested DR plan is an assumption, not a plan."
---

# RPO and RTO in Practice: Choosing the Right Disaster Recovery Strategy

Ask any business owner how much downtime their system can tolerate and the answer is almost always "none". Ask how much data they can afford to lose and you'll get the same answer. Then show them the cost of an active-active, multi-region design and the conversation changes quickly.

Disaster recovery planning is really a negotiation between what the business wants and what it's willing to pay for. RPO and RTO are how you have that negotiation in numbers rather than feelings.

> **Skip to the answer:** The free [HA & DR Planner](https://techieshelp.com/apps/ha-dr-planner) takes your RTO and RPO for each workload and recommends the cheapest strategy that meets them, with AWS and Azure examples.

## Two numbers that drive everything

**RTO (recovery time objective)** is how long the system can be unavailable before the impact becomes unacceptable. It's measured from the moment of failure to the moment users can work again.

**RPO (recovery point objective)** is how much data you can afford to lose, measured in time. An RPO of 15 minutes means that after recovery, you might have lost up to the last 15 minutes of transactions.

They're independent. A reporting system might tolerate a two-day outage (long RTO) but can't lose a month of data (short RPO). A public website might need to be back in minutes (short RTO), but its content barely changes (long RPO).

The key point is that **cost rises steeply as either number approaches zero**. Going from a 24-hour RTO to 4 hours is usually cheap. Going from 4 hours to 4 minutes can multiply your infrastructure spend.

## The four DR strategies

AWS and Azure both describe the same four patterns, from cheapest to most expensive.

### 1. Backup and restore

Data is backed up to another region, or off-site. In a disaster, you rebuild the infrastructure, ideally from code, and restore the data.

- **Typical RTO:** hours to days
- **Typical RPO:** hours, depending on backup frequency
- **Cost:** low, mostly storage

This is right for far more workloads than people admit, especially internal tools, dev and test, and anything with a manual fallback.

### 2. Pilot light

Core data is replicated continuously to the recovery region, but compute is switched off or scaled to almost nothing. In a disaster, you start and scale the rest of the environment.

- **Typical RTO:** tens of minutes to a few hours
- **Typical RPO:** minutes
- **Cost:** low to moderate

### 3. Warm standby

A smaller but fully working copy of the system runs all the time in the recovery region. Failover means scaling it up and redirecting traffic.

- **Typical RTO:** minutes
- **Typical RPO:** seconds to minutes
- **Cost:** moderate to high

### 4. Multi-site active-active

Full-capacity deployments in two or more regions serve live traffic at the same time. Losing a region just means the others carry the load.

- **Typical RTO:** near zero
- **Typical RPO:** near zero, if replication is synchronous or conflict-free
- **Cost:** high, and complex. Data consistency across regions becomes your problem.

## Tier your workloads, not your estate

The most expensive DR mistake is applying one strategy to everything. A sensible approach puts workloads into tiers:

| Tier | Example | RTO | RPO | Strategy |
|---|---|---|---|---|
| 0 | Payments, customer-facing core | < 15 min | < 1 min | Warm standby or active-active |
| 1 | Line-of-business apps | < 4 h | < 15 min | Pilot light |
| 2 | Internal tools, reporting | < 24 h | < 4 h | Backup and restore |
| 3 | Dev, test, archive | Days | 24 h | Backup and restore |

Most organisations find that only a handful of systems are really Tier 0. Everything else can use a cheaper strategy without anyone noticing.

## Availability is a chain

HA and DR are related but different. DR is about recovering from a disaster. High availability is about not having one in the first place. Both depend on **composite availability**.

If a request passes through a load balancer, an app tier and a database, each with a 99.9% SLA, the end-to-end availability is:

```text
0.999 × 0.999 × 0.999 = 0.997  →  about 99.7%
```

That's around 26 hours of possible downtime a year, not the 8.8 hours you'd expect from "three nines". Redundancy works the other way: two independent instances at 99.9% give about 99.9999%, as long as they don't share a failure point. That's why zone redundancy for the weakest link is usually the best-value HA investment.

## Test it, or it doesn't exist

A DR plan that's never been tested is an assumption, not a plan. Plan for:

- **Backup restore tests** at least quarterly for critical data, not just "the backup job succeeded".
- **A full failover test** at least once a year for Tier 0 and Tier 1 systems.
- **Runbooks** that someone other than the author has followed successfully.
- **Infrastructure as code**, because rebuilding by hand under pressure is where RTOs are missed.

## How the HA & DR Planner helps

The [HA & DR Planner](https://techieshelp.com/apps/ha-dr-planner) does the reasoning for you:

- **A strategy for each workload.** Enter RTO and RPO (such as `30s`, `15m`, `4h` or `2d`) and get the cheapest of the four strategies that meets them, with the reason the next cheapest falls short.
- **AWS and Azure examples** of the services that implement each strategy, and how often to test it.
- **Composite availability.** List the components in a request's path with their SLAs, add parallel instances for zone redundancy, and see the real number of nines and downtime.
- **Markdown export** of the whole plan for your design document.

## Have the cost conversation with real numbers

The best DR plans aren't the most resilient ones. They're the ones where every workload's protection matches its business value, and everyone has agreed what they're paying for.

**[Open the HA & DR Planner →](https://techieshelp.com/apps/ha-dr-planner)**

Sizing the backups behind your strategy? The [Backup Retention & Bandwidth Calculator](https://techieshelp.com/apps/backup-retention-calculator) works out the storage and transfer windows. To check vendor SLAs, use the [SLA & Downtime Calculator](https://techieshelp.com/apps/sla-downtime-calculator).
