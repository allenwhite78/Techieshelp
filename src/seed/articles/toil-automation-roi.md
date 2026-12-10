---
title: "Toil and Automation: Working Out What's Worth Automating"
slug: toil-automation-roi
excerpt: "Not every manual task is worth automating. Here's how to measure toil honestly, including mistakes and interruptions, work out payback, and pick the automation that frees the most time first."
inShort: "Count the full cost of a manual task, including the time, the mistakes and the interruption to other work. Rank automation by time saved per hour of effort, starting with work that pays back within months, and keep toil under half the team’s time, because above that improvement stops."
category: sre
tags: [automation, cost]
seoTitle: "Toil and Automation ROI: What to Automate | Techies Help"
metaDescription: "How to measure toil and decide what to automate: time per task, errors and interruptions, build effort, payback, and the SRE book’s 50% toil ceiling."
relatedApp: toil-roi-calculator
keyTakeaways:
  - "Count the full cost of a manual task: the time, the mistakes, and the interruption to other work."
  - "Rank automation by time saved per hour of effort, and start with work that pays back within months."
  - "Keep toil under half the team's time; above that, improvement stops."
faqs:
  - question: "Is all repetitive work toil?"
    answer: "No. Toil is manual, repetitive, automatable work with no lasting value that grows with the service. Meetings and planning are overhead, not toil; a one-off migration isn't toil either."
  - question: "What if automation saves little time but prevents errors?"
    answer: "That can still be worth it, especially where mistakes cause outages, security gaps or audit findings. Count the time spent fixing errors, and note the risk separately."
  - question: "Should we automate everything eventually?"
    answer: "No. Rare, complex tasks can take longer to automate than they'll ever take by hand. Document them well, or simplify the process."
---

# Toil and Automation: Working Out What's Worth Automating

Every IT team has jobs it does by hand over and over: creating accounts, restarting stuck services, renewing certificates, pulling the monthly report. Automating them frees time, but automation takes time too, and not all of it pays back.

> **Work it out:** The free [Toil & Automation ROI Calculator](https://techieshelp.com/apps/toil-roi-calculator) prices your manual tasks, works out payback and net value, ranks what to automate first and writes a business case.

## What counts as toil

Google's Site Reliability Engineering book defines toil as work that is manual, repetitive, automatable, tactical, without enduring value, and that grows as the service grows. It recommends keeping toil below 50% of an engineer's time. Above that, there's no time left to remove it, and it grows.

## Measure the full cost

The obvious cost is minutes per run multiplied by runs per month. Two other costs are easy to miss:

- **Mistakes.** Manual work goes wrong. If one in twelve new starter set-ups needs an hour of fixing, that's part of the cost.
- **Interruptions.** A five-minute restart that pulls someone out of focused work costs far more than five minutes. Count a fixed context-switch penalty, say 15 minutes, for tasks that interrupt.

## Work out payback

For each task, estimate:

- hours to build the automation,
- how much of the task it will cover (rare cases often stay manual),
- hours a month to keep it working.

Payback is the build cost divided by the monthly saving. Tasks that pay back within six months are quick wins; ones that take more than three years are usually better simplified than automated.

## Prioritise by return on effort

Rank by hours saved in a year for each hour of build effort. That surfaces the small, frequent, annoying tasks, which are often the best place to start, because they also improve morale fastest.

## Make the case

Put the numbers in front of whoever sets priorities: hours of toil now, hours freed, payback and value after one and three years. Then track the hours freed and what the team did with them.
