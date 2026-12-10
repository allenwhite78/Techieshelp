---
title: "TLS Configuration Best Practice: Protocols, Ciphers and HSTS"
slug: tls-configuration-best-practice
excerpt: "Most servers need TLS 1.2 and 1.3 with forward-secret AEAD ciphers, HSTS and nothing older. Here's what Mozilla's modern, intermediate and old profiles mean, and how to test what you've deployed."
inShort: "Use Mozilla’s intermediate profile, TLS 1.2 and 1.3, for most public services, and TLS 1.3 only where every client supports it. Disable TLS 1.0, 1.1 and all SSL versions, prefer ECDHE with AES-GCM or ChaCha20-Poly1305, and add HSTS once HTTPS works everywhere, testing after every change."
category: security
tags: [tls, web]
seoTitle: "TLS Configuration Best Practice | Techies Help"
metaDescription: "TLS configuration best practice: TLS 1.2 and 1.3, Mozilla's modern and intermediate profiles, cipher suites, HSTS, OCSP stapling, and testing with openssl."
relatedApp: tls-config-generator
keyTakeaways:
  - "Use Mozilla's intermediate profile (TLS 1.2 and 1.3) for most public services; modern (TLS 1.3 only) where every client supports it."
  - "Disable TLS 1.0, TLS 1.1 and all SSL versions, and prefer ECDHE key exchange with AES-GCM or ChaCha20-Poly1305."
  - "Add HSTS once HTTPS works everywhere, and test after every change."
faqs:
  - question: "Is TLS 1.2 still secure?"
    answer: "Yes, with forward-secret AEAD cipher suites. Its weaknesses come from older options (CBC ciphers, RSA key exchange) that a good configuration leaves out."
  - question: "Do I still need OCSP stapling?"
    answer: "Only where your certificate authority still runs OCSP. Some public CAs, including Let's Encrypt, have stopped offering OCSP in favour of certificate revocation lists, so stapling does nothing for their certificates."
  - question: "What about Windows servers?"
    answer: "IIS uses Windows' Schannel settings in the registry, which are system-wide. Changing them affects every TLS client and server on that machine and usually needs a reboot."
---

# TLS Configuration Best Practice: Protocols, Ciphers and HSTS

Every HTTPS server negotiates a protocol version and cipher suite with each client. A good configuration allows strong options only, without locking out the clients you need to support.

> **Generate a config:** The free [TLS Configuration Generator](https://techieshelp.com/apps/tls-config-generator) produces settings for Nginx, Apache, HAProxy, Caddy, Traefik and IIS at Mozilla's modern, intermediate or old levels, with HSTS and test commands.

## Pick a profile

Mozilla's Server Side TLS guidelines define three levels:

- **Modern:** TLS 1.3 only. Strongest and simplest, but excludes some older clients and embedded devices.
- **Intermediate:** TLS 1.2 and 1.3 with forward-secret AEAD ciphers. **The right default for most public services.**
- **Old:** adds TLS 1.0 and 1.1 and weaker ciphers, only for systems that must serve very old clients. Treat it as a temporary exception.

## Protocols

- **Disable** SSL 2.0, SSL 3.0, TLS 1.0 and TLS 1.1. Major browsers removed TLS 1.0 and 1.1 support years ago, and PCI DSS requires them off.
- **Enable** TLS 1.2 and TLS 1.3.

## Ciphers

TLS 1.3 has a short, fixed list of strong suites. For TLS 1.2, allow only:

- **ECDHE key exchange** (forward secrecy: a stolen server key can't decrypt past traffic)
- **AEAD ciphers:** AES-128-GCM, AES-256-GCM, ChaCha20-Poly1305

Leave out RSA key exchange, CBC-mode ciphers, 3DES, RC4 and anything with NULL or EXPORT.

## HSTS

HTTP Strict Transport Security tells browsers to use HTTPS only for your domain:

```text
Strict-Transport-Security: max-age=31536000; includeSubDomains
```

Start with a short `max-age`, check every subdomain works over HTTPS, then increase it. Only add `preload` and submit to the browser preload list when you're certain, because removal is slow.

## Certificates

- Use ECDSA or RSA 2048-bit or larger keys.
- Serve the **full chain** (leaf plus intermediates), not just the leaf.
- Automate renewal. Public certificate lifetimes are getting shorter, so manual renewal won't keep up.

## Test what you deployed

```bash
openssl s_client -connect example.com:443 -tls1_1   # should fail
openssl s_client -connect example.com:443 -tls1_3   # should succeed
nmap --script ssl-enum-ciphers -p 443 example.com
curl -sI https://example.com | grep -i strict-transport
```

For public sites, an online scanner such as SSL Labs gives a full report.

**[Open the TLS Configuration Generator →](https://techieshelp.com/apps/tls-config-generator)**

Need a certificate request or to inspect a certificate? Use the [SSL/TLS Certificate & CSR Toolkit](https://techieshelp.com/apps/ssl-certificate-csr-toolkit). Adding other security headers? Try the [Security Header & CSP Builder](https://techieshelp.com/apps/security-header-builder).
