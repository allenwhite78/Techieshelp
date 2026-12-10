---
title: "Incident Priority: Building an Impact × Urgency Matrix That Works"
slug: incident-priority-matrix-impact-urgency
excerpt: "A priority matrix turns 'it's urgent!' into a consistent decision. Here's how impact and urgency differ, how to lay out a 3 × 3 or 4 × 4 matrix, what targets to set for each priority, and the mistakes that make everything a P1."
inShort: "Incident priority combines impact, meaning how much of the business is affected, with urgency, meaning how fast the damage grows. Keep P1 rare so real P1s get attention, run P1 and P2 targets 24×7 and lower priorities in business hours, and write down what each level means."
category: itsm
tags: [itsm, incident-management]
seoTitle: "Incident Priority Matrix: Impact × Urgency | Techies Help"
metaDescription: "How to build an ITIL incident priority matrix: impact vs urgency, 3 × 3 and 4 × 4 layouts, P1–P5 response and resolution targets, and common mistakes."
relatedApp: incident-priority-matrix
keyTakeaways:
  - "Impact is how much of the business is affected; urgency is how fast the damage grows. Priority combines the two."
  - "Keep P1 rare: if lots of incidents are P1, nothing gets the attention a real P1 needs."
  - "Run P1 and P2 targets 24×7 and lower priorities in business hours, and write down what each level means."
faqs:
  - question: "Can the person reporting the incident set the priority?"
    answer: "They can say how it affects them, which feeds impact and urgency, but the service desk should set the priority using the matrix. That keeps it consistent and stops everything being marked urgent."
  - question: "Should VIPs get a higher priority?"
    answer: "Many organisations bump urgency for executives or customer-facing roles, but it should be written into the policy rather than decided case by case. Keep impact about the business, not seniority."
  - question: "What's the difference between response and resolution targets?"
    answer: "Response is how quickly someone acknowledges the incident and starts work. Resolution is how quickly service is restored, often with a workaround, not necessarily the permanent fix."
---

# Incident Priority: Building an Impact × Urgency Matrix That Works

Every service desk faces the same problem: everyone thinks their issue is urgent. A priority matrix replaces that argument with two simple questions, and gives each answer an agreed response. It's one of the most useful pieces of ITIL practice, and one of the easiest to get wrong.

> **Build yours:** The free [Incident Priority Matrix](https://techieshelp.com/apps/incident-priority-matrix) lets you set up a 3 × 3 or 4 × 4 matrix, classify incidents with plain questions and work out due times in business hours.

## Impact and urgency are different questions

**Impact** asks how much of the business is affected. One person who can't print is low impact; a payment system down for every store is high impact. Business-critical services and safety, security or regulatory exposure push impact up.

**Urgency** asks how quickly the damage grows. A broken laptop with a spare on the shelf is low urgency because there's a workaround. A deadline this afternoon, or an outage losing money every minute, is high urgency.

Separating them stops a common error: treating something as top priority because it's annoying right now, when it affects one person and has a workaround.

## Laying out the matrix

A **3 × 3** matrix (high, medium and low impact against high, medium and low urgency) is simple and is the default in many tools. It produces five priorities:

| Impact \ Urgency | High | Medium | Low |
|---|---|---|---|
| High | P1 | P2 | P3 |
| Medium | P2 | P3 | P4 |
| Low | P3 | P4 | P5 |

A **4 × 4** matrix adds finer levels (for example extensive, significant, moderate and minor impact) for larger organisations. Whichever you choose, priority should never go up as impact or urgency goes down.

## Targets for each priority

Each priority needs a response target, a resolution target and an update cadence. A typical starting point:

- **P1 Critical:** respond in 15 minutes, restore in 4 hours, update every 30 minutes, 24×7, and invoke major incident management.
- **P2 High:** respond in 30 minutes, restore in 8 hours, 24×7.
- **P3 Moderate:** respond in 2 business hours, resolve in 3 business days.
- **P4 Low** and **P5 Planning:** a day or more, in business hours.

Business-hours targets should skip weekends and bank holidays. P1 targets in business hours mean a Friday-evening outage waits until Monday, which few organisations accept.

## Mistakes to avoid

- **Too many P1s.** If a quarter of the matrix is P1, the label stops meaning anything. Keep P1 for business-stopping incidents.
- **Levels nobody can apply.** "High impact" needs examples: number of users, named critical services, regulatory exposure.
- **Priority that never changes.** Re-assess when things change: a workaround lowers urgency; spreading impact raises it.
- **Confusing incidents and requests.** A new starter's laptop is a service request with its own targets, not a P3 incident.

Write the matrix, the definitions and the targets into your incident procedure, and review them after major incidents to check that the priority people chose matched reality.
