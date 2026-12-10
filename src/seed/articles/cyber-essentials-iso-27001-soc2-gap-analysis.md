---
title: "Cyber Essentials, ISO 27001, SOC 2, NIST CSF or NIS2? Run One Gap Analysis, Not Five"
slug: cyber-essentials-iso-27001-soc2-gap-analysis
excerpt: "Most security frameworks ask for the same core controls in different words. Here's how Cyber Essentials, ISO 27001, SOC 2, NIST CSF 2.0 and NIS2 overlap, what changed in Cyber Essentials in 2026, and how to find your gaps in one pass."
inShort: "Cyber Essentials, ISO 27001, SOC 2, NIST CSF 2.0 and NIS2 mostly ask for the same core controls: MFA, patching, access control, backups, logging and incident response. Fix that overlap first in one gap analysis, but remember a readiness score isn’t compliance: you still need scoping, evidence and, for certification, an audit."
category: security
tags: [compliance]
seoTitle: "Cyber Essentials, ISO 27001 & SOC 2 Gap Check | Techies Help"
metaDescription: "How Cyber Essentials, ISO 27001, SOC 2, NIST CSF 2.0 and NIS2 overlap, what changed in Cyber Essentials in 2026, and how to find your gaps in one pass."
relatedApp: compliance-readiness-mapper
keyTakeaways:
  - "MFA, patching, access control, backups, logging and incident response appear in almost every framework."
  - "Since April 2026, Cyber Essentials automatically fails applicants who haven't enabled MFA on cloud services that offer it."
  - "A readiness score finds gaps. It doesn't make you compliant. You still need scoping, evidence and, for certification, an audit."
faqs:
  - question: "What is the difference between Cyber Essentials and ISO 27001?"
    answer: "Cyber Essentials is a UK certification covering five technical controls. ISO 27001 is an international standard for a whole information security management system, including risk management, policies, audits and 93 Annex A controls."
  - question: "Does NIS2 apply to my organisation?"
    answer: "NIS2 applies to medium and large organisations in sectors the EU lists as essential or important, plus some smaller ones. Each EU country sets the details in its own law. It doesn't apply in the UK, which has its own NIS regulations."
  - question: "Is a high score the same as being compliant?"
    answer: "No. Each framework also requires documentation, scoping, evidence and, for certification, an audit. Use the score to find gaps and plan work."
---

# Cyber Essentials, ISO 27001, SOC 2, NIST CSF or NIS2? One Gap Analysis, Not Five

A customer's procurement questionnaire asks for Cyber Essentials. A new enterprise client wants SOC 2. The board has read about NIS2. The group security team works to NIST CSF. And someone has suggested ISO 27001 "while we're at it".

It's easy to treat these as five separate projects, each with its own spreadsheet and consultant. Look closely, though, and most of them ask for the same core controls in different words.

