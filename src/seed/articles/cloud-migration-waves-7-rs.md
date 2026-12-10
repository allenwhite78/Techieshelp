---
title: "Planning Cloud Migration Waves with the 7 Rs"
slug: cloud-migration-waves-7-rs
excerpt: "A data centre exit is hundreds of small decisions. The 7 Rs give each application a strategy, and dependency-based move groups turn the list into waves you can actually run. Here's how to plan them."
inShort: "Give every application one of the 7 Rs: retire, retain, rehost, relocate, replatform, refactor or repurchase. Move applications that talk to each other in the same wave so traffic doesn’t cross the WAN mid-migration, and start with a low-risk pilot wave to prove the landing zone and cut-over process."
category: architecture
tags: [azure, aws]
seoTitle: "Cloud Migration Waves and the 7 Rs | Techies Help"
metaDescription: "The 7 Rs of cloud migration explained, how to choose a strategy for each app, and how to group dependent apps into waves from pilot to production."
relatedApp: migration-wave-planner
keyTakeaways:
  - "Give every application one of the 7 Rs: retire, retain, rehost, relocate, replatform, refactor or repurchase."
  - "Applications that talk to each other should move in the same wave, so traffic doesn't cross the WAN mid-migration."
  - "Start with a low-risk pilot wave to prove the landing zone, tooling and cut-over process."
faqs:
  - question: "What are the 7 Rs of cloud migration?"
    answer: "Retire, retain, rehost, relocate, replatform, refactor and repurchase: seven ways to deal with each application in a migration, from switching it off to rebuilding it for the cloud."
  - question: "What is a migration wave?"
    answer: "A batch of applications that move together in one planned window, usually with shared testing, communications and cut-over. Waves keep the migration manageable and let each one learn from the last."
  - question: "Is lift and shift a bad idea?"
    answer: "Not necessarily. Rehosting is the fastest way out of a data centre and often the right first step. The mistake is stopping there and never optimising the workloads once they're in the cloud."
---

# Planning Cloud Migration Waves with the 7 Rs

A data centre exit looks like one big project, but it's really hundreds of small decisions: what to do with each application, what it depends on, and when it can move. Get those decisions into a structure early and the migration becomes a sequence of routine cut-overs. Leave them until later and every wave becomes a negotiation.

Two ideas do most of the work: the **7 Rs**, which give each application a strategy, and **move groups**, which turn dependencies into waves.

> **Plan your waves:** The free [migration wave planner](https://techieshelp.com/apps/migration-wave-planner) helps you choose a strategy for each app, groups dependent apps automatically and builds waves from a pilot to your most critical systems.

## The 7 Rs

AWS popularised the list, building on earlier Gartner work, and Microsoft's Cloud Adoption Framework uses similar terms. Every application in the estate gets exactly one.

- **Retire**: switch it off. Every inventory turns up applications nobody uses, or that another system already replaced. Retiring is the cheapest migration there is, so look for these first.
- **Retain**: leave it where it is, for now. Reasons include recently bought hardware, licensing that doesn't move well, latency to on-site equipment, or simply that it isn't worth moving yet.
- **Rehost**: "lift and shift" the virtual machines as they are, with tools such as Azure Migrate or AWS Application Migration Service. It's fast and low risk, but you get the least benefit from the cloud.
- **Relocate**: move a whole VMware estate without changing it, onto Azure VMware Solution, VMware Cloud on AWS or Google Cloud VMware Engine. It's useful when time is short or the VMware skills are strong.
- **Replatform**: "lift and reshape". Make small changes to use managed services, such as moving a SQL Server database to a managed database service or a web app to App Service. You get real operational savings for modest effort.
- **Refactor**: re-architect for cloud-native services. This gives the most benefit and carries the most effort and risk, so save it for applications that need major change anyway.
- **Repurchase**: replace it with SaaS, for example moving an on-premises CRM to a hosted one. The technical move is easy; the work is in data migration and process change.

## Choosing a strategy

A few questions, asked in order, settle most applications:

1. Is it hardly used, or duplicated? **Retire** it.
2. Is there a hard reason it must stay (hardware, licensing, compliance, latency)? **Retain** it.
3. Could a SaaS product do the job? **Repurchase**.
4. Does it need major change anyway, for scale, new features or because the code is end-of-life? **Refactor**.
5. Would its database or web tier suit a managed service? **Replatform**.
6. Is it on VMware and you need to move quickly? **Relocate**.
7. Otherwise, **rehost** it now and optimise once it's running in the cloud.

The order matters: there's no point refactoring something you could retire.

## Move groups: dependencies decide the waves

Applications talk to each other. If the web shop moves to the cloud while the orders database stays on premises, every page load crosses the WAN or VPN. Latency goes up, a new failure point appears, and the most common outcome is a rollback.

The fix is to treat applications that depend on each other, in either direction, as a **move group** that migrates together. Build the groups from your dependency data: discovery tools, firewall logs, application owners' knowledge and configuration files all help. Expect some groups to be large. A shared database used by five applications pulls all five into one group.

Applications being retired or retained don't join move groups, but they still matter. If something that moves depends on something that stays, plan the connectivity and test the latency before the wave, not during it.

## From groups to waves

With move groups in hand, the waves almost plan themselves:

- **Pilot first.** Choose a simple, low-criticality group with few dependencies. It proves the landing zone, the tooling, the runbooks, monitoring and the cut-over process. You will find problems; better to find them on the timesheet system than on finance.
- **Least critical before most critical.** Each wave teaches the team something. Put the business-critical systems late, when the process is routine.
- **Cap the size of each wave.** The limit is usually people: testers, application owners and the cut-over team. Four to eight applications per wave is common for a small team.
- **Respect business calendars.** Finance moves after month-end, retail systems avoid peak trading, and schools avoid exam season.
- **Big groups get their own window.** If a move group is larger than a normal wave, plan it as a longer, separate event rather than splitting it.

## After the move

Migration isn't the finish line. Once a wave is stable, right-size the VMs from real utilisation (the [VM size converter](https://techieshelp.com/apps/vm-size-converter) helps compare options), turn off the old servers promptly, and look again at the rehosted applications for replatforming opportunities. The savings that justify a cloud move usually come from these steps, not from the migration itself.
