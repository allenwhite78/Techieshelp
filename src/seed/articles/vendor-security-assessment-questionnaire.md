---
title: "Vendor Security Questionnaires: Ask the Right Questions for the Risk"
slug: vendor-security-assessment-questionnaire
excerpt: "Sending every supplier a 300-question spreadsheet wastes everyone's time and gets copy-pasted answers. Here's how to tier suppliers by risk, ask only relevant questions, and judge the replies."
inShort: "Tier suppliers by the data they hold, the access they have and how critical they are, and size the security questionnaire to match. Ask for evidence such as certificates and reports where the risk is high, and reassess on renewal or when the scope changes, not just at onboarding."
category: security
tags: [compliance, governance]
seoTitle: "Vendor Security Questionnaires by Risk Tier | Techies Help"
metaDescription: "How to assess supplier security: risk tiers from data, access and criticality, questions mapped to ISO 27001:2022 and Cyber Essentials, and evidence."
relatedApp: vendor-security-questionnaire
keyTakeaways:
  - "Tier suppliers by the data they hold, the access they have and how critical they are, then size the questionnaire to match."
  - "Ask for evidence (certificates, reports, policies) rather than yes/no answers where the risk is high."
  - "Reassess on renewal or when the scope changes, not just at onboarding."
faqs:
  - question: "Does an ISO 27001 certificate mean a supplier is secure?"
    answer: "It means they run a certified information security management system. Check the certificate's scope covers the service you're buying, and that it's current and from an accredited certification body."
  - question: "What is Cyber Essentials?"
    answer: "A UK government-backed scheme covering five basic technical controls: firewalls, secure configuration, user access control, malware protection and security update management. Cyber Essentials Plus adds independent testing."
  - question: "Should I accept a supplier's own security pack instead?"
    answer: "Often, yes, for well-known SaaS providers. A SOC 2 Type II report or trust centre may answer most of your questions. Ask only what it doesn't cover."
---

# Vendor Security Questionnaires: Ask the Right Questions for the Risk

Supply chain attacks and supplier breaches are a common route into organisations, so assessing suppliers matters. But a one-size questionnaire treats the sandwich delivery firm like your payroll provider, and nobody reads the answers properly.

> **Build a questionnaire:** The free [Vendor Security Questionnaire Builder](https://techieshelp.com/apps/vendor-security-questionnaire) tiers a supplier from five questions and produces only the relevant questions, mapped to ISO 27001:2022 and Cyber Essentials.

## Step 1: tier the supplier

Five questions decide the tier:

1. **Data:** will they hold or process your data? Personal data? Special category data or card data?
2. **Access:** will they connect to your network or systems, or have admin access?
3. **Criticality:** what happens to the business if they're unavailable for a day? A week?
4. **Integration:** do their systems connect to yours automatically?
5. **Subcontracting:** do they pass your data to others?

| Tier | Typical profile | Assessment |
|---|---|---|
| 1 (low) | No data, no access, easily replaced | Short questionnaire or none |
| 2 (medium) | Some data or limited access | Focused questionnaire plus certificates |
| 3 (high) | Sensitive data, privileged access or critical service | Full questionnaire, evidence and review |

## Step 2: ask only what's relevant

- **Holding data?** Ask about encryption, retention, deletion, location, backups and breach notification.
- **Connecting in?** Ask about remote access, MFA, privileged access management and logging.
- **Taking card data?** Ask for PCI DSS compliance evidence.
- **Critical service?** Ask about business continuity, disaster recovery testing and support arrangements.

Every supplier with any risk should cover basics: security ownership, staff vetting and training, patching, vulnerability management and incident response.

## Step 3: map to standards

Mapping each question to ISO 27001:2022 Annex A controls (supplier relationships are covered in controls 5.19 to 5.23) and Cyber Essentials makes it easy to accept certificates as evidence and shows auditors your process is structured.

## Step 4: judge the answers

- **Look for evidence**, not just "yes": certificates with scope, SOC 2 Type II reports, penetration test summaries, policies.
- **Watch for vague answers** like "industry standard encryption".
- **Record risks** you accept, with an owner, and any contract clauses you need instead (breach notification time, right to audit, data return on exit).

## Step 5: keep it current

Reassess at contract renewal, when the scope changes, or after the supplier has an incident. Keep the tier and outcome in your supplier register.

**[Open the Vendor Security Questionnaire Builder →](https://techieshelp.com/apps/vendor-security-questionnaire)**

Is the supplier processing personal data in a new way? Check whether you need a DPIA with the [DPIA Screening Wizard](https://techieshelp.com/apps/dpia-screening). Assessing an AI supplier? Use the [AI Vendor Security Questionnaire](https://techieshelp.com/apps/ai-vendor-questionnaire).
