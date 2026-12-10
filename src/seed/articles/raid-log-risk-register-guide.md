---
title: "RAID Logs That People Actually Use: Risks, Assumptions, Issues and Dependencies"
slug: raid-log-risk-register-guide
excerpt: "Most RAID logs are written once for the project initiation document and never opened again. Here's how to keep one small, scored and honest, so it earns its place at every project board."
inShort: "A RAID log tracks risks, assumptions, issues and dependencies in one place, each with an owner, an action and a date. Score risks as likelihood times impact on a 5×5 scale, agree what each level means first, and remember that a risk with no owner is a risk nobody is managing."
category: architecture
tags: [documentation]
seoTitle: "RAID Log & Risk Register: A Practical Guide | Techies Help"
metaDescription: "What goes in a RAID log, how to score risks on a 5×5 matrix, the difference between risks and issues, and the habits that keep a risk register useful."
relatedApp: raid-log-generator
keyTakeaways:
  - "A RAID log tracks Risks, Assumptions, Issues and Dependencies in one place, each with an owner and an action."
  - "Score risks as likelihood × impact on a 5×5 scale, and agree what each level means before you start."
  - "Every open item needs a named owner and a date. A risk with no owner is a risk nobody is managing."
faqs:
  - question: "What does RAID stand for?"
    answer: "Risks, Assumptions, Issues and Dependencies. Some organisations use D for Decisions instead, and keep dependencies in the plan."
  - question: "What is the difference between a risk and an issue?"
    answer: "A risk is something that might happen. An issue is something that has happened and needs dealing with now. When a risk happens, close it and raise an issue."
  - question: "How often should a RAID log be reviewed?"
    answer: "At every project board or steering meeting, and by owners whenever their item changes. A log that is only updated before audits is a record, not a management tool."
---

# RAID Logs That People Actually Use

Every project starts with good intentions. Someone creates a risk register, fills it with twenty sensible-sounding entries during initiation, and attaches it to the project initiation document. Six months later the project is in trouble for a reason that was on that list, and nobody had looked at it since.

A RAID log doesn't fail because the format is wrong. It fails because it stops being part of how the project is run. This guide covers what goes in one, how to score it, and the small habits that keep it alive.

> **Start one now:** The free [RAID log generator](https://techieshelp.com/apps/raid-log-generator) scores each item, draws the heat map, flags missing owners and actions, and exports to Markdown or Excel.

## The four letters

A RAID log keeps four kinds of item in one place, because they turn into each other.

- **Risks** are things that might happen and would affect the project: a supplier might deliver late, key staff might be unavailable, a data migration might take longer than the cut-over window.
- **Assumptions** are things you're treating as true without proof: the network can carry the migration traffic, the licences you already own cover the new service, users will accept the new process. If an assumption turns out wrong, it becomes a risk or an issue, which is why they belong here.
- **Issues** are things that have already happened and need action now. They don't have a likelihood; they have an impact and a deadline.
- **Dependencies** are things you need from someone outside the project: another team's change, a supplier's release, a decision from a governance board.

Give every item an ID (R01, A01, I01, D01) so people can refer to it in meetings and emails without reading out the whole title.

## Scoring risks on a 5×5 matrix

The most common scoring method multiplies **likelihood** by **impact**, each on a scale of 1 to 5, to give a score from 1 to 25.

| Score | Rating | What it usually means |
| --- | --- | --- |
| 1–3 | Low | Note it and review occasionally |
| 4–6 | Medium | Owner keeps an eye on it; action if cheap |
| 8–12 | High | Needs a mitigation action and a date |
| 15–25 | Critical | Escalate to the sponsor now |

The numbers are only useful if everyone means the same thing by them. Before you score anything, agree what each level of impact means for **this** project: for example, "5 = more than a month's delay, more than 10% over budget, or a data breach" and "1 = absorbed within the team's contingency". The same goes for likelihood: "5 = almost certain, more than 90%".

Issues have already happened, so their likelihood is effectively 5. Scoring them on impact alone keeps them at the top of the log, where they belong.

A heat map of open risks, with impact up the side and likelihood along the bottom, shows the shape of a project at a glance. A cluster in the top-right corner is a conversation for the steering group, not the project team.

## Choosing a response

For each risk, decide which of the four standard responses applies:

- **Avoid**: change the plan so the risk can't happen, such as dropping a risky feature or choosing a proven product.
- **Reduce**: make it less likely or less damaging, such as running a pilot, adding testing or booking people early.
- **Transfer**: move the impact to someone better placed to carry it, usually through a contract or insurance.
- **Accept**: decide consciously to live with it, usually because the cost of acting is higher than the expected impact.

Accepting a risk is fine, but it should be a decision, not a default. If a critical risk is accepted, the sponsor should know and agree.

## Habits that keep a RAID log alive

**Every open item has a named owner.** Not "the project" or "IT", but a person or a role that one person fills. An item with no owner is an item nobody is managing.

**Every high risk has an action and a date.** "Monitor" isn't an action. "Book review slots with each department head by 15 January" is.

**Review it at every board, highest score first.** Spend the time on the top five, not on reading out every line. Ask each owner one question: has anything changed?

**Close items; don't delete them.** When a risk passes or an issue is resolved, mark it closed. The history is useful at lessons-learned time and for the next project.

**Keep it short.** Twenty well-managed items beat a hundred that nobody reads. If a risk is so unlikely or minor that nobody would act on it, it doesn't need to be in the log.

**Watch your assumptions.** Each one should have a way to be confirmed or disproved, ideally early: a pilot, a test, a conversation with the supplier. An assumption that is still unconfirmed a week before go-live is a risk.

## A RAID log is a conversation tool

The value of a RAID log isn't the spreadsheet. It's the five minutes at each board when someone says "R02 has gone up, because the content owners still haven't booked their review slots" and the sponsor can do something about it while there is still time.

If you also need to agree who does what across the project, pair the log with a [RACI matrix](https://techieshelp.com/apps/raci-matrix-builder) so every owner in the RAID log is also clearly accountable in the plan.
