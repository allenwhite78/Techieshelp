---
title: "Managing Technical Debt: A Register and a Simple Way to Prioritise"
slug: managing-technical-debt
excerpt: "Technical debt only gets paid down when it's visible and ranked. Here's how to keep a tech debt register, score items by impact, risk and effort, and pick the quick wins worth doing first."
inShort: "Technical debt gets paid down when it’s written down where the business can see it, with its impact in plain language. Score each item on impact, risk and effort, rank by (impact + risk) ÷ effort to find quick wins, and agree a regular share of capacity for fixing it."
category: architecture
tags: [governance]
seoTitle: "Managing and Prioritising Tech Debt | Techies Help"
metaDescription: "How to manage technical debt: what goes in a tech debt register, scoring impact, risk and effort, finding quick wins, and getting time to fix it."
relatedApp: tech-debt-register
keyTakeaways:
  - "Write debt down where the business can see it, with its impact in plain language, not just in a developer's head."
  - "Score impact, risk and effort, then rank by (impact + risk) ÷ effort to find quick wins."
  - "Agree a regular share of capacity for debt rather than waiting for a quiet quarter that never comes."
faqs:
  - question: "Is all technical debt bad?"
    answer: "No. Taking a shortcut to hit a deadline can be the right call. The problem is debt nobody recorded, so it's never repaid and the interest keeps growing."
  - question: "What counts as technical debt in infrastructure?"
    answer: "Unsupported operating systems, manual builds, missing monitoring, undocumented firewall rules, single points of failure, and anything only one person knows how to fix."
  - question: "How much time should we spend on it?"
    answer: "Many teams reserve 10–20% of each sprint or month. The exact number matters less than having one and protecting it."
---

# Managing Technical Debt: A Register and a Simple Way to Prioritise

Technical debt is the cost of shortcuts: the server that was never rebuilt properly, the script nobody dares touch, the integration that only works on Tuesdays. Like financial debt, it charges interest in the form of slower changes, more incidents and nervous engineers.

> **Start a register:** The free [Tech Debt Register & Prioritiser](https://techieshelp.com/apps/tech-debt-register) scores each item, ranks the backlog and highlights quick wins. It's saved in your browser and exports to CSV or Markdown.

## What goes in a register

For each item, record:

- **What it is:** "File server FS02 runs Windows Server 2012 R2", not "old server".
- **Why it matters:** the impact in business terms (security exposure, slower releases, outage risk).
- **The fix:** what good looks like.
- **Owner:** who will drive it.
- **Scores:** impact, risk and effort.

Keep it to items someone would actually fix. A register of 300 vague grievances is as invisible as no register at all.

## Scoring: impact, risk and effort

Score each from 1 to 5:

- **Impact:** how much it slows or hurts the business today.
- **Risk:** how likely and how bad a failure or breach would be.
- **Effort:** how much work the fix takes.

A simple priority score is **(impact + risk) ÷ effort**. High-impact, high-risk, low-effort items rise to the top.

## The four groups

- **Quick wins** (high value, low effort): do these first. They build momentum and trust.
- **Major projects** (high value, high effort): plan and fund them properly; they often need a business case.
- **Fill-ins** (low value, low effort): pick up when there's slack or when you're working nearby anyway.
- **Reconsider** (low value, high effort): accept, document, or retire the thing instead of fixing it.

## Getting time to fix it

- **Translate to business language.** "Upgrading the database removes the risk of a two-day outage on the ordering system" lands better than "we need to upgrade Postgres".
- **Agree a standing allocation**, such as 15% of each sprint.
- **Fix as you go:** when a change touches an area with debt, include the fix in the estimate.
- **Report progress:** show the register shrinking and incidents falling.

## Review it regularly

Rescore quarterly. Risk changes (an OS goes out of support), effort changes (a new tool makes the fix easier), and some items quietly disappear when systems are retired.

**[Open the Tech Debt Register →](https://techieshelp.com/apps/tech-debt-register)**

Choosing how to fix a big item? Compare the options with the [Weighted Decision Matrix](https://techieshelp.com/apps/decision-matrix) and record the choice with the [ADR Generator](https://techieshelp.com/apps/adr-generator).
