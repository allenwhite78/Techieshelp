---
title: "How to Build an Architecture Governance Framework (with TOGAF and ArchiMate)"
slug: architecture-governance-framework
excerpt: "A complete, practical guide to architecture governance: what it is, why it pays off, how much you need, and a step-by-step plan to build, launch and run it, using TOGAF as the reference and ArchiMate to model it, with a worked Contoso Retail example."
inShort: "Architecture governance decides who makes architecture decisions, by what rules and with what evidence, and checks they are followed through. Size it to your organisation: principles, review tiers, ADRs and time-limited exceptions do most of the work. Use TOGAF as a reference, ArchiMate to trace decisions, and measure decision speed and outcomes."
category: architecture
tags: [governance, documentation]
seoTitle: "Architecture Governance Framework (TOGAF) | Techies Help"
metaDescription: "Build an architecture governance framework that works: right-sizing, review tiers, ADRs, dispensations, metrics and a 90-day plan, with TOGAF and ArchiMate."
relatedApp: archimate-4-converter
keyTakeaways:
  - "Governance is about how decisions get made and followed through, not about a meeting. Most decisions should never reach a board."
  - "Size it to your organisation: a 10-person team needs ADRs and a weekly conversation, not an Architecture Board."
  - "Triage every change into review tiers, record every decision as an ADR, and give every exception an expiry date."
  - "Use TOGAF as a reference to tailor, not a rulebook: the Preliminary phase, Phase G, the Architecture Board, compliance levels and contracts are the parts that matter here."
  - "Model the framework in ArchiMate so you can trace a requirement to a decision to a running system, and see what a change affects."
  - "Measure decision lead time, early reviews, expired exceptions and duplicate systems removed, and report them every quarter."
faqs:
  - question: "What's the difference between an Architecture Review Board, a design authority and a change advisory board?"
    answer: "An Architecture Review Board (ARB) decides the big, hard-to-reverse architecture questions and owns principles and standards. A design authority reviews designs against those standards, often for one domain, and handles most day-to-day decisions. A change advisory board (CAB) approves changes going into live service. They hand work to each other: ARB and design authority decide what to build; the CAB decides when it's safe to change production."
  - question: "How often should an Architecture Board meet?"
    answer: "Fortnightly or monthly is typical for the board itself, with asynchronous reviews in between. If most items wait for the meeting, your triage is sending too much to the board."
  - question: "Who should sit on the Architecture Board?"
    answer: "A small group, usually five to eight people: the head of architecture as chair, domain or lead architects, a senior security representative, someone from operations or service management, and a senior business or product leader. Invite the project's own architect for their item."
  - question: "Do we need TOGAF certification to do this?"
    answer: "No. TOGAF is a useful reference for structure and vocabulary, and certification helps a team share that vocabulary, but you can build good governance without anyone being certified."
  - question: "Can a small team do architecture governance?"
    answer: "Yes, and it should stay light: a short list of principles, decisions written as ADRs in the repository, and a regular design conversation. Add a formal board only when the number and cost of decisions justify it."
  - question: "How do we handle urgent decisions?"
    answer: "Write an emergency route into the charter: the chair and one other board member can approve, the decision is recorded as an ADR within two working days, and the full board reviews it at its next meeting."
  - question: "How long until governance pays off?"
    answer: "Decision speed and early risk spotting improve within the first quarter if triage works. Fewer duplicate systems and less new technical debt show over 12 to 24 months, so report both kinds of measure."
  - question: "ArchiMate or C4 for governance?"
    answer: "Both, for different readers. ArchiMate suits the enterprise view and traceability from motivation to implementation. C4 suits solution teams describing one system. Many teams model governance in ArchiMate and ask projects for C4 diagrams in their designs."
  - question: "What should an architecture dispensation include?"
    answer: "What the project is departing from, why, the risk and how it's reduced, who owns it, the conditions, and an expiry date by which the project either conforms or comes back for a new decision."
  - question: "Is architecture governance the same as IT governance?"
    answer: "No. IT governance covers how IT as a whole is directed, invested in and controlled. Architecture governance is one part of it, focused on architecture decisions and how they're followed through."
---

# How to Build an Architecture Governance Framework (with TOGAF and ArchiMate)

Most organisations don't set out to build governance. They get there after the third tool that does the same job, the security problem found the week before go-live, or the system nobody can explain because the person who chose it has left. Architecture governance is the fix for those problems, and done well it makes delivery faster, not slower.

This guide covers the whole job: what architecture governance is and isn't, the outcomes that justify it, how much you need, and a step-by-step plan to build, launch and run a framework people actually use. It uses the TOGAF Standard as a reference and ArchiMate to model the framework, and follows a fictional retailer, **Contoso Retail**, from first conversation to first quarterly report. Every template and tool mentioned is free on this site.

## What architecture governance is, and isn't

**Architecture governance** is the set of rules, roles and routines that decide how architecture decisions get made, who makes them, what evidence they need, and how you check they were followed through into what was built. It answers three questions for any significant technology choice: *who decides?*, *against what?* and *how do we know it happened?*

It helps to separate it from things it's often confused with:

- **Management** is doing the work: designing, building and running systems. Governance sets direction and checks; management delivers. When an architecture board starts designing systems itself, it has become management, and usually a bottleneck.
- **IT governance** covers how IT as a whole is directed and controlled: investment, value, risk, performance. Frameworks such as COBIT describe it, and COBIT draws the same line between governance and management. Architecture governance is one part of IT governance.
- **Corporate governance** is the board of directors, audit and risk at company level. IT governance sits inside it.

::walkthrough fig-governance-nesting 1

The goal in one line: **architecture decisions are made well, quickly and consistently, and they are followed through into what gets built.** Every part of the framework below should serve that sentence. If a meeting, form or rule doesn't, drop it.

