---
title: "Planning Sensitivity and Retention Labels in Microsoft Purview"
slug: sensitivity-and-retention-labels-plan
excerpt: "Labels only work if people understand them. Here's how to design a short sensitivity label taxonomy, decide where encryption helps, and plan retention labels for your record types."
inShort: "Keep Microsoft Purview sensitivity labels to four or five top-level choices with clear tooltips, and encrypt only where needed, knowing who can open encrypted content. Use retention labels for record types such as contracts and HR files, and retention policies for whole locations."
category: microsoft-365
tags: [purview, compliance, security]
seoTitle: "Planning Sensitivity and Retention Labels | Techies Help"
metaDescription: "How to plan Microsoft Purview labels: a short sensitivity taxonomy, when to encrypt, markings, retention labels and periods, disposition and rollout."
relatedApp: purview-label-planner
keyTakeaways:
  - "Keep sensitivity labels to four or five top-level choices with clear tooltips; sub-labels for special cases."
  - "Encrypt only where it's needed, and be clear who can open encrypted content, including guests and service accounts."
  - "Retention labels apply to record types (contracts, HR files, invoices); retention policies cover whole locations."
faqs:
  - question: "Sensitivity vs retention labels?"
    answer: "Sensitivity labels classify and protect content (who can open it, markings). Retention labels decide how long content is kept and what happens at the end. A file can have one of each."
  - question: "Can labels be applied automatically?"
    answer: "Yes. Default labels, auto-labelling in Office apps and service-side auto-labelling can apply labels based on sensitive information types or trainable classifiers. Some of these need higher licences."
  - question: "What breaks when content is encrypted?"
    answer: "Anything that can't authenticate to open it: some third-party apps, older clients, search in some tools, and external users without an account. Test with real workflows before encrypting widely."
---

# Planning Sensitivity and Retention Labels in Microsoft Purview

Microsoft Purview labels classify, protect and retain content across Microsoft 365. The technology is the easy part. The hard part is a scheme people understand and use correctly, and encryption that doesn't break their work.

> **Plan your labels:** The free [Retention & Sensitivity Label Planner](https://techieshelp.com/apps/purview-label-planner) builds a sensitivity taxonomy and retention labels, checks for common design problems, and gives you the PowerShell to create them.

## Sensitivity labels: keep it short

A typical scheme:

| Label | Meaning | Protection |
|---|---|---|
| Public | Approved for anyone | None |
| General | Day-to-day internal information | Optional footer |
| Confidential | Would cause harm if leaked | Header or footer; optional encryption |
| Highly Confidential | Serious harm if leaked | Encryption, watermark |

Sub-labels handle variations, such as *Confidential / Finance* or *Highly Confidential / Board*.

Design rules:

- **Four or five top-level labels.** More and people guess.
- **Tooltips** that say when to use each label in a sentence.
- **Order by sensitivity**, so Purview can warn when someone downgrades a label.
- **Don't encrypt Public**, and think hard before encrypting General.

## Encryption: who can open it?

Encryption travels with the file, which is powerful and easy to get wrong. Decide for each encrypted label:

- **Who:** all employees, a specific group, or let the user choose.
- **Guests and partners:** they need an account Microsoft can authenticate.
- **Apps and services:** backup, scanning and archiving tools may need special permissions.
- **Offline access** duration.

Pilot encrypted labels with the teams who'll use them, and test sharing, co-authoring and mobile access.

## Retention labels for record types

Retention **policies** apply to whole locations (all mailboxes, all SharePoint sites). Retention **labels** apply to specific content and suit record types:

| Record type | Example retention |
|---|---|
| Invoices and financial records | 6 years after the end of the financial year |
| Contracts | 6 years after expiry (12 for deeds) |
| Employee records | 6 years after leaving |
| Project documents | 3 years after closure |

These are illustrations; take the actual periods from your records retention schedule and legal advice.

At the end of the period, content can be deleted automatically or sent for **disposition review** so someone confirms first. Declaring content as a **record** stops it being edited or deleted during the period.

## Rolling out

1. Agree the scheme with information governance, legal and security.
2. Publish labels to a pilot group, with a default label and training.
3. Review label usage and downgrade warnings in Purview reports.
4. Add auto-labelling for sensitive information types once manual labelling works.
5. Expand to everyone.

**[Open the Retention & Sensitivity Label Planner →](https://techieshelp.com/apps/purview-label-planner)**

Preparing for Copilot? Labels are a key control; see the [Copilot Readiness Checklist](https://techieshelp.com/apps/copilot-readiness-checklist). Planning wider governance? Try the [M365 Naming & Governance Policy Generator](https://techieshelp.com/apps/m365-governance-generator).
