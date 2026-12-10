---
title: "Data Contracts: Agreeing What a Dataset Promises"
slug: data-contracts-explained-odcs
excerpt: "Most data incidents start with an unannounced change upstream: a renamed column, a new status value, a late load. A data contract writes down what a dataset promises so producers and consumers can check it. Here's what goes in one and how to make it stick."
inShort: "A data contract writes down what a dataset promises: schema, meaning, quality, freshness and ownership. Every promise should have a check that runs in the pipeline before consumers see bad data, and breaking changes need a new major version and notice to consumers."
category: data
tags: [data-engineering, governance]
seoTitle: "Data Contracts Explained, With ODCS Examples | Techies Help"
metaDescription: "What a data contract is, what to include (schema, quality rules, freshness, ownership), the ODCS format, and how to enforce it in your pipelines."
relatedApp: data-contract-generator
keyTakeaways:
  - "A contract covers schema, meaning, quality, freshness and ownership, not just column types."
  - "Every promise should have a check behind it, run in the pipeline, before consumers see bad data."
  - "Version contracts: breaking changes need a new major version and notice to consumers."
faqs:
  - question: "Who owns a data contract?"
    answer: "The producing team owns it, because they control the data. Consumers should review it and be told about changes, but the producer is accountable for meeting it."
  - question: "Do I need special tools for data contracts?"
    answer: "No. A YAML file in version control plus SQL or dbt tests in the pipeline is enough to start. Tools such as the Data Contract CLI can validate ODCS files and run checks against your platform."
  - question: "How are data contracts different from a data catalogue?"
    answer: "A catalogue describes what exists. A contract is a commitment about what will stay true, with checks that fail when it isn't."
---

# Data Contracts: Agreeing What a Dataset Promises

A finance dashboard breaks on Monday morning. Over the weekend, the team that owns the orders table renamed `total` to `total_gbp` and added a new status, `part_refunded`. Nothing was wrong from their side. Nobody downstream knew.

Data contracts exist to stop this. They're a written, versioned agreement about what a dataset provides, with checks that prove it.

> **Write one:** The free [Data Contract Generator](https://techieshelp.com/apps/data-contract-generator) creates an Open Data Contract Standard YAML file, readable documentation, SQL quality checks and dbt tests from one form.

## What goes in a contract

**Purpose and usage.** What the data represents, what it's for, and how to use it: join keys, units, currencies, time zones. "Amounts are in GBP including VAT; timestamps are UTC" prevents a surprising number of mistakes.

**Schema.** Every column with its type, whether it's required, whether it's unique, the primary key, and a description. Allowed values for status-like columns.

**Classification.** Public, internal, confidential or restricted, and which columns hold personal data. This drives access control and retention.

**Quality rules.** Testable statements:

- at least 1,000 rows a day
- `order_id` is unique
- `customer_id` is never null
- `status` is one of placed, completed, cancelled, refunded
- `total_gbp` is between 0 and 100,000

**Service levels.** How fresh the data is (no more than 6 hours old), when it updates, how long it's kept and how available it is.

**Ownership and support.** The owning team, a contact, and where to ask questions.

## The Open Data Contract Standard

ODCS is an open YAML format for data contracts, maintained by the Bitol project under the Linux Foundation. Version 3 covers schema, quality rules, service levels, team and support in one file. Using a standard means tools can validate the contract, generate documentation and run the checks, and teams don't invent a new format each time.

A contract property looks like this:

```yaml
- name: order_id
  logicalType: string
  physicalType: VARCHAR(36)
  primaryKey: true
  required: true
  unique: true
  classification: internal
```

## Make every promise checkable

A contract that isn't enforced is documentation. Turn each quality rule and service level into a check that runs in the pipeline, ideally before data is published to consumers:

- SQL checks that return zero when the rule holds
- dbt tests (`not_null`, `unique`, `accepted_values`) and dbt model contracts that fail the build if column types change
- A freshness check that alerts when the newest row is older than promised

When a check fails, the producer finds out first, instead of the consumer finding out from a broken report.

## Versioning and change

Treat the contract like an API:

- **Patch** (1.2.0 → 1.2.1): wording, descriptions
- **Minor** (1.2 → 1.3): new optional columns, tighter guarantees
- **Major** (1.x → 2.0): removed or renamed columns, changed types or meanings, looser guarantees

Major changes need notice to known consumers, so keep a list of them in the contract. Running old and new versions side by side for a period gives everyone time to move.

## Start small

You don't need contracts for every table. Start with the datasets that feed finance, regulatory reporting or customer-facing products, where a silent change hurts most. One contract with real checks is worth more than fifty that nobody enforces.
