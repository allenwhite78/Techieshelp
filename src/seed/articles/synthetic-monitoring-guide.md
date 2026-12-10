---
title: "Synthetic Monitoring: What to Check, How Often and Where From"
slug: synthetic-monitoring-guide
excerpt: "Synthetic checks find outages before your users do, if you check the right things often enough from the right places. Here's how to plan HTTP, browser, certificate and DNS checks without running up a huge bill."
inShort: "Synthetic checks should cover what users depend on: key pages, APIs, one or two critical journeys, certificates and DNS. Run critical checks every minute from two or three locations and alert when most fail, and run costly browser checks less often alongside frequent HTTP checks."
category: sre
tags: [observability, cost]
seoTitle: "Synthetic Monitoring: What, How Often, Where | Techies Help"
metaDescription: "How to plan synthetic monitoring: HTTP, browser, certificate and DNS checks, frequency and locations, detection time, cost and avoiding false alarms."
relatedApp: synthetic-check-planner
keyTakeaways:
  - "Check what users depend on: key pages, APIs, one or two critical journeys, certificates and DNS."
  - "Run critical checks every minute from two or three locations, and alert when most fail."
  - "Browser checks cost far more than HTTP checks; run them less often and pair them with frequent HTTP checks."
faqs:
  - question: "Synthetic monitoring or real user monitoring?"
    answer: "Both. Synthetics tell you something is broken even when nobody is using it, such as at night. Real user monitoring tells you what actual users experience across devices and networks."
  - question: "Can I run synthetic checks myself?"
    answer: "Yes. Prometheus with blackbox_exporter handles HTTP, TLS, DNS and TCP checks for free; k6 can run browser journeys. Run the probes outside your own network."
  - question: "How do I avoid false alarms?"
    answer: "Use several locations, require two consecutive failures, check for content rather than just a 200 status, and give requests a realistic timeout."
---

# Synthetic Monitoring: What to Check, How Often and Where From

Synthetic monitoring runs scripted requests against your services on a schedule, from outside, and alerts when they fail. Done well, you know about an outage before the first customer calls.

> **Plan yours:** The free [Synthetic Check Planner](https://techieshelp.com/apps/synthetic-check-planner) works out monthly runs, time to detect and cost across platforms, and exports blackbox_exporter, k6 or Datadog Terraform configs.

## What to check

- **Key pages and APIs:** the homepage, sign-in page and the health endpoint of each public API.
- **A user journey or two:** sign in and complete the most valuable action, such as checkout. Health endpoints can be green while the journey is broken.
- **TLS certificates:** alert at least two to three weeks before expiry.
- **DNS:** that your domain resolves to the right place.
- **Other ports:** SFTP, mail or VPN endpoints partners depend on.

Check for content, not just a status code. An error page can return 200.

## How often

Time to detect is roughly the check interval multiplied by how many consecutive failures you require. A check every minute with two failures alerts within about two minutes; every 15 minutes, within half an hour. Critical HTTP checks should run every minute.

Browser checks are much more expensive, so every 5 to 15 minutes is usual, alongside a 1-minute HTTP check on the same path.

## Where from

Run each critical check from two or three locations and alert when most fail. One location turns that probe's own network problems into false alarms. And run them from outside your network, or you'll miss DNS, CDN and routing failures.

## What it costs

Vendors bill per run: every check, at every interval, from every location. One check every minute from three locations is about 130,000 runs a month. HTTP checks are cheap per run; browser checks can cost ten to a hundred times more. Count runs before you commit.

## Keep credentials out of URLs

Journeys that sign in need a test account. Keep its credentials in the tool's secret store, never in the URL or script, and give the account only the access the journey needs.
