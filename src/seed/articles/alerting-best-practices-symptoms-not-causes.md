---
title: "Alerting That Doesn't Wake You for Nothing: Symptoms, Thresholds and Runbooks"
slug: alerting-best-practices-symptoms-not-causes
excerpt: "Most on-call pain comes from alerts that fire for blips, describe causes nobody needs to act on, or arrive with no idea what to do next. Here's how to design alerts that page only when users are affected, and help whoever is paged."
inShort: "Page people only for symptoms users feel, such as errors, latency or unavailability, and send cause-based alerts as tickets. Require a condition to last 5 to 15 minutes before it pages, and give every alert an owner, a severity and a runbook link."
category: sre
tags: [observability, slo]
seoTitle: "Alerting Best Practice: Symptoms Not Causes | Techies Help"
metaDescription: "How to design alerts that page only when it matters: symptoms vs causes, thresholds and durations, severity and routing, and runbooks, with examples."
relatedApp: alert-rule-builder
keyTakeaways:
  - "Page on symptoms users feel (errors, latency, availability); send cause-based alerts as tickets."
  - "Require the condition to hold for 5–15 minutes so brief spikes don't page anyone."
  - "Every alert needs an owner, a severity and a runbook link."
faqs:
  - question: "How many alerts is too many?"
    answer: "A common guide is no more than a couple of pages per on-call shift. If people are paged more often, many alerts are probably noise; review every page and remove or downgrade the ones that didn't need action."
  - question: "Should I alert on CPU usage?"
    answer: "Rarely as a page. High CPU is fine if users aren't affected. Alert on latency and errors, and keep CPU as a dashboard or a ticket for capacity planning."
  - question: "What's the best way to alert on an SLO?"
    answer: "Multi-window, multi-burn-rate alerts, which page when the error budget is being spent too quickly. They catch both sudden outages and slow degradations with few false alarms."
---

# Alerting That Doesn't Wake You for Nothing: Symptoms, Thresholds and Runbooks

An alert is a request for a human to do something now. Every alert that fires without needing action teaches the team to ignore alerts, and eventually a real one gets missed. Good alerting is less about tools and more about a few disciplined choices.

> **Build yours:** The free [Alert Rule Builder](https://techieshelp.com/apps/alert-rule-builder) writes one alert as a Prometheus rule, a CloudWatch alarm and an Azure Monitor alert, with severity, routing, a runbook link and checks for noise.

## Symptoms, not causes

**Symptoms** are what users feel: requests failing, pages loading slowly, the service unreachable. **Causes** are what might lead to them: high CPU, low memory, a full disk, a busy database.

Page on symptoms. They're what matter, and one symptom alert covers every cause, including ones you didn't predict. Send cause-based alerts as tickets or dashboards for working hours, with the exception of causes that will become an outage soon, such as a disk that will be full within hours.

## Thresholds and duration

A threshold on its own fires for every spike. Add a duration: the condition must hold for 5–15 minutes before the alert fires (`for:` in Prometheus, evaluation periods in CloudWatch, the window in Azure Monitor). Pick thresholds from real data: look at the metric over a few weeks and set the line where users actually notice.

For services with an SLO, use burn-rate alerts instead: they fire when the error budget is being consumed too fast, which catches both sudden and slow problems.

## Severity and routing

Use a small number of severities with clear meaning: **critical** pages someone now, **warning** creates a ticket for working hours, **info** goes to a dashboard or channel. Every alert carries a team label or route, so it reaches the people who own the service, not a shared inbox.

## Runbooks

Whoever is paged at 3am needs to know: what this alert means, how to check whether it's real, the first things to try, and who to escalate to. Link the runbook from the alert itself. Writing the runbook often reveals that an alert isn't actionable and should be removed.

## Review regularly

After each on-call shift, look at every page: was it real, was it actionable, did it arrive in time? Delete or downgrade alerts that weren't, tune thresholds that fired late, and add alerts for incidents users found before you did.