> **Map your controls once:** The free [Compliance Readiness Mapper](https://techieshelp.com/apps/compliance-readiness-mapper) asks about 24 common controls and shows your readiness for Cyber Essentials, ISO 27001:2022, SOC 2, NIST CSF 2.0, NIS2 and GDPR, with clause references and an exportable gap list.

## The frameworks at a glance

**Cyber Essentials (UK).** A government-backed certification covering five technical controls: firewalls, secure configuration, security updates, user access control and malware protection. *Cyber Essentials Plus* adds hands-on technical testing. It's required for many UK public-sector contracts.

**ISO/IEC 27001:2022.** The international standard for an information security management system (ISMS). It's about *managing* security: risk assessment, policies, internal audit, management review and continual improvement, backed by 93 Annex A controls. It's certified by an accredited body.

**SOC 2.** A US attestation report against the AICPA Trust Services Criteria (security, plus optionally availability, processing integrity, confidentiality and privacy). A Type II report tests that controls operated over a period, usually 6–12 months. Often demanded by US enterprise customers of SaaS companies.

**NIST Cybersecurity Framework 2.0.** A voluntary framework organised into six functions: Govern, Identify, Protect, Detect, Respond and Recover. It isn't certified, but it's widely used to structure security programmes and report to boards.

**NIS2.** An EU directive that places security and incident reporting duties on medium and large organisations in essential and important sectors, including managed service providers. Each member state writes it into national law, and management can be held personally accountable.

**GDPR.** Not a security framework, but Article 32 requires "appropriate technical and organisational measures", and breaches must be reported within 72 hours.

## Cyber Essentials changed in April 2026

If you last looked at Cyber Essentials a while ago, note the 2026 update. Since **27 April 2026**, new assessments use version 3.3 of the *Requirements for IT Infrastructure* and the **Danzell** question set, which replaced Willow.

The headline change: **MFA is now mandatory for every cloud service that offers it**, and not having it enabled is an **automatic fail**. That applies even when MFA is a paid option. Cloud services also can't be scoped out. If your users sign in to a SaaS app with company data, it's in scope.

Patching questions became stricter too. If you have unprotected admin portals or SaaS apps with only passwords, fix those before you apply.

## The overlap is huge

Here's how a few common controls map across frameworks:

| Control | Cyber Essentials | ISO 27001 (Annex A) | SOC 2 | NIST CSF 2.0 | NIS2 |
|---|---|---|---|---|---|
| MFA | User access control | 8.5 | CC6.1 | PR.AA | Art. 21(2)(j) |
| Patching | Security update management | 8.8 | CC7.1 | ID.RA, PR.PS | Art. 21(2)(e) |
| Backups | — | 8.13 | A1.2 | PR.DS | Art. 21(2)(c) |
| Incident response | — | 5.24–5.27 | CC7.3–7.5 | RS | Art. 21(2)(b), 23 |
| Supplier security | — | 5.19–5.22 | CC9.2 | GV.SC | Art. 21(2)(d) |

Implement MFA properly once and it counts towards every framework. The same is true for patching, access reviews, logging, backups, asset inventory and incident response.

The differences are mostly about **scope and governance**. ISO 27001 and NIS2 expect risk management, policies and management involvement. SOC 2 expects evidence that controls operated over time. Cyber Essentials is narrow and technical.

## A sensible order

For a typical UK or European organisation:

1. **Cyber Essentials first.** It's quick, cheap and forces the technical basics: MFA, patching, admin rights, firewalls and malware protection.
2. **Then build towards ISO 27001 or SOC 2**, depending on whether your customers are mainly in Europe or the US. Reuse the Cyber Essentials controls.
3. **Use NIST CSF** to structure your programme and report to the board, if that helps.
4. **Check NIS2 scope early** if you operate in the EU in a listed sector. The obligations apply whether or not you hold any certificate.

## A score isn't compliance

Readiness tools find gaps. They don't make you compliant. Each framework also needs scoping, documented policies, evidence that controls work, and, for certification, an independent auditor. Use the gap analysis to plan and prioritise the work, then confirm against the standard itself.

## How the Compliance Readiness Mapper helps

The [Compliance Readiness Mapper](https://techieshelp.com/apps/compliance-readiness-mapper) turns five projects into one:

- **Answer once, six frameworks:** 24 common controls mapped to Cyber Essentials, ISO 27001:2022, SOC 2, NIST CSF 2.0, NIS2 and GDPR.
- **Clause references:** each control shows the Annex A controls, criteria, categories or articles it helps you meet.
- **Readiness per framework:** a score and gap count for every framework you pick.
- **Export and keep private:** a gap report or full control matrix as CSV. Your answers stay in your browser.

## Start with the overlap

The fastest route through any of these frameworks is to fix the controls they all share. Find out where you stand in 15 minutes.

**[Open the Compliance Readiness Mapper →](https://techieshelp.com/apps/compliance-readiness-mapper)**

Closing the MFA gap in Microsoft 365? The [Conditional Access Policy Planner](https://techieshelp.com/apps/conditional-access-planner) builds the policies. Need incident response procedures? Start with the [Incident Response Triage Playbooks](https://techieshelp.com/apps/incident-response-playbooks).
