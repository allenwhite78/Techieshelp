---
title: "IT Security Policies That Match Reality: Cyber Essentials and ISO 27001"
slug: it-security-policies-cyber-essentials-iso-27001
excerpt: "Most security policies are downloaded templates that describe an organisation that doesn't exist. Here's which policies you actually need, what Cyber Essentials and ISO 27001 expect from them, and how to keep them honest."
inShort: "A security policy is only useful if it describes what you actually do and technical controls enforce it. Cyber Essentials most often fails on MFA for cloud services, 14-day patching, separate admin accounts and password rules, while ISO 27001 Annex A references help with the statement of applicability."
category: security
tags: [compliance]
seoTitle: "IT Security Policies: Cyber Essentials & ISO | Techies Help"
metaDescription: "Which IT security policies you need, what Cyber Essentials and ISO 27001 expect, the settings that often fail, and how to keep policies honest."
relatedApp: security-policy-generator
keyTakeaways:
  - "A policy is only useful if it describes what you actually do and the technical controls enforce it."
  - "Cyber Essentials fails most often on MFA for cloud services, 14-day patching, separate admin accounts and password rules."
  - "ISO 27001 Annex A references help with the statement of applicability, but policies are only part of each control."
faqs:
  - question: "How many security policies does a small organisation need?"
    answer: "A handful covers most needs: a top-level information security policy, acceptable use, passwords and MFA, devices and BYOD, patching, backup and incident response. Larger organisations add access control, suppliers, logging and data classification."
  - question: "Does Cyber Essentials require written policies?"
    answer: "The assessment focuses on technical controls, but the questionnaire asks how you manage things like patching, admin accounts and passwords. Written policies make the answers consistent and show the controls are deliberate."
  - question: "How often should security policies be reviewed?"
    answer: "At least once a year, and after significant incidents, audits or changes such as a move to the cloud. Record the review even if nothing changes."
---

# IT Security Policies That Match Reality

Security policies have a reputation problem. Too many are 40-page templates downloaded years ago, full of requirements nobody follows: passwords changed every 30 days, USB sticks "approved by the CISO", a network diagram that predates the move to Microsoft 365. When the auditor asks how the policy is enforced, the honest answer is that it isn't.

A good policy pack is short, specific and true. It says what you do, the technical controls make it happen, and people can read it in a few minutes.

> **Build yours:** The free [IT security policy generator](https://techieshelp.com/apps/security-policy-generator) writes 16 policies from your actual settings, maps every clause to ISO 27001 and Cyber Essentials, and flags settings that would fail.

## The policies you actually need

For most organisations, these cover the ground:

- **Information Security Policy**: the top-level statement of intent, roles and how exceptions are handled.
- **Acceptable Use Policy**: what people may and may not do with company systems, email, internet and AI tools.
- **Password and Authentication Policy**: MFA, password rules, admin accounts.
- **Device and Mobile Policy**: company devices, personal devices (BYOD) and removable media.
- **Patch and Vulnerability Management**: how quickly updates are applied.
- **Backup Policy**: what's backed up, how often, and how restores are tested.
- **Incident Response Policy**: how incidents are reported and handled, including personal data breaches.

Add access control, data classification, remote working, network, logging, supplier and training policies as you grow or as certification demands.

## What Cyber Essentials checks

Cyber Essentials assesses five technical controls: firewalls, secure configuration, security update management, user access control and malware protection. The current NCSC requirements are specific, and these are the settings that most often fail:

- **MFA for cloud services.** MFA must be used for every user of every cloud service that offers it, not just admins or remote access.
- **Passwords.** With MFA, at least 8 characters. Without MFA, at least 12 characters, or 8 with automatic blocking of common passwords. There must also be brute-force protection, such as locking after no more than 10 attempts.
- **Patching.** Critical and high-risk updates installed within 14 days of release, and unsupported software removed.
- **Admin accounts.** Separate administrator accounts, not used for email or browsing.
- **Device unlocking.** Biometrics, or a password or PIN of at least six characters.
- **Auto-run disabled.**

Personal devices that access company data are in scope too (except phones used only for MFA or calls), so your BYOD policy has to match what you can enforce. If you only allow web access with downloads blocked, enforce it with Conditional Access; a sentence in a policy isn't enough.

## What ISO 27001 adds

ISO/IEC 27001:2022 has 93 controls in Annex A, grouped as organisational, people, physical and technological. Policies address many of them directly, for example A.5.10 acceptable use, A.5.17 authentication information, A.8.8 technical vulnerabilities and A.8.13 backup.

Two things catch people out:

1. **A policy isn't a control.** The auditor will want evidence that the control operates: patch compliance reports, access reviews, restore test records.
2. **The policies sit inside a management system.** ISO 27001 also needs a risk assessment, a statement of applicability, internal audits and management review. Mapping clauses to Annex A gives you a head start on the statement of applicability, not the whole thing.

## Modern advice that old templates get wrong

- **Don't force regular password changes.** NCSC and NIST SP 800-63B both advise changing passwords only when compromise is suspected. Forced expiry produces "Summer2026!" followed by "Autumn2026!".
- **Prefer authenticator apps or passkeys to SMS codes.** Text messages can be intercepted or SIM-swapped. Administrators should use phishing-resistant methods such as FIDO2 keys or Windows Hello for Business.
- **Block automatic email forwarding to external addresses.** It's a favourite trick after an account takeover.
- **Keep an offline or immutable backup.** Ransomware operators delete online backups first.
- **Cover AI tools.** Say which AI tools are approved and what must never be pasted into them.

## Keeping policies honest

- Write in plain English and keep each policy to a few pages.
- Make every requirement something you can enforce or check, and name who checks it.
- Record exceptions with an owner and an expiry date rather than ignoring the policy.
- Review yearly, and after incidents, audits or big changes.
- Have new starters accept the acceptable use policy before they get access, and refresh training at least yearly.

If authentication is your weak spot, the [Conditional Access policy planner](https://techieshelp.com/apps/conditional-access-planner) helps you enforce MFA and device rules in Microsoft Entra ID so the policy and the technology agree.
