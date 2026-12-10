---
title: "Intune Compliance Policies: A Baseline for Windows, Mac, iOS and Android"
slug: intune-compliance-policies-guide
excerpt: "Compliance policies decide which devices Conditional Access trusts. Here's what to require on each platform, how strict to be for corporate and personal devices, and how to roll them out without locking people out."
inShort: "Intune compliance policies report whether a device meets your rules, and Conditional Access uses that to allow or block access. Start with encryption, a screen lock and a minimum OS version, add Secure Boot, antivirus and Defender risk scores for corporate devices, and roll out gradually before treating devices with no policy as not compliant."
category: microsoft-365
tags: [intune, security]
seoTitle: "Intune Compliance Policy Baseline Guide | Techies Help"
metaDescription: "How to build Intune compliance policies for Windows, macOS, iOS and Android: settings by tier, grace periods, the built-in device settings, and rollout."
relatedApp: intune-compliance-baseline
keyTakeaways:
  - "Compliance policies report whether a device meets your rules; Conditional Access uses that to allow or block access."
  - "Start with encryption, a screen lock and a minimum OS version; add Secure Boot, antivirus and Defender risk scores for corporate devices."
  - "Roll out in report-only fashion first, and set 'mark devices with no policy as' to Not compliant once every platform has a policy."
faqs:
  - question: "What's the difference between compliance and configuration policies?"
    answer: "Configuration policies change settings on the device. Compliance policies check settings and mark the device compliant or not. Use configuration to set BitLocker, compliance to check it's on."
  - question: "What is the grace period?"
    answer: "Time between a device falling out of compliance and being marked non-compliant, giving users a chance to fix it before access is blocked. A day or two is common for most settings."
  - question: "Do personal devices need the same policy?"
    answer: "Usually lighter: for BYOD phones with work profiles or app protection policies, require a screen lock, encryption and a supported OS, not full corporate controls."
---

# Intune Compliance Policies: A Baseline for Windows, Mac, iOS and Android

Conditional Access can require a **compliant device** before granting access to Microsoft 365. What "compliant" means is up to you, and it's defined in Intune compliance policies, one per platform.

> **Generate a baseline:** The free [Intune Compliance Baseline Generator](https://techieshelp.com/apps/intune-compliance-baseline) builds compliance policies for all four platforms at basic, standard or strict levels, as Graph JSON and a PowerShell script.

## How it fits together

1. **Configuration policies** set things (BitLocker on, firewall on).
2. **Compliance policies** check them and mark each device compliant or not.
3. **Conditional Access** grants or blocks access based on that status.

## Three tiers

| Setting | Basic (BYOD) | Standard | Strict |
|---|---|---|---|
| Encryption | ✓ | ✓ | ✓ |
| Screen lock / password | ✓ | ✓ | ✓ |
| Minimum OS version | ✓ | ✓ | ✓ |
| Jailbreak / root detection | ✓ | ✓ | ✓ |
| Secure Boot, code integrity (Windows) | | ✓ | ✓ |
| Antivirus and firewall (Windows) | | ✓ | ✓ |
| TPM required (Windows) | | | ✓ |
| Defender for Endpoint risk score | | | ✓ |

## Platform notes

- **Windows:** BitLocker, Secure Boot and code integrity are reported by Device Health Attestation, which needs a restart after enabling to report correctly. Defender's machine risk score needs the Defender for Endpoint connector.
- **macOS:** require FileVault, the system firewall and a minimum macOS version; Gatekeeper and System Integrity Protection checks are available.
- **iOS/iPadOS:** require a passcode, a minimum iOS version and no jailbreak. Encryption is on whenever a passcode is set.
- **Android Enterprise:** for work profiles, require a passcode, encryption, a minimum security patch level and Play Integrity checks.

## Minimum OS versions

Set them to versions that still get security updates, and review them every few months. Too old and unpatched devices stay compliant; too new and users who haven't updated yet are blocked on the day you change it.

## Rolling out safely

1. **Assign the policies** before enforcing anything, and watch the compliance reports for a week.
2. **Fix the common failures** (BitLocker not started, old OS versions) with configuration policies or user communication.
3. **Set a grace period** so a temporary problem doesn't lock people out instantly.
4. **Change the tenant setting** "Mark devices with no compliance policy assigned as" to *Not compliant*, so unmanaged platforms can't slip through.
5. **Then enforce** with Conditional Access, starting in report-only mode.

**[Open the Intune Compliance Baseline Generator →](https://techieshelp.com/apps/intune-compliance-baseline)**

Building the Conditional Access side? Use the [Conditional Access Policy Planner](https://techieshelp.com/apps/conditional-access-planner). Checking devices can run Windows 11 first? Try the [Windows 11 & Autopilot Readiness Checker](https://techieshelp.com/apps/windows11-readiness).
