---
title: "From Group Policy to Intune: What to Migrate, Replace or Drop"
slug: group-policy-to-intune-migration
excerpt: "Moving Windows devices from Group Policy to Intune isn't a copy-and-paste job. Some settings map neatly to the Settings catalog, some become Endpoint security policies, some need scripts, and many should simply be dropped."
inShort: "Most Group Policy Administrative Templates and security options exist in the Intune Settings catalog under the same names, while Defender, firewall, BitLocker and local admin settings belong in Endpoint security policies. Group Policy Preferences need cloud services, scripts or Remediations instead, and many old settings should simply be dropped."
category: sysadmin
tags: [windows, active-directory]
seoTitle: "Group Policy to Intune Migration Guide | Techies Help"
metaDescription: "How to move Windows settings from Group Policy to Intune: Settings catalog and CSPs, Endpoint security policies, replacing GPP and what not to migrate."
relatedApp: gpo-intune-mapper
keyTakeaways:
  - "Most Administrative Templates and security options exist in the Intune Settings catalog under the same names."
  - "Defender, firewall, BitLocker and local admin settings belong in Endpoint security policies."
  - "Group Policy Preferences have no direct equivalent: replace them with cloud services, scripts or Remediations."
faqs:
  - question: "Does Intune have a tool to analyse my GPOs?"
    answer: "Yes. Group Policy analytics in the Intune admin centre imports GPO backups and shows which settings have a matching CSP for current Windows builds. Use it alongside a migration plan that decides what to keep."
  - question: "What happens if Group Policy and Intune set the same setting?"
    answer: "On hybrid-joined devices both can apply and the result depends on timing. The MDMWinsOverGP policy makes Intune win for most policy settings; better still, remove the GPO from devices once the Intune profile is in place."
  - question: "Can I migrate user-based Group Policy settings?"
    answer: "Yes. Many Administrative Templates have user-scoped versions in the Settings catalog; assign those profiles to user groups. Some user settings only exist as device settings in Intune."
---

# From Group Policy to Intune: What to Migrate, Replace or Drop

Group Policy has managed Windows for over 25 years, and most organisations have the GPOs to prove it: dozens of overlapping policies, settings for features nobody uses any more, and the odd setting that nobody dares remove. Moving to Intune is a chance to clear that out, not just copy it.

> **Map your GPOs:** The free [Group Policy to Intune mapper](https://techieshelp.com/apps/gpo-intune-mapper) reads Get-GPOReport XML and shows where each setting goes in Intune, with CSP paths, migration notes and conflicts between GPOs. Nothing is uploaded.

## Start by exporting what you have

On a machine with the Group Policy management tools:

```powershell
Get-GPOReport -All -ReportType Xml -Path .\all-gpos.xml
```

Then sort every setting into one of five buckets.

## 1. Settings catalog (most of them)

Intune manages Windows through configuration service providers (CSPs), and the **Settings catalog** exposes them by name. Most security options ("Interactive logon: Machine inactivity limit"), user rights, advanced audit settings and Administrative Templates are there with the same names as in Group Policy. Microsoft Edge, Google Chrome, OneDrive and Office settings are in the catalog too.

Watch for a few behaviour changes:

- **Account lockout.** The device lock setting that looks like "Account lockout threshold" sends a Windows desktop into BitLocker recovery after too many failures. For cloud accounts, Entra ID Smart Lockout does the job instead.
- **Password policy.** Device password settings apply to local accounts only. Entra ID account passwords are set in Entra, and Windows Hello for Business is the better answer anyway.
- **User rights.** Values are SIDs, not group names, and the setting replaces the whole list, so include everyone who should keep the right.

## 2. Endpoint security policies

Security features have their own policy types in **Endpoint security**: Antivirus, Firewall, Disk encryption (BitLocker), Attack surface reduction (including device control) and Account protection (Windows LAPS, local group membership, Credential Guard). Use these instead of scattering the same settings across catalog profiles; they're easier to report on and some, like tamper protection, can only be managed this way.

## 3. Other profile types

Wi-Fi, VPN, certificates (SCEP, PKCS or Microsoft Cloud PKI), Windows Hello for Business, Delivery Optimization and Windows Update each have dedicated profiles. For updates, replace the WSUS settings entirely with **update rings**, feature update policies or Windows Autopatch.

## 4. Scripts, Remediations and apps

Group Policy Preferences (drive maps, printers, registry items, files, shortcuts, scheduled tasks, environment variables) have no policy equivalent. Before scripting them, ask whether you still need them:

- **Drive maps** usually point at data that should move to SharePoint or Teams. Cloud-only devices also need line of sight to the file server.
- **Printers** can move to Universal Print, which removes print servers and client drivers.
- **Logon scripts** become platform scripts (run once) or Remediations (run on a schedule, detect and fix).
- **Software installation** becomes Win32 apps, which give you detection rules, dependencies and reporting.

## 5. Drop it

A surprising amount shouldn't move at all: Internet Explorer settings, WSUS locations, Offline Files, roaming profiles, Folder Redirection (replaced by OneDrive Known Folder Move), BitLocker key escrow to Active Directory (escrow to Entra ID instead), and settings that just repeat the current Windows default.

## Build profiles by purpose, not by GPO

Resist the urge to recreate each GPO as an Intune profile. Group settings by purpose instead (security baseline, browser, Office, user experience), start from the Intune security baselines, and add only what you need on top. Then:

1. Check the settings in **Group Policy analytics** to confirm CSP support for your Windows builds.
2. Decide a value for any setting that differs between GPOs. In Intune, two profiles setting different values for the same setting cause a conflict and neither applies.
3. Pilot on a test group, compare the result with the GPO, then remove the GPOs from the pilot devices.

Once devices are managed by Intune, an [Intune compliance baseline](https://techieshelp.com/apps/intune-compliance-baseline) and Conditional Access make sure only healthy devices reach company data.
