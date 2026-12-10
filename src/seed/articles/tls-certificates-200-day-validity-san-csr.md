---
title: "TLS Certificates in the 200-Day Era: SANs, CSRs and Avoiding the Expiry Outage"
slug: tls-certificates-200-day-validity-san-csr
excerpt: "Public TLS certificates now last a maximum of 200 days, dropping to 100 in 2027 and 47 in 2029. Here's what that means for you, why SANs matter more than the Common Name, and how to build a CSR that's right first time."
inShort: "Since 15 March 2026, publicly trusted TLS certificates can be valid for at most 200 days, falling to 100 days in March 2027 and 47 days in March 2029, so automate renewal now. Put every hostname in the Subject Alternative Name list, because browsers ignore the Common Name, and generate the private key on your own server."
category: security
tags: [certificates, exchange]
seoTitle: "TLS Certificates: 200-Day Limit, SANs, CSRs | Techies Help"
metaDescription: "Public TLS certificates now last 200 days, dropping to 100 in 2027. What that means, why SANs matter more than the CN, and how to build a correct CSR."
relatedApp: ssl-certificate-csr-toolkit
keyTakeaways:
  - "Since 15 March 2026, publicly trusted TLS certificates can be valid for at most 200 days, falling to 100 days in March 2027 and 47 days in March 2029."
  - "Browsers ignore the Common Name. Every hostname must be in the Subject Alternative Name list."
  - "Generate the private key on your own server and send only the CSR to the CA. Never paste a private key into a website."
faqs:
  - question: "How long can a public TLS certificate be valid?"
    answer: "Certificates issued from 15 March 2026 can be valid for at most 200 days. The CA/Browser Forum's schedule reduces this to 100 days from March 2027 and 47 days from March 2029."
  - question: "Why does the certificate need Subject Alternative Names?"
    answer: "Browsers ignore the Common Name and only check the SAN list. A certificate without the hostname in its SANs shows a name-mismatch error, even if the CN is right."
  - question: "RSA or ECDSA?"
    answer: "RSA 2048 works with everything. ECDSA P-256 gives equivalent security with smaller keys and faster handshakes, and is supported by all modern clients."
---

# TLS Certificates in the 200-Day Era: SANs, CSRs and Avoiding Outages

For years, certificate renewal was an annual chore. Someone got a reminder email, generated a CSR, bought a new certificate and installed it, usually a few days after the old one expired and an outage reminded everyone.

That routine has gone. Under the CA/Browser Forum's ballot SC-081, **public TLS certificates issued since 15 March 2026 can be valid for no more than 200 days**. The limit drops to **100 days in March 2027** and **47 days in March 2029**. Manual renewal was always fragile. Soon it simply won't keep up.

> **Check a certificate or build a CSR:** The free [SSL/TLS Certificate & CSR Toolkit](https://techieshelp.com/apps/ssl-certificate-csr-toolkit) decodes certificates and CSRs, flags problems and builds the OpenSSL or Windows `certreq` command with every SAN in place. It runs in your browser.

## What the shorter lifetimes mean

Halving the lifetime doubles the number of renewals. Moving to 47 days means roughly eight renewals a year for every certificate. If your process involves a person, a spreadsheet and a calendar reminder, you'll have outages.

The practical response:

1. **Inventory every public certificate.** Load balancers, web servers, Exchange, ADFS, VPN gateways, appliances, CDNs and SaaS custom domains. The forgotten ones cause the outages.
2. **Automate renewal with ACME** wherever possible. Let's Encrypt, most commercial CAs, cloud load balancers and tools such as certbot, win-acme, cert-manager and Caddy all support it.
3. **Use managed certificates** from your cloud provider or CDN where you can. They renew themselves.
4. **Monitor expiry** independently of the renewal process, so a failed renewal is noticed weeks before it matters.
5. **Push vendors** whose appliances can't be automated. "Upload a PFX through a web page" won't work at 47 days.

Private CAs, such as your internal AD Certificate Services, aren't bound by these limits, but the same automation discipline applies.

## SANs: the most common certificate mistake

Every modern browser **ignores the Common Name (CN)** and checks only the **Subject Alternative Name (SAN)** list. If a hostname isn't in the SANs, users get a name-mismatch error, even if the CN is spelled perfectly.

So the SAN list must include **every name the service answers to**:

- The main hostname: `mail.contoso.com`
- Any aliases: `autodiscover.contoso.com`, `owa.contoso.com`
- The bare domain if it's used: `contoso.com` as well as `www.contoso.com`
- Wildcards if you use them: `*.contoso.com` covers one level only, so it matches `app.contoso.com` but not `dev.app.contoso.com`, and it doesn't cover `contoso.com` itself.

Exchange, ADFS and multi-site web servers are where missing SANs usually bite.

## Building a CSR that's right first time

A Certificate Signing Request (CSR) contains your public key and the names you want on the certificate. The private key is generated alongside it and **never leaves your server**.

With OpenSSL, a config file is the reliable way to include SANs:

```ini
[req]
prompt = no
distinguished_name = dn
req_extensions = ext
[dn]
CN = mail.contoso.com
O = Contoso Ltd
C = GB
[ext]
subjectAltName = DNS:mail.contoso.com, DNS:autodiscover.contoso.com
```

```bash
openssl req -new -newkey rsa:2048 -nodes -keyout mail.key -out mail.csr -config mail.cnf
```

On Windows, use a `certreq` INF file with the SANs in the extensions section. Before you submit, **decode the CSR** to check the names and key size are what you expect. Fixing it after the CA has issued means paying for, or waiting for, a reissue.

## RSA or ECDSA?

- **RSA 2048** works with everything, including very old clients and appliances.
- **ECDSA P-256** gives equivalent security with much smaller keys and faster TLS handshakes, and every modern browser and OS supports it.

For public websites, ECDSA is a good default. Keep RSA for compatibility where you need it.

## Problems worth catching early

When you decode an existing certificate, look for:

- **Expired or expiring soon.** The obvious one.
- **Missing SANs** for names the service uses.
- **Weak keys** (RSA below 2048 bits) or **SHA-1 signatures**, which browsers reject.
- **Self-signed certificates** where a trusted one is needed.
- **An incomplete chain.** The server must send the intermediate certificates, or some clients will fail even though browsers seem fine.

## How the SSL/TLS Certificate & CSR Toolkit helps

The [SSL/TLS Certificate & CSR Toolkit](https://techieshelp.com/apps/ssl-certificate-csr-toolkit) covers both directions:

- **Decode certificates and CSRs:** subject, issuer, validity, key size, signature, SANs, key usage and SHA-256 fingerprint. Paste a whole chain and each certificate is decoded separately.
- **Spot problems:** expired or expiring, missing SANs, weak keys, SHA-1, self-signed and over-long lifetimes, in red and amber.
- **Build a CSR:** an OpenSSL config and command, or a Windows `certreq` INF, with every SAN in place.
- **Private by design.** Everything is decoded in your browser. Private keys are detected and refused.

## Automate before the next deadline

March 2027 brings the 100-day limit. That's the moment manual renewal stops being merely annoying and starts causing regular outages. Use the time to find every certificate and automate what you can.

**[Open the SSL/TLS Certificate & CSR Toolkit →](https://techieshelp.com/apps/ssl-certificate-csr-toolkit)**

Finished with the certificate? Harden the rest of your HTTPS setup with the [Security Header & CSP Builder](https://techieshelp.com/apps/security-header-builder), and check which ports your services need with the [Port & Protocol Lookup](https://techieshelp.com/apps/port-lookup).
