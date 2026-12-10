---
title: "Assessing Change Risk Without Slowing Everything Down"
slug: change-risk-assessment-cab
excerpt: "Change management should stop the risky changes, not every change. Here's how to score risk on impact and likelihood, when a change is standard, normal or emergency, and what a CAB actually needs to see."
inShort: "Change risk is impact, meaning what breaks if it goes wrong, times the likelihood that it will. Make low-risk, repeatable changes standard so they skip CAB, and reduce risk before asking for approval with smaller changes and a tested backout plan."
category: itsm
tags: [itsm]
seoTitle: "Change Risk Assessment Without Bureaucracy | Techies Help"
metaDescription: "How to assess IT change risk on impact and likelihood, choose standard, normal or emergency change, cut risk before CAB, and write a good change request."
relatedApp: change-risk-assessment
keyTakeaways:
  - "Risk is impact (what breaks if it goes wrong) × likelihood (how likely it is to go wrong)."
  - "Make low-risk, repeatable changes standard changes so they skip CAB entirely."
  - "A tested backout plan and a smaller change reduce risk more than any approval does."
faqs:
  - question: "Does every change need to go to CAB?"
    answer: "No. Standard changes are pre-approved, and low-risk normal changes can be approved by a change manager or peer. Keep CAB for changes where its discussion adds something: higher risk, several teams, or business impact."
  - question: "What's the difference between a change freeze and a blackout window?"
    answer: "Often used interchangeably: a period, such as month end or peak trading, when only emergency changes are allowed because the business can't tolerate disruption."
  - question: "How do we review whether our risk scoring works?"
    answer: "Compare the risk score with outcomes. If changes rated low regularly cause incidents, the questions or weights need adjusting; if high-risk changes never fail, you may be over-cautious."
---

# Assessing Change Risk Without Slowing Everything Down

Change management has a reputation for bureaucracy: forms, weekly meetings and waiting. Done well, it does the opposite. Low-risk changes flow straight through, and attention goes to the few changes that could really hurt. The key is a consistent way to assess risk.

> **Assess yours:** The free [Change Risk Assessment](https://techieshelp.com/apps/change-risk-assessment) scores a change on impact and likelihood, picks the change type and approvals, suggests mitigations and writes a CAB-ready summary.

## Impact and likelihood

**Impact** asks what happens if it goes wrong: which services could be affected, who would notice, and whether there's planned downtime. A change to a test system has low impact; a change to the payment platform has high impact whatever its likelihood.

**Likelihood** asks how likely it is to go wrong: how complex it is, whether you've done it before, how well it's been tested, whether it can be backed out, and when it happens. A routine, rehearsed change with an automated backout in a quiet window is unlikely to fail.

Multiply them for a score, and band it into low, medium, high and very high.

## Standard, normal and emergency

- **Standard changes** are low-risk, well understood and done the same way every time: adding a user to a group, a routine certificate renewal, a monthly patch to non-critical servers. They're pre-approved by template and don't go to CAB. Turning frequent low-risk changes into standard changes is the biggest single way to cut change admin.
- **Normal changes** are assessed and approved: by a change manager or peer for low risk, by CAB for medium, and by CAB plus service and business owners for high.
- **Emergency changes** restore service or stop active harm, approved quickly by an emergency CAB and reviewed afterwards.

## Reduce the risk before you ask for approval

Approval doesn't make a change safer; preparation does. The most effective steps are:

- **Test the backout**, and decide in advance the point at which you'll use it.
- **Split big changes** into smaller ones that can be checked one at a time.
- **Pilot** with one site, one group or a canary before everyone.
- **Avoid peak periods** and change freezes.
- **Know how you'll verify success**: specific tests and dashboards, not "check it works".
- **Tell people** about planned downtime in advance.

## What a good change request contains

What's changing and why; the window; step-by-step implementation with timings; the backout plan and how long it takes; how you'll verify success; who's been told; and the risk assessment with its main factors. If a CAB member can read it in two minutes and understand what could go wrong and what you'll do about it, it's good enough.
