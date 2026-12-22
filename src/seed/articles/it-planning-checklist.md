---
title: "IT Planning Checklist 2027: What to Do, Quarter by Quarter"
slug: it-planning-checklist
excerpt: "A practical 2027 checklist for IT teams: what to finish before January's deadlines, what to start in spring so October doesn't hurt, and the monthly and quarterly checks that keep the year on track. Every item links to a guide, a tool or a dated source."
inShort: "Plan 2027 backwards from its deadlines. Finish Windows Server 2016, PSTN and SMTP AUTH work in the first quarter, and automate certificate renewal before the 100-day limit on 15 March. Start SQL Server 2017, vSphere 8 and Windows 11 24H2 projects by the summer, because all three end on 11–12 October. If you make software, prepare for the EU Cyber Resilience Act's 11 December date."
category: leadership
tags: [governance, windows, compliance]
seoTitle: "IT Planning Checklist 2027 by Quarter | Techies Help"
metaDescription: "A 2027 IT planning checklist by quarter: Windows Server 2016, the UK PSTN switch-off, 100-day TLS, SQL Server 2017, vSphere 8, Windows 11 24H2 and the EU CRA."
relatedApp: domain-health-check
keyTakeaways:
  - "January is the crunch: Windows Server 2016 (12 January) and the UK PSTN (31 January) need to be finished, not started."
  - "Automate certificate renewal before 15 March 2027, when public TLS certificates drop to 100 days."
  - "SQL Server 2017, vSphere 8 and Windows 11 24H2 Enterprise all end on 11–12 October 2027: start those projects by early summer."
  - "SQL Server 2014's last Extended Security Updates end on 12 July 2027, with no further extension."
  - "Monthly patching and a quarterly check of domains, backups and certificates keep the rest of the year from surprising you."
faqs:
  - question: "What are the biggest IT deadlines in 2027?"
    answer: "Windows Server 2016 (12 January), the UK PSTN switch-off (31 January), 100-day TLS certificates (15 March), the last SQL Server 2014 ESUs (12 July), vSphere 8, SQL Server 2017 and Windows 11 24H2 Enterprise (11–12 October) and the EU Cyber Resilience Act (11 December)."
  - question: "Which 2027 deadlines have no paid extension?"
    answer: "SQL Server 2017 (no ESUs announced as of December 2026), SQL Server 2014 after July 2027 (its last ESU year), and the UK PSTN switch-off, where ISDN has no fallback and single lines get only a limited emergency service. Plan those first."
  - question: "When should I start a project for an October 2027 deadline?"
    answer: "By early summer. Upgrades need an inventory, testing with application owners, change approval and maintenance windows, and Q3 holidays slow everything down."
  - question: "How often is this checklist updated?"
    answer: "Whenever a vendor or regulator announces or moves a 2027 date. The dates come from the same checked sources as our 2027 end-of-support page and the IT Calendar."
---

# IT Planning Checklist 2027: What to Do, Quarter by Quarter

