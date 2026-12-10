---
title: "KQL, SPL, LogQL, Logs Insights and ES|QL: One Query, Five Languages"
slug: log-query-languages-kql-spl-logql
excerpt: "Most teams use more than one log platform. The query languages look different, but they share the same building blocks: a source, filters, aggregation and sorting. Here's how the common operations map between them."
inShort: "KQL, Splunk SPL, LogQL, CloudWatch Logs Insights and ES|QL share the same building blocks: a source and time range, filters, aggregation and sorting. Most use pipes like SPL, while LogQL wraps metric queries in functions like PromQL, and timestamp and field names differ, so map your schema carefully."
category: sre
tags: [observability, troubleshooting]
seoTitle: "KQL vs SPL vs LogQL vs ES|QL: Log Queries | Techies Help"
metaDescription: "How common log query operations map between KQL, Splunk SPL, Loki LogQL, CloudWatch Logs Insights and Elasticsearch ES|QL, with side-by-side examples."
relatedApp: log-query-translator
keyTakeaways:
  - "Every log query language has the same building blocks: source and time range, filters, aggregation and sorting."
  - "KQL, ES|QL and Logs Insights use pipes much like Splunk SPL; LogQL wraps metric queries in functions like PromQL."
  - "Field names differ between platforms (TimeGenerated, _time, @timestamp), so map your schema carefully."
faqs:
  - question: "Is KQL the same in Sentinel and Azure Data Explorer?"
    answer: "Yes, it's the same Kusto Query Language. Log Analytics and Sentinel add tables such as SigninLogs and SecurityEvent and use TimeGenerated as the time column."
  - question: "Why does Loki need a stream selector?"
    answer: "Loki only indexes labels, not log content, so every query starts by selecting streams by label, such as {app=\"checkout\"}. Filters on the content then scan the selected streams, so a narrow selector keeps queries fast and cheap."
  - question: "Can I translate saved Splunk searches automatically?"
    answer: "Simple searches, yes: filters, stats and timecharts map cleanly. Complex searches with macros, lookups, transactions or subsearches need rewriting by hand and testing against known results."
---

# KQL, SPL, LogQL, Logs Insights and ES|QL: One Query, Five Languages

A migration from Splunk to Sentinel, a Kubernetes platform logging to Loki, AWS services in CloudWatch: most operations teams end up querying several log platforms. The syntax differs, but the shape of a query is the same everywhere, which makes moving between them easier than it looks.

> **Translate yours:** The free [Log Query Translator](https://techieshelp.com/apps/log-query-translator) builds a query once and writes it in KQL, SPL, LogQL, CloudWatch Logs Insights and ES|QL.

## The building blocks

Every log query does four things:

1. **Picks a source and time range:** a table, index, stream or log group.
2. **Filters events:** equals, contains, regex, comparisons.
3. **Aggregates:** counts, distinct counts, averages and percentiles, grouped by fields and often bucketed over time.
4. **Sorts and limits** the result.

## The same query in each language

Count HTTP 5xx errors every five minutes, by host, over the last day:

**KQL (Log Analytics, Sentinel):**
```
web_access
| where TimeGenerated > ago(24h)
| where status >= 500
| summarize count() by bin(TimeGenerated, 5m), host
```

**Splunk SPL:**
```
index=web_access earliest=-24h
| where status>=500
| timechart span=5m count by host
```

**Loki LogQL:**
```
sum by (host) (count_over_time({job="web_access"} | json | status >= 500 [5m]))
```

**CloudWatch Logs Insights:**
```
filter status >= 500
| stats count(*) by bin(5m), host
```

**Elasticsearch ES|QL:**
```
FROM web_access
| WHERE @timestamp > NOW() - 24 hours AND status >= 500
| STATS COUNT(*) BY BUCKET(@timestamp, 5 minutes), host
```

## Differences that catch people out

- **Time.** KQL uses `TimeGenerated` in Log Analytics; Splunk uses `_time`; Elastic and CloudWatch use `@timestamp`. Loki and Logs Insights take the time range from the console or API rather than the query.
- **Text search.** KQL's `has` matches whole terms and is faster than `contains`; Splunk searches raw text by default; Loki's `|=` filters lines before parsing, which is the fastest way to narrow a search.
- **Parsing.** Splunk and Elastic usually extract fields at ingest; Loki parses at query time with `| json` or `| logfmt`; CloudWatch discovers JSON fields automatically.
- **Percentiles.** `percentile(x, 95)` in KQL, `perc95(x)` in SPL, `quantile_over_time(0.95, … | unwrap x [5m])` in LogQL, `pct(x, 95)` in Logs Insights and `PERCENTILE(x, 95)` in ES|QL.
- **Cost.** Platforms that charge per GB scanned reward narrow time ranges and early filters.

## When migrating

Translate the queries behind your alerts first, run old and new side by side, and compare counts for the same period before switching off the old ones. Differences in parsing and time zones are far more common than differences in logic.
