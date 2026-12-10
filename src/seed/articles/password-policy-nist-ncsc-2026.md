---
title: "Password Policy Best Practice: What NIST and the NCSC Say Now"
slug: password-policy-nist-ncsc-2026
excerpt: "Forced complexity and 90-day expiry are out. NIST SP 800-63B-4 and the NCSC now agree on length, blocklists and changing passwords only when there's a reason. Here's what a modern password policy looks like."
inShort: "NIST SP 800-63B-4 requires 15 characters when a password is the only factor and 8 when it’s part of MFA, with no composition rules and no routine expiry. Change passwords only when there’s evidence of compromise, screen new ones against a blocklist of common and breached passwords, and put MFA in front of everything you can."
category: security
tags: [identity, compliance]
seoTitle: "Password Policy Best Practice: NIST and NCSC | Techies Help"
metaDescription: "Modern password policy from NIST SP 800-63B-4 and the NCSC: 15-character minimum, no complexity or forced expiry, blocklists, MFA, AD and Entra settings."
relatedApp: password-policy-checker
keyTakeaways:
  - "NIST SP 800-63B-4 requires 15 characters when a password is the only factor, and 8 when it's part of MFA."
  - "No composition rules and no routine expiry: change passwords when there's evidence of compromise."
  - "Screen new passwords against a blocklist of common and breached passwords, and put MFA in front of everything you can."
faqs:
  - question: "Why drop password expiry?"
    answer: "Forced changes lead to predictable patterns (Summer2025!, Autumn2025!) and passwords written down. Both NIST and the NCSC advise changing passwords only when compromise is suspected."
  - question: "Do complexity rules help?"
    answer: "Not much. They make passwords harder to remember without making them much harder to guess, because people satisfy them in predictable ways. Length and blocklists do more."
  - question: "Does Cyber Essentials allow this approach?"
    answer: "Cyber Essentials' password requirements follow NCSC guidance and favour MFA, minimum length, brute-force protection and deny lists over complexity and expiry. Check the current requirements document for the exact wording."
---

# Password Policy Best Practice: What NIST and the NCSC Say Now

Many organisations still enforce eight characters with upper, lower, number and symbol, changed every 90 days. That policy produces `Welcome1!` and `Winter2026!`, and it's no longer what the guidance says.

> **Check your policy:** The free [Password Policy Checker (NIST & NCSC)](https://techieshelp.com/apps/password-policy-checker) compares your rules with current guidance and gives the Active Directory and Entra ID settings to change.

## What NIST SP 800-63B-4 says

The final Revision 4 of NIST's digital identity guidelines was published in 2025. For passwords:

- **Minimum length:** 15 characters when the password is the only authenticator; 8 when it's used with another factor.
- **Maximum length:** allow at least 64 characters.
- **No composition rules:** verifiers shall not require mixtures of character types.
- **No periodic changes:** require a change only when there's evidence of compromise.
- **Blocklist:** check new passwords against common, expected and breached passwords.
- **Allow all printable characters**, including spaces, and allow paste so password managers work.
- **No hints or security questions.**
- **Rate-limit failed attempts.**

## What the NCSC says

The UK National Cyber Security Centre's guidance points the same way:

- Encourage **three random words** for memorable passwords.
- Use a **password manager** and let it generate the rest.
- **Don't enforce regular expiry.**
- Use **technical controls** (blocklists, throttling, lockout) rather than complexity rules.
- Use **MFA** wherever possible.

## A modern policy in a few lines

1. Minimum 15 characters for any password-only sign-in; 12 or more is still a big improvement where systems can't do 15.
2. No complexity requirement and no forced expiry.
3. Block common and breached passwords and your organisation's own words.
4. Lock out or throttle after repeated failures.
5. MFA on all remote access, email and admin accounts, ideally phishing-resistant (passkeys, FIDO2 keys, Windows Hello for Business).
6. Change the password immediately if it may have been exposed.

## Applying it in Microsoft environments

**Active Directory:** set the minimum length in the Default Domain Password Policy, or use fine-grained password policies for different groups. The classic setting tops out at 14 characters unless your Windows versions support the newer option to relax that limit; fine-grained password policies are another route.

**Entra ID:** cloud-only accounts default to a minimum of 8 characters with the built-in banned password list. Turn on **Entra Password Protection** with a custom banned list, extend it to on-premises AD with the DC agent, and set password expiry to never if your tenant still has it set.

## Write it down

Put the policy in your handbook in plain English, with the reasons. People follow rules they understand, and auditors want to see that the choice was deliberate and based on current guidance.

**[Open the Password Policy Checker →](https://techieshelp.com/apps/password-policy-checker)**

Testing how strong a password or passphrase is? Use the [Password & API Key Generator](https://techieshelp.com/apps/password-key-generator).
