---
title: "UK Data Retention Schedules: Periods, Sources and Deletion"
slug: uk-data-retention-schedule
excerpt: "UK GDPR says keep personal data no longer than necessary, but other laws set minimums for payroll, tax, holiday and health and safety records. Here's how to build a retention schedule that satisfies both, and how to make deletion actually happen."
inShort: "UK law sets some retention minimums, such as payroll records for 3 years after the tax year and, since 6 April 2026, holiday and holiday pay records for six years, but most periods are your own decision that you must justify. Automate deletion with scheduled jobs and storage lifecycle rules, because a schedule nobody enforces is worse than none."
category: data
tags: [compliance, governance]
seoTitle: "UK Data Retention Schedule and Deletion | Techies Help"
metaDescription: "Build a UK data retention schedule: statutory periods for HR, payroll, tax and safety records, UK GDPR storage limitation, and automating deletion."
relatedApp: data-retention-planner
keyTakeaways:
  - "Some periods are legal minimums (payroll 3 years after the tax year, minimum wage and holiday records 6 years); most are your own decision that you must justify."
  - "Since 6 April 2026 employers must keep adequate holiday and holiday pay records for six years."
  - "A schedule nobody enforces is worse than none. Automate deletion with scheduled jobs and storage lifecycle rules."
faqs:
  - question: "Can I keep everything for seven years to be safe?"
    answer: "Not for personal data. UK GDPR's storage limitation principle means you need a reason for each period. Six years after a relationship ends is often justified by the limitation period; seven years for everything usually isn't."
  - question: "Do I need to delete data from backups?"
    answer: "You don't usually need to edit backups, but they must expire on a defined cycle, be protected and not be used for anything else. If you restore one, re-apply deletions before using the data."
  - question: "Is anonymisation the same as deletion?"
    answer: "Truly anonymised data isn't personal data, so it can be kept. But removing names and emails often leaves people identifiable from postcodes, dates and rare combinations. That's pseudonymised, and still personal data."
---

# UK Data Retention Schedules: Periods, Sources and Deletion

A retention schedule lists every kind of record you hold, how long you keep it, when the clock starts and what happens at the end. It answers two opposite pressures. Some laws say you must keep records for a minimum time. UK GDPR says you mustn't keep personal data longer than you need.

> **Build yours:** The free [Data Retention & Deletion Planner](https://techieshelp.com/apps/data-retention-planner) has UK periods with sources, flags periods that are too short or too long, and writes deletion SQL and S3 or Azure lifecycle rules.

## Statutory minimums

These come from specific laws, so keeping records for less time is a breach:

- **PAYE and payroll records:** 3 years from the end of the tax year (many keep 6).
- **National Minimum Wage records:** 6 years, since April 2021.
- **Holiday and holiday pay records:** 6 years from when they're made, a new duty from 6 April 2026 under the Employment Rights Act 2025.
- **Working time records:** 2 years.
- **VAT records and company accounting records:** 6 years for HMRC purposes.
- **Customer due diligence under the Money Laundering Regulations:** 5 years after the relationship ends, then delete.
- **Accident book and RIDDOR records:** 3 years.
- **COSHH exposure and health surveillance records:** 40 years.

## Common practice

For most records the law sets no period, and you choose one you can justify. Widely used periods include:

- **Personnel files:** 6 years after employment ends, matching the time limit for contract claims (5 in Scotland).
- **Unsuccessful applicants:** 6 to 12 months. The employment tribunal time limit is being extended from three to six months, so six months leaves little margin.
- **Right to work copies:** 2 years after employment ends, per Home Office guidance.
- **CCTV:** about 30 days unless footage is needed for an incident.
- **Marketing contacts:** while consent is valid and they engage, often reviewed after two years.

Write down the reason for each period. That reasoning is what the ICO will ask for.

## When the clock starts

Retention counts from an event, not always from when a record was created: the end of the tax year, the day someone leaves, the last order, the end of a contract. Your deletion jobs need a column that holds that date.

This matters for object storage. S3 and Azure lifecycle rules count from when a file was written, so they suit logs and CCTV but not records that expire a set time after someone leaves.

## Making deletion happen

1. **Database tables:** a monthly job deletes or anonymises rows past their date, skipping anything under legal hold. Test with a count first.
2. **Files:** lifecycle rules expire objects and old versions automatically.
3. **Backups:** short retention, documented in your privacy notice.
4. **Everything else:** SharePoint libraries, mailboxes and paper go on a manual checklist with an owner.

## Review it

Laws change. The 2026 holiday records duty arrived with little notice. Review the schedule every year, and when you add a new system, add it to the schedule before it goes live.

*This is general information, not legal advice. Your sector, contracts or regulator may require longer periods.*
