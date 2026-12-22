---
title: "IT End-of-Support Dates 2027: Every Deadline by Month"
slug: it-end-of-support-dates
excerpt: "2027 starts with a crunch: Windows Server 2016, System Center 2016 and the UK's copper phone network all end in January. Here's every 2027 IT deadline we've checked, month by month, with what each one means and what to do first."
inShort: "The big 2027 IT deadlines: Windows Server 2016, System Center 2016 and Windows 10 Enterprise LTSC 2021 (11–12 January), the UK PSTN switch-off (31 January), 100-day TLS certificates (15 March), the last SQL Server 2014 ESUs (12 July), vSphere 8, SQL Server 2017 and Windows 11 24H2 Enterprise (11–12 October), and the EU Cyber Resilience Act (11 December)."
category: sysadmin
tags: [windows, governance, compliance]
seoTitle: "IT End-of-Support Dates 2027 by Month | Techies Help"
metaDescription: "Every 2027 IT deadline by month: Windows Server 2016, System Center 2016, SQL Server 2017, vSphere 8, UK PSTN, 100-day TLS and the EU CRA, with sources."
relatedApp: it-deadline-calendar
keyTakeaways:
  - "January 2027 is the crunch: Windows Server 2016, System Center 2016, Windows 10 Enterprise LTSC 2021 and the UK PSTN all end within three weeks."
  - "End of support doesn't stop software working; it stops the security fixes."
  - "Windows Server 2016 has paid Extended Security Updates to January 2030. SQL Server 2017 had no ESU offer as of December 2026."
  - "Public TLS certificates drop to a 100-day maximum on 15 March 2027, so manual renewal becomes a monthly job."
  - "vSphere 8 general support ends on 11 October 2027, the same week as SQL Server 2017 and Windows 11 24H2 Enterprise."
faqs:
  - question: "What reaches end of support in January 2027?"
    answer: "On 11 January, the System Center 2016 suite, BizTalk Server 2016, Host Integration Server 2016, Dynamics NAV 2017 and Team Foundation Server 2017. On 12 January, Windows Server 2016 (including Hyper-V Server 2016, IIS 10 and WSUS on 2016), Windows Storage Server 2016, .NET Framework 4.6.2 and Windows 10 Enterprise LTSC 2021."
  - question: "What's the difference between end of support and end of servicing?"
    answer: "End of support applies to products on Microsoft's Fixed Lifecycle Policy, like Windows Server and SQL Server: after it, there are no security updates, fixes or assisted support. End of servicing applies to products on the Modern Policy, like Windows 11 versions: that version stops getting updates, but moving to the next version keeps you supported."
  - question: "Is there an extension for Windows Server 2016?"
    answer: "Yes. Microsoft sells Extended Security Updates for Windows Server 2016 Standard and Datacenter, for up to three years to January 2030, through Azure Arc or Volume Licensing. They're security updates only, and each year costs the full licence price."
  - question: "Does SQL Server 2017 get Extended Security Updates?"
    answer: "Microsoft hadn't announced any as of December 2026: its ESU page listed SQL Server 2014 and 2016 only. Plan to upgrade SQL Server 2017 before 12 October 2027."
  - question: "What happens to Entra Connect Sync on 7 April 2027?"
    answer: "Microsoft says every Entra Connect Sync server must be on version 2.6.84.0 or later and use application-based authentication by 7 April 2027. On a server that doesn't meet both, all synchronisation services fail until it's upgraded, so changes in Active Directory stop reaching Entra ID."
  - question: "Will software stop working when support ends?"
    answer: "No. It keeps running, but new vulnerabilities aren't fixed, vendors stop supporting it, and frameworks such as Cyber Essentials expect software to be supported."
---

# IT End-of-Support Dates 2027: Every Deadline by Month

Most IT deadlines arrive one at a time. 2027 front-loads them: three of the biggest land within three weeks of each other in January. This page lists every 2027 date we've checked against the vendor's or regulator's own page, by month, so you can see what's coming and plan the work in order.

