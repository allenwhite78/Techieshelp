---
title: "What Goes in a High-Level Design (HLD) Document"
slug: high-level-design-document-template
excerpt: "A high-level design explains a solution well enough for a design authority to approve it and an operations team to run it. Here are the sections reviewers expect and how to keep the document short."
inShort: "A high-level design explains what is being built and why, while the low-level design says exactly how it’s configured. Reviewers expect scope, requirements, integrations, data, security, operations, costs, decisions and risks, ideally in diagrams and tables someone can review in under an hour."
category: architecture
tags: [documentation]
seoTitle: "High-Level Design (HLD) Document Template | Techies Help"
metaDescription: "What goes in a high-level design document: the sections a design authority expects, what to put in each, and how to keep an HLD short but complete."
relatedApp: hld-generator
keyTakeaways:
  - "An HLD explains what is being built and why; the low-level design explains exactly how it's configured."
  - "Reviewers look for scope, requirements, integrations, data, security, operations, costs, decisions and risks."
  - "Diagrams and tables beat paragraphs. Aim for a document someone can review in under an hour."
faqs:
  - question: "What is the difference between an HLD and an LLD?"
    answer: "The high-level design covers components, integrations, data flows and key decisions. The low-level design covers the detail needed to build it: IP addresses, server sizes, configuration settings and runbooks."
  - question: "How long should an HLD be?"
    answer: "For a typical project, 10 to 25 pages including diagrams. If it's much longer, move detail into the LLD or appendices."
  - question: "Do agile teams need an HLD?"
    answer: "They need the decisions and the big picture somewhere. Many teams keep a lighter, living version in the repository alongside architecture decision records."
---

# What Goes in a High-Level Design (HLD) Document

A high-level design (HLD) is the document a design authority reviews before a solution is built. It explains what the solution is, how the parts fit together, how it meets the requirements, and what it will cost to run. A good one gets approved quickly; a vague one gets sent back with a list of questions.

> **Generate the structure:** The free [Solution Design (HLD) Generator](https://techieshelp.com/apps/hld-generator) asks short questions and produces a Markdown HLD with every expected section, tracking what's still missing.

## The sections reviewers expect

1. **Overview:** the problem, the proposed solution, and the outcome, in a paragraph.
2. **Scope:** what's in, what's out, and assumptions.
3. **Stakeholders:** business owner, service owner, support teams.
4. **Requirements:** key functional requirements and the non-functional ones (availability, performance, recovery, security), with numbers.
5. **Solution:** a context diagram and a container or component diagram, with a table of components, responsibilities and technologies.
6. **Integrations:** every system it talks to, the protocol, direction, frequency and authentication.
7. **Data:** what's stored, classification, retention, residency, backup.
8. **Security:** identity and access, network controls, encryption, logging, and how it meets your standards.
9. **Infrastructure:** hosting, environments, regions, sizing.
10. **Operations:** monitoring, alerting, support model, patching, disaster recovery and how it's tested.
11. **Costs:** build and run costs, and who pays.
12. **Decisions:** the significant choices and why, ideally linked to ADRs.
13. **Risks and issues:** with owners and mitigations.

## Keep it readable

- **Lead with diagrams.** A C4 context and container diagram answers half the reviewers' questions.
- **Use tables** for components, integrations and requirements.
- **Link, don't paste:** point to the requirements catalogue, ADRs and security assessments rather than copying them in.
- **Mark what's unknown.** A clearly flagged TODO is better than a confident guess the reviewer has to unpick.

## What gets HLDs sent back

- No non-functional requirements, or ones without numbers.
- Integrations listed without authentication or data classification.
- No disaster recovery approach, or one that's never been tested.
- No running costs.
- Decisions stated without alternatives considered.

## After approval

Keep the HLD up to date as the build changes things, or at least record the changes as decisions. An HLD that doesn't match production is worse than none.

**[Open the Solution Design (HLD) Generator →](https://techieshelp.com/apps/hld-generator)**

Draw the diagrams with the [C4 & ArchiMate Diagram Generator](https://techieshelp.com/apps/architecture-diagram-generator), write measurable targets with the [Non-Functional Requirements Builder](https://techieshelp.com/apps/nfr-builder), and record decisions with the [ADR Generator](https://techieshelp.com/apps/adr-generator).
