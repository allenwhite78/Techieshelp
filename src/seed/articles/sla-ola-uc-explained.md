---
title: "SLAs, OLAs and Underpinning Contracts Explained"
slug: sla-ola-uc-explained
excerpt: "An SLA is only as good as the agreements behind it. Here's how SLAs, OLAs and supplier contracts fit together, how to set availability and priority targets, and how to check your teams can actually meet them."
inShort: "An SLA is the promise to the customer, and OLAs with internal teams and underpinning contracts with suppliers are the promises that make it possible. Add up every team’s response and resolution times for each priority to check they fit inside the SLA with slack, and match service hours to who is actually working."
category: itsm
tags: [itsm, documentation]
seoTitle: "SLAs, OLAs and Underpinning Contracts | Techies Help"
metaDescription: "How SLAs, OLAs and underpinning contracts fit together: service hours, availability, priority targets, exclusions, credits and checking the chain."
relatedApp: sla-ola-builder
keyTakeaways:
  - "The SLA is the promise to the customer; OLAs and supplier contracts are the promises that make it possible."
  - "Add up every team's response and resolution time for each priority: the total must fit inside the SLA, with slack."
  - "Measure 90 to 95% of tickets against target, list exclusions, and match service hours to who is actually working."
faqs:
  - question: "What should an SLA include?"
    answer: "Service hours, availability target and how it's measured, response and resolution targets by priority, exclusions, maintenance windows, service credits if any, reporting and a review date."
  - question: "Is response time the same as resolution time?"
    answer: "No. Response means someone has acknowledged the incident and started work. Resolution means service is restored, by a fix or a workaround."
  - question: "Do internal IT teams need SLAs?"
    answer: "They help even without money changing hands: they set expectations, guide priorities and give a basis for reporting. Keep internal SLAs short and plain."
---

# SLAs, OLAs and Underpinning Contracts Explained

A service level agreement (SLA) is a promise to the customer. But IT rarely delivers a service alone: the service desk, several technical teams and a few suppliers all play a part. If their own commitments don't add up to the SLA, it's broken before it's signed.

> **Build yours:** The free [SLA & OLA Builder](https://techieshelp.com/apps/sla-ola-builder) writes the SLA, an OLA for each team and supplier targets, and checks that the chain of times fits inside every SLA target.

## Three kinds of agreement

- **SLA:** between the service provider and the customer.
- **OLA (operational level agreement):** between internal teams, such as the service desk and the network team.
- **UC (underpinning contract):** between you and a supplier, such as your hosting provider.

ITIL describes the same structure: the OLAs and UCs underpin the SLA.

## Service hours and availability

Start with when the service is supported: business hours, extended hours or 24×7. Availability is then measured within those hours. 99.9% of a 24×7 month allows about 44 minutes of unplanned downtime; 99.9% of business hours allows far less in absolute terms, because there are fewer hours.

Agree a maintenance window outside service hours and exclude it from availability.

## Priority targets

For each priority, set a response time, a resolution time, which clock applies and the percentage of incidents that should meet it. A typical shape:

| Priority | Response | Resolution |
|---|---|---|
| P1 | 15 minutes | 4 hours |
| P2 | 30 minutes | 8 hours |
| P3 | 4 hours | 3 days |
| P4 | 1 day | 10 days |

Aim for 90 to 95% within target. Promising 100% guarantees breaches.

## Check the chain

Here's where many SLAs fail. For a P1, the service desk takes 10 minutes to pick up and 15 to route; the resolver team takes 15 minutes to respond and 3 hours to restore. That's about 3 hours 40 minutes against a 4-hour SLA, with almost no slack for a second handover or a supplier.

Add up each team's times per priority and leave at least 20% spare. And check supplier contracts: if your hosting provider has 8 hours to fix but your team promised 4, you'll breach whenever the fault is theirs.

## Exclusions and credits

List what doesn't count: planned maintenance, faults caused by the customer's own equipment, third-party services outside your control. If you offer service credits, start them below the availability target, never above it, and cap the total.

## Review

Report monthly and review the agreement at least yearly, or when the service changes.
