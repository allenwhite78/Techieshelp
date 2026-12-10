---
title: "Root Cause Analysis with 5 Whys and Fishbone Diagrams"
slug: root-cause-analysis-5-whys-fishbone
excerpt: "Incidents get fixed; problems get solved. Here's how to run a blameless root cause analysis with 5 Whys and an IT fishbone diagram, and how to write actions that stop it happening again."
inShort: "Start a root cause analysis with a factual problem statement, then keep asking why until you reach a cause in a system or process; human error is a starting point, not an answer. Use a fishbone diagram to cover every category, and give each problem at least one preventive and one detective action with an owner and a date."
category: itsm
tags: [itsm, incident-management]
seoTitle: "Root Cause Analysis: 5 Whys and Fishbone | Techies Help"
metaDescription: "How to run a blameless root cause analysis with 5 Whys and an Ishikawa fishbone diagram, and write preventive and detective actions that stick."
relatedApp: root-cause-worksheet
keyTakeaways:
  - "Start with a factual problem statement: what happened, where, when and how big."
  - "Keep asking why until you reach a cause in a system or process. Human error is a starting point, not an answer."
  - "Every problem needs at least one preventive and one detective action, each with an owner and a date."
faqs:
  - question: "What is the difference between incident and problem management?"
    answer: "Incident management restores service as fast as possible. Problem management finds and removes the underlying cause so incidents don't recur. ITIL treats them as separate practices."
  - question: "When should we do a root cause analysis?"
    answer: "For major incidents, repeated incidents with the same symptoms, and near misses that could have been serious. Not every P4 needs one."
  - question: "Who should be in the room?"
    answer: "The people who responded, the owners of the systems involved and someone to facilitate who wasn't directly involved, so the discussion stays on facts."
---

# Root Cause Analysis with 5 Whys and Fishbone Diagrams

Restoring service ends the incident. It doesn't stop the next one. Root cause analysis looks for what made the incident possible and what would stop it happening again.

> **Work through one:** The free [Root Cause Worksheet](https://techieshelp.com/apps/root-cause-worksheet) takes you through a problem statement, 5 Whys, an IT fishbone and actions, checks for blame and weak actions, and exports a problem record.

## Start with the problem statement

Describe what happened, not why: "The customer portal returned TLS errors for all users from 07:02 to 08:41 on 3 March." Include times, numbers and systems. If the statement already contains "because", you've jumped to a cause.

## 5 Whys

Ask why the problem happened. Then ask why that happened. Keep going.

1. The certificate expired. Why?
2. The renewal job had been failing for six weeks. Why?
3. The DNS token it used had been revoked. Why didn't anyone notice?
4. Nobody knew the job used that token, and the job reported success even when it failed. Why?
5. Automation dependencies aren't recorded, and renewal isn't monitored.

Five is a guide, not a rule. Stop when you reach causes you can change in a system or process.

## Human error is a starting point

If the chain ends at "the engineer made a mistake", keep going. People make mistakes in every organisation. Ask why the system made that mistake easy, and why nothing caught it. Blameless analysis isn't about being kind; it's about finding the fixes that work. People who fear blame hide information.

## The fishbone

Incidents usually have several contributing causes. An Ishikawa or fishbone diagram groups them so you don't fixate on the first one you find. For IT, useful categories are:

- **People:** skills, workload, handovers
- **Process:** runbooks, approvals, monitoring
- **Technology:** software, configuration, capacity
- **Change:** recent releases and config changes
- **Suppliers:** vendors and cloud providers
- **Environment:** network, power, time of day

Mark which causes are confirmed and which are still hypotheses.

## Actions that stick

- **Corrective:** fix this instance.
- **Preventive:** stop it happening again.
- **Detective:** find out sooner next time.

"Remind staff" and "retrain the team" fade within weeks. Prefer changes to systems: automation, guardrails, alerts and checklists. Give every action an owner and a due date, and track them to completion.
