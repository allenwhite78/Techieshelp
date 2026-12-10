---
title: "Windows 11 Readiness and Autopilot: Checking a Fleet"
slug: windows-11-readiness-and-autopilot
excerpt: "Windows 10 support has ended, so every remaining PC needs a decision: upgrade, replace or pay for extended updates. Here's how to check Windows 11 requirements across a fleet and get Autopilot ready for replacements."
inShort: "Windows 11 needs a supported 64-bit CPU, TPM 2.0, UEFI with Secure Boot capability, 4 GB RAM and 64 GB storage. TPM and Secure Boot are often just switched off in firmware while the CPU is the usual hard blocker, and since Windows 10 support ended in October 2025, unsupported PCs need replacing or Extended Security Updates."
category: microsoft-365
tags: [windows, intune]
seoTitle: "Windows 11 Readiness and Autopilot Guide | Techies Help"
metaDescription: "Check PCs for Windows 11: supported CPUs, TPM 2.0, Secure Boot, UEFI and RAM, fixing what's fixable, checking a fleet from inventory, and Autopilot set-up."
relatedApp: windows11-readiness
keyTakeaways:
  - "Windows 11 needs a supported 64-bit CPU, TPM 2.0, UEFI with Secure Boot capability, 4 GB RAM and 64 GB storage."
  - "TPM and Secure Boot are often just switched off in firmware; CPU is the usual hard blocker."
  - "Windows 10 reached end of support in October 2025; unsupported PCs need replacing or Extended Security Updates."
faqs:
  - question: "Can I install Windows 11 on an unsupported CPU?"
    answer: "There are workarounds, but Microsoft doesn't support it and such devices may not receive updates. For business devices, replace them or use Extended Security Updates while you do."
  - question: "What is Windows Autopilot?"
    answer: "A way to deliver new PCs straight from the supplier to users. The device is registered to your tenant, and on first boot it joins Entra ID, enrols in Intune and installs your apps and policies."
  - question: "Where do I get a hardware inventory?"
    answer: "Intune's device inventory and Windows 11 readiness reports, Configuration Manager hardware inventory, or a PowerShell script collecting CPU, TPM and Secure Boot status."
---

# Windows 11 Readiness and Autopilot: Checking a Fleet

Windows 10 reached end of support on 14 October 2025. Any PC still running it is either on paid Extended Security Updates or not getting security fixes at all. The first job is knowing which devices can upgrade.

> **Check devices:** The free [Windows 11 & Autopilot Readiness Checker](https://techieshelp.com/apps/windows11-readiness) checks one PC or a pasted inventory CSV against Windows 11 requirements, explains failures, and includes an Autopilot checklist.

## The requirements

| Requirement | Minimum |
|---|---|
| Processor | A supported 64-bit CPU (generally Intel 8th generation, AMD Ryzen 2000 series and later, or supported Qualcomm Snapdragon) |
| TPM | Version 2.0 |
| Firmware | UEFI, Secure Boot capable |
| RAM | 4 GB (8 GB or more is realistic for business use) |
| Storage | 64 GB |
| Graphics | DirectX 12 compatible with a WDDM 2.0 driver |

Microsoft publishes the exact supported processor lists; check them for edge cases.

## What's fixable

- **TPM 2.0 off:** many PCs have firmware TPM (Intel PTT or AMD fTPM) disabled in the BIOS. Enabling it fixes the check.
- **Secure Boot off or Legacy BIOS mode:** convert the disk from MBR to GPT with `mbr2gpt`, switch firmware to UEFI, then enable Secure Boot.
- **RAM or storage:** upgradable on many desktops, rarely on thin laptops.
- **CPU:** not fixable. These devices need replacing.

## Checking a fleet

1. Export an inventory with model, CPU, TPM version, Secure Boot state, RAM and disk size.
2. Run it through the checker to split devices into **ready**, **fixable** and **replace**.
3. Use Intune's Windows 11 readiness report or Endpoint analytics for devices already enrolled.
4. Plan firmware fixes in bulk, using vendor tools to change BIOS settings remotely.

## Replacements with Autopilot

For new devices, Autopilot saves imaging time:

- **Licensing:** Intune and Entra ID P1 (included in Microsoft 365 Business Premium, E3 and E5).
- **Registration:** ask your supplier to register devices to your tenant, or upload hardware hashes.
- **Deployment profile:** user-driven, Entra joined, with the out-of-box experience simplified.
- **Enrolment Status Page:** blocks use until essential apps and policies are installed.
- **Apps and policies** assigned to device groups, ideally dynamic groups based on the Autopilot profile.
- **Network:** devices need internet access to Microsoft's endpoints during setup; check proxies and firewalls.

## Upgrading in place

For capable Windows 10 devices, a feature update through Windows Update for Business or Intune is usually smoother than reimaging. Pilot with IT first, then a mixed group of users, then roll out in waves.

**[Open the Windows 11 & Autopilot Readiness Checker →](https://techieshelp.com/apps/windows11-readiness)**

Defining what a compliant device looks like after the upgrade? Use the [Intune Compliance Baseline Generator](https://techieshelp.com/apps/intune-compliance-baseline).