**End of support doesn't switch anything off.** Software keeps running, but security fixes stop, the vendor stops helping, and frameworks such as Cyber Essentials expect software to be supported. That's the risk you're planning around.

## January 2027

**11 January**, end of support (Microsoft's [Ending Support in 2027](https://learn.microsoft.com/en-us/lifecycle/end-of-support/end-of-support-2027)):
- System Center 2016: Data Protection Manager, Operations Manager, Orchestrator, Service Manager and Virtual Machine Manager
- BizTalk Server 2016, Host Integration Server 2016, Dynamics NAV 2017
- Visual Studio Team Foundation Server 2017

**12 January**, end of support:
- **Windows Server 2016**, with Hyper-V Server 2016, IIS 10, WSUS and Windows Defender on 2016, and Windows Storage Server 2016. Paid [Extended Security Updates](https://learn.microsoft.com/en-us/lifecycle/products/windows-server-2016) run to 8 January 2030. Our guides cover [upgrading to Windows Server 2025](https://techieshelp.com/guides/windows-server-2016-upgrade-2025) and [buying ESUs through Azure Arc](https://techieshelp.com/guides/windows-server-2016-esu-azure-arc).
- **Windows 10 Enterprise LTSC 2021**
- .NET Framework 4.6.2, and System Center Configuration Manager LTSB 1606

Visual Studio 2022 and Windows 10 IoT Enterprise LTSC 2021 move from mainstream to extended support the same day. That's a normal stage, so they still get security updates.

**31 January**: BT retires the UK [PSTN copper phone network](https://www.gov.uk/guidance/telecommunications-modernisation-connectivity-timeline). Alarms, lift lines, card terminals and door entry are the devices that get missed; see [UK PSTN switch-off 2027](https://techieshelp.com/articles/uk-pstn-switch-off).

## March 2027

**15 March**: publicly trusted TLS certificates issued from this date can be valid for at most **100 days**, down from 200. It's the second step of [CA/Browser Forum ballot SC-081v3](https://cabforum.org/2025/04/11/ballot-sc081v3-introduce-schedule-of-reducing-validity-and-data-reuse-periods/), which ends at 47 days from 15 March 2029. If anyone still renews certificates by hand, automate it this year.

**15 and 31 March**: a batch of Azure retirements, including Azure Front Door (classic), the Azure AI Content Moderator and Windows Server 2022 on AKS. Microsoft's 2027 list has the full set.

## April 2027

**7 April**: every Microsoft Entra Connect Sync server must run version **2.6.84.0 or later** and use **application-based authentication** (a certificate-backed app identity instead of the old sync account's password). Microsoft's hardening notice says all synchronisation services fail on any server that doesn't meet both, until it's upgraded. Upgrade each server, then run the wizard's *Configure application-based authentication to Microsoft Entra ID* task. Microsoft also suggests eligible organisations consider moving to [Entra Cloud Sync](https://techieshelp.com/guides/entra-connect-cloud-sync).

**13 April**: Visual Studio 2017 reaches end of support. The System Center 2022 products move to extended support.

## July 2027

**12 July**: the third and final year of SQL Server 2014 Extended Security Updates ends. There's no further paid extension, so any SQL Server 2014 instance left after this date gets no security updates at all.

## September 2027

**3 September**: Microsoft retires Teams Displays. **30 September**: Automanage for Virtual Machines retires.

## October 2027

**11 October**: VMware [vSphere 8 general support ends](https://broadcomcms-software.wolkenservicedesk.com/wolken-support/kbsearch/article?articleId=459135) for ESXi 8, vCenter 8 and vSAN 8. That means no more patches or security fixes from Broadcom. If you're considering leaving VMware rather than upgrading, start the assessment now: migrations take months.

**12 October**:
- **SQL Server 2017** reaches end of support. As of December 2026, Microsoft's [Extended Security Updates page](https://www.microsoft.com/windows-server/extended-security-updates) offered no ESUs for it, so treat this as a hard date.
- **Windows 11 Enterprise and Education, version 24H2** reaches end of servicing. Devices need to be on a later version by then; under the Modern Policy, moving up keeps them supported. The free [Windows 11 & Autopilot Readiness Checker](https://techieshelp.com/apps/windows11-readiness) helps spot older PCs that may struggle with an upgrade.

## December 2027

**11 December**: the main obligations of the [EU Cyber Resilience Act](https://commission.europa.eu/news-and-media/news/safer-and-more-secure-digital-products-2026-09-11_en) apply to products with digital elements sold in the EU. Its vulnerability and incident reporting duties already apply from 11 September 2026. It matters most if you make or sell software or connected devices.

## Exchange Online: SMTP AUTH Basic authentication

This one starts at the end of December 2026: Exchange Online turns SMTP AUTH Basic authentication off by default for existing tenants, and Microsoft plans to announce a final removal date in the second half of 2027. Scanners and apps that send mail with a stored password need moving first; see [our guide](https://techieshelp.com/guides/exchange-online-smtp-auth-basic). While you're changing how mail is sent, the free [Domain Health Check](https://techieshelp.com/apps/domain-health-check) grades your domain's SPF, DKIM and DMARC in one go.

## What the terms mean

| Term | What it means |
|---|---|
| **Mainstream → extended support** | A normal stage for Fixed Lifecycle products: security updates continue, but no new features or free non-security fixes. |
| **End of support** (Fixed Lifecycle) | No more security updates, fixes or assisted support. |
| **End of servicing** (Modern Policy) | That version stops getting updates; moving to a newer version keeps you supported. |
| **Retirement** | A cloud service or feature is switched off. Unlike end of support, it really does stop working. |
| **Extended Security Updates (ESU)** | A paid, time-limited bridge of security updates only, for some products. Not every product has one. |

## What to do first

1. **Inventory.** List every server, database, hypervisor, device and certificate against the dates above. You can't plan what you haven't found.
2. **Sort by date and by extension.** Items with no paid extension (SQL Server 2017, SQL Server 2014 after July, the PSTN) come first. The PSTN's only fallback is a limited emergency service for single lines, and ISDN has none.
3. **Decide per item:** upgrade, replace, retire or (where it exists) buy ESUs while you finish.
4. **Book the work into the calendar** well before each date. Upgrades and migrations need testing windows and change approvals.
5. **Recheck this page.** Vendors add and move dates during the year, and we update it as they do.

## Sources

- Microsoft Learn, [Ending Support in 2027](https://learn.microsoft.com/en-us/lifecycle/end-of-support/end-of-support-2027) and [Windows Server 2016 lifecycle](https://learn.microsoft.com/en-us/lifecycle/products/windows-server-2016)
- Microsoft Learn, [Hardening update to Microsoft Entra Connect Sync](https://learn.microsoft.com/en-us/entra/identity/hybrid/connect/harden-update-ad-fs-pingfederate)
- Microsoft, [Extended Security Updates for SQL Server and Windows Server](https://www.microsoft.com/windows-server/extended-security-updates)
- Broadcom, [End of General Support for vSphere 8.0](https://broadcomcms-software.wolkenservicedesk.com/wolken-support/kbsearch/article?articleId=459135)
- GOV.UK, [Telecommunications modernisation connectivity timeline](https://www.gov.uk/guidance/telecommunications-modernisation-connectivity-timeline)
- CA/Browser Forum, [Ballot SC081v3](https://cabforum.org/2025/04/11/ballot-sc081v3-introduce-schedule-of-reducing-validity-and-data-reuse-periods/)
- European Commission, [Safer and more secure digital products](https://commission.europa.eu/news-and-media/news/safer-and-more-secure-digital-products-2026-09-11_en) (11 September 2026)
