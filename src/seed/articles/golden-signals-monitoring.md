---
title: "The Four Golden Signals: Monitoring What Users Feel"
slug: golden-signals-monitoring
excerpt: "Latency, traffic, errors and saturation tell you whether a service is healthy from the user's point of view. Here's how to measure each in Prometheus, build a dashboard and alert on SLO burn rate instead of noisy thresholds."
inShort: "The four golden signals are latency, traffic, errors and saturation, and together they show service health as users feel it. Measure latency from histograms so percentiles aggregate across instances, express errors as a share of requests, and page on error-budget burn rate over two windows rather than short spikes."
category: sre
tags: [observability, slo]
seoTitle: "The Four Golden Signals in Prometheus | Techies Help"
metaDescription: "How to monitor latency, traffic, errors and saturation with Prometheus and Grafana, and alert on SLO burn rate rather than static thresholds."
relatedApp: golden-signals-dashboard
keyTakeaways:
  - "Measure latency from histograms so percentiles can be aggregated across instances."
  - "Express errors as a share of requests, not a count."
  - "Page on error-budget burn rate over two windows, not on every short spike."
faqs:
  - question: "Should I alert on CPU?"
    answer: "Rarely as a page. High CPU that doesn't affect latency or errors isn't an emergency. Use saturation for capacity planning and tickets; page on what users feel."
  - question: "What is RED versus USE?"
    answer: "RED (rate, errors, duration) is for request-driven services; USE (utilisation, saturation, errors) is for resources like disks and CPUs. The golden signals combine both views."
  - question: "Which latency percentile should I watch?"
    answer: "p95 or p99 for alerts, because averages hide the slow requests users notice. Show p50 too, so you can tell a general slowdown from a long tail."
---

# The Four Golden Signals: Monitoring What Users Feel

Google's Site Reliability Engineering book suggests that if you can only measure four things about a user-facing system, measure latency, traffic, errors and saturation. Together they show whether users are getting a fast, correct service, and whether you're about to run out of room.

> **Generate yours:** The free [Golden Signals Dashboard Generator](https://techieshelp.com/apps/golden-signals-dashboard) writes the PromQL, a Grafana dashboard and Prometheus alert rules, including SLO burn-rate alerts, from your metric names and targets.

## Latency

How long requests take. Use a histogram metric (one ending in `_bucket`) and `histogram_quantile` to get p50, p95 and p99. Summaries calculate percentiles in each instance and can't be combined across pods, so prefer histograms.

```promql
histogram_quantile(0.95, sum by (le) (rate(http_server_request_duration_seconds_bucket{service_name="checkout"}[5m])))
```

Track slow errors separately if you can: a fast failure can make latency look better.

## Traffic

Requests per second. It gives context to everything else: an error rate means more at peak than at 3am, and a sudden drop to zero is an outage that error rates won't show.

## Errors

The share of requests that fail, usually 5xx responses. A ratio is better than a count because it doesn't rise just because traffic does.

## Saturation

How full the service is: CPU and memory against limits, queue depth, connection pools. It warns of trouble before latency and errors show it.

## Alert on burn rate

Static thresholds ("alert if errors exceed 1%") either page for every blip or miss slow leaks. Burn-rate alerting asks how fast you're using your error budget. With a 99.9% SLO the budget is 0.1% of requests over 30 days.

The Google SRE workbook recommends two alerts that page:

- **Fast burn:** over 14.4 times the sustainable rate across 1 hour and the last 5 minutes. At that rate the month's budget is gone in about two days.
- **Slow burn:** over 6 times across 6 hours and the last 30 minutes.

Requiring both a long and a short window means the alert fires quickly and stops quickly once the problem is fixed.

## Make the rate window long enough

`rate()` needs several samples in its window. With a 30-second scrape interval, use a window of at least two minutes; five is a safe default.
