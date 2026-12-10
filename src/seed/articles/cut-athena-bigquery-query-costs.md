---
title: "Cutting Athena and BigQuery Query Costs"
slug: cut-athena-bigquery-query-costs
excerpt: "Pay-per-scan query engines are cheap until a dashboard refreshes every hour against an unpartitioned JSON table. Here's how Athena, BigQuery and Redshift Spectrum charge, and the four changes that usually cut the bill by ninety per cent or more."
inShort: "Athena and Redshift Spectrum charge for the bytes read from S3 as stored, so compression, Parquet and partitions cut costs directly; BigQuery on-demand charges for the uncompressed columns read. The biggest savings usually come from a columnar format, date partitions, naming columns instead of SELECT *, and caching frequent queries."
category: data
tags: [sql, cost]
seoTitle: "How to Cut Athena and BigQuery Query Costs | Techies Help"
metaDescription: "How Athena, BigQuery and Redshift Spectrum charge for data scanned, and how Parquet, date partitioning, fewer columns and caching cut the monthly bill."
relatedApp: query-cost-estimator
keyTakeaways:
  - "Athena and Spectrum charge for bytes read from S3 as stored, so compression, Parquet and partitions cut costs directly."
  - "BigQuery on-demand charges for the uncompressed size of the columns read, so columns and partitions matter but compression doesn't."
  - "Frequent queries, such as dashboards refreshing hourly, are usually where most of the money goes."
faqs:
  - question: "Does LIMIT reduce the amount scanned?"
    answer: "Usually not. Engines often read the whole table or partition before applying LIMIT, so a LIMIT 10 query can cost as much as the full query. Filter on partition columns instead."
  - question: "Are failed queries charged?"
    answer: "BigQuery doesn't charge for queries that fail or that are served from its results cache. Athena charges for data scanned by cancelled queries up to the point they stopped."
  - question: "When is capacity pricing cheaper than paying per scan?"
    answer: "When you scan a lot of data steadily every day. BigQuery editions and Athena capacity reservations charge for compute time instead of bytes, which can be cheaper for heavy, predictable workloads."
---

# Cutting Athena and BigQuery Query Costs

Serverless SQL engines bill for the data your queries read. That's great for occasional analysis and painful for repeated queries over badly laid-out data. Most of the savings come from a few changes to how data is stored and queried.

> **Price your workload:** The free [Query Scan Cost Estimator](https://techieshelp.com/apps/query-cost-estimator) models your tables and regular queries on Athena, BigQuery and Redshift Spectrum, and shows what each improvement saves.

## How they charge

| Engine | Price | Charged on |
| --- | --- | --- |
| Amazon Athena (SQL) | $5 per TB | Bytes read from S3, as stored; 10 MB minimum per query |
| Redshift Spectrum | $5 per TB | Bytes read from S3, as stored |
| BigQuery on-demand | $6.25 per TiB | Logical (uncompressed) bytes of the columns read; first TiB a month free |

The difference matters. On Athena, gzip-compressing a CSV file cuts the cost of reading it by roughly four times. On BigQuery's native storage, compression makes no difference to the query bill, but reading fewer columns does.

## 1. Use a columnar format

CSV and JSON are read whole: a query that needs two columns out of forty pays for all forty. Parquet and ORC store each column separately, so the engine reads only the columns the query uses, and they compress well.

Converting a large JSON table to Parquet is typically a one-off `CREATE TABLE AS SELECT` in Athena or a Glue job. For tables that are queried often, it pays back almost immediately.

## 2. Partition by date

Most queries ask about recent data: today, last week, this month. If the table is partitioned by date and queries filter on the partition column, the engine skips every other day's files. A query over seven days of a two-year table reads about 1% of it.

Two cautions: queries must filter on the partition column itself (not a function of it), and very fine partitions create many small files, which slows queries. Daily partitions suit most tables.

## 3. Name the columns

`SELECT *` reads every column. On columnar formats and BigQuery, naming the five columns you need can cut the cost by an order of magnitude. BigQuery shows the bytes a query will process before you run it, which is a good habit to check.

## 4. Don't repeat expensive queries

A dashboard that refreshes hourly runs its queries 730 times a month. If each scans 50 GB, that's 36 TB. Options:

- Pre-aggregate into a small summary table refreshed on a schedule
- Use the engine's results cache (BigQuery caches for 24 hours if the data hasn't changed; Athena can reuse results)
- Reduce the refresh rate to match how often the data actually changes

## Set guard rails

- **BigQuery:** set a maximum bytes billed per query and custom quotas per user or project.
- **Athena:** use workgroups with per-query data limits and separate workgroups per team for cost reporting.
- Tag workloads so the bill shows which team and dashboard is spending what.

Together, these changes regularly take a pay-per-scan bill from thousands a month to tens.
