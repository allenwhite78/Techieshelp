---
title: "Writing Non-Functional Requirements You Can Test"
slug: writing-non-functional-requirements
excerpt: "\"The system must be fast and scalable\" can't be tested, so it can't be met. Here's how to write non-functional requirements with numbers, measurement methods and acceptance tests."
inShort: "A testable non-functional requirement has a number, a condition, a measurement method and an acceptance test; words like fast, scalable and secure are wishes. Every target has a cost, because 99.99% availability or a 15-minute RPO changes the design and the bill."
category: architecture
tags: [documentation]
seoTitle: "Writing Testable Non-Functional Requirements | Techies Help"
metaDescription: "How to write non-functional requirements that can be tested: availability, performance, recoverability and security targets, with measurements and tests."
relatedApp: nfr-builder
keyTakeaways:
  - "A good NFR has a number, a condition, a measurement method and an acceptance test."
  - "Words like fast, scalable, secure and user-friendly are wishes, not requirements."
  - "Every target has a cost: 99.99% availability or a 15-minute RPO changes the design and the bill."
faqs:
  - question: "What is the difference between functional and non-functional requirements?"
    answer: "Functional requirements say what the system does (create an order). Non-functional requirements say how well it does it: how fast, how available, how secure, how recoverable."
  - question: "Who sets the targets?"
    answer: "The business owner, with the architect explaining the trade-offs. Recovery targets in particular should come from a business impact assessment, not from IT guessing."
  - question: "How many NFRs should a project have?"
    answer: "Enough to cover each quality attribute that matters, usually 15 to 40. More than that and they stop being read; fewer and important areas like recovery or accessibility get missed."
---

# Writing Non-Functional Requirements You Can Test

Non-functional requirements (NFRs) describe how well a system must work: how fast, how available, how secure, how easy to recover. They drive architecture and cost more than almost anything else, yet they're often written as one vague sentence at the end of a requirements document.

> **Build them quickly:** The free [Non-Functional Requirements Builder](https://techieshelp.com/apps/nfr-builder) turns targets into numbered, measurable statements with acceptance tests, and flags vague wording in requirements you already have.

## The anatomy of a good NFR

> **NFR-PF-01:** 95% of search requests complete in under 800 ms, measured at the load balancer, at a load of 200 requests per second. *Test: load test at 200 RPS for 30 minutes; p95 latency below 800 ms.*

It has:

1. **An ID**, so it can be traced to designs and tests.
2. **A number**: 800 ms, not "quickly".
3. **A condition**: at 200 requests per second, not at 3am with one user.
4. **A measurement point**: at the load balancer, not on the developer's laptop.
5. **An acceptance test** that someone can actually run.

## The attributes to cover

- **Availability:** the percentage, the measurement window, and what counts as down. 99.9% is about 43 minutes a month; 99.99% is about 4.
- **Performance:** response time percentiles (p95, p99) at a stated load.
- **Scalability:** the load the system must handle now and in a year, and how it grows.
- **Recoverability:** RTO (how long to restore) and RPO (how much data you can lose), tested by a restore.
- **Security:** authentication, encryption in transit and at rest, logging, and the standards it must meet.
- **Data:** retention, residency and deletion.
- **Observability:** what's logged, monitored and alerted on.
- **Maintainability and support:** patching windows, deployment frequency, support hours.
- **Accessibility:** WCAG 2.2 AA is the usual target for UK public services and a sensible one elsewhere.
- **Cost:** a budget for running the system is a requirement too.

## Words to remove

If a requirement contains any of these, rewrite it with a number: *fast, quick, responsive, scalable, robust, secure, user-friendly, intuitive, highly available, minimal, as soon as possible, state of the art.*

## Targets cost money

Every step up in a target changes the design. Going from 99.9% to 99.99% usually means active-active across zones or regions. Going from a 24-hour RPO to 15 minutes means continuous replication instead of nightly backups. Put rough costs next to the options so the business chooses knowingly.

## Keep them alive

Link each NFR to the design decision that meets it and the test that proves it. Retest after major changes; a performance requirement that passed at launch can fail a year later at twice the data volume.

**[Open the Non-Functional Requirements Builder →](https://techieshelp.com/apps/nfr-builder)**

Turn targets into sizing with the [Application Capacity Planner](https://techieshelp.com/apps/capacity-planner), and document the design with the [Solution Design (HLD) Generator](https://techieshelp.com/apps/hld-generator).
