---
title: "How Does Kerberos Avoid Sending Your Password?"
slug: how-kerberos-avoids-sending-your-password
excerpt: "Kerberos signs you in to file shares, intranet sites and services without your password ever crossing the network. Here's how tickets and keys make that work, and where it can still go wrong."
inShort: "Kerberos never sends your password. Your computer turns it into a secret key and proves it knows that key by encrypting a timestamp. The domain controller replies with tickets that only the right parties can decrypt, and each service checks its ticket on its own. The weak spots are accounts without pre-authentication and service accounts with guessable passwords."
layout: explainer
category: security
tags: [identity, windows]
seoTitle: "How Kerberos Avoids Sending Your Password | Techies Help"
metaDescription: "How Kerberos signs you in without sending your password: keys derived from it, encrypted timestamps, tickets from the KDC, and the attacks to defend against."
relatedApp: windows-event-id-lookup
keyTakeaways:
  - "Your password is turned into a key on your own computer; only proof that you know the key crosses the network."
  - "The domain controller (KDC) hands out tickets encrypted for the service, so the service can check them without asking the KDC."
  - "Kerberoasting and AS-REP roasting attack weak passwords offline, so use long random service account passwords and keep pre-authentication on."
citations:
  - title: "RFC 4120: The Kerberos Network Authentication Service (V5)"
    url: "https://www.rfc-editor.org/rfc/rfc4120"
    publisher: "IETF"
  - title: "RFC 3962: Advanced Encryption Standard (AES) Encryption for Kerberos 5"
    url: "https://www.rfc-editor.org/rfc/rfc3962"
    publisher: "IETF"
  - title: "Kerberos authentication overview in Windows Server"
    url: "https://learn.microsoft.com/en-us/windows-server/security/kerberos/kerberos-authentication-overview"
    publisher: "Microsoft"
  - title: "Steal or Forge Kerberos Tickets: Kerberoasting (T1558.003)"
    url: "https://attack.mitre.org/techniques/T1558/003/"
    publisher: "MITRE ATT&CK"
  - title: "Steal or Forge Kerberos Tickets: AS-REP Roasting (T1558.004)"
    url: "https://attack.mitre.org/techniques/T1558/004/"
    publisher: "MITRE ATT&CK"
  - title: "Maximum tolerance for computer clock synchronization"
    url: "https://learn.microsoft.com/en-us/previous-versions/windows/it-pro/windows-10/security/threat-protection/security-policy-settings/maximum-tolerance-for-computer-clock-synchronization"
    publisher: "Microsoft"
faqs:
  - question: "Does Kerberos send my password over the network?"
    answer: "No. Your computer derives a key from your password and uses it to encrypt a timestamp. The domain controller checks that with its own copy of the key, so the password itself never leaves your machine."
  - question: "Why does Kerberos fail when clocks are out of sync?"
    answer: "Kerberos uses timestamps to stop old messages being replayed. If a computer's clock is too far from the domain controller's (five minutes by default in Active Directory), its requests are rejected."
  - question: "What is Kerberoasting?"
    answer: "Any signed-in user can ask for a service ticket for an account with a service principal name. Part of that ticket is encrypted with the service account's password-based key, so an attacker can try to guess the password offline. Long random passwords, such as those on group managed service accounts, defeat it."
---

# How Does Kerberos Avoid Sending Your Password?

When you open a file share on a Windows domain, you don't type your password again, and your password doesn't travel to the file server. Kerberos, the protocol behind Active Directory sign-in, was designed so the password never crosses the network at all.[^1] Here's how.

## What does my computer send instead of the password?

Your computer turns your password into a long-term secret key. For the AES encryption types it uses a slow, salted function (PBKDF2), with your account name and domain as the salt.[^2] The domain controller holds the same key, derived the same way.

To prove you know it, your computer encrypts the current time with that key and sends it in the first request (the AS-REQ). This is called pre-authentication.[^1] The domain controller, acting as the Key Distribution Center (KDC), decrypts it with its copy of your key. If it decrypts to a time close to now, you've proved you know the password without sending it.

::walkthrough kerberos-authentication 3

## What comes back from the domain controller?

The reply (the AS-REP) carries two things:[^1]

- **A ticket-granting ticket (TGT)**, encrypted with the KDC's own key. You can't read or change it; you just keep it and present it later.
- **A session key**, encrypted with your key, so only you can read it.

From now on, Kerberos requests use the TGT and the session key rather than anything derived from your password.

::walkthrough kerberos-authentication 4

## How does a file server trust me without asking for my password?

When you open the share, your computer sends the TGT back to the KDC and asks for a service ticket for that server. The KDC encrypts the service ticket with the **file server's** own key.[^1][^3]

Your computer passes that ticket to the file server, together with an authenticator: a timestamp encrypted with the session key that came with the ticket. The server decrypts the ticket with its own key, checks the authenticator, and knows who you are. It doesn't need to contact the domain controller to do it.[^1]

::walkthrough kerberos-authentication 9

## Why do clocks matter?

The timestamps stop someone recording a message and replaying it later. Servers reject authenticators that are too old or too far in the future.[^1] In Active Directory the allowed difference is five minutes by default,[^6] which is why a computer with the wrong time suddenly can't sign in. Domain controllers log Kerberos requests and failures as events such as 4768, 4769 and 4771; you can look them up with the [Windows Event ID Lookup](https://techieshelp.com/apps/windows-event-id-lookup).

## Where can it still go wrong?

Kerberos keeps the password off the wire, but tickets are still encrypted with keys that come from passwords. Attackers go after the weak ones offline:

- **Kerberoasting.** Any domain user can request a service ticket for an account with a service principal name, then try to crack the service account's password from it offline.[^4] Use group managed service accounts, or long random passwords, and prefer AES over RC4.
- **AS-REP roasting.** If an account has pre-authentication switched off, anyone can ask for its AS-REP and crack the user's password offline.[^5] Leave pre-authentication on and review accounts where it's been disabled.
