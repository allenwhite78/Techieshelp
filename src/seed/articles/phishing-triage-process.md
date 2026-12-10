---
title: "How to Triage a Reported Phishing Email"
slug: phishing-triage-process
excerpt: "When a user reports a suspicious email, the service desk needs a fast, consistent answer: safe, spam or phishing, and what to do next. Here's a triage process that puts containment first when someone has clicked."
inShort: "Start phishing triage by asking what the user did: clicked, entered a password, opened a file or replied, because that sets the urgency. If credentials were entered, reset the password, revoke sessions and check MFA methods and inbox rules at once, then purge other copies, block the sender and report it."
category: security
tags: [email, incident-response]
seoTitle: "How to Triage a Reported Phishing Email | Techies Help"
metaDescription: "A phishing triage process for service desks: sender, header, link and attachment checks, verdicts, containment when credentials were entered, and purging."
relatedApp: phishing-triage-checklist
keyTakeaways:
  - "First ask what the user did: clicked, entered a password, opened a file or replied. That decides the urgency."
  - "If credentials were entered, reset the password, revoke sessions and check MFA methods and inbox rules straight away."
  - "Then find and purge other copies, block the sender or domain, and report it."
faqs:
  - question: "How do I check a link safely?"
    answer: "Don't click it. Read the real URL by hovering or copying, defang it before sharing, and use a sandbox or URL scanning service from a separate, non-privileged machine if you need to see the page."
  - question: "What is business email compromise?"
    answer: "Fraud using a real or convincingly spoofed account, often a supplier or executive, to redirect payments or ask for gift cards. It may have no links or attachments at all."
  - question: "Should users be told off for clicking?"
    answer: "No. Thank them for reporting quickly. Fast, blame-free reporting is what limits the damage; people who fear blame report late or not at all."
---

# How to Triage a Reported Phishing Email

A user forwards an email and asks "is this real?" The answer matters, and so does the speed: if they've already entered their password, every minute counts. A consistent checklist gets both.

> **Triage one now:** The free [Phishing Triage Checklist](https://techieshelp.com/apps/phishing-triage-checklist) walks through the checks, gives a verdict and next steps, and writes a ticket note with indicators defanged.

## Step 1: what did the user do?

Ask before anything else:

- Did you **click** a link?
- Did you **enter a password** or approve an MFA prompt?
- Did you **open an attachment** or enable macros?
- Did you **reply**, or pay or change anything?

If the answer to any is yes, contain first (step 5) and investigate in parallel.

## Step 2: the sender

- Does the display name match the actual address?
- Is the domain a lookalike (`rn` for `m`, an extra letter, a different top-level domain)?
- Is it a free email account claiming to be a company?
- Did it fail SPF, DKIM or DMARC? Check the `Authentication-Results` header.
- Is the Reply-To different from the From address?

## Step 3: the content

Common signs: urgency, threats, unexpected invoices or delivery notices, requests to change bank details, gift cards, shared documents you weren't expecting, and generic greetings. Business email compromise often has none of the usual technical signs, just a plausible request from a known name.

## Step 4: links and attachments

- Compare the link text with the real destination.
- Look for credential-harvesting pages hosted on legitimate services (file sharing, forms, cloud storage).
- Treat archives, HTML attachments, disk images, OneNote files and macro-enabled documents with suspicion.
- **Defang** indicators before pasting them into tickets: `hxxps://login-contoso[.]example`.

## Step 5: contain if needed

**Credentials entered:**

1. Reset the password and **revoke all sessions**.
2. Check and remove any **MFA methods** the user didn't add.
3. Look for new **inbox rules** and forwarding (attackers hide replies this way).
4. Review sign-in logs for unfamiliar locations.

**Attachment opened:** isolate the device with your EDR, then investigate.

**Payment made or details changed:** contact the bank immediately and report to Action Fraud (in the UK).

## Step 6: clean up

- Find and **purge** other copies across mailboxes (Microsoft Defender's Threat Explorer or Content Search).
- **Block** the sender, domain or URL in your mail filter.
- **Submit** it to Microsoft or your mail security vendor so detections improve.
- **Warn** staff if it's a widespread campaign.

## Step 7: record it

Note the verdict, indicators, what the user did, what you did and when. Patterns across reports show which departments are being targeted.

**[Open the Phishing Triage Checklist →](https://techieshelp.com/apps/phishing-triage-checklist)**

Reading the headers in detail? Paste them into the [Phishing & Email Header Analyzer](https://techieshelp.com/apps/email-header-analyzer). Pulling indicators out of a report? Use the [IOC Extractor & URL Defanger](https://techieshelp.com/apps/ioc-extractor).
