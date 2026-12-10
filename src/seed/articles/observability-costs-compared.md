---
title: "Observability Costs: What Drives the Bill and How to Cut It"
slug: observability-costs-compared
excerpt: "Observability bills grow faster than the systems they watch. Here's how Datadog, New Relic, Grafana Cloud, CloudWatch and Azure Monitor charge, what really drives the cost, and the changes that save the most."
inShort: "Logs are usually the biggest observability cost, especially what you index for search, and high-cardinality labels can turn a few metrics into hundreds of thousands of billable series. Sample traces, archive cold logs to object storage and keep hot retention short to save the most."
category: sre
tags: [observability, cost]
seoTitle: "Observability Costs: Drivers and Savings | Techies Help"
metaDescription: "How Datadog, New Relic, Grafana Cloud, CloudWatch and Azure Monitor charge for logs, metrics and traces, and the changes that cut the bill most."
relatedApp: observability-cost
keyTakeaways:
  - "Logs are usually the biggest line: what you ingest, and especially what you index for search."
  - "High-cardinality labels turn a few metrics into hundreds of thousands of billable series."
  - "Sample traces, archive cold logs to object storage and keep hot retention short."
faqs:
  - question: "Which observability platform is cheapest?"
    answer: "It depends on your shape. Per-host pricing suits a few large hosts; per-GB pricing suits lots of small containers with modest logs. Model your own volumes rather than trusting headline prices."
  - question: "Is open source cheaper?"
    answer: "Prometheus, Loki, Tempo and OpenSearch have no licence fees, but you pay for servers, storage and the people to run them. For small teams a managed service is often cheaper overall."
  - question: "What is cardinality?"
    answer: "The number of unique label combinations on a metric. A metric labelled by user ID creates one series per user, and most platforms bill per series."
---

# Observability Costs: What Drives the Bill and How to Cut It

Observability spend has a habit of growing faster than the infrastructure it watches. More services mean more logs, more metrics, more traces, and every platform charges for volume in some form.

> **Estimate yours:** The free [Observability Cost Estimator](https://techieshelp.com/apps/observability-cost) prices the same hosts, logs, metrics, traces and users across five platforms, with a breakdown and ways to spend less.

## How the platforms charge

Each vendor uses different units, which makes comparison hard:

- **Datadog** charges per host for infrastructure and APM, then separately for log ingestion per GB and log indexing per million events, with the indexing rate rising for longer retention.
- **New Relic** charges for data ingested beyond a monthly free allowance, plus per-user fees for people who need full access. There's no per-host charge.
- **Grafana Cloud** charges per thousand active metric series and per GB for logs and traces, on top of a small platform fee, with free allowances.
- **Amazon CloudWatch** charges per GB of logs ingested and stored, per custom metric with tiered prices, and per trace for X-Ray.
- **Azure Monitor** charges per GB ingested into Log Analytics, with cheaper Basic and Auxiliary log plans and commitment tiers.

All of them change prices, so treat any comparison as a snapshot.

## What actually drives the bill

**Logs.** Volume is the usual culprit: debug logging left on in production, health-check access logs, full request bodies and stack traces repeated on every request. Indexing everything for search multiplies the cost.

**Metric cardinality.** A request-count metric labelled by status and route might be a few dozen series. Add a user ID or full URL label and it becomes hundreds of thousands, each billed.

**Traces.** Keeping every trace from a busy service is expensive and rarely needed.

**Retention.** Most investigations look at the last few days, but data is often kept hot for a month or more.

## What saves the most

1. **Filter at the source or pipeline.** Drop debug logs and noisy health checks before they're shipped.
2. **Index selectively.** Make errors and audit events searchable; send the rest to archive storage you can rehydrate when needed.
3. **Control cardinality.** Remove unbounded labels like IDs and full URLs, or aggregate before sending.
4. **Sample traces.** Tail-based sampling keeps every error and slow request plus a small share of the rest.
5. **Shorten hot retention.** Seven to fifteen days hot, with long-term copies in object storage for compliance.
6. **Show teams their own usage.** Cost per service each month changes behaviour faster than any policy.
