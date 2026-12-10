---
title: "How to Build a RACI Matrix That People Actually Use"
slug: raci-matrix-guide
excerpt: "A RACI matrix says who does the work, who owns the outcome, who to ask and who to tell. Here's how to build one, the mistakes that make them useless, and templates for common IT processes."
inShort: "A RACI matrix shows who is Responsible, Accountable, Consulted and Informed for each task. Every task needs exactly one Accountable person, Consulted should stay small because each C slows the work, and the matrix only helps if the people named agree it and can find it."
category: architecture
tags: [governance]
seoTitle: "How to Build a RACI Matrix | Techies Help"
metaDescription: "How to build a RACI matrix: what Responsible, Accountable, Consulted and Informed mean, the rules that keep it useful, and common mistakes to avoid."
relatedApp: raci-matrix-builder
keyTakeaways:
  - "Every task needs exactly one Accountable person: zero means nobody owns it, two means nobody does."
  - "Keep Consulted small. Every C is a conversation that slows the work down."
  - "A RACI is only useful if it's agreed with the people named in it and kept where they'll find it."
faqs:
  - question: "Can the same person be Responsible and Accountable?"
    answer: "Yes, and on small teams it's common. Mark it A/R. What you can't have is two Accountables for one task."
  - question: "What's the difference between Consulted and Informed?"
    answer: "Consulted is two-way: their input is needed before the work is done. Informed is one-way: they're told afterwards."
  - question: "Is RACI the same as RASCI or DACI?"
    answer: "They're variations. RASCI adds Supportive (helps the Responsible person); DACI swaps in Driver, Approver, Contributor and Informed for decisions. The rules about single ownership are the same."
---

# How to Build a RACI Matrix That People Actually Use

Most projects and services hit the same problem sooner or later: something falls through the gap because everyone assumed someone else owned it. A RACI matrix fixes that by writing down, for each task, who does what.

> **Build one now:** The free [RACI Matrix Builder](https://techieshelp.com/apps/raci-matrix-builder) lets you click through cells, catches missing or duplicate owners, and exports to Markdown or CSV.

## The four letters

- **R: Responsible.** Does the work. There can be several.
- **A: Accountable.** Owns the outcome and signs it off. Exactly one per task.
- **C: Consulted.** Gives input before or during the work. Two-way.
- **I: Informed.** Told about the result. One-way.

Rows are tasks or decisions; columns are roles. Use roles ("Service owner", "Network team") rather than names where you can, so the matrix survives people moving on.

## The rules that make it work

**One Accountable per task.** This is the whole point. If two people are accountable, each assumes the other will chase it. If nobody is, the task waits until it becomes an incident.

**At least one Responsible.** An Accountable with no Responsible is either a manager doing the work themselves (fine, mark it A/R) or a gap.

**Keep Consulted small.** Every C is a meeting, a review or an email thread. If a task has five Cs, ask which of them would actually change the outcome.

**Watch for overloaded roles.** A column full of As and Rs is a bottleneck and a single point of failure. A column with nothing in it suggests a role that doesn't need to be on the matrix.

## Common mistakes

- **Tasks too vague.** "Manage the project" can't be owned. "Approve the change request" can.
- **Too many rows.** A RACI with 80 tasks won't be read. Group the detail; keep the matrix to the decisions and handoffs where confusion happens.
- **Built by one person.** A RACI nobody agreed to is a wish list. Walk through it with each role and get a yes.
- **Filed and forgotten.** Put it where people look: the service's wiki page, the project's Teams channel, the runbook.

## Where RACIs earn their keep in IT

- **Change and release:** who raises, assesses, approves and implements, and who needs to know.
- **Major incidents:** incident manager, technical lead, communications, service owner.
- **Cloud landing zones:** platform team versus application teams for networking, identity, policy and cost.
- **Joiners, movers and leavers:** HR, line manager, service desk and application owners.

The builder includes templates for all four, so you can start from something sensible and adjust.

## How the RACI Matrix Builder helps

- **Click to fill:** cells cycle through R, A, A/R, C and I.
- **Checks as you go:** no Accountable, more than one, nobody Responsible, too many Consulted, bottleneck roles and idle roles are all flagged.
- **Export:** Markdown for Confluence, wikis and Teams, or CSV for Excel. Your matrix is saved in this browser only.

**[Open the RACI Matrix Builder →](https://techieshelp.com/apps/raci-matrix-builder)**

Recording a big decision rather than a process? Use the [ADR Generator](https://techieshelp.com/apps/adr-generator), or compare options first with the [Weighted Decision Matrix](https://techieshelp.com/apps/decision-matrix).
