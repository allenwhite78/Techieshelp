---
title: "Why Isn't My Email Arriving? Bounces, SPF, DKIM and DMARC Explained"
slug: email-not-delivered-ndr-spf-dmarc-troubleshooting
excerpt: "Most email delivery problems come down to a handful of causes: a mistyped address, a broken SPF record, missing DKIM, or a DMARC policy doing its job. Here's how to read a bounce message and work out which one you're dealing with."
inShort: "The status code in a bounce, such as 5.7.509, tells you what failed and who must fix it: 4 means temporary and 5 means permanent. SPF breaks silently past 10 DNS lookups or with two SPF records, and DMARC passes only when SPF or DKIM passes for the From domain, so every sending service needs DKIM with your domain."
category: microsoft-365
tags: [email-security, dns, exchange]
seoTitle: "Why Isn't My Email Arriving? NDRs and DMARC | Techies Help"
metaDescription: "How to read a bounce message, what codes like 5.7.509 and 5.1.10 mean, and how to check SPF lookups, DKIM and DMARC when email isn't being delivered."
relatedApp: mail-flow-troubleshooter
keyTakeaways:
  - "The status code in a bounce (such as 5.7.509) tells you what failed and who has to fix it. A 4 at the start means temporary; a 5 means permanent."
  - "SPF breaks silently when nested includes take it past 10 DNS lookups, or when a domain has two SPF records."
  - "DMARC passes only when SPF or DKIM passes for the same domain as the From address, so every sending service needs DKIM set up with your domain."
faqs:
  - question: "What's the difference between a bounce and mail going to junk?"
    answer: "A bounce means the receiving server refused the message and told the sender why. Junk means it accepted the message but its filters didn't trust it. Bounces have a status code to decode; for junk, look at the Authentication-Results header in the delivered message."
  - question: "How long does a DNS change take to fix delivery?"
    answer: "As long as the old record's TTL, often an hour, though some resolvers cache for longer. Receivers also cache, so allow a few hours before deciding a fix hasn't worked."
  - question: "Should I go straight to DMARC p=reject?"
    answer: "No. Start with p=none and aggregate reports, find every service that sends as your domain, fix the ones that fail, then move to quarantine and finally reject. Jumping straight to reject usually blocks a forgotten payroll or CRM system."
---

# Why Isn't My Email Arriving?

When someone says their email isn't arriving, the cause is almost always one of a few things: the address is wrong, the recipient's mail server refused the message, or it was accepted and filed as junk. The quickest way to find out which is to look at what the sender got back, and then at the domain's DNS records.

