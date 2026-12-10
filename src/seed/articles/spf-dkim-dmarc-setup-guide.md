---
title: "SPF, DKIM and DMARC: A Practical Setup Guide for Microsoft 365 and Google Workspace"
slug: spf-dkim-dmarc-setup-guide
excerpt: "Without SPF, DKIM and DMARC, anyone can send email that looks like it came from your domain, and major mailbox providers will start rejecting your legitimate mail. Here's how to set up all three correctly, and the mistakes that break them."
inShort: "A domain needs exactly one SPF record that takes no more than 10 DNS lookups, DKIM for every sending service, and DMARC, which is what actually stops spoofing of your From address. Start DMARC at p=none, read the reports, then move to quarantine and reject."
category: networking
tags: [dns, email-security, microsoft-365]
seoTitle: "SPF, DKIM and DMARC Setup Guide | Techies Help"
metaDescription: "Set up SPF, DKIM and DMARC for Microsoft 365 and Google Workspace: the 10-lookup limit, one SPF record rule, and a safe path from p=none to p=reject."
relatedApp: email-auth-record-generator
keyTakeaways:
  - "A domain must have exactly one SPF record, and evaluating it may take no more than 10 DNS lookups."
  - "DMARC is what actually stops spoofing of your From address. Start at p=none, read the reports, then move to quarantine and reject."
  - "Google, Yahoo and Microsoft's consumer mail services now require SPF, DKIM and DMARC from bulk senders."
faqs:
  - question: "Can a domain have two SPF records?"
    answer: "No. A domain must have exactly one TXT record starting v=spf1. Two records cause a permanent error and SPF fails for all mail."
  - question: "What is the SPF 10 lookup limit?"
    answer: "Evaluating SPF may trigger at most 10 DNS lookups, counting include, a, mx, exists and redirect, including those inside records you include. Exceed it and receivers return a permanent error."
  - question: "What DMARC policy should I start with?"
    answer: "Start with p=none and a rua report address to see who sends as your domain. Once all legitimate mail passes, move to p=quarantine, then p=reject."
---

# SPF, DKIM and DMARC: A Practical Setup Guide

Email was designed in an era when everyone on the internet trusted each other. Out of the box, nothing stops anyone sending mail with your domain in the From address. Attackers do exactly that to phish your staff, your customers and your suppliers.

Three DNS records fix this: **SPF**, **DKIM** and **DMARC**. They've been around for years, but they're now effectively mandatory. Google and Yahoo began enforcing requirements for bulk senders in 2024, and Microsoft followed for Outlook.com in 2025. Domains without authentication increasingly end up in spam, or bounced.

> **Build valid records first time:** The free [SPF, DKIM & DMARC Record Generator](https://techieshelp.com/apps/email-auth-record-generator) builds all three, counts your SPF lookups, checks existing records for mistakes and gives you values ready for any DNS host.

## How the three fit together

- **SPF (Sender Policy Framework)** lists the servers allowed to send mail for your domain. It checks the *envelope* sender, the hidden Return-Path, not the From address users see.
- **DKIM (DomainKeys Identified Mail)** adds a cryptographic signature to each message. Receivers check it against a public key in your DNS, proving the message wasn't altered and was signed by your domain.
- **DMARC (Domain-based Message Authentication, Reporting and Conformance)** ties them to the **visible From address**. It requires SPF or DKIM to pass *for a domain that aligns with the From domain*, tells receivers what to do if it doesn't, and sends you reports.

SPF and DKIM on their own don't stop From-address spoofing. **DMARC does.**

## Step 1: SPF

An SPF record is a TXT record at the root of your domain:

```dns
contoso.com.  TXT  "v=spf1 include:spf.protection.outlook.com include:_spf.google.com include:sendgrid.net ip4:203.0.113.25 -all"
```

List **every service that sends mail as your domain**: Microsoft 365 or Google Workspace, your marketing platform, CRM, helpdesk, payroll system, website contact form and any on-premises relay.

The rules that catch people out:

- **Exactly one SPF record per domain.** Two `v=spf1` records cause a permanent error, and SPF fails for *all* your mail. Merge them.
- **The 10-lookup limit.** Each `include`, `a`, `mx`, `exists` and `redirect` costs a DNS lookup, *including the ones inside the records you include*. Microsoft 365's include alone uses several. Go over 10 and SPF permanently errors.
- **Never use `+all`.** It authorises the entire internet to send as you.
- **Avoid `ptr`.** It's slow, unreliable and deprecated.
- **`~all` or `-all`?** `~all` (soft fail) asks receivers to accept but mark unlisted mail. `-all` (fail) asks them to reject it. With DMARC enforcing, either works. Start with `~all` and move to `-all` once you're confident.

## Step 2: DKIM

DKIM keys come from your sending services, not from you:

- **Microsoft 365:** enable DKIM in the Defender portal, then publish the two CNAME records (`selector1._domainkey` and `selector2._domainkey`) it gives you.
- **Google Workspace:** generate a key in the Admin console and publish the TXT record at `google._domainkey`.
- **Other senders** (marketing, CRM, helpdesk): most provide CNAMEs or a public key to publish.

Set up DKIM for **every** service that sends as your domain. DKIM survives forwarding better than SPF, so it's often what makes DMARC pass.

## Step 3: DMARC, gradually

DMARC is a TXT record at `_dmarc.yourdomain`:

```dns
_dmarc.contoso.com.  TXT  "v=DMARC1; p=none; rua=mailto:dmarc-reports@contoso.com; fo=1"
```

Roll it out in stages:

1. **`p=none`** with a `rua` reporting address. Nothing is blocked, but you start receiving daily aggregate reports showing every server sending as your domain, and whether it passes.
2. **Fix what fails.** You'll find services nobody told IT about. Add them to SPF and set up DKIM.
3. **`p=quarantine`**, perhaps starting with `pct=25`, so failing mail goes to spam.
4. **`p=reject`**, so failing mail is refused outright. This is the goal.

Raw DMARC reports are XML and hard to read, so use a DMARC reporting service or tool to summarise them.

## Don't forget parked domains

Domains that never send mail are easy targets for spoofing. Lock them down:

```dns
parked-domain.com.          TXT  "v=spf1 -all"
_dmarc.parked-domain.com.   TXT  "v=DMARC1; p=reject;"
```

## How the SPF, DKIM & DMARC Record Generator helps

The [SPF, DKIM & DMARC Record Generator](https://techieshelp.com/apps/email-auth-record-generator) gets the syntax right for you:

- **SPF builder:** tick your email services, add your own IPs, and get a valid record with the DNS lookup count.
- **DKIM and DMARC:** turn a public key into a DKIM record, and build a DMARC policy with reporting.
- **SPF checker:** paste an existing record to find `+all`, `ptr`, ordering mistakes and lookup-limit problems.
- **Ready for your DNS host:** host name, type and value, plus a BIND zone-file line with long values split correctly.

## Get to p=reject

Most organisations stall at `p=none` for years, which gives reports but no protection. Set a date to reach `p=reject` and work towards it.

**[Open the SPF, DKIM & DMARC Record Generator →](https://techieshelp.com/apps/email-auth-record-generator)**

Check the results on a real message with the [Phishing & Email Header Analyzer](https://techieshelp.com/apps/email-header-analyzer), which shows exactly how SPF, DKIM and DMARC were evaluated.
