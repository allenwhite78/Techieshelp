---
title: "The First Hour: Incident Response for Compromised M365 Accounts, Phishing and Ransomware"
slug: incident-response-first-hour-m365-phishing-ransomware
excerpt: "What you do in the first hour of an incident decides how bad the next month is. Here are the triage steps for the three incidents IT teams face most, a compromised Microsoft 365 account, a phishing email and ransomware, and why the timeline matters as much as the fix."
inShort: "In the first hour, contain before investigating: for a compromised Microsoft 365 account, revoking sessions and resetting MFA matters more than the password. In a ransomware incident, isolate machines without powering them off and protect your backups first, and keep a timestamped timeline throughout."
category: security
tags: [incident-response, microsoft-365]
seoTitle: "Incident Response: The First Hour Checklist | Techies Help"
metaDescription: "First-hour triage for a compromised Microsoft 365 account, a phishing email and ransomware: what to contain, what to check and what to write down."
relatedApp: incident-response-playbooks
keyTakeaways:
  - "Contain first, then investigate. Revoking sessions and resetting MFA matters more than resetting the password."
  - "In a ransomware incident, isolate machines but don't power them off, and protect your backups before anything else."
  - "Record a timestamped timeline as you go. Insurers, regulators and the post-incident review will all need it."
faqs:
  - question: "What should I do first if I suspect ransomware?"
    answer: "Isolate affected machines from the network without powering them off, protect your backups, and start your incident response plan, including calling your insurer and an incident response firm before paying anything or wiping systems."
  - question: "What do attackers do in a compromised Microsoft 365 mailbox?"
    answer: "Commonly they create inbox rules to hide replies or forward mail, register their own MFA method, consent to malicious apps for persistence, and send phishing or fake invoices to the user's contacts."
  - question: "Do I have to report a breach?"
    answer: "Often. Under UK and EU GDPR, a personal data breach that risks people's rights must be reported to the regulator within 72 hours. NIS2 requires an early warning within 24 hours for significant incidents. Take legal advice."
---

# The First Hour: Incident Response for M365 Compromise, Phishing and Ransomware

Incidents rarely start with alarms and flashing lights. They start with a user saying "I think I clicked something", a supplier asking why you changed your bank details, or a file server full of files ending in `.locked`.

What happens in the next hour decides how bad the next month will be. Under pressure, people skip steps, do things in the wrong order and forget to write anything down. That's why responders work from checklists.

> **Work from a checklist:** The free [Incident Response Triage Playbooks](https://techieshelp.com/apps/incident-response-playbooks) walk you through containment, investigation and recovery for the three most common incidents, and record a timestamped timeline as you tick each step.

## Incident 1: A compromised Microsoft 365 account

The most common incident for most organisations. The signs: a user reports MFA prompts they didn't trigger, contacts receive odd emails "from" them, or Entra ID flags a risky sign-in from an unexpected country.

### Contain

1. **Revoke all sessions.** Attackers using stolen session tokens stay signed in after a password reset. In Entra ID, revoke the user's sessions, for example with `Revoke-MgUserSignInSession`.
2. **Reset the password** and **remove MFA methods you don't recognise.** Attackers often register their own authenticator app for persistence.
3. **Block sign-in temporarily** if you're unsure what else they've done.

### Investigate

- **Inbox rules.** Look for rules that delete, move or forward mail, especially ones with names like `.` or `..` or that match words like "invoice", "payment" or "hacked".
- **Forwarding** set on the mailbox itself.
- **App consents.** Malicious OAuth apps granted mailbox access survive a password reset.
- **Sign-in logs.** Where and when did the attacker sign in, and from what?
- **The unified audit log.** What did they read, send or download?
- **Sent items.** Who did they email? Those contacts may have been phished next.

### Recover and learn

Warn contacts who received malicious mail. Check whether personal data was exposed, which may trigger GDPR reporting. Then ask how they got in: no MFA, weak MFA, a token-theft phishing kit? The answer usually points to a Conditional Access improvement.

## Incident 2: A phishing email

A user reports a suspicious email, or your filters let a campaign through.

1. **Confirm it's malicious.** Read the headers: did SPF, DKIM and DMARC pass? Where did it really come from?
2. **Find everyone who received it.** Search by sender, subject or URL across all mailboxes.
3. **Remove it from every mailbox**, for example with Microsoft Defender's Threat Explorer or a compliance search and purge.
4. **Block the indicators:** sender, domain, URLs and attachment hashes.
5. **Find who clicked or replied.** Check URL click logs and replies. Anyone who entered credentials becomes Incident 1.
6. **Tell users** a campaign is under way, so they report rather than click.

## Incident 3: Ransomware

The most serious of the three, and the one where order matters most.

1. **Isolate, don't power off.** Disconnect affected machines from the network: pull the cable, disable the switch port or isolate them with EDR. Keep them running, because memory holds evidence and sometimes encryption keys.
2. **Protect your backups.** Disconnect or lock backup systems immediately. Attackers target them first, and they're your way back.
3. **Disable compromised accounts**, especially any admin accounts used in the attack.
4. **Call for help.** Your cyber insurer usually needs to be told first, and will often appoint an incident response firm. Do this **before** paying anything or wiping systems.
5. **Preserve evidence.** Logs, memory images and the ransom note. Rebuilding everything immediately destroys what investigators need.
6. **Assess the scope** before you restore: which systems, which accounts, when did the attacker first get in? Restoring into an environment they still control means doing it all again.
7. **Plan the recovery** in priority order, from clean backups, onto rebuilt systems, with credentials reset.

## Write it down as you go

Every incident needs a **timeline**: what was noticed, what was done, by whom, and when. You'll need it for:

- **Your insurer**, who will ask for it.
- **Regulators.** Under UK and EU GDPR, a personal data breach that risks people's rights must be reported within **72 hours**. NIS2 requires an **early warning within 24 hours** for significant incidents.
- **The post-incident review**, which is where the real improvements come from.

Trying to reconstruct the timeline from memory two days later never works well.

Before you send the timeline, screenshots or reports outside the team, check what else the files carry. [Remove document metadata](https://techieshelp.com/apps/remove-document-metadata) shows and removes authors, comments, tracked changes and photo locations, and [Redact documents](https://techieshelp.com/apps/redact-documents) hides personal data the recipient doesn't need. Both run in your browser.

## How the Incident Response Triage Playbooks help

The [Incident Response Triage Playbooks](https://techieshelp.com/apps/incident-response-playbooks) give you structure when it matters most:

- **Three common incidents:** a compromised Microsoft 365 account, a phishing email and ransomware.
- **Step by step:** contain, investigate, recover and learn, with PowerShell commands where they help.
- **An automatic timeline:** ticking a step records the time, and you can add notes for calls, decisions and findings.
- **Private and exportable:** everything stays in your browser, and you can export the timeline as Markdown for the incident record.

## Practise before you need it

The best time to read an incident playbook is before the incident. Walk through one with your team this month, so the first time isn't for real.

**[Open the Incident Response Triage Playbooks →](https://techieshelp.com/apps/incident-response-playbooks)**

Supporting tools: check a suspicious email with the [Phishing & Email Header Analyzer](https://techieshelp.com/apps/email-header-analyzer), pull indicators from it with the [IOC Extractor & URL Defanger](https://techieshelp.com/apps/ioc-extractor), and strengthen sign-in afterwards with the [Conditional Access Policy Planner](https://techieshelp.com/apps/conditional-access-planner).
