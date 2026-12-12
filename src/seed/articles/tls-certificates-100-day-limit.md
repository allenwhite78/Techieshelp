---
title: "TLS Certificates in 2027: The 100-Day Limit and How to Prepare"
slug: tls-certificates-100-day-limit
excerpt: "On 15 March 2027 public TLS certificates drop to a 100-day maximum, and Let's Encrypt shortens its default certificates a month earlier. Here's the timeline to 47 days, what breaks first, and a plan to have every renewal automated in time."
inShort: "From 15 March 2027, public TLS certificates can be valid for at most 100 days, and domain validation can be reused for 100 days. Let's Encrypt's default certificates drop from 90 to 64 days on 10 February 2027. Manual renewal, upload-only appliances and alerts that relied on Let's Encrypt's old expiry emails break first. Inventory, automate, then monitor expiry yourself."
category: security
tags: [certificates, automation, dns]
seoTitle: "TLS Certificates 2027: The 100-Day Limit | Techies Help"
metaDescription: "TLS certificates drop to 100 days on 15 March 2027 and 47 in 2029. The timeline, Let's Encrypt's 64-day change, what breaks first and how to prepare."
relatedApp: dns-lookup
keyTakeaways:
  - "Public TLS certificates issued from 15 March 2027 can last at most 100 days; from 15 March 2029, 47 days."
  - "Let's Encrypt's default certificates drop from 90 to 64 days on 10 February 2027, and to 45 days on 16 February 2028."
  - "Domain validation reuse shrinks too, so CAs re-check domain control more often: DNS and HTTP validation have to keep working."
  - "Let's Encrypt stopped sending expiry emails in 2025, so monitoring is your job."
  - "Appliances that only accept an uploaded certificate are the hardest part: find them now."
faqs:
  - question: "When do TLS certificates go to 100 days?"
    answer: "Publicly trusted TLS certificates issued on or after 15 March 2027 can be valid for at most 100 days, under CA/Browser Forum ballot SC-081v3. Certificates issued before then keep their original validity, up to 200 days."
  - question: "When do certificates go to 47 days?"
    answer: "From 15 March 2029. The same ballot cut the maximum to 200 days on 15 March 2026, then 100 days on 15 March 2027, then 47 days on 15 March 2029."
  - question: "Does this affect Let's Encrypt certificates?"
    answer: "They're already shorter than 100 days, but Let's Encrypt is shortening them further: its default classic profile moves from 90-day to 64-day certificates on 10 February 2027, and to 45 days on 16 February 2028."
  - question: "Do internal certificates from my own CA have to change?"
    answer: "No. The limits come from the CA/Browser Forum's rules for publicly trusted certificates. Certificates from a private CA, such as Active Directory Certificate Services, follow your own policy."
  - question: "Will Let's Encrypt email me before a certificate expires?"
    answer: "No. Let's Encrypt ended its expiry notification emails in 2025. Use your own monitoring, or a third-party certificate monitoring service."
---

# TLS Certificates in 2027: The 100-Day Limit and How to Prepare

For years a public certificate meant a yearly renewal and a calendar reminder. That ended in March 2026, when the maximum dropped to 200 days. **On 15 March 2027 it halves again, to 100 days**, and every step after that makes manual renewal less workable.

