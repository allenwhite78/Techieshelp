---
title: "EU Cyber Resilience Act 2027: What IT Teams and Software Makers Need to Do"
slug: eu-cyber-resilience-act
excerpt: "The EU Cyber Resilience Act applies in full from 11 December 2027, and its 24-hour vulnerability reporting already applies. Who's in scope, what makers must do, which products need a third-party check, and what IT buyers should ask suppliers."
inShort: "The EU Cyber Resilience Act sets security rules for hardware and software products with digital elements sold in the EU. Reporting of actively exploited vulnerabilities and severe incidents has applied since 11 September 2026: an early warning within 24 hours, a notification within 72 hours. The product rules, including SBOMs, support periods and CE marking, apply from 11 December 2027."
layout: explainer
category: security
tags: [compliance, governance, incident-response]
seoTitle: "EU Cyber Resilience Act 2027 for IT Teams | Techies Help"
metaDescription: "The EU Cyber Resilience Act explained: who's in scope, 24-hour vulnerability reporting since September 2026, the 11 December 2027 rules, SBOMs and fines."
relatedApp: compliance-readiness-mapper
keyTakeaways:
  - "Reporting duties have applied since 11 September 2026: early warning within 24 hours, notification within 72 hours, through ENISA's Single Reporting Platform."
  - "The rest of the Act, including security requirements, vulnerability handling, an SBOM and CE marking, applies from 11 December 2027."
  - "Products must get security updates for a support period of at least five years, unless they're expected to be used for less."
  - "Browsers, operating systems, VPNs, routers and password managers are 'important' products; hypervisors and firewalls are class II and need a third-party check."
  - "Fines reach EUR 15 million or 2.5% of worldwide turnover, whichever is higher."
citations:
  - title: "Cyber Resilience Act"
    url: "https://digital-strategy.ec.europa.eu/en/policies/cyber-resilience-act"
    publisher: "European Commission"
  - title: "Cyber Resilience Act: summary of the legislative text"
    url: "https://digital-strategy.ec.europa.eu/en/policies/cra-summary"
    publisher: "European Commission"
  - title: "Cyber Resilience Act: reporting obligations"
    url: "https://digital-strategy.ec.europa.eu/en/policies/cra-reporting"
    publisher: "European Commission"
  - title: "Regulation (EU) 2024/2847 (Cyber Resilience Act)"
    url: "https://eur-lex.europa.eu/eli/reg/2024/2847/oj/eng"
    publisher: "EUR-Lex"
  - title: "Single Reporting Platform: frequently asked questions"
    url: "https://www.enisa.europa.eu/topics/product-security/single-reporting-platform-srp/frequently-asked-questions"
    publisher: "ENISA"
faqs:
  - question: "When does the Cyber Resilience Act apply?"
    answer: "It entered into force on 10 December 2024. Rules for notifying conformity assessment bodies apply from 11 June 2026, the vulnerability and incident reporting duties from 11 September 2026, and everything else from 11 December 2027."
  - question: "What are the Cyber Resilience Act reporting deadlines?"
    answer: "For an actively exploited vulnerability or a severe incident: an early warning within 24 hours of becoming aware, a notification within 72 hours, and a final report within 14 days of a fix being available (vulnerabilities) or within one month (incidents). Reports go through ENISA's Single Reporting Platform."
  - question: "Does the Cyber Resilience Act require an SBOM?"
    answer: "Yes, from 11 December 2027. Manufacturers must draw up a software bill of materials in a commonly used, machine-readable format covering at least the product's top-level dependencies. It's part of the technical documentation, and the Act doesn't require you to publish it."
  - question: "Does the Cyber Resilience Act apply to UK companies?"
    answer: "It applies to products made available on the EU market, so a UK maker that sells software or connected devices into the EU is covered for those products. It isn't UK law, so products sold only in the UK aren't affected."
  - question: "Does it apply to open-source software?"
    answer: "Not to software that isn't supplied in the course of a commercial activity. Organisations that systematically support open-source software used commercially can be 'open-source software stewards', with lighter duties and no fines."
---

# EU Cyber Resilience Act 2027: What IT Teams and Software Makers Need to Do

The EU Cyber Resilience Act (Regulation (EU) 2024/2847, the CRA) is the first EU law that sets security rules for almost every connected product: apps, operating systems, routers, smart devices and the software inside them. It arrives in stages, and the first one has already passed. This page sets out what applies when, who it covers and what to do, from the European Commission's and ENISA's own pages. It's a factual summary, not legal advice.

## What applies when

| Date | What happens |
|---|---|
| **10 December 2024** | The Regulation enters into force. |
| **11 June 2026** | The rules for notifying conformity assessment bodies apply. |
| **11 September 2026** | Manufacturers must report actively exploited vulnerabilities and severe incidents (Article 14). |
| **11 December 2027** | Everything else applies: the security requirements, vulnerability handling, technical documentation, conformity assessment and CE marking. |

