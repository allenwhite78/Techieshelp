---
title: "Major Incident Communication: What to Say, When, and to Whom"
slug: major-incident-communication-templates
excerpt: "During an outage, silence and jargon do more damage than the outage itself. Here's a simple structure for incident updates, how often to send them, and how to tailor one set of facts for customers, the service desk, staff and executives."
inShort: "Every incident update should say what’s affected, who’s affected, what people can do and when the next update will come. Commit to update times even when nothing has changed, and share causes and fix times only once you’re confident, in plain language and without blame."
category: itsm
tags: [incident-management]
seoTitle: "Major Incident Communication Templates | Techies Help"
metaDescription: "How to write major incident updates for status pages, customers, service desks and executives: a four-part structure, cadence by severity and plain language."
relatedApp: incident-comms-builder
keyTakeaways:
  - "Every update says what's affected, who's affected, what people can do, and when the next update will come."
  - "Commit to update times, even when nothing has changed. That's what stops people chasing you."
  - "Share causes and fix times only once you're confident, in plain language, without blame."
faqs:
  - question: "Who should write incident updates?"
    answer: "A named communications lead, not the engineers fixing the problem. In a small team the incident manager does it, but the people working on the fix should be left to work."
  - question: "Should we post on the status page if only some customers are affected?"
    answer: "Yes. People who are affected look there first, and a clear note about who is and isn't affected saves calls from both groups."
  - question: "How soon should the first update go out?"
    answer: "As soon as you've confirmed customers are affected, ideally within 15 minutes for a major incident. It's fine to say you're still investigating."
---

# Major Incident Communication: What to Say, When, and to Whom

When a major service fails, the technical fix is only half the job. Customers, staff and executives all want to know what's happening, and if they don't hear from you, they'll call, email and post until they do. Good communication buys the responders time.

> **Draft yours:** The free [Major Incident Comms Builder](https://techieshelp.com/apps/incident-comms-builder) turns one set of facts into status page, email, SMS, service desk, internal and executive updates for each stage, and flags jargon and blame.

## The four-part update

Every customer-facing update answers four questions:

1. **What's affected**, in terms of what people are trying to do: "Some card payments fail at the final step", not "Payment API returning 503s".
2. **Who's affected**: "About 6 in 10 online payments; stores aren't affected."
3. **What they can do meanwhile**: "Pay by PayPal, or try again in a few minutes."
4. **When they'll hear next**: "We'll update you by 09:50."

The fourth one matters most. A committed update time, even with no news, stops people refreshing and phoning.

## Stages

- **Investigating:** you know there's a problem but not why. Don't guess at causes or fix times.
- **Identified:** you know the cause and are fixing it. Share the cause in plain terms, and a fix time only if you're confident, framed as expected rather than promised.
- **Monitoring:** a fix is in place and you're checking it holds.
- **Resolved:** when it was fixed, how long it lasted, a brief cause, an apology and a commitment to stop it happening again.

## Cadence by severity

| Severity | Update | Who hears |
| --- | --- | --- |
| SEV1 | Every 30 minutes | Customers, all staff, executives |
| SEV2 | Every hour | Affected customers, IT, service owners |
| SEV3 | Every few hours or at each change | Affected users, service desk |
| SEV4 | When resolved | Ticket updates |

## One set of facts, many audiences

Keep a single source of truth (usually the incident channel) and adapt it:

- **Status page and email:** plain language, impact first, workaround, next update.
- **SMS or push:** one or two sentences and a link.
- **Service desk:** a short script, what not to promise, and the incident reference to log calls against.
- **Internal channel:** severity, impact, cause, fix, owner, and a request not to contact responders directly.
- **Executives:** business impact, plan, decisions needed and next update.

If two audiences get different stories, someone will notice.

## What not to say

- **Jargon.** Customers don't know what DNS, a 503 or a failover is. Describe what they see.
- **Blame.** "Human error" and "our supplier failed" make you look worse, not better. Say what happened.
- **Speculation.** "Should be fixed shortly" sets an expectation you may miss. Give the next update time instead.
- **Early fix times.** An estimate given while still investigating is usually wrong, and every missed estimate costs trust.

## Afterwards

Close with a resolved message, then hold a blameless postmortem. For significant incidents, publish a short summary of what happened and what you're changing. Customers respect openness far more than silence.
