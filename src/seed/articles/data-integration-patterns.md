---
title: "Data Integration Patterns: Batch, CDC, Streaming or API?"
slug: data-integration-patterns
excerpt: "There's no single best way to move data. Batch, change data capture, streaming, APIs, files, federation and sharing each fit different sources, freshness needs and teams. Here's how to choose."
inShort: "Choose a data integration pattern per source: change data capture for core databases, managed connectors or APIs for SaaS, files for partners and streaming for events. Freshness and whether you need deletes narrow the choice fastest, and the simplest pattern that meets the need usually wins."
category: data
tags: [data-engineering, api]
seoTitle: "Data Integration Patterns: Batch to CDC | Techies Help"
metaDescription: "Compare data integration patterns: batch ETL, incremental loads, CDC, streaming, APIs, webhooks, file transfer, federation, data sharing and reverse ETL."
relatedApp: data-pattern-advisor
keyTakeaways:
  - "Choose per source: CDC for core databases, managed connectors or APIs for SaaS, files for partners, streaming for events."
  - "Freshness and whether you need deletes are the two questions that narrow the choice fastest."
  - "Simpler patterns win when they meet the need. Streaming is powerful but has the highest running cost in people and skills."
faqs:
  - question: "What's the difference between ETL and ELT?"
    answer: "ETL transforms data before loading it into the target. ELT loads raw data first and transforms it inside the warehouse or lakehouse, usually with SQL tools like dbt. ELT is the common default on cloud platforms."
  - question: "Does CDC put load on the source database?"
    answer: "Log-based CDC reads the transaction log rather than querying tables, so the load is small. It does need log access, enough log retention and usually some DBA involvement."
  - question: "When should I use an iPaaS like SnapLogic or MuleSoft?"
    answer: "When you're connecting many SaaS applications, orchestrating API calls or need business-friendly mapping and monitoring. For bulk analytics loads, a dedicated ELT or CDC tool is usually cheaper and faster."
---

# Data Integration Patterns: Batch, CDC, Streaming or API?

Most organisations move data in several ways at once, and that's fine. The mistake is picking one pattern for everything: streaming every source because a few need it, or running nightly batches for data people need within minutes.

> **Find your fit:** The free [Data Integration Pattern Advisor](https://techieshelp.com/apps/data-pattern-advisor) asks seven questions about direction, source, freshness, changes, volume and team, then ranks ten patterns with reasons.

## The patterns

**Scheduled batch (ETL/ELT).** Extract on a schedule, load, transform. Simple, cheap and easy to rerun. Data is as fresh as the last run.

**Incremental loads.** Each run fetches rows changed since the last high-water mark, using an `updated_at` column or increasing ID. Much lighter than full extracts, but it misses hard deletes and relies on the source updating timestamps reliably.

**Change data capture (CDC).** Reads inserts, updates and deletes from the database's transaction log, in near real time. Tools include Debezium, AWS DMS, Fivetran and native SQL Server CDC. It captures everything with little source load, but needs log access and care with schema changes.

**Event streaming.** Applications publish events to a durable log such as Kafka, Kinesis or Event Hubs, and many consumers read them independently within seconds. Powerful, but you take on schemas, partitions, retention and consumer lag.

**API-led integration.** An integration platform (SnapLogic, MuleSoft, Boomi, Logic Apps) calls and exposes APIs between systems. Ideal for SaaS and application-to-application flows. Not built for bulk volumes.

**Webhooks and queues.** The source pushes a notification when something happens and a queue buffers it. Fast and cheap, but webhooks can be missed, so pair them with periodic reconciliation.

**Managed file transfer.** Files land in SFTP or object storage on a schedule. The lowest common denominator with partners and legacy systems. Watch for partial files and unannounced format changes.

**Federation.** Query the source where it lives with Trino, Athena federated query or Fabric shortcuts. Good for occasional access, but every query hits the source.

**Zero-copy sharing.** Snowflake sharing, Delta Sharing, BigQuery Analytics Hub and OneLake shortcuts let another account read your live tables without a pipeline.

**Reverse ETL.** Pushes modelled warehouse data back into CRM, marketing and support tools.

## Five questions that decide it

1. **Which way is the data going?** Into the platform, back out to applications, between applications or to a partner.
2. **What is the source?** A database you run opens up CDC; a SaaS app usually means APIs or a managed connector.
3. **How fresh?** Daily suits batch. Minutes points to CDC or micro-batches. Seconds with many consumers points to streaming.
4. **Do you need deletes and history?** If yes, watermark-based incremental loads won't do; use CDC.
5. **Who will run it?** A small team should lean on managed services and avoid running its own streaming platform.

## Common combinations

- Core ERP or order database → CDC into the lakehouse.
- CRM and HR SaaS → managed connector or iPaaS, hourly or daily.
- Website and app events → streaming.
- Supplier stock files → SFTP into object storage, triggered on arrival.
- Customer segments back to marketing → reverse ETL.

Whatever you choose, build in retries, dead-letter handling and data contracts from the start. They matter more to reliability than the transport.
