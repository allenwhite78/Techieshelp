---
title: "The Well-Architected Review: A Practical Guide to the Six Pillars"
slug: well-architected-review-six-pillars
excerpt: "AWS and Azure both publish a Well-Architected Framework, and both are long. Here's what the six pillars mean in practice, the questions that find real risks, and how to run a quick review your team will actually finish."
inShort: "The six Well-Architected pillars are operational excellence, security, reliability, performance efficiency, cost optimisation and sustainability. A short, honest self-assessment run regularly beats a perfect review run once, and the output that matters is a ranked list of risks with owners, not a score."
category: architecture
tags: [aws, azure, high-availability, cost]
seoTitle: "Well-Architected Review: The Six Pillars | Techies Help"
metaDescription: "What the six Well-Architected pillars mean in practice for AWS and Azure workloads, the common findings, and how to run a review your team will finish."
relatedApp: well-architected-checklist
keyTakeaways:
  - "The six pillars are operational excellence, security, reliability, performance efficiency, cost optimisation and sustainability."
  - "A short, honest self-assessment run regularly beats a perfect review run once."
  - "The output that matters is a ranked list of risks with owners, not a score."
faqs:
  - question: "What is the Well-Architected Framework?"
    answer: "Guidance from AWS and Microsoft Azure for designing and running reliable, secure, efficient and cost-effective cloud workloads, organised into pillars."
  - question: "Is a self-assessment the same as the official review?"
    answer: "No. A self-assessment covers the practices both frameworks share. Use the AWS Well-Architected Tool or the Azure Well-Architected Review for a full assessment."
  - question: "How often should we review a workload?"
    answer: "Before go-live, after major changes, and at least once a year."
---

# The Well-Architected Review: A Practical Guide to the Six Pillars

Most cloud workloads are never reviewed after they go live. They're designed under deadline pressure, launched, and then left to drift as features, patches and quick fixes pile up. The first proper review often happens after an outage, a breach or a startling invoice.

The Well-Architected Framework, published by both AWS and Microsoft, exists to catch those problems earlier. The trouble is that the official material is huge. AWS has hundreds of best practices across its lenses, and teams start a review, get lost in question 40, and never finish.

> **Run a quick review now:** The free [Well-Architected Review Checklist](https://techieshelp.com/apps/well-architected-checklist) covers 34 practices across the six pillars, scores each one and ranks your risks, in about 20 minutes.

## The six pillars in plain English

### 1. Operational excellence

*Can you run this thing well?* Infrastructure as code, automated deployments, monitoring that alerts on symptoms users would notice, runbooks, and post-incident reviews that lead to changes.

**Red flag:** production changes made by hand in the portal.

### 2. Security

*Is access controlled, data protected and activity visible?* Least-privilege identities, MFA everywhere, no long-lived secrets in code, encryption at rest and in transit, network segmentation, and logs you'd actually look at during an incident.

**Red flag:** a shared admin account, or access keys older than a year.

### 3. Reliability

*Will it keep working, and recover when it doesn't?* Redundancy across availability zones, health checks, automatic recovery, tested backups and a DR plan matched to the workload's RTO and RPO.

**Red flag:** a single VM or a single-zone database behind a "highly available" front end.

### 4. Performance efficiency

*Are you using the right resources, at the right size?* Choosing the right compute and storage types, load testing, autoscaling, and caching where it helps.

**Red flag:** sizes chosen at launch and never reviewed.

### 5. Cost optimisation

*Are you paying only for what delivers value?* Tagging for cost allocation, budgets and alerts, right-sizing, commitments such as reservations or savings plans for steady load, and switching off what isn't needed.

**Red flag:** dev and test environments running 24/7.

### 6. Sustainability

*Are you minimising the environmental impact?* Higher utilisation, efficient regions and instance types, data lifecycle policies, and not keeping or moving data you don't need. Conveniently, this pillar usually agrees with the cost pillar.

## Running a review that gets finished

**Keep it to one workload.** Reviewing "the platform" never ends. Pick one application with a clear boundary.

**Get the right people in the room.** You need someone who builds it, someone who runs it and someone who pays for it. Ninety minutes is enough for a first pass.

**Answer honestly.** "Partly" is the most useful answer in any review. It's where most risk hides: the backups that exist but have never been restored, or the MFA that covers everyone except the service accounts.

**Rank the risks, then stop.** The output that matters is a short list of the highest risks, each with an owner and a date. A score is useful for tracking progress, but it isn't the point.

**Repeat it.** Review before go-live, after major changes and at least once a year. The second review is where you see whether anything actually improved.

## Common findings

Across real reviews, the same issues come up again and again:

- **Backups that have never been restored.** The single most common reliability gap.
- **Over-privileged identities**, especially service principals and automation accounts with Owner or AdministratorAccess.
- **No cost allocation tags**, so nobody can say what the workload costs.
- **Single points of failure** hidden in "managed" designs, such as one NAT gateway or one zone.
- **Alerts on CPU, not on user impact**, so problems are noticed by customers first.
- **Manual changes** that drift from the infrastructure code.

None of these needs a new product to fix. They need someone to notice and own them.

## How the Well-Architected Review Checklist helps

The [Well-Architected Review Checklist](https://techieshelp.com/apps/well-architected-checklist) gives you a review you can finish in one sitting:

- **Six pillars, 34 practices**, written as plain questions and aligned to both the AWS and Azure frameworks.
- **Weighted scores.** Key practices count for more, and each pillar gets its own score.
- **Ranked risks.** Every "No" and "Partly" becomes a High, Medium or Low risk, with room for notes and actions.
- **A Markdown report** to share with the team or attach to a design review.

Your answers are saved in your browser only, so you can stop and come back later.

## Start with your most important workload

Pick the workload that would hurt most if it failed, block out 90 minutes, and be honest. The risks you find in a review are much cheaper than the ones you find in production.

**[Open the Well-Architected Review Checklist →](https://techieshelp.com/apps/well-architected-checklist)**

Found reliability gaps? The [HA & DR Planner](https://techieshelp.com/apps/ha-dr-planner) turns RTO and RPO targets into a recovery strategy. Found cost gaps? Try the [Reservations & Savings Plan Break-even](https://techieshelp.com/apps/reservation-breakeven) calculator.
