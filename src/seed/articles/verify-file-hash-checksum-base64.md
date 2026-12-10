---
title: "File Hashes, Checksums and Base64: How to Verify Downloads and Why Encoding Isn't Encryption"
slug: verify-file-hash-checksum-base64
excerpt: "Checking a SHA-256 checksum takes ten seconds and proves the ISO you're about to install is the one the vendor published. Here's how hashes work, how to verify them on any OS, why MD5 is broken for security, and what Base64 really is."
inShort: "A hash is a fingerprint of a file that changes completely if even one bit changes, so comparing a download’s SHA-256 with the vendor’s published value proves it’s genuine. MD5 and SHA-1 are fine for spotting corruption but broken for security, and Base64 is an encoding anyone can decode, not encryption."
category: dev-utilities
tags: [encoding]
seoTitle: "Verify File Hashes, Checksums and Base64 | Techies Help"
metaDescription: "How to verify a download with SHA-256 on Windows, Linux and macOS, why MD5 and SHA-1 are broken for security, and why Base64 is not encryption."
relatedApp: hash-encoding-suite
keyTakeaways:
  - "A hash is a fingerprint of a file. If even one bit changes, the hash changes completely."
  - "MD5 and SHA-1 are fine for spotting accidental corruption, but broken for security. Use SHA-256."
  - "Base64 is an encoding, not encryption. Anyone can decode it."
faqs:
  - question: "How do I check a file hash on Windows or Linux?"
    answer: "On Windows: certutil -hashfile file.iso SHA256 or Get-FileHash file.iso in PowerShell. On Linux: sha256sum file.iso. On macOS: shasum -a 256 file.iso."
  - question: "Is MD5 still safe?"
    answer: "For spotting accidental corruption, yes. For security, no: attackers can create different files with the same MD5 or SHA-1 hash. Use SHA-256 or stronger."
  - question: "Is Base64 encryption?"
    answer: "No. Base64 just turns bytes into text so they can travel through systems that only handle text. Anyone can decode it."
---

# File Hashes, Checksums and Base64: Verifying Downloads Properly

You've downloaded a 6 GB ISO to build a new server. It came from a mirror, through a proxy, onto a file share. How do you know it's exactly the file the vendor published, not corrupted in transit, and not tampered with?

The vendor's download page almost always tells you how: a **SHA-256 checksum**. Checking it takes ten seconds. Most people skip it.

> **Verify a file in your browser:** The free [Hash, Checksum & Encoding Suite](https://techieshelp.com/apps/hash-encoding-suite) hashes files and text locally with SHA-256, SHA-512, SHA-384, SHA-1 and MD5, compares against a published checksum, and encodes or decodes Base64, URL, hex and HTML entities. Files never leave your machine.

## What a hash is

A cryptographic hash function turns any amount of data into a short, fixed-length fingerprint:

```text
SHA-256("hello")  = 2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824
SHA-256("hello!") = ce06092fb948d9ffac7d1a376e404b26b7575bcc11ee05a4615fef4fec3a308b
```

Three properties make hashes useful:

1. **Deterministic:** the same input always gives the same hash.
2. **Avalanche effect:** change one bit and the hash changes completely.
3. **One-way and collision-resistant:** you can't work back from the hash to the data, or (for a secure algorithm) find two different inputs with the same hash.

So if your file's SHA-256 matches the one the vendor published, you can be confident it's the same file, bit for bit.

## Verifying a download

```powershell
# Windows (PowerShell)
Get-FileHash .\server.iso -Algorithm SHA256

# Windows (cmd)
certutil -hashfile server.iso SHA256
```

```bash
# Linux
sha256sum server.iso

# macOS
shasum -a 256 server.iso

# Check against a SHA256SUMS file from the vendor
sha256sum -c SHA256SUMS --ignore-missing
```

Compare the output with the published value. They must match exactly. Comparing the first and last few characters by eye is how mistakes slip through, so paste both into a comparison instead.

## Where the checksum comes from matters

A checksum only proves the file matches *the checksum you compared it with*. If an attacker compromised the download site, they can change both the file and the checksum on the same page.

Stronger options:

- Get the checksum from a **different source** than the file, such as the vendor's main site rather than a mirror.
- Use **signed checksums**: many projects sign their `SHA256SUMS` file with GPG, so you can verify the checksum itself.
- Check **code signatures** on executables and installers (Authenticode on Windows, notarisation on macOS).

## MD5 and SHA-1: fine for corruption, broken for security

**MD5** and **SHA-1** are still everywhere: old download pages, backup tools, deduplication systems. For detecting **accidental corruption**, such as a bad download or disk error, they still work.

For **security**, they're broken. Researchers have shown practical **collision attacks**: two different files with the same MD5 or SHA-1 hash. An attacker could publish a harmless file and a malicious one with matching hashes. Use **SHA-256** or stronger whenever security matters.

You can tell the algorithm from the checksum's length:

| Algorithm | Hex characters |
|---|---|
| MD5 | 32 |
| SHA-1 | 40 |
| SHA-256 | 64 |
| SHA-384 | 96 |
| SHA-512 | 128 |

## Hashes in security work

Beyond downloads, hashes are everywhere in IT security:

- **Malware identification:** threat intelligence shares file hashes as indicators of compromise, and EDR tools block by hash.
- **Evidence integrity:** forensic images are hashed so you can prove they haven't changed.
- **Password storage:** passwords are stored as salted hashes, using slow algorithms designed for the job (bcrypt, scrypt, Argon2, PBKDF2), never plain SHA-256.

## Encoding isn't encryption

**Base64** turns binary data into text using 64 safe characters, so it can travel through systems that only handle text: email attachments, JSON payloads, certificates in PEM files, basic HTTP authentication and Kubernetes Secrets.

```text
"admin:Passw0rd!"  →  YWRtaW46UGFzc3cwcmQh
```

It looks scrambled. It isn't. **Anyone can decode Base64** instantly. It offers no security at all, which is why:

- **HTTP Basic authentication** must only ever be used over HTTPS,
- **Kubernetes Secrets** are only Base64-encoded by default, and need encryption at rest and access control to be secret,
- finding Base64 in a script or config often means finding a credential.

Other common encodings:

- **Base64url** replaces `+` and `/` with `-` and `_` so it's safe in URLs, as used in JWTs.
- **URL encoding** turns special characters into `%XX` (a space becomes `%20`).
- **Hex** shows each byte as two characters.
- **HTML entities** turn `<` into `&lt;` so it displays rather than runs.

## How the Hash, Checksum & Encoding Suite helps

The [Hash, Checksum & Encoding Suite](https://techieshelp.com/apps/hash-encoding-suite) puts it all in one place:

- **Verify downloads:** drop a file, paste the publisher's checksum and get a clear match or mismatch. The algorithm is detected from the checksum's length, and a whole line from a `SHA256SUMS` file works too.
- **Five algorithms:** SHA-256, SHA-512, SHA-384, SHA-1 and MD5, computed locally with Web Crypto.
- **Encoders:** Base64, Base64url, URL, hex and HTML entities, both ways, UTF-8 safe.
- **Never uploaded:** files are read in your browser. Nothing leaves your machine.

## Ten seconds, every time

Make checking the checksum a habit for every ISO, installer and firmware image. It's the cheapest supply-chain control there is.

**[Open the Hash, Checksum & Encoding Suite →](https://techieshelp.com/apps/hash-encoding-suite)**

Need random secrets rather than hashes? Use the [Password & API Key Generator](https://techieshelp.com/apps/password-key-generator). Decoding a token? The [JWT Decoder](https://techieshelp.com/apps/jwt-decoder) handles Base64url for you.