## Why it matters: the outcomes

Lead with outcomes when you ask for support. Nobody funds "governance"; they fund fewer surprises and lower costs. A working framework delivers:

- **Fewer duplicate systems and integrations.** Before buying or building, someone checks what already exists. Three reporting tools become one, and the licence and support savings are real money.
- **Less new technical debt.** Shortcuts are still allowed, but they are recorded, owned and given an end date instead of becoming permanent. (Our guide to [managing technical debt](https://techieshelp.com/articles/managing-technical-debt) covers the other side.)
- **Faster, more consistent decisions.** Teams know which decisions they can make themselves, what the standards are, and how long a review takes. That predictability is usually worth more than the review itself.
- **Evidence for audit and regulators.** When an auditor asks why customer data is stored where it is, you can show the decision, who made it, the options considered and the risks accepted.
- **Risk spotted before build, not after.** Security, data protection, resilience and integration questions get asked at design time, when changes are cheap.
- **Cost avoided.** The most valuable decision a board makes is often "no, use what we have".

### Symptoms that you need it

You probably need more governance than you have if several of these sound familiar:

- Three tools do one job, and each has a team that defends it.
- Projects discover security, data or integration problems at go-live.
- Nobody knows why a system was built the way it was, and the people who knew have left.
- Unsupported technology turns up by accident. (The [IT Calendar](https://techieshelp.com/apps/it-deadline-calendar) shows end-of-support dates across your estate, and our list of [IT end-of-support dates](https://techieshelp.com/articles/it-end-of-support-dates) covers the big ones.)
- Every project argues the same questions from scratch: which cloud services, which integration pattern, which identity approach.
- Exceptions granted years ago are still running, and nobody owns them.

## When to build it, and how much

Governance has a cost: people's time, waiting, paperwork. The right amount is the least that reliably prevents the problems above.

### Triggers

Common moments to start, or to formalise what you have:

- **Growth:** more teams making decisions independently than one architect can follow.
- **Mergers and acquisitions:** two estates, overlapping systems, and decisions about which to keep.
- **Cloud migration:** a flood of new services and patterns that need consistent choices.
- **A regulatory push:** new obligations that need evidence of how decisions were made.
- **A large programme:** a multi-year change that needs decisions to stay consistent across many projects.
- **Repeated failures:** the same kind of problem found late, more than twice.

### Right-sizing

| Organisation | What governance looks like | Decision bodies | Artefacts |
|---|---|---|---|
| **Small** (up to about 50 IT staff) | A fortnightly design review, light and conversational | The lead architect plus whoever owns the decision | 10–15 principles, ADRs in the repository, a short standards list |
| **Medium** (50–500) | A design authority with review tiers, and a monthly board for big decisions | Design authority (weekly or async), Architecture Board (monthly) | Charter, principles, standards and reference architectures, review tiers, ADR log, dispensation register, a repository |
| **Large or federated** (500+, several divisions) | An enterprise board plus domain design authorities, contracts for major programmes, compliance reporting | Enterprise Architecture Board, domain design authorities, programme design authorities | All of the above, plus architecture contracts, compliance reviews at stage gates, a modelled repository, quarterly reporting to IT governance |

### When not to build a formal framework

A ten-person product team does not need an Architecture Board. It needs decisions written down as [architecture decision records](https://techieshelp.com/articles/architecture-decision-records-guide), a few principles everyone agrees with, and a weekly conversation about anything hard to reverse. Formal governance in a small team usually becomes theatre: meetings that approve what was already decided. Grow into a framework when the number of teams, the cost of decisions or outside scrutiny makes it worthwhile.

## The building blocks of a framework

Every framework, at any size, is built from the same eight blocks. The rest of this guide builds them for Contoso Retail.

1. **Mandate and sponsor.** A senior sponsor (usually the CIO or CTO) who gives the framework authority and backs its decisions.
2. **Principles.** Ten to fifteen lasting rules of thumb, each with a rationale and implications. See [writing architecture principles](https://techieshelp.com/articles/writing-architecture-principles).
3. **Standards and reference architectures.** The specific choices that follow from the principles: approved technologies, patterns and lifecycle rules.
4. **Decision rights and bodies.** Who can decide what: teams, the design authority, the Architecture Board, and when something escalates.
5. **Processes.** Intake and triage, review, decisions, dispensations (approved exceptions), architecture contracts, compliance checks, and hand-off to change management.
6. **The architecture repository.** Where principles, standards, models, decisions and exceptions live, so anyone can find them.
7. **Metrics and reporting.** A few measures that show whether governance is working, reported regularly.
8. **People and skills.** Architects who can review constructively, chairs who run good meetings, and enough time set aside to do it.

::walkthrough fig-governance-building-blocks 1

## The TOGAF lens: where governance lives in TOGAF

The TOGAF Standard, 10th Edition, from The Open Group, is the most widely used enterprise architecture framework. In this edition the standard is split into **Fundamental Content** (the universal concepts) and **Series Guides** (practical guidance for particular situations). Almost all the governance material sits in one Fundamental Content document, *Enterprise Architecture Capability and Governance*, which covers establishing an architecture capability, the architecture governance framework, the Architecture Board, architecture contracts and architecture compliance.

TOGAF is large, and few organisations use all of it. Treat it as a reference library: take the parts below, in your own words, and leave the rest until you need it. For a quick tour, see our [TOGAF ADM reference page](https://techieshelp.com/reference/togaf) and the [TOGAF ADM cheat sheet](https://techieshelp.com/cheat-sheets/togaf-adm).

### The Preliminary phase: setting up the capability

TOGAF's Architecture Development Method (ADM) starts with a **Preliminary phase** before the familiar A to H cycle. It's where an organisation decides how it will do architecture at all: scope, the team, principles, the framework it will tailor, and the governance that will apply. In other words, building your governance framework *is* the Preliminary phase. Most of the "Step by step" section of this guide is Preliminary-phase work.

### The ADM as a whole, and requirements management

The ADM is a cycle: vision (A), business, information systems and technology architecture (B to D), opportunities and migration planning (E and F), then implementation governance (G) and architecture change management (H), with **requirements management** at the centre feeding every phase. Governance runs through all of it, but two phases are where it meets delivery.

::walkthrough togaf-adm-cycle 7

- **Phase G, Implementation Governance**, is where architecture meets the projects building it. The architecture team checks that what's being built matches what was agreed, through compliance reviews and architecture contracts, and handles requests to depart from it.
- **Phase H, Architecture Change Management**, keeps the architecture, and the governance framework itself, current. When technology, business needs or lessons learned change, Phase H decides whether that's a small update or the start of a new cycle.

The [TOGAF in 5 minutes](https://techieshelp.com/walkthroughs/togaf-in-5-minutes), [ADM cycle](https://techieshelp.com/walkthroughs/togaf-adm-cycle) and [Phase A](https://techieshelp.com/walkthroughs/togaf-phase-a) walkthroughs show these step by step.

### The Architecture Board

TOGAF describes an **Architecture Board**: a cross-organisation group that owns the architecture and oversees its implementation. In our words, its job is to:

- keep architecture decisions consistent across projects and over time;
- own and approve principles, standards and reference architectures;
- decide the significant, hard-to-reverse questions that teams and design authorities escalate;
- approve or refuse requests to depart from the architecture, with conditions;
- watch compliance, and act when projects drift;
- report to IT governance on how the architecture is doing.

Keep the board small enough to decide (five to eight members is typical), give it a written charter, and give it a clear sponsor. A board that only advises gets ignored.

### Architecture compliance: graded, not pass or fail

One of TOGAF's most useful ideas is that compliance isn't a yes or no. It describes **levels of conformance** between what a specification says and what a project implements. The level depends on two questions: *does the implementation cover everything the specification asks for?* and *does it add things the specification doesn't cover?* Plus a third check: *is anything implemented in a way that contradicts the specification?*

The six level names are **Irrelevant**, **Consistent**, **Compliant**, **Conformant**, **Fully Conformant** and **Non-conformant**. In plain terms:

| Level | What it means, in our words | Typical response |
|---|---|---|
| Irrelevant | The project has nothing in common with the specification | Check the specification was the right one to review against |
| Consistent | Some features follow the specification correctly, some required ones are missing, and it adds things the specification doesn't cover | Agree a plan for the missing parts and review the additions |
| Compliant | Everything it does is covered by the specification and done correctly, but some required features are missing | Usually acceptable for a phased delivery; record what comes later |
| Conformant | All required features are there and correct, plus some extras outside the specification | Review the extras: should they become standard, or be removed? |
| Fully Conformant | The implementation and the specification match completely | Approve |
| Non-conformant | Something is implemented in a way that contradicts the specification | Fix it, or request a dispensation |

**Worked example.** Contoso Retail's specification for customer-facing web apps says: sign-in through the company identity provider, data in an approved database, logs to the central platform. The new returns portal uses the identity provider correctly and sends logs centrally, but stores data in a database that isn't on the approved list, and adds a feature-flag service nobody specified. Because the database choice contradicts the standard, the project is **non-conformant** on that point. It can fix it or request a dispensation; the feature-flag service is an extra to review, and might become a new standard.

::walkthrough arb-decision-flow 4

TOGAF describes a formal **compliance review**: someone requests it, the scope and checklists are tailored, the project is assessed, findings are discussed and the result is signed off by the board. TOGAF publishes example checklists by area (infrastructure, applications, information, security, operations and more). Use them for inspiration, but write your own shorter list, or start from our [Architecture Compliance Review checklist](https://techieshelp.com/templates/architecture-compliance-review), which scores each area with these levels.

### Dispensations: approved exceptions

When a project needs to depart from the architecture, TOGAF calls the approved exception a **dispensation**. Recording dispensations turns quiet drift into visible, owned decisions, and shows where the architecture itself may need to change. Our strong recommendation: **every dispensation has an expiry date and an owner**, and the board reviews expiring ones every month. An exception with no end date is just a new standard nobody agreed. The [Architecture Dispensation Request](https://techieshelp.com/templates/architecture-dispensation-request) template has a field for each of these.

::walkthrough arb-decision-flow 7

### Architecture contracts

An **architecture contract** is an agreement between the people commissioning architecture and the people delivering it about what will be built, to what quality, and how it will be checked. TOGAF describes several kinds: the Statement of Architecture Work agreed in Phase A, contracts with design and development partners, and an agreement between the architecture function and the business stakeholders who will build and deploy the solution, drawn up once the migration plan is agreed.

For most organisations a lightweight version is enough, especially for agile teams: a one-page agreement that lists what the project commits to (the standards it follows, the decisions it records, the reviews it attends), what architecture provides in return (patterns, review slots, a decision within an agreed time), the checkpoints, and who signs it. Our [Architecture Contract](https://techieshelp.com/templates/architecture-contract) template is that one-pager.

### The Architecture Repository and Enterprise Continuum

TOGAF's **Architecture Repository** is where architecture work is stored, and the **Enterprise Continuum** is a way of classifying it, from generic reference models to your organisation's specific solutions. In practice, decide where these live and make them easy to find:

- the principles, standards and reference architectures;
- the governance charter and terms of reference;
- the architecture model (current state, target state, roadmaps);
- the decision log (ADRs) and the dispensation register;
- compliance review results and board minutes;
- design documents for major projects.

The [Architecture repository and continuum walkthrough](https://techieshelp.com/walkthroughs/architecture-repository-continuum) explains the idea in five minutes.

### Be candid: tailor TOGAF

TOGAF is deliberately comprehensive, and following all of it would bury most organisations. Its own guidance is that you tailor it. A sensible starting set for governance is: the Preliminary phase thinking, principles, an Architecture Board, compliance levels, dispensations and lightweight contracts. Add more only when a real problem calls for it.

## The ArchiMate lens: modelling the framework

ArchiMate, also from The Open Group, is a modelling language for enterprise architecture. Version 4 was published in 2026 and simplifies the language from 60 concepts to 42 (our [ArchiMate 3.2 to 4 changes cheat sheet](https://techieshelp.com/cheat-sheets/archimate-3-2-to-4-changes) lists every change). The diagrams in this guide use ArchiMate 4 element names.

### Why model governance at all?

Two reasons. **Traceability:** you can follow a line from a business driver, through a principle and requirement, to the decision that addressed it and the system that implements it. **Impact analysis:** when something changes (a regulation, a supplier, an end-of-support date), you can see which goals, decisions and systems it touches. A framework kept in documents alone can't answer "what depends on this decision?".

### The elements you need

You need only a small part of the language:

- **Motivation elements** for the *why*: Stakeholder (the CIO, the CFO), Driver (audit findings), Assessment (what's actually wrong), Goal, Outcome, Principle and Requirement. In ArchiMate 4, Constraint was removed; model a constraint as a Requirement.
- **Business-domain and Common elements** for the governance operating model: the Architecture Board and design authority as **Roles**, the review as a **Process**, "design submitted" as an **Event**, and ADRs, dispensations and contracts as **Business Objects**. In ArchiMate 4, the business, application and technology versions of Process, Role and Event merged into generic Common-domain elements; whoever is assigned to them shows which domain they belong to.
- **Implementation and migration elements** for the rollout: Work Package, Deliverable and Plateau. ArchiMate 4 removed Gap; describe the difference between two plateaus with an Assessment instead.

Check element names and allowed relationships against our [ArchiMate 4 notation cheat sheet](https://techieshelp.com/cheat-sheets/archimate-4-notation). If your models are still in 3.2, the [ArchiMate 4 Converter](https://techieshelp.com/apps/archimate-4-converter) shows exactly what changes.

### Useful views

ArchiMate defines viewpoints as views aimed at particular stakeholders and concerns. ArchiMate 3.2's example viewpoints include Stakeholder, Motivation, Goal Realization, Requirements Realization and Implementation and Migration views, and these four kinds of view cover governance well. Check how your modelling tool presents viewpoints for version 4.

### Four worked Contoso Retail views

**1. Motivation: why Contoso needs governance.** Two stakeholders, two drivers, the assessments behind them, the goal and outcome, and the principle and requirement that realise them.

::walkthrough fig-contoso-motivation 1

**2. The governance process.** A submitted design triggers triage, review and a decision; roles are assigned to each step, and the decision writes an ADR and, where needed, a dispensation that the delivery-gate check reads.

::walkthrough fig-contoso-governance-process 1

**3. Decision traceability.** A requirement, the decision that addressed it, the system that realises it, and a time-limited exception for a legacy app, all linked, so anyone can follow the chain either way.

::walkthrough fig-contoso-traceability 1

**4. The 90-day rollout.** Plateaus from no governance to running governance, the work packages that get there, and their deliverables.

::walkthrough fig-contoso-rollout 1

**Open these views in Diagram Studio:** the [Contoso Retail governance model](https://techieshelp.com/studio#template=sample-governance-contoso-retail) opens this article’s six ArchiMate figures as one ArchiMate 4 project you can edit and export.

Draw your own versions in [Diagram Studio](https://techieshelp.com/studio), or start from the [ArchiMate and C4 diagram kit](https://techieshelp.com/templates/archimate-c4-diagram-kit). The [ArchiMate in 5 minutes](https://techieshelp.com/walkthroughs/archimate-in-5-minutes), [business process in ArchiMate](https://techieshelp.com/walkthroughs/business-process-in-archimate), [capability to application map](https://techieshelp.com/walkthroughs/capability-to-application-map), [baseline to target architecture](https://techieshelp.com/walkthroughs/baseline-to-target-architecture) and [application portfolio over time](https://techieshelp.com/walkthroughs/application-portfolio-time) walkthroughs show the techniques.

### C4 alongside ArchiMate

ArchiMate is good for the enterprise view and governance traceability, but heavy for describing one system. The C4 model suits solution teams: context, containers, components. A common split is ArchiMate for the governance model and enterprise landscape, and C4 diagrams in each project's design document. See [C4 vs ArchiMate](https://techieshelp.com/articles/c4-vs-archimate-architecture-diagrams) and the [C4 model cheat sheet](https://techieshelp.com/cheat-sheets/c4-model).

## Step by step: building the framework

Ten steps. Each lists **what** to do, **who** does it, the **output**, the **template or tool** that helps, and the most common **pitfall**. Contoso Retail's choices are shown as examples.

### 1. Secure a mandate and a sponsor

- **What:** agree the problem governance will solve, the scope (which decisions, which teams), and who sponsors it. Write a one-page case using the symptoms and outcomes above, with two or three real examples from your own organisation.
- **Who:** the head of architecture, with the CIO or CTO as sponsor.
- **Output:** a signed-off mandate: problem, scope, sponsor, the first measures of success.
- **Template:** [Business Case](https://techieshelp.com/templates/business-case).
- **Pitfall:** starting without a sponsor who will back an uncomfortable decision. Governance with no authority is advice.

*Contoso:* the CIO sponsors it after an audit finding and a go-live delayed by a security review. Scope: all customer-facing and finance systems, plus anything over £100,000 or crossing two domains.

### 2. Assess the current state

- **What:** find out how decisions are made today. Interview stakeholders, list existing principles, standards and decision records (however informal), collect the pain points, and find the decisions that went badly.
- **Who:** an architect, over two or three weeks.
- **Output:** a stakeholder map and a short current-state report.
- **Tool:** draw the stakeholder map as an ArchiMate motivation view (see above) in [Diagram Studio](https://techieshelp.com/studio).
- **Pitfall:** designing the framework before understanding where decisions actually get stuck.

### 3. Choose the operating model and decision rights

- **What:** decide how governance is organised. **Central** (one board decides most things) suits small and medium organisations. **Federated** (domain design authorities decide most things, a central board sets rules and handles cross-domain decisions) suits large ones. **Hub-and-spoke** sits between them: a central team with architects embedded in domains. Then write down who is responsible, accountable, consulted and informed for each kind of decision.
- **Who:** head of architecture with the sponsor and domain leads.
- **Output:** an operating model and a decision-rights RACI.
- **Tool:** [RACI Matrix Builder](https://techieshelp.com/apps/raci-matrix-builder) (and our [RACI guide](https://techieshelp.com/articles/raci-matrix-guide)).
- **Pitfall:** two bodies both thinking they're accountable for the same decision.

*Contoso's decision rights (simplified):*

| Decision | Product team | Lead architect | Design authority | Architecture Board | CIO |
|---|---|---|---|---|---|
| Use an approved pattern | A/R | I | I | – | – |
| Add a new library or SaaS tool in one domain | R | C | A | I | – |
| New integration between domains | R | C | R | A | I |
| New platform, or anything hard to reverse | R | C | C | A | I |
| Exception to a standard (dispensation) | R | C | C | A | I |
| Change to principles or standards | C | R | C | A | I |
| Overrule the board | – | – | – | C | A |

### 4. Write the principles

- **What:** ten to fifteen principles, each with a statement, rationale and implications. Cover business, data, application, technology and security. Make each one decide something.
- **Who:** architects, agreed with IT leadership.
- **Output:** a published set of principles.
- **Template and tool:** [Architecture Principles](https://techieshelp.com/templates/architecture-principles) template and [Architecture Principles Generator](https://techieshelp.com/apps/architecture-principles). Read [writing architecture principles](https://techieshelp.com/articles/writing-architecture-principles) first.
- **Pitfall:** principles as slogans. "We value quality" decides nothing.

*Contoso's first five:* reuse before buy, buy before build; one customer record; managed services by default; secure by design (identity through the company provider); data stays in the UK and EU.

### 5. Set standards, reference architectures and lifecycle rules

- **What:** turn principles into specific choices: approved and retiring technologies, preferred patterns (integration, identity, hosting), and rules for products nearing end of support.
- **Who:** domain architects, with engineering leads.
- **Output:** a standards list or tech radar, three to five reference architectures, lifecycle rules.
- **Templates and tools:** [Tech Radar](https://techieshelp.com/templates/tech-radar) template; the [IT Calendar](https://techieshelp.com/apps/it-deadline-calendar) for end-of-life dates; the [Well-Architected review](https://techieshelp.com/articles/well-architected-review-six-pillars) as a reference for cloud designs.
- **Pitfall:** a 200-line standards catalogue nobody maintains. Start with what projects ask about most.

### 6. Stand up the review bodies

- **What:** write a charter or terms of reference: purpose, scope, membership, quorum, cadence, decision rights, service levels, escalation and the emergency route. Set **review tiers** so most work never waits for a meeting.
- **Who:** head of architecture (chair), with the sponsor approving.
- **Output:** a charter, a membership list, a calendar and a triage table.
- **Templates:** the [Architecture Governance Charter](https://techieshelp.com/templates/architecture-governance-charter) for the terms of reference, and an [Architecture Review Board Pack](https://techieshelp.com/templates/architecture-review-board-pack) for each meeting.
- **Pitfall:** sending everything to the board. If the board reviews more than about five items a meeting, triage is too generous.

*Contoso's review tiers:*

| Tier | Triage rule | Who reviews | How | Service level |
|---|---|---|---|---|
| 1. Self-assess | Uses an approved pattern, no new technology, low risk | The team, with a short checklist | ADR in the repository, lead architect informed | Same day |
| 2. Design authority | New technology, data or integration within one domain, or medium risk | Design authority | Asynchronous review of the design document | 5 working days |
| 3. Architecture Board | Hard to reverse, crosses domains, over £100,000, or needs a dispensation | Architecture Board | Board meeting with a board pack | Decision within 10 working days of a complete submission |

::walkthrough fig-review-tiers 1

### 7. Define the processes

- **What:** write each process on a page, from start to finish:
  1. **Intake and triage:** one front door (a form or ticket), triaged within two days into a tier.
  2. **Review:** against principles, standards and a short checklist for that tier.
  3. **Decision:** approve, approve with conditions, request changes, or refuse, **recorded as an ADR** with the options considered and the consequences.
  4. **Dispensation:** if an exception is approved, record it with an owner, conditions and an **expiry date**.
  5. **Architecture contract:** for large projects, a one-page agreement of what the project commits to and what architecture provides.
  6. **Compliance checks:** at delivery stage gates (before build, before go-live), check the design still matches the decision.
  7. **Hand-off to change management:** approved changes go to the change process for scheduling and risk; the CAB decides *when*, not *what*.
- **Who:** head of architecture, with project and service management.
- **Output:** a process page per step, and the forms behind them.
- **Templates and tools:** [ADR Generator](https://techieshelp.com/apps/adr-generator) and [ADR template](https://techieshelp.com/templates/architecture-decision-record); [Dispensation Request](https://techieshelp.com/templates/architecture-dispensation-request), [Architecture Contract](https://techieshelp.com/templates/architecture-contract) and [Compliance Review checklist](https://techieshelp.com/templates/architecture-compliance-review); [Change Request](https://techieshelp.com/templates/change-request) template; [Change Risk Assessment](https://techieshelp.com/apps/change-risk-assessment) for the CAB hand-off; [Decision Matrix](https://techieshelp.com/apps/decision-matrix) when options are close.
- **Pitfall:** a process only the architecture team understands. Test it with a project manager.

### 8. Set up the repository

- **What:** decide where each thing lives and link them. A typical split: the architecture model in a modelling tool (or Diagram Studio), ADRs in each product's code repository plus a central index, the dispensation register and board minutes on the wiki, design documents in a standard place per project.
- **Who:** an architect, with a wiki or tooling owner.
- **Output:** a repository map on one page, and templates in place.
- **Templates:** [Solution Architecture Document](https://techieshelp.com/templates/solution-architecture-document), [arc42](https://techieshelp.com/templates/arc42-architecture-document), [High-Level Design](https://techieshelp.com/templates/high-level-design), [Low-Level Design](https://techieshelp.com/templates/low-level-design).
- **Pitfall:** a repository that becomes a graveyard. If it isn't used in reviews, it won't be kept up to date.

### 9. Define metrics and reporting

- **What:** choose six to eight measures (see the outcomes section), agree targets, and decide who reports them and when.
- **Who:** head of architecture.
- **Output:** a metrics definition and a quarterly report outline.
- **Template:** [Quarterly IT Update](https://techieshelp.com/templates/quarterly-it-update).
- **Pitfall:** measuring activity (meetings held, documents reviewed) instead of outcomes.

### 10. Pilot, adjust, then scale

- **What:** run the framework with two or three real projects of different sizes. Collect feedback after each review, fix what slowed people down, then open it to everyone.
- **Who:** the whole governance team, with the pilot projects.
- **Output:** a lessons-learned note and version 1.1 of the charter and processes.
- **Pitfall:** launching to everyone at once, and discovering the triage rules don't work with 40 projects watching.

### The 90-day rollout

| Weeks | Focus | Outputs |
|---|---|---|
| 1–2 | Mandate and current state | Signed mandate, stakeholder map, list of pain points and existing decisions |
| 3–6 | Design the framework | Operating model, RACI, principles, first standards, charter, review tiers, process pages, repository map |
| 7–10 | Pilot | Two or three pilot reviews, first ADRs and dispensations, feedback, revised charter |
| 11–13 | Launch and report | Communication to all teams, intake open, first metrics, first quarterly report |

## Running it day to day

### A worked review at Contoso Retail

The loyalty team wants to replace the loyalty app's customer table with a new **Customer Data Platform** (CDP), a SaaS product that will hold one customer record across the web shop, stores and loyalty.

1. **Intake and triage.** The team submits the design. It's a new platform, crosses three domains and costs more than £100,000, so the lead architect triages it to **tier 3**.
2. **The board pack.** The team fills in the board pack: the problem, three options (extend the existing CRM, build in-house, buy a CDP), a weighted comparison, risks, the data flows and a C4 context diagram. The design authority does a pre-review and flags two questions: data residency, and what happens to the old loyalty app.
3. **The meeting.** Fifteen minutes on the item. The board confirms the CDP keeps data in the UK and EU (principle five), and that it uses the company identity provider. It notes that the old loyalty app can't move to the CDP until its replacement ships next year.
4. **The decision.** Approved with conditions, recorded as **ADR-017: adopt a Customer Data Platform**, with the options, the reasons and the consequences.
5. **The dispensation.** The loyalty app may keep its own customer table until **30 June 2027** (dispensation D-004), owned by the loyalty product manager, on condition that it syncs nightly with the CDP. The board will review it in June.
6. **Follow-up.** The compliance check before go-live confirms the design still matches ADR-017. In June, the board checks D-004: either the app has moved, or the team asks for a new decision.

::walkthrough arb-decision-flow 6

### Running the meeting well

- **Send the pack three working days ahead**, and expect members to have read it. Use the meeting for discussion and decisions, not presentations.
- **Time-box each item** (15 to 30 minutes) and keep a visible decision log.
- **Decide in the meeting** wherever possible. "Come back next month" costs a project a month; use "approve with conditions" instead.
- **Publish decisions within two working days**: the ADR, any dispensation, actions with owners.
- **Rotate a note-taker**, and never let the chair also take minutes.

### Asynchronous reviews

Most tier 2 reviews work better without a meeting: the design document goes to two named reviewers, comments go in the document, and the design authority lead records the decision. Set a service level (five working days at Contoso) and escalate to a short call only when reviewers disagree.

### Keeping decisions findable

A decision nobody can find is a decision that will be made again. Give each ADR a number, a status (proposed, accepted, superseded) and links to what it supersedes. Keep a central index even if ADRs live in each product's repository. Our [ADR guide](https://techieshelp.com/articles/architecture-decision-records-guide) covers formats.

## Governance in agile, DevOps and cloud teams

Agile teams often hear "governance" as "gates". The fix isn't less governance; it's governance that moves at the team's speed.

- **Guardrails, not gates.** Make the right thing the easy thing. **Paved roads** (supported platforms and templates) and **reference implementations** (a working example of the approved pattern) mean most teams never need a review.
- **Architecture fitness functions.** Automated checks that a property of the architecture still holds: dependency rules in the build, performance budgets in tests, no direct database access from the front end. They catch drift continuously instead of at a quarterly review.
- **Policy as code.** Cloud platforms can enforce standards automatically. Azure Policy can deny or audit resources that break your rules, and AWS Organizations service control policies (SCPs) set the maximum permissions accounts can use. Both turn standards into automated compliance; the [cloud policy evaluation walkthrough](https://techieshelp.com/walkthroughs/cloud-policy-evaluation-overview) shows how they're checked.
- **ADRs in the repository.** Decisions live next to the code they affect, reviewed in pull requests like any other change.
- **Review at the right moment.** Review before decisions that are hard to reverse (a new data store, a new platform, a public API), not at go-live. A review at go-live can only say no, too late.
- **Architects in teams.** In larger organisations, an architect who works with a few teams week to week prevents more problems than any board.

## Outcomes and how to measure them

Pick a few measures, set targets, and report them. Mix **leading** measures (which tell you early whether the process works) with **lagging** ones (which show whether it's paying off).

| Measure | Type | How to measure | Contoso's target after a year |
|---|---|---|---|
| Decision lead time | Leading | Working days from complete submission to recorded decision, by tier | Tier 2 within 5, tier 3 within 10, 90% of the time |
| Reviewed before build | Leading | % of in-scope projects reviewed before build starts | 90% or more |
| Open and expired dispensations | Leading | Count of open dispensations; count past their expiry date | No expired dispensations unreviewed |
| Repeat findings | Leading | The same finding raised on more than one project in a quarter | Falling; each repeat becomes a standard or a pattern |
| Duplicate capabilities removed | Lagging | Systems retired because another does the same job | Three retired in year one |
| Estate on supported technology | Lagging | % of systems on vendor-supported versions (the IT Calendar helps) | 95% or more |
| Technical debt trend | Lagging | Items recorded with owners and dates; items paid off | More paid off than added each quarter |
| Stakeholder satisfaction | Leading | A two-question survey after each review: was it useful, was it quick enough? | 4 out of 5 or better |

### The quarterly governance report

One page, every quarter, to the sponsor and IT governance:

1. **Headlines:** three sentences on what governance achieved and what's at risk.
2. **Decisions:** how many by tier, average lead time, the most significant decisions with links to their ADRs.
3. **Exceptions:** open dispensations, those expiring next quarter, any past expiry.
4. **Outcomes:** duplicates removed, supported-technology percentage, debt trend.
5. **Feedback and changes:** what reviewers and teams said, and what you're changing as a result.
6. **Asks:** decisions or support needed from the sponsor.

The [Quarterly IT Update](https://techieshelp.com/templates/quarterly-it-update) template has a slot for each.

## Common failure modes and how to avoid them

| Failure | What it looks like | The fix |
|---|---|---|
| **The ivory tower** | Architects write standards nobody asked for, far from delivery | Put architects in teams; base standards on questions projects actually ask |
| **The board as a blocker** | Projects wait weeks for a meeting slot | Review tiers, service levels, asynchronous reviews, "approve with conditions" |
| **Governance theatre** | Long templates, meetings that approve what was already done | Shorter packs, review earlier, measure outcomes not activity |
| **No teeth** | Decisions ignored without consequence | A sponsor who backs the board, compliance checks at stage gates, reporting to IT governance |
| **Principles as slogans** | "Quality first", "customer centric" | Every principle has implications that change a decision |
| **Reviewing too late** | Findings at go-live that can't be acted on | Triage at intake; review before hard-to-reverse decisions |
| **Waivers that never expire** | Exceptions from years ago still running | Expiry dates, owners, a monthly expiring-dispensations check |
| **No feedback loop** | Repeated findings, frustrated teams | Survey after each review; repeat findings become standards or patterns |
| **One person as the bottleneck** | Every decision waits for the chief architect | Delegate decision rights; deputies; design authorities for domains |

## A simple maturity model and self-assessment

Five levels, in our own words:

1. **Ad hoc:** decisions depend on who's in the room. Little is written down.
2. **Repeatable:** some reviews happen and some decisions are recorded, but it depends on individuals.
3. **Defined:** a charter, principles, standards, review tiers and processes exist and are followed by most projects.
4. **Measured:** metrics are reported regularly, and decisions are traceable from requirement to system.
5. **Improving:** feedback and metrics drive regular changes to the framework, and governance is mostly automated guardrails.

Score each statement 0 (no), 1 (partly) or 2 (yes):

| No. | Statement | Score |
|---|---|---|
| 1 | We have a named sponsor who backs governance decisions | |
| 2 | We have 10–15 written principles, each with implications | |
| 3 | Our standards and approved patterns are published and current | |
| 4 | Decision rights are written down (who decides what) | |
| 5 | Changes are triaged into review tiers, and most never reach a board | |
| 6 | Significant decisions are recorded as ADRs and are easy to find | |
| 7 | Every exception has an owner and an expiry date | |
| 8 | Large projects check compliance before build and before go-live | |
| 9 | We know which systems are near end of support | |
| 10 | We can trace a requirement to the decision and the system | |
| 11 | We report governance metrics at least quarterly | |
| 12 | We change the framework based on feedback at least yearly | |

**0–8:** ad hoc; start with steps 1, 4 and 7. **9–14:** repeatable; add review tiers and dispensation expiry. **15–19:** defined; add metrics and traceability. **20–22:** measured. **23–24:** improving; look at more automation.

## Your governance toolkit

**Templates:**

- [Architecture Governance Charter](https://techieshelp.com/templates/architecture-governance-charter)
- [Architecture Compliance Review checklist](https://techieshelp.com/templates/architecture-compliance-review)
- [Architecture Dispensation (Waiver) Request](https://techieshelp.com/templates/architecture-dispensation-request)
- [Architecture Contract](https://techieshelp.com/templates/architecture-contract)
- [Architecture Principles](https://techieshelp.com/templates/architecture-principles)
- [Architecture Review Board Pack](https://techieshelp.com/templates/architecture-review-board-pack)
- [Architecture Decision Record](https://techieshelp.com/templates/architecture-decision-record)
- [Business Case](https://techieshelp.com/templates/business-case)
- [Solution Architecture Document](https://techieshelp.com/templates/solution-architecture-document), [arc42 architecture document](https://techieshelp.com/templates/arc42-architecture-document), [High-Level Design](https://techieshelp.com/templates/high-level-design) and [Low-Level Design](https://techieshelp.com/templates/low-level-design)
- [Tech Radar](https://techieshelp.com/templates/tech-radar) and [IT Strategy Roadmap](https://techieshelp.com/templates/it-strategy-roadmap)
- [Change Request](https://techieshelp.com/templates/change-request) and [Project Initiation Document](https://techieshelp.com/templates/project-initiation-document)
- [Quarterly IT Update](https://techieshelp.com/templates/quarterly-it-update)
- [ArchiMate and C4 diagram kit](https://techieshelp.com/templates/archimate-c4-diagram-kit)

**Tools:**

- [ADR Generator](https://techieshelp.com/apps/adr-generator)
- [RACI Matrix Builder](https://techieshelp.com/apps/raci-matrix-builder)
- [Decision Matrix](https://techieshelp.com/apps/decision-matrix)
- [Change Risk Assessment](https://techieshelp.com/apps/change-risk-assessment)
- [Architecture Diagram Generator](https://techieshelp.com/apps/architecture-diagram-generator)
- [ArchiMate 4 Converter](https://techieshelp.com/apps/archimate-4-converter)
- [IT Calendar](https://techieshelp.com/apps/it-deadline-calendar)
- [Diagram Studio](https://techieshelp.com/studio), with this article's [Contoso Retail governance model](https://techieshelp.com/studio#template=sample-governance-contoso-retail)

**Cheat sheets:** [TOGAF ADM](https://techieshelp.com/cheat-sheets/togaf-adm) · [ArchiMate 4 notation](https://techieshelp.com/cheat-sheets/archimate-4-notation) · [ArchiMate 3.2 notation](https://techieshelp.com/cheat-sheets/archimate-notation) · [ArchiMate 3.2 to 4 changes](https://techieshelp.com/cheat-sheets/archimate-3-2-to-4-changes) · [C4 model](https://techieshelp.com/cheat-sheets/c4-model)

**Walkthroughs:** [TOGAF in 5 minutes](https://techieshelp.com/walkthroughs/togaf-in-5-minutes) · [The ADM cycle](https://techieshelp.com/walkthroughs/togaf-adm-cycle) · [Phase A](https://techieshelp.com/walkthroughs/togaf-phase-a) · [Architecture repository and continuum](https://techieshelp.com/walkthroughs/architecture-repository-continuum) · [An ARB decision](https://techieshelp.com/walkthroughs/arb-decision-flow) · [ArchiMate in 5 minutes](https://techieshelp.com/walkthroughs/archimate-in-5-minutes) · [Business process in ArchiMate](https://techieshelp.com/walkthroughs/business-process-in-archimate) · [Capability to application map](https://techieshelp.com/walkthroughs/capability-to-application-map) · [Baseline to target](https://techieshelp.com/walkthroughs/baseline-to-target-architecture) · [Application portfolio over time](https://techieshelp.com/walkthroughs/application-portfolio-time)

**Related articles:** [TOGAF ADM reference](https://techieshelp.com/reference/togaf) · [Writing architecture principles](https://techieshelp.com/articles/writing-architecture-principles) · [Architecture decision records](https://techieshelp.com/articles/architecture-decision-records-guide) · [Weighted decision matrix](https://techieshelp.com/articles/weighted-decision-matrix-guide) · [C4 vs ArchiMate](https://techieshelp.com/articles/c4-vs-archimate-architecture-diagrams) · [Managing technical debt](https://techieshelp.com/articles/managing-technical-debt) · [Well-Architected review](https://techieshelp.com/articles/well-architected-review-six-pillars) · [IT end-of-support dates](https://techieshelp.com/articles/it-end-of-support-dates)

## Sources

- The Open Group: [The TOGAF Standard, 10th Edition](https://pubs.opengroup.org/togaf-standard/) and its Fundamental Content document [Enterprise Architecture Capability and Governance](https://pubs.opengroup.org/togaf-standard/ea-capability-and-governance/index.html) (architecture governance, Architecture Board, architecture contracts, architecture compliance).
- The Open Group: [The TOGAF Standard, 10th Edition — A Pocket Guide: Fundamental Content](https://pubs.opengroup.org/pocket-guides/togaf-pocket-guide/main/chap05.html).
- The Open Group: [ArchiMate 4 Specification](https://publications.opengroup.org/c260), and [ArchiMate 3.2 example viewpoints](https://pubs.opengroup.org/architecture/archimate3-doc/ch-Example-Viewpoints.html).
- ISO: [ISO/IEC/IEEE 42010:2022, Software, systems and enterprise — Architecture description](https://www.iso.org/standard/74393.html).
- ISACA: [COBIT](https://www.isaca.org/resources/cobit), for the distinction between IT governance and management.
- Microsoft: [What is Azure Policy?](https://learn.microsoft.com/en-us/azure/governance/policy/overview) · AWS: [Service control policies (SCPs)](https://docs.aws.amazon.com/organizations/latest/userguide/orgs_manage_policies_scps.html).

TOGAF® and ArchiMate® are registered trademarks of The Open Group. This guide is an independent explanation in our own words and isn't endorsed by The Open Group. Contoso Retail is a fictional organisation.
