---
title: "Identity Architecture in 2026: OIDC vs SAML, MFA Strength and Zero Trust, Explained"
slug: identity-architecture-oidc-saml-zero-trust
excerpt: "Identity is now the main security boundary, and most breaches start with a sign-in. Here's how to choose protocols, MFA methods and Zero Trust controls for employees, partners, customers and workloads."
inShort: "Use OIDC for new apps and APIs, and SAML only where an app supports nothing else. Protect admins first with phishing-resistant MFA such as passkeys and FIDO2 keys, and keep customer identity separate from your workforce tenant."
category: architecture
tags: [identity, compliance]
seoTitle: "Identity Architecture: OIDC, SAML, Zero Trust | Techies Help"
metaDescription: "How to design identity for employees, partners, customers and workloads: OIDC vs SAML, PKCE, phishing-resistant MFA and practical Zero Trust controls."
relatedApp: iam-blueprint-generator
keyTakeaways:
  - "Use OIDC for new apps and APIs, and SAML only where an app supports nothing else."
  - "Not all MFA is equal. Phishing-resistant methods such as passkeys and FIDO2 keys should protect admins first."
  - "Keep customer identity (CIAM) separate from your workforce tenant."
faqs:
  - question: "SAML or OIDC?"
    answer: "Use OIDC (built on OAuth 2.0) for new apps, especially mobile and single-page apps and anything calling APIs. Use SAML 2.0 where a SaaS app or older system only supports SAML. Both give single sign-on."
  - question: "What is PKCE?"
    answer: "Proof Key for Code Exchange: an extension to the OAuth authorization code flow that stops an intercepted code being redeemed by someone else. It's required for public clients such as SPAs and mobile apps, and recommended for all."
  - question: "Should customers and employees share an identity tenant?"
    answer: "No. Customer identity has different needs: self-service sign-up, social logins, branding and huge scale. Keep it in a separate tenant or service."
---

# Identity Architecture in 2026: OIDC, SAML, MFA and Zero Trust

Firewalls used to be the security boundary. Now it's the sign-in. Your users work from anywhere, your apps are SaaS, your workloads call each other's APIs across clouds, and attackers have noticed that stealing a session token is far easier than breaking through a network.

That makes identity architecture one of the most important designs you'll own. It's also full of acronyms that blur together: OIDC, OAuth, SAML, PKCE, FIDO2, CIAM, PIM. This guide sorts them out.

> **Get a tailored blueprint:** The free [Identity & Access Blueprint Generator](https://techieshelp.com/apps/iam-blueprint-generator) recommends protocols, MFA methods and Zero Trust controls for your mix of users and apps, and exports the result as Markdown.

## Start with who signs in

Different users need different designs:

- **Employees.** Single sign-on to everything, strong MFA, device-based access and joiner-mover-leaver automation tied to HR.
- **Partners and contractors.** Guest access (B2B), ideally signing in with their own organisation's identity, with access reviews and expiry.
- **Customers.** Self-service sign-up, social logins, password reset, branding and scale to millions. This is customer identity and access management (CIAM).
- **Workloads.** Apps, scripts and pipelines calling APIs. These need identities too, and they're often the weakest point.

The most important rule here: **keep customer identity separate from workforce identity**. Different tenant, different service, different admins. A misconfiguration in one shouldn't expose the other.

## Choosing the protocol

### OIDC and OAuth 2.0: the modern default

**OAuth 2.0** is about *authorisation*: letting an app get a token to call an API. **OpenID Connect (OIDC)** builds on it to add *authentication*: proving who the user is. Together they're the standard for new apps.

Which OAuth flow you use depends on the app:

| App type | Flow |
|---|---|
| Server-side web app | Authorization code (with PKCE) |
| Single-page app (SPA) | Authorization code with PKCE |
| Mobile or desktop app | Authorization code with PKCE |
| Service calling an API | Client credentials, or better, a managed identity |
| Device with no browser (TV, CLI) | Device code, but restrict it where you can |

**PKCE** (Proof Key for Code Exchange) stops an intercepted authorisation code being used by someone else. It's mandatory for public clients and recommended for all. The old *implicit* flow is deprecated. Don't use it for anything new.

### SAML 2.0: still everywhere

SAML is older, XML-based and browser-only, but most enterprise SaaS apps support it, and many support nothing else. Use it where you must. It gives perfectly good single sign-on, but it doesn't help with API access or mobile apps.

### Legacy apps

Apps that only understand Kerberos, header-based authentication or a login form can still sit behind modern identity using an application proxy, such as Entra application proxy or Entra Private Access. Users get SSO and MFA, and the app doesn't change.

## Not all MFA is equal

"Turn on MFA" is no longer enough. Attacker-in-the-middle phishing kits now steal session tokens in real time, and push-notification fatigue attacks wear users down until they approve.

Rank your methods by strength:

1. **Phishing-resistant:** passkeys, FIDO2 security keys, Windows Hello for Business, certificate-based authentication.
2. **Strong but phishable:** authenticator app with number matching.
3. **Weak:** SMS and voice calls. Better than nothing, but not by much.

Require phishing-resistant MFA for **administrators first**, then roll it out to everyone as passkeys make it easier.

## Zero Trust in practice

Zero Trust means "never trust, always verify": every access request is judged on identity, device, location and risk, not on whether it comes from the corporate network. In practice that's a handful of controls:

- **Conditional access** that requires MFA and, for sensitive apps, a compliant or managed device.
- **Risk-based policies** that challenge or block risky sign-ins and users.
- **Just-in-time admin**, with privileged roles activated for a few hours when needed (for example with PIM), not assigned permanently.
- **Access reviews** that regularly remove access people no longer need, especially for guests.
- **Workload identities without secrets.** Managed identities and workload identity federation replace client secrets that leak into code and pipelines.

## How the Identity & Access Blueprint Generator helps

The [Identity & Access Blueprint Generator](https://techieshelp.com/apps/iam-blueprint-generator) pulls this together for your situation:

- **A tailored blueprint** for your mix of employees, partners, customers and workloads.
- **The right protocol per app:** SAML or OIDC for SaaS, OIDC with PKCE for SPAs and mobile, OAuth for APIs, managed identities for workloads and a proxy for legacy apps.
- **Zero Trust controls:** MFA strength, device-based access, risk policies, just-in-time admin and access reviews.
- **Markdown export** for your design document, ready to adapt to your licences.

## Identity is the perimeter now

If you invest in one area of security this year, make it identity. A clear blueprint, phishing-resistant MFA for admins and well-designed conditional access stop most of the attacks that actually happen.

**[Open the Identity & Access Blueprint Generator →](https://techieshelp.com/apps/iam-blueprint-generator)**

On Microsoft Entra? Turn the blueprint into real policies with the [Conditional Access Policy Planner](https://techieshelp.com/apps/conditional-access-planner), and inspect the tokens your apps receive with the [JWT Decoder](https://techieshelp.com/apps/jwt-decoder).