This page covers what changes in 2027 and how to get ready. For getting the names in a certificate right, see [SANs, CSRs and the 200-day era](https://techieshelp.com/articles/tls-certificates-200-day-validity-san-csr).

## The timeline

The schedule comes from [CA/Browser Forum ballot SC-081v3](https://cabforum.org/2025/04/11/ballot-sc081v3-introduce-schedule-of-reducing-validity-and-data-reuse-periods/), approved in April 2025. It applies to publicly trusted TLS certificates from every CA:

| Certificates issued from | Maximum validity | Domain validation can be reused for |
|---|---|---|
| 15 March 2026 | 200 days | 200 days |
| **15 March 2027** | **100 days** | **100 days** |
| 15 March 2029 | 47 days | 10 days |

Certificates issued before each date keep the validity they were issued with, so the change reaches you at your next renewal.

### Let's Encrypt moves first

Let's Encrypt certificates have always been 90 days, so the 100-day rule doesn't change them, but [Let's Encrypt is shortening them anyway](https://letsencrypt.org/2025/12/02/from-90-to-45.html) to stay inside the 2029 limit:

- **10 February 2027:** the default `classic` profile moves to **64-day** certificates, and the time a domain validation can be reused drops to 10 days.
- **16 February 2028:** `classic` moves to **45-day** certificates, with validation reuse of 7 hours.

Its opt-in `tlsserver` profile has issued 45-day certificates since May 2026, if you want to test early. Most automated setups need no change, but anything that renews at a fixed interval, rather than relative to expiry, needs checking.

## What breaks first

- **Manual renewal.** At 100 days you renew every three months, then every six weeks or so from 2029. A spreadsheet and a reminder won't keep up across dozens of certificates.
- **Appliances that only take an uploaded file.** Firewalls, load balancers, printers, storage arrays and remote-access consoles where the only option is to upload a PFX through a web page. These need either an ACME client, the vendor's own automation or an API you can script against.
- **Expiry warnings you didn't know you relied on.** Let's Encrypt [stopped sending expiry emails in 2025](https://letsencrypt.org/2025/06/26/expiration-notification-service-has-ended.html). If those emails were your only alert, you have none.
- **Validation that worked once.** Shorter reuse periods mean the CA checks domain control far more often. A firewall rule that blocks port 80, a changed DNS provider, or a CAA record that doesn't name your CA will now fail at renewal rather than once a year.
- **Pinned or embedded certificates.** Apps and devices that pin a specific certificate break every time it changes. Pin to the CA or a public key you control, or stop pinning.

## A plan for the next three months

1. **Inventory.** List every public certificate: the host, the issuer, the expiry date and how it's renewed today. Include appliances and SaaS custom domains. Certificate transparency logs show every certificate issued for your domains, including ones you'd forgotten.
2. **Check validation paths.** For each domain, confirm port 80 is open for HTTP validation, or that the ACME client can update DNS for DNS validation. Check any CAA records name the CA you use: the free [DNS Lookup](https://techieshelp.com/apps/dns-lookup) shows a domain's CAA records.
3. **Automate.** Use an ACME client where you can: Certbot on Linux, win-acme on Windows and IIS, the renewal built into Caddy, or your cloud's managed certificates. Our step-by-step guide covers [Certbot, win-acme and Azure Key Vault](https://techieshelp.com/guides/automate-certificate-renewal).
4. **Test renewals.** Don't wait months to find out. Run a dry run or forced renewal on each system now.
5. **Monitor independently.** Check the live expiry date of each site from outside, on a schedule, and alert well before it's due. Automation fails silently.
6. **Escalate what's left.** Anything that still can't be automated gets an owner, a vendor ticket and a deadline before March 2027.

## What doesn't change

Private certificates are out of scope. The CA/Browser Forum rules cover publicly trusted certificates, so certificates from your own internal CA (Active Directory Certificate Services, for example) follow whatever validity your own policy sets. Many organisations still use the change as a push to automate internally too.

## Sources

- CA/Browser Forum, [Ballot SC081v3: Introduce Schedule of Reducing Validity and Data Reuse Periods](https://cabforum.org/2025/04/11/ballot-sc081v3-introduce-schedule-of-reducing-validity-and-data-reuse-periods/)
- Let's Encrypt, [Decreasing Certificate Lifetimes to 45 Days](https://letsencrypt.org/2025/12/02/from-90-to-45.html) and [Upcoming Features](https://letsencrypt.org/upcoming-features/)
- Let's Encrypt, [Expiration Notification Service Has Ended](https://letsencrypt.org/2025/06/26/expiration-notification-service-has-ended.html)
