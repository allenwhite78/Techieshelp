---
title: "DNS Records Explained: A, CNAME, MX, TXT, SRV and CAA"
slug: dns-records-explained
excerpt: "Most DNS problems come from a handful of mistakes: a CNAME at the root, two SPF records, DMARC in the wrong place. Here's what each record type does and the rules that keep a zone healthy."
inShort: "A CNAME can’t sit at the zone apex or alongside any other record with the same name, a domain can have only one SPF record, and DMARC lives at _dmarc.yourdomain. Lower the TTL before a planned change, then check the result with dig or Resolve-DnsName."
category: networking
tags: [dns, email]
seoTitle: "DNS Records Explained: A, CNAME, MX, TXT | Techies Help"
metaDescription: "What each DNS record does (A, AAAA, CNAME, MX, TXT, SRV, CAA, NS, PTR), mistakes like CNAMEs at the apex and duplicate SPF, and checking changes."
relatedApp: dns-record-generator
keyTakeaways:
  - "A CNAME can't sit at the zone apex or alongside any other record with the same name."
  - "A domain can have only one SPF record; DMARC lives at _dmarc.yourdomain."
  - "Lower the TTL before a planned change, then check the result with dig or Resolve-DnsName."
faqs:
  - question: "How long does DNS take to update?"
    answer: "As long as the old record's TTL. Resolvers cache answers for that many seconds. Lower the TTL to 300 a day before a migration, then raise it again afterwards."
  - question: "What should I do for a domain that never sends email?"
    answer: "Publish SPF 'v=spf1 -all', a DMARC policy of p=reject, and a null MX (0 .) so nobody can convincingly spoof it."
  - question: "What is a CAA record?"
    answer: "It lists which certificate authorities may issue certificates for your domain. Others must refuse, which limits mis-issuance."
---

# DNS Records Explained: A, CNAME, MX, TXT, SRV and CAA

DNS is simple until a change breaks email or a website. Knowing what each record type does, and the few rules that catch people out, prevents most of those incidents.

> **Build records correctly:** The free [DNS Record & Zone File Generator](https://techieshelp.com/apps/dns-record-generator) creates records with Microsoft 365 and Google presets, catches common mistakes and exports a BIND zone file, Azure CLI or Windows DNS PowerShell.

## The record types

| Type | Does | Example |
|---|---|---|
| A | Name to IPv4 address | `www → 203.0.113.10` |
| AAAA | Name to IPv6 address | `www → 2001:db8::10` |
| CNAME | Name is an alias for another name | `shop → shops.example.net.` |
| MX | Where to deliver email, with priority | `10 mail.example.com.` |
| TXT | Free text: SPF, DMARC, DKIM, verification | `v=spf1 include:... -all` |
| SRV | Service location with port | `_sip._tls 100 1 443 sip.example.com.` |
| CAA | Which CAs may issue certificates | `0 issue "letsencrypt.org"` |
| NS | Name servers for the zone or a subdomain | `ns1.example.net.` |
| PTR | Reverse lookup: IP to name | `10.113.0.203.in-addr.arpa → www` |

## The rules that catch people out

**No CNAME at the apex.** `example.com` itself can't be a CNAME, because the apex must also hold NS and SOA records, and a CNAME can't coexist with anything. Use an A record, or your DNS provider's alias/flattening feature (Azure DNS alias records, Route 53 alias, Cloudflare CNAME flattening).

**No CNAME next to other records.** If `mail.example.com` is a CNAME, it can't also have a TXT or MX record.

**MX must point to a name, not an IP.** And that name must have an A or AAAA record, not a CNAME.

**One SPF record only.** Two `v=spf1` TXT records make SPF fail with a permanent error. Merge them into one, and stay under the limit of ten DNS lookups.

**DMARC goes at `_dmarc`.** The record is a TXT record at `_dmarc.example.com`, not at the apex.

**Don't type the domain twice.** In many DNS portals, entering `www.example.com` in the name field creates `www.example.com.example.com`. Enter just `www`, or a fully qualified name ending in a dot if the portal expects it.

## Microsoft 365 and Google Workspace

Both need MX, SPF, DKIM (CNAMEs for Microsoft 365, a TXT record for Google), DMARC and a verification TXT record. Microsoft 365 also uses CNAMEs for Autodiscover and, for Intune, `enterpriseenrollment` and `enterpriseregistration`. Always copy exact values from the admin centre for your tenant; they're specific to you.

## Changing records safely

1. Note the current TTL and lower it (for example to 300 seconds) at least one old-TTL period before the change.
2. Make the change.
3. Check it directly against the authoritative name server and a public resolver:

```bash
dig +short MX example.com @ns1.your-dns-host.net
dig +short TXT _dmarc.example.com @1.1.1.1
```

```powershell
Resolve-DnsName example.com -Type MX -Server 1.1.1.1
```

4. Raise the TTL again once you're happy.

**[Open the DNS Record & Zone File Generator →](https://techieshelp.com/apps/dns-record-generator)**

Fixing email deliverability? Use the [SPF, DKIM & DMARC Record Generator](https://techieshelp.com/apps/email-auth-record-generator) and the [Email Delivery Troubleshooter](https://techieshelp.com/apps/mail-flow-troubleshooter).
