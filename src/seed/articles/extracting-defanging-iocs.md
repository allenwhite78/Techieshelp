---
title: "Extracting and Defanging IOCs: Turning a Phishing Email or Threat Report Into Actionable Indicators"
slug: extracting-defanging-iocs
excerpt: "Indicators of compromise hide in emails, alerts, logs and threat reports. Here's how to pull out the URLs, domains, IPs and hashes reliably, why you should defang them before sharing, and how to avoid blocking the wrong things."
inShort: "Indicators of compromise are the URLs, domains, IPs, email addresses and file hashes that identify an attack. Defang them (hxxps, [.]) before pasting into tickets, chat or email so nobody clicks them, and check an indicator is really malicious before you block it."
category: security
tags: [incident-response, email-security]
seoTitle: "Extracting and Defanging IOCs Safely | Techies Help"
metaDescription: "How to pull URLs, domains, IPs and hashes out of phishing emails and threat reports, defang them for safe sharing, and avoid blocking the wrong things."
relatedApp: ioc-extractor
keyTakeaways:
  - "IOCs are the URLs, domains, IPs, email addresses and file hashes that identify an attack."
  - "Always defang indicators (hxxps, [.]) before pasting them into tickets, chat or email, so nobody clicks them by accident."
  - "Extracting an indicator isn't the same as confirming it's malicious. Check before you block."
faqs:
  - question: "What does defanging mean?"
    answer: "Changing an indicator so it can't be clicked or resolved by accident, for example https://evil.com becomes hxxps[://]evil[.]com. It's the convention for sharing malicious URLs and domains."
  - question: "Is an IOC extractor a threat intelligence lookup?"
    answer: "No. It finds anything shaped like an indicator in the text. Check results against your threat intelligence or tools such as VirusTotal before acting on them."
  - question: "Why are file names not treated as domains?"
    answer: "Names ending in common file extensions such as .exe, .txt or .xlsm look like domains but usually aren't, so a good extractor skips them to reduce noise."
---

# Extracting and Defanging IOCs: From Phishing Email to Block List

A phishing campaign lands. A threat intelligence report arrives about a group targeting your sector. An EDR alert fires with a block of text about a suspicious process. Somewhere in each one are the **indicators of compromise (IOCs)** you need: the URLs, domains, IP addresses and file hashes that let you search for the attack and block it.

Getting them out by hand is slow and error-prone. Copying them around carelessly is worse: someone clicks a live phishing link in a ticket, or a chat app helpfully previews a malware URL and fetches it from your network.

> **Extract indicators safely:** The free [IOC Extractor & URL Defanger](https://techieshelp.com/apps/ioc-extractor) pulls URLs, domains, IPs, emails, hashes, CVE IDs and ATT&CK technique IDs from any text, defangs them for safe sharing and runs entirely in your browser.

## What counts as an IOC

The common types, roughly in order of how quickly attackers change them:

- **File hashes** (MD5, SHA-1, SHA-256, SHA-512). Precise, but trivially changed by recompiling.
- **IP addresses** (IPv4 and IPv6). Attackers rotate these constantly, and many are shared hosting or cloud addresses.
- **Domains and URLs.** Often registered for one campaign. Look-alike domains and newly registered domains are strong signals.
- **Email addresses**: senders, reply-to addresses and phishing kit drop boxes.
- **CVE IDs**: the vulnerabilities being exploited, which tell you what to patch.
- **MITRE ATT&CK technique IDs** (such as T1566 for phishing): the attacker's behaviour, which lasts much longer than any IP.

That ordering is David Bianco's "Pyramid of Pain": blocking hashes and IPs is easy but barely slows attackers down, while detecting their techniques is harder but far more durable. Collect all of them, but don't stop at the bottom of the pyramid.

## Defang before you share

**Defanging** changes an indicator so it can't be clicked, resolved or previewed by accident:

```text
https://login-micros0ft.com/auth?u=abc   →   hxxps[://]login-micros0ft[.]com/auth?u=abc
185.220.101.4                            →   185.220.101[.]4
billing@evil-invoices.com                →   billing[@]evil-invoices[.]com
```

Defang every indicator you paste into:

- tickets and incident records,
- Teams, Slack or email,
- reports and documentation.

Chat apps and email clients turn URLs into links and fetch previews automatically. A live phishing URL in a Teams message can generate a request to the attacker's server from inside your network, and one tired colleague can click it.

Refang only at the point you need the real value, such as when adding it to a block list or a search.

## Cutting the noise

Naive extraction finds far too much:

- **File names that look like domains.** `invoice.xlsm`, `setup.exe` and `report.txt` all match a domain pattern.
- **Times that look like IPv6.** `12:30:45` can match a loose IPv6 pattern.
- **Your own infrastructure.** Your domains, mail servers and private IP ranges appear in every header and log.
- **Legitimate services.** Microsoft, Google and CDN domains appear in almost every email.

A good extraction step skips file extensions, validates addresses properly and lets you ignore your own domains and private ranges, so the list you hand to the SOC is short and relevant.

## Extracted isn't the same as malicious

An extractor finds anything *shaped* like an indicator. It doesn't know whether `cdn.example.net` is the attacker's server or a legitimate image host in the email signature.

Before acting:

1. **Check reputation** in your threat intelligence platform, VirusTotal, your EDR or your email security tool.
2. **Search your logs**: who resolved, connected to or received this indicator, and when?
3. **Block with care.** Blocking a shared cloud IP or a popular CDN domain can take out legitimate services. Prefer blocking exact URLs and newly registered domains over broad IP ranges.
4. **Record your decision** and the source, so the indicator can be reviewed and removed later.

## How the IOC Extractor & URL Defanger helps

The [IOC Extractor & URL Defanger](https://techieshelp.com/apps/ioc-extractor) handles the tedious part:

- **Every common indicator:** URLs, domains, IPv4 and IPv6, email addresses, MD5, SHA-1, SHA-256 and SHA-512 hashes, CVE IDs and MITRE ATT&CK technique IDs.
- **Defang and refang:** reads already-defanged text (`hxxp`, `[.]`, `[at]`) and outputs safe, non-clickable indicators.
- **Less noise:** file names aren't mistaken for domains, times aren't mistaken for IPv6, and you can ignore your own domains and private IPs.
- **Grouped list, CSV or JSON output**, ready for a ticket, a spreadsheet or a script.
- **Private:** it runs entirely in your browser. Nothing you paste is sent, stored or put in the URL.

## Make it part of the triage routine

Every phishing report and threat advisory should end with a clean, defanged list of indicators in the incident record. Doing it consistently makes searching, blocking and reporting much faster.

**[Open the IOC Extractor & URL Defanger →](https://techieshelp.com/apps/ioc-extractor)**

Start with the [Phishing & Email Header Analyzer](https://techieshelp.com/apps/email-header-analyzer) to confirm whether an email is malicious, then follow the [Incident Response Triage Playbooks](https://techieshelp.com/apps/incident-response-playbooks). Use the [Regex Tester & IT Pattern Library](https://techieshelp.com/apps/regex-tester) to search your logs for what you've found.
