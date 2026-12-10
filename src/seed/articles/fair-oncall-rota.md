---
title: "Building a Fair On-Call Rota"
slug: fair-oncall-rota
excerpt: "A rota that's unfair or too thin burns people out and drives them to leave. Here's how many people you need, how long rotations should be, how to share weekends and bank holidays, and what to pay."
inShort: "Aim for each person to be on call no more than one week in four or five, because with fewer than five or six people burnout is likely. Share weekends and bank holidays deliberately, pay for availability, give time off after disturbed nights and hand over in writing."
category: itsm
tags: [incident-management]
seoTitle: "Building a Fair On-Call Rota | Techies Help"
metaDescription: "How to build a fair on-call rota: team size, rotation length, primary and secondary cover, weekends, bank holidays, handovers and on-call pay."
relatedApp: oncall-rota-planner
keyTakeaways:
  - "Aim for each person to be on call no more than one week in four or five; below five or six people, burnout is likely."
  - "Share weekends and bank holidays deliberately. They are what people remember about a rota."
  - "Pay for availability, give time off after disturbed nights, and hand over in writing."
faqs:
  - question: "Should on-call be weekly?"
    answer: "Weekly rotations are the most common: long enough to build context, short enough to recover. Daily rotations mean constant handovers; fortnightly ones are exhausting."
  - question: "Does on-call count as working time in the UK?"
    answer: "Time spent working on call-outs does. Time on call at home usually doesn't, unless the restrictions are so tight (very short response times, for example) that you can't really use the time for yourself. Check contracts and rest breaks."
  - question: "What if someone wants to swap?"
    answer: "Allow swaps, but record them in the shared calendar and alerting tool, so pages go to whoever is really on call."
---

# Building a Fair On-Call Rota

On-call keeps services running out of hours, but it costs the people who carry it. A rota that's too thin, or that keeps landing the same person with Christmas, is one of the fastest ways to lose good engineers.

> **Plan yours:** The free [On-call Rota Planner](https://techieshelp.com/apps/oncall-rota-planner) builds a fair primary and secondary rota around leave and bank holidays, shows fairness per person, and exports a calendar file.

## How many people?

The basic sum: if a rotation is a week and there are four people, everyone is on call one week in four. Add a secondary and they're involved half the time. Google's Site Reliability Engineering book suggests at least eight people for a single-site 24×7 rota with primary and secondary. Many smaller organisations run with five or six, but below that, people never fully switch off.

If you can't reach that number, reduce what needs paging: only page for problems that need a human now, and leave the rest until morning.

## Primary and secondary

The primary takes the pages. The secondary backs them up: when they're already on another incident, unreachable, or need a second pair of hands. A useful pattern is to make last week's primary this week's secondary, so the person backing up already knows what's been going on.

## Rotation length and handover

A week is the norm. Hand over on a weekday morning, not a Friday evening, so the outgoing person can brief the incoming one in working hours. Write the handover down: open incidents, recent changes, anything flaky, and anything that might page.

## Weekends and bank holidays

People don't remember the Tuesday nights. They remember the bank holiday weekend and Christmas. Count them separately and balance them over a year, not just a quarter. A simple weighting helps: a weekend day counts as one and a half weekdays, a bank holiday as two.

Leave makes this harder. When someone is away, others pick up extra weeks, and the imbalance should be repaid in the next period.

## Pay and recovery

Pay a fixed allowance for being available, with more for weekends and bank holidays, plus overtime or time off for call-outs. After a disturbed night, people need to start late or take the morning off. That's a safety issue as well as a fairness one.

## Make the rota visible

Put it in a shared calendar and in your paging tool, and make swaps easy but recorded. The worst outcome is a page going to someone who swapped out and forgot to tell the system.
