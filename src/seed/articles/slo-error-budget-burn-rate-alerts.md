---
title: "SLOs, Error Budgets and Burn-Rate Alerts in Practice"
slug: slo-error-budget-burn-rate-alerts
excerpt: "An SLO says how reliable a service should be; the error budget says how much unreliability you can afford; burn-rate alerts tell you when you're spending it too fast. Here's how the three fit together, with the numbers."
inShort: "A 99.9% SLO over 30 days gives an error budget of 0.1% failures, about 43 minutes of full downtime. Burn rate compares how fast you’re spending it with spending it evenly, and alerts should fire on burn rate over two windows, such as 1 hour and 5 minutes, rather than on raw error rates."
category: sre
tags: [slo, observability]
seoTitle: "SLOs, Error Budgets & Burn-Rate Alerts | Techies Help"
metaDescription: "How SLOs, error budgets and burn-rate alerts work: the budget for 99.9%, what a burn rate is, and the multi-window alerts from the Google SRE Workbook."
relatedApp: slo-error-budget
keyTakeaways:
  - "A 99.9% SLO over 30 days allows 0.1% failures: about 43 minutes of full downtime."
  - "Burn rate compares how fast you're spending the budget with spending it evenly; 1 means you'll use exactly all of it."
  - "Alert on burn rate over two windows (such as 1 hour and 5 minutes), not on raw error rates."
faqs:
  - question: "Should the SLO be 100%?"
    answer: "No. Nothing is 100% reliable, and chasing it makes every change risky and expensive. Users usually can't tell 99.99% from 100% because their own network fails more often. Pick the lowest target that keeps users happy."
  - question: "Is an SLO the same as an SLA?"
    answer: "No. An SLA is a contract with consequences, such as service credits. An SLO is an internal target, usually stricter than the SLA, so you notice and fix problems before you breach the contract."
  - question: "What should the SLI measure?"
    answer: "Something users notice: the share of requests that succeed, or that complete under a latency threshold, measured as close to the user as you can, such as at the load balancer."
---

# SLOs, Error Budgets and Burn-Rate Alerts in Practice

Service level objectives turn "the site should be up" into a number you can manage. They come with two tools that make them useful day to day: an error budget, which tells you how much unreliability is left to spend, and burn-rate alerts, which wake someone up only when that budget is genuinely at risk.

> **Calculate yours:** The free [SLO & Error Budget Calculator](https://techieshelp.com/apps/slo-error-budget) works out the budget, tracks how much is left, shows which alerts would fire and writes the Prometheus rules.

## From SLO to error budget

An SLO is a target for a service level indicator over a window, for example **99.9% of requests succeed over a rolling 30 days**. The error budget is everything else: 0.1% of requests. At 50 million requests a month that's 50,000 failures, or about 43 minutes of complete downtime.

| SLO | Downtime per 30 days |
|---|---|
| 99% | 7.2 hours |
| 99.5% | 3.6 hours |
| 99.9% | 43 minutes |
| 99.95% | 22 minutes |
| 99.99% | 4.3 minutes |

Each extra nine cuts the budget by ten, and usually costs a lot more to achieve.

## Using the budget

The budget changes conversations. While there's budget left, teams can ship features, run migrations and take sensible risks. When it's nearly gone, the error budget policy shifts effort to reliability, often by pausing non-urgent releases until the service recovers. Agreeing the policy in advance stops the argument from happening during an incident.

## Burn rate

Burn rate compares how fast you're using the budget with using it evenly over the window. A burn rate of **1** spends exactly the whole budget by the end of the window. A burn rate of **14.4** spends a 30-day budget in about two days.

With a 99.9% SLO, an error rate of 0.1% is a burn rate of 1, and an error rate of 1.44% is a burn rate of 14.4.

## Multi-window, multi-burn-rate alerts

Alerting on raw error rate is either noisy (it pages for blips) or slow (it waits too long). The Google SRE Workbook recommends alerting on burn rate instead, with two windows per alert:

- **Page** if 2% of the budget would be spent in 1 hour (burn rate 14.4 for a 30-day window), checked over 1 hour and 5 minutes.
- **Page** if 5% would be spent in 6 hours (burn rate 6), checked over 6 hours and 30 minutes.
- **Ticket** if 10% would be spent in 3 days (burn rate 1), checked over 3 days and 6 hours.

The long window makes sure the problem is real; the short window makes the alert clear quickly once it's fixed. A complete outage trips the first alert in about a minute; a slow leak raises a ticket before it becomes an emergency.

## Getting started

1. Pick one or two SLIs users care about, usually availability and latency of the main user journey.
2. Set the SLO a little below what you achieve today, then tighten it if users need more.
3. Write the error budget policy and get product and engineering to agree it.
4. Add recording rules for the error ratio over each window, then the burn-rate alerts, with a runbook link on every alert.
5. Review the SLO every quarter: if you never use the budget, you may be over-investing in reliability.
