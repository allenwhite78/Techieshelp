---
title: "How Strong Is Strong Enough? Passwords, Passphrases, API Keys and Entropy Explained"
slug: password-passphrase-api-key-strength-entropy
excerpt: "Complexity rules make passwords harder to remember, not harder to crack. Here's how password strength really works, why random passphrases beat P@ssw0rd!, how long service account passwords and API keys should be, and how to generate them safely."
inShort: "Password strength comes from randomness and length, measured in bits of entropy, not from complexity rules. 14 or more random characters is plenty for online accounts with MFA, aim for 80 bits or more for anything attackable offline, and seven or more random words make a strong passphrase people can type."
category: dev-utilities
tags: [encoding, identity]
seoTitle: "Password Strength, Passphrases & API Keys | Techies Help"
metaDescription: "How password strength really works: entropy, length vs complexity, random passphrases, service account passwords and API keys, and secure generation."
relatedApp: password-key-generator
keyTakeaways:
  - "Strength comes from randomness and length, measured in bits of entropy, not from complexity rules."
  - "14+ random characters is plenty for online accounts with MFA; aim for 80+ bits for anything attackable offline."
  - "Seven or more randomly chosen words make a strong passphrase that people can actually type."
faqs:
  - question: "How long should a password be?"
    answer: "For accounts protected by rate limiting and MFA, 14 or more random characters is plenty. For anything that could be attacked offline, such as encryption keys or password-manager master passwords, aim for 80 bits or more."
  - question: "Are passphrases as strong as random passwords?"
    answer: "Yes, if the words are chosen randomly. Each word from a large word list adds about 9 bits, so 7 words gives about 64 bits and 9 words about 83."
  - question: "UUID v4 or v7?"
    answer: "v4 is fully random. v7 starts with a timestamp, so new IDs sort in order, which keeps database indexes efficient. Use v4 if the creation time shouldn't be visible."
---

# How Strong Is Strong Enough? Passwords, Passphrases and API Keys

For years, password policies demanded eight characters with an uppercase letter, a number and a symbol, changed every 90 days. The result was `Summer2026!`, followed by `Autumn2026!`. Easy for attackers to guess, hard for people to remember.

Current guidance, including from NIST and the UK's NCSC, has moved on: **length and randomness matter; complexity rules and forced expiry mostly don't.** But "use a long password" still leaves the obvious question: how long?

> **Generate strong secrets:** The free [Password & API Key Generator](https://techieshelp.com/apps/password-key-generator) creates passwords, passphrases, prefixed API keys and UUIDs with your browser's secure random generator, shows the real entropy in bits, and never sends anything anywhere.

## Entropy: the only measure that counts

Password strength is measured in **bits of entropy**: how many guesses an attacker would need, as a power of two. Each extra bit doubles the work.

For a **truly random** password:

```text
entropy = length × log₂(size of character set)
```

| Character set | Bits per character |
|---|---|
| Digits only (10) | 3.3 |
| Lowercase letters (26) | 4.7 |
| Upper + lowercase (52) | 5.7 |
| Letters + digits (62) | 5.95 |
| Letters, digits and symbols (~94) | 6.55 |

So 14 random characters from the full set gives about **92 bits**, and 20 lowercase letters gives about **94 bits**. Length beats complexity.

The crucial word is **random**. `P@ssw0rd2026!` uses every character type, but it's built from a dictionary word with predictable substitutions and a year. Cracking tools try exactly those patterns first. Its real entropy is tiny.

## How much is enough?

It depends on how the password can be attacked:

**Online attacks** (guessing against a login page) are limited by rate limiting, lockouts and MFA. For these accounts, **14+ random characters** is plenty, and MFA matters far more than extra length.

**Offline attacks** happen when an attacker has a password hash, an encrypted file or a backup. They can try billions of guesses a second on GPUs. Aim for **80 bits or more**:

- password manager master passwords,
- encryption keys and passphrases for disk or backup encryption,
- service account passwords (their hashes can be extracted, for example through Kerberoasting),
- break-glass and local admin accounts.

As a guide: **70 bits is strong, 80+ is strong against offline attack, and 128 bits is effectively unbreakable.**

## Passphrases: strong and typeable

A passphrase of **randomly chosen words** is as strong as a random password of equivalent entropy, and much easier to type and remember:

```text
correct-horse-battery-staple
```

From a list of about 7,776 words (the EFF large list), each word adds about **12.9 bits**; from smaller lists of around 500 words, about 9 bits. Seven words from a 500-word list gives roughly 63 bits; nine gives roughly 81.

The words **must be chosen randomly** by a generator, not by a person. People pick song lyrics and famous phrases, which cracking tools know.

Passphrases are ideal for things you type: master passwords, disk encryption, break-glass accounts kept in a safe.

## Service accounts and API keys

Machine credentials have no memorability constraint, so make them long:

- **Service account passwords:** 30+ random characters. Better still, use **group Managed Service Accounts (gMSA)** on Windows, or **managed identities** in the cloud, so there's no password to manage at all.
- **API keys and secrets:** at least 128 bits of randomness (about 22 Base64 characters or 32 hex characters), from a cryptographically secure generator.
- **Prefix your keys**, such as `th_live_` or `th_test_`. Prefixes make keys identifiable in logs and let secret scanners (such as GitHub's) detect leaks automatically.

## Generate randomness properly

Not all "random" is random enough:

- `Math.random()` in JavaScript, `random` in Python and `Get-Random` in older PowerShell aren't cryptographically secure.
- Use a **cryptographically secure** source: the Web Crypto API in browsers, `secrets` in Python, `RandomNumberGenerator` in .NET, `/dev/urandom` on Linux, or `openssl rand`.
- Avoid **modulo bias**: mapping random bytes onto a character set with `%` makes some characters slightly more likely. Good generators use rejection sampling.

## Identifiers aren't secrets

**UUIDs** are often used as IDs, and sometimes mistakenly as secrets. A v4 UUID has 122 random bits, but UUIDs are designed to be unique, not secret, and they're logged, displayed and put in URLs everywhere. Use a proper secret for authentication.

## Store them properly

The strongest password is useless on a sticky note. Use a **password manager** for people, and a **secrets vault** (Azure Key Vault, AWS Secrets Manager, HashiCorp Vault) for applications. Never commit secrets to source control.

## How the Password & API Key Generator helps

The [Password & API Key Generator](https://techieshelp.com/apps/password-key-generator) does all of this properly:

- **Four generators:** passwords, memorable passphrases, prefixed API keys and secrets, and UUIDs (v4 random or v7 time-ordered).
- **Properly random:** Web Crypto with rejection sampling, so every character and word is equally likely.
- **Honest strength:** entropy in bits, calculated from the actual character set or word list.
- **Never sent:** everything is generated in your browser. Only the options go in a share link.

## Make the strong choice the easy one

People choose weak passwords because strong ones are a hassle. Generate them, store them in a manager, and use passphrases where people need to type them.

**[Open the Password & API Key Generator →](https://techieshelp.com/apps/password-key-generator)**

Need identifiers rather than secrets? The [UUID & ULID Generator and Decoder](https://techieshelp.com/apps/uuid-ulid-tool) creates them in bulk. Protecting accounts beyond passwords? Plan MFA with the [Conditional Access Policy Planner](https://techieshelp.com/apps/conditional-access-planner).
