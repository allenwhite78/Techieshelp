---
title: "Architecture Decision Records: The Cheapest Way to Stop Re-arguing Old Decisions"
slug: architecture-decision-records-guide
excerpt: "\"Why did we build it like this?\" is one of the most expensive questions in IT. Architecture Decision Records answer it in a page. Here's how to write good ADRs, MADR or Nygard style, and make them stick."
inShort: "An architecture decision record captures one significant decision in a page: the context, the options, what was chosen and why, and the consequences. Keep ADRs short and numbered, store them with the code so they’re reviewed in pull requests, and supersede an accepted ADR with a new one rather than editing it."
category: architecture
tags: [documentation]
seoTitle: "Architecture Decision Records: A Guide | Techies Help"
metaDescription: "What an architecture decision record is, which decisions deserve one, MADR vs Nygard formats, and how to keep ADRs in Git so they get read and reviewed."
relatedApp: adr-generator
keyTakeaways:
  - "An ADR records one significant decision: the context, the options, what was chosen, why, and the consequences."
  - "Keep ADRs short, number them, and store them with the code so they're reviewed in pull requests."
  - "Never edit an accepted ADR. Write a new one that supersedes it."
faqs:
  - question: "What is an Architecture Decision Record?"
    answer: "A short document that captures one significant technical decision: the context, the options considered, what was chosen and why, and the consequences."
  - question: "MADR or Nygard format?"
    answer: "Nygard's original format is short: context, decision, consequences. MADR adds decision drivers and the pros and cons of each option, which suits decisions with real alternatives."
  - question: "Which decisions deserve an ADR?"
    answer: "Anything that's expensive to reverse, affects more than one team, or that someone is likely to question later: platforms, databases, integration styles, identity, hosting and major libraries."
---

# Architecture Decision Records: Stop Re-arguing Old Decisions

Every long-running system has the same conversation sooner or later. A new architect joins, looks at the design and asks why on earth it uses a message queue there, or why there are two databases, or why it isn't on Kubernetes. Nobody who made the decision is still around. The wiki page, if there ever was one, describes *what* was built, not *why*.

So the team spends a week re-arguing a decision made three years ago, often landing back where they started. Sometimes they "fix" it and rediscover the problem the original decision solved.

Architecture Decision Records (ADRs) exist to stop this happening. They take ten minutes to write and save weeks.

> **Write one now:** The free [ADR Generator](https://techieshelp.com/apps/adr-generator) walks you through the context, options and consequences and produces a Git-ready Markdown file in MADR or Nygard format.

## What an ADR is (and isn't)

An ADR is a short document, usually one page, that captures **one** significant technical decision:

- **Context:** what situation forced a decision, and what constraints apply.
- **Options:** the realistic alternatives considered.
- **Decision:** what was chosen.
- **Consequences:** what becomes easier, what becomes harder, and what you've accepted.

It isn't a design document, a specification or meeting minutes. It's the reasoning behind one choice, written down while it's fresh.

## Which decisions deserve one

Not every choice needs an ADR. Write one when a decision is:

- **Expensive to reverse.** Choosing a cloud provider, database engine, identity platform or integration style.
- **Cross-cutting.** It affects several teams or services.
- **Likely to be questioned.** It goes against the obvious choice, or a strong opinion lost the argument.
- **A trade-off.** You knowingly accepted a downside for an upside.

A useful test: if someone might reasonably ask "why did we do this?" in a year, write the ADR.

## Two formats

### Nygard (the original)

Michael Nygard's 2011 format is deliberately short: Title, Status, Context, Decision, Consequences. It's ideal for small teams and quick decisions, and its brevity means people actually write them.

### MADR (Markdown Architectural Decision Records)

MADR adds **decision drivers** (what matters most) and the **pros and cons of each option**. It's better for decisions with real alternatives, because it shows that options were compared fairly, which helps when a decision is challenged later.

```markdown
---
status: accepted
date: 2026-12-05
deciders: platform team
---
# Use PostgreSQL for the order service

## Context and Problem Statement
The order service needs a transactional store ...

## Decision Drivers
* Strong consistency for payments
* Team familiarity
* Managed service available on our cloud

## Considered Options
* PostgreSQL (managed)
* DynamoDB
* MongoDB Atlas

## Decision Outcome
Chosen option: "PostgreSQL (managed)", because ...
```

## Writing ADRs people actually read

**Be honest about the downsides.** An ADR with no negative consequences isn't credible. Every real decision has trade-offs. Writing them down shows they were considered and tells future teams what to watch for.

**Include at least two options.** A decision with one option wasn't a decision. If "do nothing" was the realistic alternative, list it.

**Record the context of the time.** "The team had no Kubernetes experience" or "the budget was frozen until Q3" explains choices that look odd later. Context is the part people most often leave out and most need.

**Keep it short.** If it runs past two pages, you're writing a design document. Link to that instead.

## Where ADRs should live

Put them **in the repository**, next to the code they affect, in a folder such as `docs/adr/`, with numbered file names:

```text
docs/adr/0001-record-architecture-decisions.md
docs/adr/0002-use-azure-container-apps-for-hosting.md
docs/adr/0007-use-postgresql-for-the-order-service.md
```

This gives you three things a wiki doesn't:

1. **Review.** ADRs go through pull requests like code, so decisions get challenged before they're accepted.
2. **History.** Git shows when a decision was made and by whom.
3. **Proximity.** Engineers find the reasoning where they're already working.

For organisation-wide decisions that span repositories, a central architecture repo or a Confluence or SharePoint space works, but keep the same format and numbering.

## Changing your mind

Decisions change, and that's fine. The rule is simple: **don't edit an accepted ADR**. Write a new one that explains what changed, link it to the old one, and mark the old one as *Superseded by ADR-0012*. The chain of ADRs then tells the story of how the architecture evolved, which is exactly what a new architect needs.

## How the ADR Generator helps

The [ADR Generator](https://techieshelp.com/apps/adr-generator) takes the friction out of writing them:

- **MADR 4 or Nygard output**, with front matter and pros and cons for MADR.
- **A completeness check** that flags missing context, single-option decisions and decisions with no downsides.
- **Git-ready file names**, such as `0007-use-postgresql-for-the-order-service.md`.
- **Private drafts**, saved in your browser only, so you can come back and finish later.

## Start with ADR-0001

The traditional first ADR is "Record architecture decisions", which commits the team to using ADRs. Write it today, then write one for the next significant decision you make.

**[Open the ADR Generator →](https://techieshelp.com/apps/adr-generator)**

Need help with the decision itself? The [Cloud Architecture & Service Selector](https://techieshelp.com/apps/cloud-service-selector), [Database & Storage Decision Matrix](https://techieshelp.com/apps/database-storage-selector) and [API & Integration Pattern Advisor](https://techieshelp.com/apps/integration-pattern-advisor) give you options and trade-offs to record.

**Putting it into practice:** ADRs are the record at the centre of architecture governance. [How to build an architecture governance framework](https://techieshelp.com/articles/architecture-governance-framework) shows where they fit alongside review tiers, dispensations and metrics.
