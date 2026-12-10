---
title: "How to Read Email Headers and Spot a Phishing Email in Two Minutes"
slug: how-to-read-email-headers-phishing
excerpt: "The display name says it's from your CEO. The headers tell the real story. Here's how to read SPF, DKIM and DMARC results, trace the Received hops and spot the tells of a spoofed or phishing email."
inShort: "Read the Authentication-Results header first, because a DMARC fail is the strongest sign the From address was forged. Read Received headers from bottom to top, since the lowest is closest to the real sender, and remember headers can’t catch a compromised genuine account."
category: security
tags: [email-security, incident-response, exchange]
seoTitle: "How to Read Email Headers & Spot Phishing | Techies Help"
metaDescription: "Read SPF, DKIM and DMARC results, trace Received hops and spot spoofing in email headers, with step-by-step instructions for Outlook and Gmail."
relatedApp: email-header-analyzer
keyTakeaways:
  - "Read the Authentication-Results header first: a DMARC fail is the strongest sign the From address was forged."
  - "Received headers are read bottom to top. The lowest one is closest to the real sender."
  - "Headers can't catch a compromised genuine account. Unexpected payment or credential requests need checking another way."
faqs:
  - question: "Can headers prove an email is genuine?"
    answer: "They show whether the sending server was authorised and the message unaltered. They can't detect a compromised real account sending genuine-looking mail."
  - question: "What does DMARC fail mean?"
    answer: "Neither SPF nor DKIM passed for a domain that aligns with the visible From address. It's the strongest sign that the From address was forged."
  - question: "What is SCL in Microsoft 365 headers?"
    answer: "The Spam Confidence Level: −1 means filtering was bypassed, 0–1 not spam, 5–6 spam and 9 high-confidence spam."
---

# How to Read Email Headers and Spot a Phishing Email

A user forwards an email to the helpdesk: "Is this real?" It's from the finance director, asking for an urgent supplier payment. The display name is right, the signature looks right, and the tone is about right. The question is whether it actually came from your finance director.

The body of an email is easy to fake. The **headers**, the hidden technical record of where a message came from and how it got to you, are much harder to fake. Learning to read them is one of the most useful skills a helpdesk or security analyst can have.

> **Analyse headers instantly:** The free [Phishing & Email Header Analyzer](https://techieshelp.com/apps/email-header-analyzer) traces every hop, reads the SPF, DKIM and DMARC results and flags spoofing tells. Headers are parsed in your browser and never uploaded.

## Getting the headers

- **Outlook (desktop):** open the message, then *File → Properties*, and copy the *Internet headers* box.
- **Outlook on the web / new Outlook:** open the message, select the *…* menu, then *View → View message details*.
- **Gmail:** open the message, select the three-dot menu, then *Show original*.

Ask users to forward suspicious mail **as an attachment**, or use your report-phishing button. A normal forward strips the original headers.

## Step 1: Read the authentication results

Find the `Authentication-Results` header, added by your mail system when it received the message. It records three checks:

```text
Authentication-Results: spf=pass smtp.mailfrom=bounce.example-crm.com;
  dkim=pass header.d=example-crm.com;
  dmarc=fail action=quarantine header.from=yourcompany.com;
  compauth=fail reason=000
```

- **SPF** checks whether the sending server is allowed to send for the *envelope* sender (the Return-Path) domain.
- **DKIM** checks a cryptographic signature proving the message wasn't altered and was signed by the domain in `d=`.
- **DMARC** checks that SPF or DKIM passed **for a domain that matches the visible From address**. This is the one that matters most.

In the example above, SPF and DKIM both passed, but for `example-crm.com`, not for `yourcompany.com`, the domain in the From address. So **DMARC failed**. Someone sent mail claiming to be from your company through a third-party service. That's the classic signature of spoofing.

Microsoft 365 also adds `compauth` (composite authentication), its overall verdict combining these and other signals.

## Step 2: Check the sender details

Compare three addresses:

- **From:** what the user sees.
- **Reply-To:** where replies go.
- **Return-Path:** where bounces go.

A Return-Path that differs from the From address is normal for newsletters and CRMs sending on your behalf, *if DMARC passes*. A **Reply-To pointing to a free webmail address**, while the From shows your CEO, is a major red flag: the attacker wants the reply, not the click.

Also watch for **display-name spoofing**: `"Jane Smith (CEO)" <jane.smith.ceo@gmail.com>`. Many mail clients only show the name.

## Step 3: Trace the route

Each mail server that handles a message adds a `Received` header **at the top**. So you read them **bottom to top**: the lowest one is closest to the original sender.

Look for:

- **The first external hop.** Which server, IP address and organisation actually sent it?
- **Unexpected countries or hosting providers** for a message claiming to be internal.
- **Long delays** between hops, which can point to queueing or a relay problem.

Received headers below the first one your own servers added can be forged, so trust the hops your infrastructure recorded.

## Step 4: Read the spam verdict

Microsoft 365 adds `X-Forefront-Antispam-Report` and `X-MS-Exchange-Organization-SCL`. The **Spam Confidence Level (SCL)** tells you how the message was judged:

- **−1:** filtering was bypassed, often by a transport rule or allow list. Worth asking why.
- **0–1:** not spam.
- **5–6:** spam.
- **9:** high-confidence spam.

## What headers can't tell you

Headers prove whether the **sending server was authorised** and the **message wasn't altered**. They can't detect a **compromised genuine account**. If an attacker has taken over your real supplier's mailbox, every check passes.

That's why payment changes and credential requests should always be verified **out of band**: a phone call to a known number, not the one in the email.

## How the Phishing & Email Header Analyzer helps

The [Phishing & Email Header Analyzer](https://techieshelp.com/apps/email-header-analyzer) does all of this in one paste:

- **Authentication at a glance:** SPF, DKIM, DMARC and Microsoft composite authentication, with the domains involved.
- **Phishing tells:** display-name spoofing, Reply-To redirection, misaligned senders and spam verdicts.
- **The delivery route:** every Received hop, oldest first, with the delay at each step.
- **Local only.** Headers contain names and addresses, so they're parsed in your browser and never uploaded.
- **A copyable report** for your ticket or security team.

## Make the right call, quickly

Most suspicious emails can be confirmed or ruled out in two minutes with the headers. That's faster than escalating every one, and much faster than cleaning up after a successful payment fraud.

**[Open the Phishing & Email Header Analyzer →](https://techieshelp.com/apps/email-header-analyzer)**

If it's phishing, pull the links and hashes out safely with the [IOC Extractor & URL Defanger](https://techieshelp.com/apps/ioc-extractor), then follow the phishing steps in the [Incident Response Triage Playbooks](https://techieshelp.com/apps/incident-response-playbooks). Stop your own domain being spoofed with the [SPF, DKIM & DMARC Record Generator](https://techieshelp.com/apps/email-auth-record-generator).
