---
title: "How to Read a JWT: Decoding Tokens and Understanding Entra ID Claims"
slug: decode-jwt-entra-id-claims
excerpt: "When an API returns 401 or 403, the answer is usually inside the access token. Here's how JWTs are structured, what the important claims mean (aud, scp, roles, tid, amr), and how to debug token problems without leaking the token."
inShort: "A JWT is three Base64url parts: a header, a payload anyone can read and a signature that stops it being changed. Most 401 and 403 errors come from the wrong audience, missing scopes or roles, or an expired token, so check aud, scp, roles and exp, and decode live tokens locally rather than in online tools."
category: dev-utilities
tags: [identity, encoding]
seoTitle: "How to Read a JWT and Entra ID Claims | Techies Help"
metaDescription: "Decode JWTs and understand the aud, scp, roles, tid and amr claims in Entra ID tokens, debug 401 and 403 errors, and handle access tokens safely."
relatedApp: jwt-decoder
keyTakeaways:
  - "A JWT is three Base64url parts: header, payload and signature. Anyone can read the payload; the signature stops it being changed."
  - "Most 401 and 403 errors come down to the wrong audience, missing scopes or roles, or an expired token."
  - "Never paste live tokens into tools that send them to a server. Decode them locally."
faqs:
  - question: "Is it safe to paste a JWT into a decoder?"
    answer: "Only into one that decodes locally. Treat live tokens like passwords: anyone who has one can use it until it expires."
  - question: "Does decoding verify the signature?"
    answer: "No. Decoding lets you read the token. Verifying needs the issuer's public key (from its JWKS endpoint) or the shared secret, and should happen in your API."
  - question: "What is the difference between scp and roles?"
    answer: "In Microsoft Entra ID, scp lists delegated permissions an app has on behalf of a signed-in user, while roles lists app roles or application permissions granted directly to the user or app."
---

# How to Read a JWT: Decoding Tokens and Entra ID Claims

The API returns `401 Unauthorized`. Or `403 Forbidden`. The app team says the token is fine. The API team says it isn't. Everyone is looking at code.

The quickest way to settle it is to **look inside the token**. JSON Web Tokens (JWTs) aren't encrypted. They carry their claims in readable form, and the answer to most authentication problems is written right there: who the token is for, what it allows, who it was issued to and when it expires.

> **Decode a token safely:** The free [JWT Decoder](https://techieshelp.com/apps/jwt-decoder) decodes the header and payload in your browser, explains standard and Entra ID claims, shows a live expiry countdown and flags risky settings. The token never leaves the page.

## The structure

A JWT is three Base64url-encoded parts separated by dots:

```text
eyJhbGciOiJSUzI1NiIs...  .  eyJhdWQiOiJhcGk6Ly9vcmRlcnMi...  .  SflKxwRJSMeKKF2QT4fwpM...
       header                         payload                          signature
```

- **Header:** the signing algorithm (`alg`, such as RS256) and key ID (`kid`).
- **Payload:** the claims, the actual information.
- **Signature:** created with the issuer's private key over the header and payload.

The key point: **JWTs are signed, not encrypted**. Anyone with the token can read the payload. The signature only proves it hasn't been changed and came from the issuer. So never put secrets in a JWT, and treat every token as readable by whoever holds it.

## The standard claims

| Claim | Meaning |
|---|---|
| `iss` | Issuer: who created the token |
| `aud` | Audience: who the token is for |
| `sub` | Subject: who the token is about |
| `exp` | Expiry time (Unix seconds) |
| `nbf` | Not valid before |
| `iat` | Issued at |

Times are Unix timestamps in seconds, in UTC.

## Microsoft Entra ID claims

Entra ID tokens add claims that matter for debugging:

| Claim | Meaning |
|---|---|
| `tid` | Tenant ID the token was issued in |
| `oid` | The user's or app's object ID: stable and unique, use this to identify users |
| `appid` / `azp` | The client app that requested the token |
| `scp` | **Delegated permissions**: what the app may do on behalf of the signed-in user (space-separated) |
| `roles` | **App roles or application permissions** granted to the user or app |
| `upn` / `preferred_username` | The user's sign-in name (display only, not for authorisation) |
| `amr` | How the user authenticated, such as `pwd`, `mfa`, `rsa` or `fido` |
| `ver` | Token version, 1.0 or 2.0, which changes the claim format and issuer |

## Debugging 401 and 403 with the token

**Wrong audience (`aud`).** The most common cause. The client requested a token for Microsoft Graph and sent it to your API, or used the wrong application ID URI. The API rejects it because it isn't the intended recipient.

**Expired (`exp`).** Check the expiry against the current time, and watch for clock skew between servers. Access tokens typically last 60–90 minutes.

**Missing scope or role.** A delegated call needs the right value in `scp`. An app-only call, such as a daemon using client credentials, has no `scp` at all, only `roles`. APIs that check only `scp` reject app-only tokens, and vice versa.

**Wrong tenant (`tid` or `iss`).** Multi-tenant apps must validate which tenants they accept. A token from another tenant may be perfectly valid but not welcome.

**Wrong version (`ver`).** v1.0 and v2.0 tokens have different issuers and claim names. An API configured for one can reject the other.

**MFA not satisfied (`amr`).** If an API expects step-up authentication, check whether `mfa` is present.

## Decoding isn't validating

Reading a token tells you what it *claims*. Your API must still **validate** it:

1. Verify the **signature** using the issuer's public keys from its JWKS endpoint (for Entra ID, published in its OpenID Connect metadata).
2. Check `iss`, `aud`, `exp` and `nbf`.
3. Then check `scp` or `roles` for the operation.

Use a well-maintained library for this. Hand-rolled JWT validation is a common source of security bugs.

## Risky token settings

When you decode a token, watch for:

- **`alg: none`**: an unsigned token. APIs must never accept it.
- **No `exp`**: a token that never expires.
- **No `aud`**: a token that any service might accept.
- **Very long lifetimes**: days or weeks rather than an hour.

## Handle tokens like passwords

A bearer token is exactly that: whoever bears it can use it until it expires. Don't paste live tokens into online decoders that send them to a server, into tickets or into chat. Decode locally, and redact tokens from logs.

## How the JWT Decoder helps

The [JWT Decoder](https://techieshelp.com/apps/jwt-decoder) is built for safe, fast debugging:

- **Offline decoding:** header and payload decoded in your browser. The token never leaves the page or goes in a link.
- **Claims explained:** plain-English meanings for standard and Entra ID claims such as `scp`, `roles`, `tid`, `oid` and `amr`.
- **Live expiry:** shows whether the token is valid, expired or not yet valid, with a countdown and its lifetime.
- **Risk checks:** flags `alg: none`, missing expiry or audience, and unusually long lifetimes.

## Read the token before you read the code

Next time an API says no, decode the token first. Nine times out of ten, the claim that's wrong is staring at you.

**[Open the JWT Decoder →](https://techieshelp.com/apps/jwt-decoder)**

Designing the authentication flow itself? The [Identity & Access Blueprint Generator](https://techieshelp.com/apps/iam-blueprint-generator) helps. Decoding the HTTP response too? Use the [HTTP Status Code & Header Reference](https://techieshelp.com/apps/http-reference). Converting `exp` by hand? The [Timestamp & Time-zone Converter](https://techieshelp.com/apps/timestamp-converter) reads Unix times.
