---
title: "What 99.9% Really Means: SLA Downtime, Composite SLAs and Designing for Availability"
slug: sla-uptime-downtime-composite-sla
excerpt: "Three nines sounds impressive until you realise it allows almost nine hours of downtime a year, and that chaining three services together makes it worse. Here's how SLA maths works, and why your real availability is lower than any vendor's SLA."
inShort: "A 99.9% SLA allows about 43 minutes of downtime a month, or 8 hours 46 minutes a year. Services in series multiply, so your end-to-end availability is lower than the weakest component’s SLA, and an SLA is a promise of service credits, not a guarantee of uptime."
category: microsoft-365
tags: [high-availability]
seoTitle: "What 99.9% Uptime Means: SLA Downtime | Techies Help"
metaDescription: "How much downtime 99.9%, 99.95% and 99.99% allow, how composite SLAs multiply across dependencies, and why an SLA is not an uptime guarantee."
relatedApp: sla-downtime-calculator
keyTakeaways:
  - "99.9% allows about 43 minutes of downtime a month, or 8 hours 46 minutes a year."
  - "Services in series multiply: your end-to-end availability is lower than the weakest component's SLA."
  - "An SLA is a promise of service credits, not a guarantee of uptime."
faqs:
  - question: "How much downtime does 99.9% allow?"
    answer: "About 43 minutes 50 seconds a month, or about 8 hours 46 minutes a year (using a 365.25-day year)."
  - question: "How do you calculate a composite SLA?"
    answer: "For services that are all needed (in series), multiply their availabilities. Two services at 99.95% and 99.99% give 0.9995 × 0.9999 = 99.94%, which is lower than either."
  - question: "Does an SLA guarantee uptime?"
    answer: "No. An SLA defines the service credit you can claim if availability falls below the target, usually measured monthly."
---

# What 99.9% Really Means: SLA Maths for IT Teams

"It's got a 99.9% SLA." It's said in design reviews, supplier pitches and board reports as if it settles the question of reliability. But few people in the room could say how much downtime 99.9% actually allows, or what happens to it when that service depends on three others.

The answers are often surprising, and they matter for design decisions, supplier contracts and the promises you make to the business.

> **Do the maths instantly:** The free [SLA & Downtime Calculator](https://techieshelp.com/apps/sla-downtime-calculator) converts any SLA to downtime per day, month and year, turns an outage into an availability figure, and calculates composite SLAs with redundancy.

## The nines, translated

| Availability | Per month | Per year |
|---|---|---|
| 99% | 7 h 18 min | 3 d 15 h 39 min |
| 99.5% | 3 h 39 min | 1 d 19 h 50 min |
| 99.9% | 43 min 50 s | 8 h 46 min |
| 99.95% | 21 min 55 s | 4 h 23 min |
| 99.99% | 4 min 23 s | 52 min 36 s |
| 99.999% | 26 s | 5 min 16 s |

(Using a 365.25-day year and an average month.)

Each extra nine cuts allowed downtime by a factor of ten, and usually multiplies the cost and complexity of achieving it. **Four nines** allows less than five minutes a month, which is less time than it takes most teams to notice, diagnose and fail over a problem by hand. Getting there requires automated failover.

## Composite SLAs: the chain is weaker than its links

A user request rarely touches just one service. It goes through DNS, a CDN or front door, a load balancer, an app service, a database and maybe an identity provider. **If any of them fails, the request fails.**

For components in **series** (all needed), multiply their availabilities:

```text
Front door      99.99%
App service     99.95%
SQL database    99.99%
Storage         99.9%

0.9999 × 0.9995 × 0.9999 × 0.999 = 0.9983 → 99.83%
```

That's about **1 hour 14 minutes a month**, worse than any individual component's SLA. Add a few more dependencies, such as an external API, an identity provider and a message queue, and it drops further.

## Redundancy: how you claw it back

Running **independent redundant copies** changes the maths. The combination is only down when **all** copies are down:

```text
availability = 1 − (1 − A)ⁿ

Two copies at 99.9%: 1 − (0.001)² = 0.999999 → 99.9999%
```

That's why deploying the weakest component across two availability zones, or two regions, is usually the most cost-effective availability improvement you can make.

The catch is **independence**. Two copies that share a failure point, such as the same zone, the same database, the same deployment pipeline or the same expired certificate, fail together. Real-world redundancy is never quite as good as the formula.

## An SLA isn't a guarantee

An SLA is a **contract about compensation**, not a promise that a service will be up. If a cloud service misses its 99.9% target in a month, you can usually claim a **service credit**, typically 10–25% of that service's monthly bill. Things to know:

- **You usually have to claim it**, within a deadline, with evidence.
- **Credits are tiny** compared with the business cost of an outage.
- **Exclusions** are common: scheduled maintenance, your own misconfiguration, preview features, or deployments that don't follow the provider's requirements (single instances, single zones).
- **Many SLAs only apply to redundant configurations.** A single VM has a much lower SLA than a set across availability zones.

So design for **the availability your business needs**, measured by your own monitoring, and treat vendor SLAs as a floor, not a target.

## Turning an outage into a number

After an incident, convert the downtime into availability for the period:

```text
Month of 30 days = 43,200 minutes
Outage: 95 minutes
Availability = (43,200 − 95) ÷ 43,200 = 99.78%
```

That tells you whether you missed your own SLOs, whether a supplier owes you credits, and how the month compares with previous ones.

## SLAs, SLOs and SLIs

- **SLI (service level indicator):** what you measure, such as the percentage of successful requests.
- **SLO (service level objective):** your internal target, such as 99.9% of requests succeeding over 30 days.
- **SLA (service level agreement):** the contractual promise to customers, with consequences, usually set looser than the SLO.

The gap between SLO and 100% is your **error budget**: how much unreliability you can spend on deployments and changes before you need to slow down.

## How the SLA & Downtime Calculator helps

The [SLA & Downtime Calculator](https://techieshelp.com/apps/sla-downtime-calculator) covers all three directions:

- **SLA to downtime:** exactly how much downtime 99.9%, 99.95% or 99.99% allows per day, week, month, quarter and year.
- **Downtime to SLA:** turn an outage into an availability figure and see which SLA it meets.
- **Composite SLA:** combine every service a request depends on, with redundancy, to find the real end-to-end figure.
- **Shareable:** copy a link to your calculation for a design review.

## Know your real number

Before you promise anyone four nines, multiply out the chain and see what you can actually deliver.

**[Open the SLA & Downtime Calculator →](https://techieshelp.com/apps/sla-downtime-calculator)**

Turning availability targets into a recovery design? The [HA & DR Planner](https://techieshelp.com/apps/ha-dr-planner) recommends a strategy for your RTO and RPO. Reviewing a whole workload? Try the [Well-Architected Review Checklist](https://techieshelp.com/apps/well-architected-checklist).
