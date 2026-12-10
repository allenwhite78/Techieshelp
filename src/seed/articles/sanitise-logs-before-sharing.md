---
title: "Before You Send That Log to Vendor Support: How to Sanitise Logs and Configs Safely"
slug: sanitise-logs-before-sharing
excerpt: "Logs and configs are full of internal IPs, hostnames, usernames and sometimes secrets. Here's what to remove before sharing them with vendor support, an AI assistant or a forum, and how to do it without making the log useless."
inShort: "Before sharing logs with vendor support, an AI assistant or a forum, replace internal IPs, hostnames, usernames and secrets with consistent tokens such as [HOST-1], so the log still makes sense. Pattern matching can’t know every internal name, so add your own terms and always review the output."
category: security
tags: [troubleshooting, compliance]
seoTitle: "How to Sanitise Logs Before Sharing Them | Techies Help"
metaDescription: "What to strip from logs and configs before sending them to vendor support or AI tools, and how consistent tokens keep a sanitised log useful."
relatedApp: log-sanitizer
keyTakeaways:
  - "A typical log reveals your network layout, naming scheme, usernames and sometimes live credentials."
  - "Replace values with consistent tokens such as [HOST-1], so the log still makes sense to the person reading it."
  - "Pattern matching can't know every internal name. Add your own terms and always review the output."
faqs:
  - question: "Is my log uploaded anywhere?"
    answer: "Not with the Techies Help Log & Config Sanitizer. It runs entirely in your browser. The text is never sent to a server, stored or included in analytics."
  - question: "What are consistent tokens?"
    answer: "Each unique value is replaced with a numbered token, and the same value always gets the same token. If sql01.contoso.com appears 40 times it becomes [HOST-1] every time, so the log still tells a coherent story."
  - question: "Will a sanitiser catch everything sensitive?"
    answer: "It catches common patterns reliably, but it can't know every internal name. Add short hostnames, customer names and project codes as custom terms, and always review the output."
---

# Before You Send That Log to Vendor Support: Sanitise It

It's late, the system is down, and the vendor's support engineer asks for the logs. You zip up the folder and attach it to the ticket. Problem solved, or at least passed on.

Except that zip file now contains your internal IP ranges, server naming scheme, domain name, a few hundred usernames and email addresses, and quite possibly a connection string with a password in it. It's sitting in a third party's ticketing system, readable by people you'll never meet, kept for as long as they like.

The same applies when you paste a config into a forum, a public GitHub issue or an AI assistant. Logs are a gift to anyone mapping your environment.

> **Clean a log in seconds:** The free [Log & Config Sanitizer](https://techieshelp.com/apps/log-sanitizer) strips IPs, hostnames, emails, keys and tokens, replaces them with consistent placeholders, and runs entirely in your browser.

## What's hiding in a typical log

Look at any real-world log and you'll usually find:

- **IPv4 and IPv6 addresses**, which reveal your addressing plan and network segments.
- **Hostnames and FQDNs**, which show your naming convention, domain name and server roles (`sql-prod-01`, `dc02`, `backup-vault`).
- **Usernames**, including `DOMAIN\user` formats and UPNs, which are useful for password spraying and phishing.
- **Email addresses** of staff and customers, which are personal data under GDPR.
- **MAC addresses** and **GUIDs**, such as tenant IDs, subscription IDs and object IDs.
- **Secrets**: passwords in connection strings, API keys, JWTs, AWS access keys, Azure SAS signatures and, occasionally, private keys.

Individually, most of these seem harmless. Together they're a reconnaissance report.

## Why "just delete it" doesn't work

The obvious approach is find-and-replace with `xxx`. The problem is that the support engineer then can't follow the log. If every server becomes `xxx`, they can't tell whether the error happened on the web server or the database, or whether two errors came from the same machine.

The answer is **consistent tokenisation**. Each unique value gets its own numbered placeholder, and the same value always gets the same placeholder:

```text
Before:
2026-12-05 09:14:02 sql01.corp.contoso.com 10.20.4.15 Login failed for CONTOSO\jsmith
2026-12-05 09:14:07 sql01.corp.contoso.com 10.20.4.15 Login failed for CONTOSO\jsmith
2026-12-05 09:15:11 app03.corp.contoso.com 10.20.8.22 Connection reset by 10.20.4.15

After:
2026-12-05 09:14:02 [HOST-1] [IP-1] Login failed for [USER-1]
2026-12-05 09:14:07 [HOST-1] [IP-1] Login failed for [USER-1]
2026-12-05 09:15:11 [HOST-2] [IP-2] Connection reset by [IP-1]
```

The story is intact: the same user failed twice on the same server, then a second server lost its connection to the first. Nothing sensitive remains. Keep the token map to yourself, and you can translate the vendor's reply back to real names.

## Keep what helps

Not everything should be removed. Public service domains such as `microsoft.com`, `windows.net` or `amazonaws.com` help the reader understand what was being contacted. A good sanitiser keeps those readable while still replacing tenant-specific parts, such as the storage account name in front of `blob.core.windows.net`.

## The limits of pattern matching

Automated sanitising catches anything with a recognisable shape: IPs, emails, GUIDs, keys and FQDNs. It can't know that `ATLAS` is your secret project codename, or that `bobs-pc` is a short hostname, or that `Acme Ltd` is a customer.

So:

1. **Add your own terms**: company name, short hostnames, customer names and project codes.
2. **Review the output** before you send it. Skim for anything that slipped through.
3. **Send only what's needed.** Ten relevant minutes of log are more useful, and less risky, than ten days.

## Never paste secrets anywhere

If a log contains a live password, key or token, sanitising it before sharing is the minimum. The better response is to **rotate the secret** as well, because it's already in a log file that's probably been copied, backed up and indexed. Then fix whatever is logging secrets in the first place.

## How the Log & Config Sanitizer helps

The [Log & Config Sanitizer](https://techieshelp.com/apps/log-sanitizer) is built for exactly this job:

- **Finds the sensitive stuff:** IPv4 and IPv6, MAC addresses, emails, FQDNs, `DOMAIN\user` names, GUIDs, passwords, API keys, JWTs, AWS keys, SAS signatures and private keys.
- **Consistent tokens**, so the same value always becomes the same placeholder and the log still makes sense.
- **Your own terms**, and a list of public domains to keep readable.
- **Never leaves your device.** It runs entirely in your browser. Nothing is uploaded, stored or tracked. Files up to 5 MB work.

## Make it a habit

Sanitising a log takes seconds. Explaining to your security team, or a regulator, why your network map and staff list are in a vendor's ticket system takes considerably longer.

**[Open the Log & Config Sanitizer →](https://techieshelp.com/apps/log-sanitizer)**

Investigating the log rather than sharing it? The [Regex Tester & IT Pattern Library](https://techieshelp.com/apps/regex-tester) helps you search it, and the [Timestamp & Time-zone Converter](https://techieshelp.com/apps/timestamp-converter) lines up times from different systems.