So the reporting duty is already live, more than a year before the product rules. Our [IT end-of-support dates 2027](https://techieshelp.com/articles/it-end-of-support-dates) page puts 11 December alongside the year's other deadlines, and the free [IT deadline calendar](https://techieshelp.com/apps/it-deadline-calendar) exports it to your calendar.

## Who it covers

The CRA covers **hardware and software products with digital elements** made available on the EU market, where the product's intended or reasonably foreseeable use includes a data connection to a device or network. That's most software and most connected hardware.

- **Manufacturers** carry most of the duties. A UK or US company that sells into the EU is a manufacturer for those products.
- **Importers and distributors** must check that the CE marking is there and the manufacturer has met its obligations, hold back products they believe don't comply, and pass on vulnerabilities they hear about.
- **Not covered:** products not supplied in a commercial activity (including much free and open-source software), and products covered by their own EU security rules, such as medical devices, in vitro diagnostics and certified aviation products. Products made only for national security or defence are out too.
- **Open-source software stewards**, organisations that systematically support open-source software used commercially, have lighter duties: a cybersecurity policy, cooperation with authorities and some reporting. They can't be fined.

## Reporting: the 24-hour clock

Since 11 September 2026, a manufacturer that becomes aware of an **actively exploited vulnerability** or a **severe incident** affecting its product must report it through ENISA's **Single Reporting Platform**, which sends it to the national CSIRT and to ENISA:

1. **Early warning** within **24 hours** of becoming aware.
2. **Notification** within **72 hours**, with general information and an initial assessment.
3. **Final report** within **14 days** of a fix or mitigation being available (for a vulnerability), or within **one month** (for a severe incident).

If you make software, the practical work is an internal route from "someone spotted exploitation" to "a named person has filed the early warning", including weekends. Micro and small enterprises can't be fined for missing the 24-hour step, but the duty still applies.

## What manufacturers must do from December 2027

- **Meet the essential security requirements** in Annex I through design, development and maintenance, based on a cybersecurity risk assessment.
- **Handle vulnerabilities for the whole support period:** fix them without delay (with security updates separate from feature updates where possible), test regularly, publish information about fixed vulnerabilities, run a coordinated vulnerability disclosure policy, and give people a contact address for reports.
- **Draw up an SBOM:** a software bill of materials in a commonly used, machine-readable format, covering at least the top-level dependencies. It goes in the technical documentation; the Act doesn't require you to publish it.
- **Set a support period of at least five years** (or the expected time in use, if that's shorter), and state its end month and year clearly when the product is bought.
- **Assess conformity and add the CE marking** before the product is sold.

## Important and critical products

Most products can self-assess. Two annexes list products that need more:

| Category | Examples from the Regulation | How they're assessed |
|---|---|---|
| **Important, class I** | Browsers, password managers, VPNs, operating systems, identity and privileged access management, SIEM, boot managers, routers and switches, smart home security devices | Self-assessment only if harmonised standards or a certification scheme are applied; otherwise a notified body |
| **Important, class II** | Hypervisors and container runtimes, firewalls and intrusion detection or prevention systems, tamper-resistant microprocessors and microcontrollers | Third-party assessment |
| **Critical** | Hardware devices with security boxes, smart meter gateways, smartcards and secure elements | Third-party assessment or a certification scheme |

## Fines

Market surveillance authorities in each member state enforce the CRA. Breaking the essential requirements or the reporting and manufacturer duties in Articles 13 and 14 can cost up to **EUR 15 million or 2.5% of worldwide annual turnover**, whichever is higher. Lower bands apply to other breaches: EUR 10 million or 2%, and EUR 5 million or 1% for giving authorities wrong or misleading information.

## What IT teams should do now

**If you make or sell software or connected devices in the EU:**
1. Make sure you can file an early warning within 24 hours today; this duty is already live.
2. Generate an SBOM in your build pipeline (CycloneDX and SPDX are common formats) and keep it with each release.
3. Decide and publish a support period for each product, then check you can staff it.
4. Work out whether any product is class I, class II or critical, because those affect how long conformity assessment takes.
5. Map the work against your other frameworks. The free [Compliance Readiness Mapper](https://techieshelp.com/apps/compliance-readiness-mapper) shows where Cyber Essentials, ISO 27001 and SOC 2 controls already overlap.

**If you buy software and devices:**
1. From December 2027, expect CE marking and a stated support end date on products sold in the EU, and ask for them in tenders now.
2. Ask suppliers how they handle vulnerabilities and whether they can share an SBOM.
3. Add support end dates to your asset register, next to the [2027 end-of-support dates](https://techieshelp.com/articles/it-end-of-support-dates).
