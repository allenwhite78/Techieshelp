---
title: "The Data Product Canvas: A Data Product on One Page"
slug: data-product-canvas-guide
excerpt: "A data product isn't a table with a nicer name. It has consumers, an owner, a stable interface and promises it keeps. A one-page canvas is the quickest way to agree what those are before anyone builds anything."
inShort: "A data product has named consumers, an owner, a stable interface and promises it keeps; without a consumer it’s just a dataset. A one-page canvas agrees these before anything is built, with a contract for every output port and a review date and success measures so unused products can be retired."
category: data
tags: [data-engineering, documentation]
seoTitle: "Data Product Canvas: Design It on One Page | Techies Help"
metaDescription: "How to design a data product with a one-page canvas: purpose, consumers, input and output ports, service levels, governance, ownership and cost."
relatedApp: data-product-canvas
keyTakeaways:
  - "If you can't name a consumer and what they do with it, you have a dataset, not a product."
  - "Every output port needs a contract: schema, quality rules and service levels consumers can rely on."
  - "Give each product a review date and success measures, so you can retire the ones nobody uses."
faqs:
  - question: "Who should own a data product?"
    answer: "One accountable person in the business domain that understands the data, supported by a team that builds and runs it. Shared ownership usually means nobody decides."
  - question: "How many output ports should a product have?"
    answer: "As few as consumers need. Each port is a promise to maintain. A curated table plus one API or stream covers most products."
  - question: "Is the Open Data Product Standard worth using?"
    answer: "If your catalogue or marketplace supports it, yes: it gives products a consistent, machine-readable description. Even without tooling, its structure is a useful checklist."
---

# The Data Product Canvas: A Data Product on One Page

Data mesh and data product thinking ask teams to treat data like a product: built for consumers, owned, documented and supported. In practice, many "data products" are tables someone renamed. A canvas forces the conversation that makes the difference.

> **Fill one in:** The free [Data Product Canvas](https://techieshelp.com/apps/data-product-canvas) gives you the twelve blocks below with checks for common gaps, and exports Markdown, Open Data Product Standard YAML or a printable A3 canvas.

## The twelve blocks

**Purpose.** The problem it solves, in a sentence or two. "One trusted view of each customer, so teams stop reconciling three CRMs by hand."

**Consumers.** Named teams and what they use it for. If this block is empty, stop.

**Use cases.** The decisions or processes it feeds: a weekly churn list, a campaign audience, a finance report.

**Input ports.** The sources it reads and the contracts it depends on.

**Output ports.** How consumers get the data: a table, a view, an API, a stream, files or a dashboard. Each needs a contract.

**Data model.** The key entities and their grain: one row per customer, per order, per day.

**Service levels.** Freshness, availability and the quality rules consumers rely on.

**Governance.** Classification, whether it holds personal data, retention and how people get access.

**Ownership.** The accountable owner, the steward, the team and where to ask for help.

**Success measures.** How you'll know it's worth the cost: teams using it, hours saved, decisions supported.

**Cost and lifecycle.** What it costs to run, its status and when it's next reviewed.

**Limitations.** What it doesn't do. This saves more support time than any other block.

## Three types of product

**Source-aligned** products publish one system's data in a usable, documented form. **Aggregate** products combine sources, such as Customer 360. **Consumer-aligned** products are shaped for one use case, like a marketing segment feed. Knowing which you're building tells you who owns it and how stable it should be.

## Gaps to look for

- No named owner, or a committee.
- No consumers, or consumers who haven't been asked.
- Output ports with no contract.
- Personal data with no retention period or access process.
- No review date, so it outlives its usefulness.

## Standards

The Open Data Product Standard (ODPS) from the Bitol project, part of the Linux Foundation, describes a product's ports, team and support in YAML. Its sister standard, the Open Data Contract Standard (ODCS), describes each port's contract. Together they let catalogues and marketplaces treat products consistently.

Run the canvas in a workshop with the owner, two or three consumers and the engineers. An hour on the canvas saves weeks building something nobody needed.