> **Troubleshoot it now:** The free [Email Delivery Troubleshooter](https://techieshelp.com/apps/mail-flow-troubleshooter) decodes bounce messages and checks a domain's MX, SPF, DKIM, DMARC and MTA-STS records from your browser, with the fix for each problem.

## Reading a bounce message

A bounce, or non-delivery report (NDR), contains a three-part status code such as **5.7.509**. The first digit is the class: **4** means a temporary failure, and the sending server will keep retrying for a day or two; **5** means a permanent failure, and resending won't help until the cause is fixed. The second digit is the subject (1 for addressing, 2 for the mailbox, 4 for routing, 7 for security and policy), and the third is the detail.

In Exchange Online bounces, look under "Diagnostic information for administrators" for a line like `Remote server returned '550 5.7.509 Access denied…'`. The text after the code usually says exactly what went wrong.

Some codes you'll see often:

- **5.1.10**: the recipient doesn't exist. Check the spelling, and clear the address from Outlook's autocomplete list in case an old entry is being reused.
- **5.2.2**: the recipient's mailbox is full.
- **5.7.1, 5.7.12, 5.7.133**: the recipient (often a group) doesn't accept mail from outside its organisation, or from this sender.
- **5.7.57**: an app or printer tried to send through Microsoft 365 without authenticating.
- **5.7.509** (Microsoft) and **5.7.26** (Gmail): the message failed DMARC for the sender's domain.
- **5.7.520**: the sender's organisation blocks automatic forwarding to external addresses.
- **4.4.7**: the message expired after repeated retries, usually because the recipient's mail server couldn't be reached.

The [Email Header Analyzer](https://techieshelp.com/apps/email-header-analyzer) helps when there's no bounce: paste the headers of a delivered message to see each hop and the authentication results.

## SPF: the 10-lookup trap

SPF lists the servers allowed to send as your domain. It's a TXT record such as `v=spf1 include:spf.protection.outlook.com -all`. Two problems break it without anyone noticing:

**Too many lookups.** Every `include`, `a`, `mx`, `exists` and `redirect` costs a DNS lookup, and so does every include *inside* those includes. Receivers stop at 10 and return a permanent error, so SPF fails for all your mail, including from legitimate servers. A record that looks short can easily reach 12 once a marketing platform's nested includes are counted. A separate limit of two **void lookups** (names that return nothing) catches includes left behind for services you no longer use.

**Two SPF records.** Adding a second `v=spf1` record for a new service, instead of adding an include to the existing one, makes SPF fail with a permanent error. There must be exactly one.

To fix a record that's over the limit, remove services you've stopped using, replace `a` and `mx` with `ip4` and `ip6` addresses, or move bulk senders to a subdomain such as `news.contoso.com` with its own SPF record. The [SPF, DKIM and DMARC generator](https://techieshelp.com/apps/email-auth-record-generator) builds a clean record from the services you use.

## DKIM and DMARC alignment

DKIM signs each message with a key published in DNS at `selector._domainkey.yourdomain`. DMARC then asks one question: did SPF or DKIM pass **for the same domain as the From address**? That's called alignment, and it's where most problems hide.

When a service like a CRM or newsletter platform sends as you, SPF often passes for *its* bounce domain, not yours, so SPF doesn't align. The fix is to set up DKIM on that service with your domain, so its signature aligns. Microsoft 365 needs two CNAME records, `selector1` and `selector2`; until they're published, Exchange Online signs with your `onmicrosoft.com` domain, which doesn't align. Google Workspace uses the selector `google`. Use 2048-bit keys: many receivers treat 1024-bit keys as weak.

A DMARC record lives at `_dmarc.yourdomain`, for example `v=DMARC1; p=none; rua=mailto:dmarc@contoso.com`. The policy (`p=`) tells receivers what to do with failing mail: nothing, junk it, or reject it. Start at `none` with reports going to a mailbox or reporting service, fix every legitimate sender that fails, then move to `quarantine` and `reject`. If your reports go to an address on another domain, that domain must publish an authorisation record, or many receivers won't send them.

## Bulk sender rules from Gmail, Yahoo and Microsoft

Since 2024, Gmail and Yahoo have required domains sending more than 5,000 messages a day to personal mailboxes to have SPF and DKIM, a DMARC record of at least `p=none`, alignment between the From domain and SPF or DKIM, matching forward and reverse DNS for sending IPs, one-click unsubscribe for marketing mail, and a spam complaint rate below 0.3%. Microsoft applied the same authentication rules to Outlook.com in 2025. Mail that doesn't meet them is junked or rejected with codes such as 5.7.26.

## A troubleshooting order that works

1. **Get the bounce, or the headers of a delivered copy.** Without one of these you're guessing.
2. **Decode the status code.** It tells you whether the problem is the address, the recipient's system or authentication, and whose side needs to fix it.
3. **Run a message trace.** In Microsoft 365, use Message trace in the Exchange admin centre; in Google Workspace, Email Log Search. Check quarantine too.
4. **Check the sending domain's DNS.** One SPF record, under 10 lookups, DKIM published for every sending service, and a DMARC record.
5. **Check the recipient domain's MX records** if mail is delayed or never arrives. An MX that points to a host with no IP address, or to an old server, sends mail nowhere.
6. **Give DNS changes time.** Allow for the record's TTL before retesting.

To stop attackers spoofing domains you own but never use for email, publish `v=spf1 -all`, a null MX record (`0 .`) and `v=DMARC1; p=reject`. Then nobody can send as them.
