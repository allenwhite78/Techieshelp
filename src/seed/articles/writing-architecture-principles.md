---
title: "Writing Architecture Principles That Guide Real Decisions"
slug: writing-architecture-principles
excerpt: "Architecture principles only help if they're few, specific and have consequences. Here's the TOGAF statement, rationale and implications format, good examples, and how to use principles in design reviews."
inShort: "Keep architecture principles to ten or fifteen, written in TOGAF format with a statement, rationale and implications. Without implications saying what you’ll do differently, a principle is just a slogan, so use them in design reviews and record where you deliberately depart from one."
category: architecture
tags: [governance, documentation]
seoTitle: "Writing Architecture Principles (TOGAF) | Techies Help"
metaDescription: "How to write architecture principles that guide decisions: the TOGAF statement, rationale and implications format, examples, and using them in reviews."
relatedApp: architecture-principles
keyTakeaways:
  - "Ten to fifteen principles is plenty; nobody remembers forty."
  - "Each principle needs implications: what you'll do differently because of it. Without them it's a slogan."
  - "Use principles in design reviews, and record where you deliberately depart from one."
faqs:
  - question: "What's the difference between a principle and a standard?"
    answer: "A principle is a lasting rule of thumb (prefer managed services). A standard is a specific choice that follows from it (we use Azure SQL Database for relational data)."
  - question: "Who should own the principles?"
    answer: "Usually the architecture team or design authority, agreed with IT leadership so they carry weight when a project wants to break one."
  - question: "Can principles conflict?"
    answer: "Yes, and they will: 'reuse before buy' and 'minimise customisation' can pull in different directions. The design review is where you weigh them and record the decision."
---

# Writing Architecture Principles That Guide Real Decisions

Architecture principles are the rules of thumb an organisation uses to make consistent technology decisions. Done well, they settle arguments before they start. Done badly, they're a poster of platitudes ("we value quality") that nobody reads.

> **Build a set:** The free [Architecture Principles Generator](https://techieshelp.com/apps/architecture-principles) gives you a library of common principles in TOGAF format to edit, reorder and export.

## The TOGAF format

TOGAF describes each principle with four parts:

- **Name:** short and memorable.
- **Statement:** the rule, in one sentence.
- **Rationale:** why it benefits the organisation.
- **Implications:** what changes because of it: costs, skills, processes, things you'll stop doing.

The implications are what make a principle useful. If you can't name one, it isn't guiding anything.

## A good example

> **Prefer managed services**
>
> **Statement:** We use cloud-managed platform services in preference to running our own infrastructure, unless there is a clear reason not to.
>
> **Rationale:** Managed services reduce patching, backup and capacity work, letting a small team support more systems reliably.
>
> **Implications:** Designs must justify self-managed VMs. Teams need skills in the provider's platform services. Some vendor lock-in is accepted and recorded.

## A bad example

> **Quality first:** We deliver high-quality solutions.

Nobody would argue for the opposite, so it decides nothing.

## Areas to cover

Most organisations need a few principles in each area:

- **Business:** business continuity, compliance, reuse before buy before build.
- **Data:** data is an asset, a single source of truth, data is protected by classification.
- **Application:** loosely coupled, API first, minimise customisation of SaaS.
- **Technology:** cloud first or cloud appropriate, automate everything, standard platforms.
- **Security:** secure by design, least privilege, zero trust.

## Keep the list short

Ten to fifteen principles is a good size. If there are more, merge the overlapping ones or move the detailed ones down into standards.

## Using principles day to day

- **Design reviews:** check each design against the principles; a reviewer asks "which principles does this follow, and which does it break?"
- **Exceptions:** departing from a principle is fine if it's deliberate. Record it in an architecture decision record with the reason.
- **Review yearly:** retire principles that no longer reflect how you work.

**[Open the Architecture Principles Generator →](https://techieshelp.com/apps/architecture-principles)**

Recording an exception? Use the [ADR Generator](https://techieshelp.com/apps/adr-generator). Writing a design for review? Start from the [Solution Design (HLD) Generator](https://techieshelp.com/apps/hld-generator).

**Putting it into practice:** principles are one part of a governance framework. [How to build an architecture governance framework](https://techieshelp.com/articles/architecture-governance-framework) shows how they fit with review tiers, decision records, exceptions and metrics.
