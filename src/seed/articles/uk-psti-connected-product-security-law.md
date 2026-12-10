---
title: "UK PSTI Law: What Connected Product Makers Must Do"
slug: uk-psti-connected-product-security-law
excerpt: "Since April 2024 it has been illegal to sell most consumer smart products in the UK with default passwords, no way to report vulnerabilities, or no stated support period. Here's what the PSTI regime requires, who it applies to, and how to prove compliance."
inShort: "Since April 2024, UK PSTI rules have banned selling most consumer connected products with universal default passwords, without a published way to report security issues, or without a published minimum security update period. Each product needs a statement of compliance, and importers and distributors have duties too."
category: iot
tags: [compliance, iot]
seoTitle: "UK PSTI Law for Connected Products Explained | Techies Help"
metaDescription: "What the UK PSTI regime requires of smart product makers, importers and retailers: passwords, bug reports, support periods and compliance statements."
relatedApp: psti-readiness
keyTakeaways:
  - "Three rules: no universal default passwords, a published way to report security issues, and a published minimum security update period."
  - "A statement of compliance must accompany every product, with specific contents set out in Schedule 4."
  - "Importers and distributors have duties too: don't sell non-compliant products, and act when you find a failure."
faqs:
  - question: "When did PSTI come into force?"
    answer: "The product security regime took effect on 29 April 2024. A 2025 amendment, in force from 25 February 2025, exempted type-approved vehicles and added other deemed-compliance routes."
  - question: "Who enforces PSTI?"
    answer: "The Office for Product Safety and Standards (OPSS). It can issue compliance, stop and recall notices, and impose penalties of up to £10 million or 4% of worldwide turnover, whichever is higher."
  - question: "Does PSTI apply to products already on sale?"
    answer: "The requirements apply whenever a relevant product is made available to UK consumers after 29 April 2024, including stock that was first placed on the market earlier."
---

# UK PSTI Law: What Connected Product Makers Must Do

The Product Security and Telecommunications Infrastructure Act 2022 (PSTI) and its 2023 Security Requirements Regulations set a legal security baseline for consumer connectable products sold in the UK. They apply to smart speakers, cameras, doorbells, TVs, wearables, routers, toys, smart plugs, phones and much more.

> **Check your product:** The free [PSTI Readiness Checker](https://techieshelp.com/apps/psti-readiness) walks through scope and each requirement, lists the gaps, and writes a statement of compliance and a vulnerability reporting page.

## Is your product in scope?

Products that connect to the internet or to other devices over a network, and are sold to UK consumers, are in scope. Some are excepted:

- Desktop, laptop and tablet computers **without** cellular connectivity, unless designed only for children under 14
- Medical devices and EV charge points, which have their own regulations
- Smart meters supplied under licence and assured under the NCSC scheme
- Type-approved motor vehicles, motorbikes, quadricycles and agricultural vehicles (from February 2025)

Smartphones, and tablets with mobile connectivity, are in scope.

## Requirement 1: no universal default passwords

Any password on the product must be unique to each device or set by the user. Unique passwords must not be:

- based on incrementing counters
- derived from public information such as a MAC address or Wi-Fi name
- derived from serial numbers or other identifiers, unless made with a keyed hash or encryption
- otherwise easy to guess

This covers every interface once the device leaves its factory state: the app, a local web admin page, SSH or Telnet, and the device's own APIs.

## Requirement 2: a way to report security issues

Manufacturers must publish at least one contact point for reporting security issues, and say when the reporter will get an acknowledgement and when they'll get status updates until the issue is resolved. It must be free, in English, public without anyone having to ask, and must not require personal details just to read it. A web page plus a `security.txt` file (RFC 9116) on your website is the usual approach.

## Requirement 3: a published support period

Manufacturers must publish the **defined support period**: how long the product will get security updates. It must be understandable without technical knowledge, and where you sell on your own website it must appear alongside the price with equal prominence. It can be extended but not shortened.

"Security updates until at least December 2031" is clear. "Five years of support" is not, because buyers don't know when the five years started.

## The statement of compliance

Each product must be accompanied by a statement of compliance, in the box or through a clear link. Schedule 4 sets the minimum contents:

1. Product type and batch
2. Name and address of the manufacturer and any authorised representative
3. A declaration that it was prepared by or on behalf of the manufacturer
4. A declaration of compliance with the requirements
5. The defined support period
6. The signatory's name, function and signature, and the place and date of issue
7. If you rely on a standard, its number, version and date

## Deemed compliance

You can meet the requirements directly or show compliance with recognised standards: ETSI EN 303 645 provisions 5.1-1 and 5.1-2 (passwords), 5.2-1 (reporting) and 5.3-13 (support period), or ISO/IEC 29147 for vulnerability disclosure. Since 2025, Japan's JC-STAR STAR-1 label and the Singapore Cybersecurity Labelling Scheme also count.

## Importers and distributors

Importers must not make a product available unless it complies and comes with a statement of compliance. Distributors must check the statement is there. Both must act on any compliance failure they find: tell the manufacturer and OPSS, and stop selling if needed.

## Beyond PSTI

PSTI is a minimum. ETSI EN 303 645 has thirteen categories of provisions, including secure updates, secret storage, encrypted communication, minimal attack surface and easy data deletion. If you also sell in the EU, the Radio Equipment Directive cybersecurity requirements have applied to new wireless products since August 2025, and the Cyber Resilience Act's reporting duties start in September 2026, with full obligations from December 2027.