[IT end-of-support dates 2027](https://techieshelp.com/articles/it-end-of-support-dates) lists what ends and when. This page turns those dates into work: what to have finished by each point in the year, and what to start early so it doesn't become a crisis. Every date links to a source or to one of our pages that cites it. The free [IT Calendar](https://techieshelp.com/apps/it-deadline-calendar) puts the same dates in your own calendar with reminders.

## Before January: finish, don't start

These dates are close enough that the work should already be under way.

- **Exchange Online SMTP AUTH Basic** is off by default from the end of December 2026. Move scanners and apps that send with a stored password: [SMTP AUTH Basic switch-off guide](https://techieshelp.com/guides/exchange-online-smtp-auth-basic).
- **Windows Server 2016** ends on 12 January 2027. Upgrade ([to Windows Server 2025](https://techieshelp.com/guides/windows-server-2016-upgrade-2025)), migrate, or buy [ESUs through Azure Arc](https://techieshelp.com/guides/windows-server-2016-esu-azure-arc) to cover the gap. System Center 2016 ends the day before.
- **UK PSTN** closes on 31 January 2027. Find every alarm, lift line, card terminal, door entry and fax line still on copper: [UK PSTN switch-off 2027](https://techieshelp.com/articles/uk-pstn-switch-off).
- **Secure Boot 2023 certificates:** Microsoft's 2011 certificates began expiring in June 2026. If your managed Windows devices haven't moved to the 2023 certificates, plan it model by model with Intune.

## January to March: certificates and inventory

- **Automate certificate renewal** before 15 March 2027, when publicly trusted TLS certificates drop to a 100-day maximum. Let's Encrypt moves to 64-day certificates by default on 10 February 2027. Read [TLS certificates in 2027](https://techieshelp.com/articles/tls-certificates-100-day-limit), then follow the [certificate renewal guide](https://techieshelp.com/guides/automate-certificate-renewal).
- **Upgrade Entra Connect Sync** before 7 April 2027. Every Connect Sync server needs version 2.6.84.0 or later and application-based authentication, or directory synchronisation stops until it's fixed. Microsoft suggests considering [Entra Cloud Sync](https://techieshelp.com/guides/entra-connect-cloud-sync) where it fits. The details are on our [IT end-of-support dates 2027](https://techieshelp.com/articles/it-end-of-support-dates) page.
- **Build one inventory** of servers, databases, hypervisors, Windows versions and certificates, each with an owner and the date it goes out of support. Every later item depends on it.
- **Check your domains.** While certificates and mail are on the list, run the free [Domain Health Check](https://techieshelp.com/apps/domain-health-check) on each domain for SPF, DKIM, DMARC, DNSSEC and CAA in one go.
- **Budget for the October work** (licences, new servers, consultancy) now, before budgets close.

## April to June: start the October projects

Three big deadlines land in the same week in October. Starting them in spring leaves room for testing and for things going wrong.

- **SQL Server 2017** ends on 12 October 2027, with no ESUs announced. Assess each database and plan the move: [SQL Server 2017 to 2025 guide](https://techieshelp.com/guides/sql-server-2017-upgrade).
- **VMware vSphere 8** general support ends on 11 October 2027. Decide between upgrading and leaving VMware now, because migrations take months. The free [VMware Exit Calculator](https://techieshelp.com/apps/vmware-exit-calculator) compares the options.
- **Windows 11 Enterprise and Education 24H2** reaches end of servicing on 12 October 2027. Run a pilot feature update to a later version: [Windows 11 24H2 with Intune guide](https://techieshelp.com/guides/windows-11-24h2-feature-update-intune).
- **SQL Server 2014:** the last year of Extended Security Updates ends on 12 July 2027. Anything still on 2014 needs to move by then, as there's no further extension.

## July to September: deliver

- Move SQL Server 2014 workloads off before **12 July**.
- Run the SQL Server 2017, vSphere and Windows 11 projects in waves, pilot first, around the summer holidays.
- **If you make or sell software or connected devices in the EU,** check that your Cyber Resilience Act reporting process works. The 24-hour early warning duty has applied since 11 September 2026: [EU Cyber Resilience Act 2027](https://techieshelp.com/articles/eu-cyber-resilience-act).

## October to December: close out

- Confirm nothing is left on SQL Server 2017, vSphere 8 or Windows 11 24H2 Enterprise by **11–12 October**.
- **EU Cyber Resilience Act:** the product rules (security requirements, SBOMs, support periods, CE marking) apply from **11 December 2027**.
- Retire the old servers you kept as fallbacks, once their owners have signed off.
- Start the 2028 list: rerun the inventory against next year's dates.

## Every month and every quarter

- **Monthly:** review [Patch Tuesday](https://techieshelp.com/patch-tuesday) and patch in rings, pilot first.
- **Monthly:** check certificate renewals ran. With 100-day certificates, a failed renewal shows up within weeks.
- **Quarterly:** test a backup restore, re-run the Domain Health Check, and recheck the [2027 dates page](https://techieshelp.com/articles/it-end-of-support-dates) for anything new or moved.

## Where the dates come from

Every date here is from the vendor's or regulator's own page and is cited on our [IT end-of-support dates 2027](https://techieshelp.com/articles/it-end-of-support-dates) page. The 2027 guides cite the same sources step by step. When a vendor adds or moves a 2027 date, we update this checklist.
