---
title: "Security Headers Explained: CSP, HSTS and Permissions-Policy Without Breaking Your Site"
slug: security-headers-csp-hsts-guide
excerpt: "A handful of HTTP response headers block whole classes of attack, from clickjacking to cross-site scripting. Here's what each one does, which values to use, and how to roll out a Content-Security-Policy without breaking anything."
inShort: "Six or seven HTTP security headers, including Content-Security-Policy, HSTS, Referrer-Policy and Permissions-Policy, give most sites a big improvement for an hour’s work. Start CSP in report-only mode because it’s the easiest to get wrong, and make sure every subdomain supports HTTPS before HSTS preload, which is hard to undo."
category: security
tags: [certificates]
seoTitle: "Security Headers: CSP, HSTS & More Explained | Techies Help"
metaDescription: "What each HTTP security header does, the values to use, and how to roll out Content-Security-Policy in report-only mode without breaking your site."
relatedApp: security-header-builder
keyTakeaways:
  - "Six or seven headers give most sites a big security improvement for an hour's work."
  - "Content-Security-Policy is the most powerful and the easiest to get wrong. Start in report-only mode."
  - "HSTS preload is hard to undo. Make sure every subdomain supports HTTPS first."
faqs:
  - question: "Why start CSP in report-only mode?"
    answer: "A strict policy often blocks something you forgot, such as an analytics script or font. Report-only shows the violations without breaking the site, so you can fix the policy first."
  - question: "Do I still need X-Frame-Options if I set frame-ancestors?"
    answer: "Modern browsers use CSP frame-ancestors and ignore X-Frame-Options when both are present. Keeping X-Frame-Options covers older browsers and some scanners."
  - question: "What does HSTS preload do?"
    answer: "It adds your domain to a list built into browsers so they never connect over plain HTTP. It requires includeSubDomains and a max-age of at least a year, and removal takes months."
---

# Security Headers Explained: CSP, HSTS and Permissions-Policy

Run almost any website through a security scanner and the first findings are the same: missing security headers. They look like a box-ticking exercise, but they aren't. A few lines of server configuration tell the browser to block whole classes of attack, including clickjacking, protocol downgrades, MIME sniffing and much cross-site scripting.

The catch is that one of them, Content-Security-Policy, can also break your site in creative ways if you get it wrong. This guide explains each header and how to roll them out safely.

> **Generate them in minutes:** The free [Security Header & CSP Builder](https://techieshelp.com/apps/security-header-builder) builds the headers and gives you ready-to-paste config for Nginx, Apache, Caddy, IIS, Cloudflare Pages, Netlify and Next.js.

## The headers that matter

### Strict-Transport-Security (HSTS)

```http
Strict-Transport-Security: max-age=31536000; includeSubDomains
```

Tells the browser to **only ever use HTTPS** for your site, for the next year. It stops SSL-stripping attacks, where an attacker on the network downgrades a user's first visit to plain HTTP. Only send it over HTTPS, and only once HTTPS works everywhere.

**Preload** goes further: your domain is built into browsers' HSTS lists, so even the very first visit is protected. It requires `includeSubDomains` and a max-age of at least a year, and removal takes months. Check that *every* subdomain, including the forgotten intranet one, supports HTTPS before you submit.

### Content-Security-Policy (CSP)

The most powerful header. It tells the browser exactly where scripts, styles, images, fonts and connections may come from. Anything else is blocked, which defeats most injected-script attacks.

```http
Content-Security-Policy: default-src 'self'; script-src 'self' https://www.googletagmanager.com;
  img-src 'self' data:; frame-ancestors 'none'; base-uri 'self'; form-action 'self'
```

More on rolling this out below.

### X-Content-Type-Options

```http
X-Content-Type-Options: nosniff
```

Stops browsers guessing a file's type, so an uploaded "image" can't be run as a script. There's no reason not to set it.

### Referrer-Policy

```http
Referrer-Policy: strict-origin-when-cross-origin
```

Controls how much of your URL is sent to other sites when users follow links. This value sends only your domain to other sites, so query strings with tokens or IDs don't leak.

### Permissions-Policy

```http
Permissions-Policy: camera=(), microphone=(), geolocation=()
```

Turns off browser features your site doesn't use, so a compromised script or embedded frame can't ask for the camera, microphone or location.

### X-Frame-Options and frame-ancestors

Both stop your pages being embedded in someone else's site, which prevents **clickjacking**. Modern browsers use CSP's `frame-ancestors` and ignore `X-Frame-Options` when both are set. Sending both covers older browsers and keeps scanners happy.

### Cross-origin isolation headers

`Cross-Origin-Opener-Policy`, `Cross-Origin-Embedder-Policy` and `Cross-Origin-Resource-Policy` isolate your pages from other origins. They're needed for some advanced browser features and add protection against side-channel attacks, but COEP in particular can break third-party embeds, so test carefully.

## Rolling out CSP without breaking things

Strict CSPs break sites because nobody has a complete list of what their site loads. The analytics tag loads another script, which loads fonts from a third domain, and the chat widget calls an API on a fourth.

The safe process:

1. **List your origins.** Open the browser's developer tools, go to the Network tab, and browse the main pages. Note every external domain for scripts, styles, fonts, images and API calls.
2. **Deploy in report-only mode** with `Content-Security-Policy-Report-Only`. The browser reports violations to the console, or to an endpoint you set, but blocks nothing.
3. **Fix the policy** until the reports are clean, across all your important pages.
4. **Enforce it** by switching to `Content-Security-Policy`.
5. **Keep watching.** New marketing tags will appear. Make CSP part of the change process.

### The unsafe-inline problem

Many sites need `'unsafe-inline'` for scripts because of inline `<script>` blocks or `onclick` handlers. It works, but it removes most of CSP's protection against cross-site scripting. Better options are **nonces** (a random value per page load) or **hashes** of specific inline scripts. Inline *styles* are a much smaller risk, and allowing them is a reasonable compromise for many sites.

## Where to set the headers

Set them as close to the edge as possible: in your web server config, your reverse proxy, your CDN, or the framework's config. One place, applied to every response, is better than adding headers page by page.

## How the Security Header & CSP Builder helps

The [Security Header & CSP Builder](https://techieshelp.com/apps/security-header-builder) makes this quick:

- **All the important headers:** HSTS, CSP, X-Content-Type-Options, Referrer-Policy, Permissions-Policy, X-Frame-Options and cross-origin policies.
- **CSP made practical:** add origins per resource type, toggle inline styles, and start in report-only mode.
- **Config for your server:** ready-to-paste Nginx, Apache, Caddy, IIS, Cloudflare Pages / Netlify and Next.js configuration.
- **Warnings that matter:** the risks of `unsafe-inline`, HSTS preload and cross-origin isolation, explained before you deploy.

## An hour well spent

Security headers are one of the few security improvements that are cheap, quick and visible to every scanner and auditor. Start with the easy ones today, put CSP in report-only mode, and enforce it once the reports are quiet.

**[Open the Security Header & CSP Builder →](https://techieshelp.com/apps/security-header-builder)**

Check your certificates while you're there with the [SSL/TLS Certificate & CSR Toolkit](https://techieshelp.com/apps/ssl-certificate-csr-toolkit), and decode any odd responses with the [HTTP Status Code & Header Reference](https://techieshelp.com/apps/http-reference).
