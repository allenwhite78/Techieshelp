---
title: "Joiners, Movers and Leavers: An IT Access Checklist That Works"
slug: joiners-movers-leavers-process
excerpt: "Most access problems come from the JML process: new starters waiting for accounts, movers keeping old permissions, leavers whose access lives on. Here's a checklist for each stage, including Microsoft 365."
inShort: "Base access on roles and groups so joiners get the right access on day one and movers lose what they no longer need. For leavers, disable the account and revoke sessions at the agreed moment, then deal with the mailbox, OneDrive, licences and devices, and review movers so access doesn’t build up."
category: security
tags: [identity, microsoft-365]
seoTitle: "Joiners, Movers and Leavers IT Checklist | Techies Help"
metaDescription: "A joiners, movers and leavers checklist for IT: accounts, groups, licences, devices, mailboxes and OneDrive, urgent leavers, and Microsoft 365 PowerShell."
relatedApp: jml-access-checklist
keyTakeaways:
  - "Base access on roles and groups so joiners get the right access on day one and movers lose what they no longer need."
  - "For leavers, disable the account and revoke sessions at the agreed moment, then handle mailbox, OneDrive, licences and devices."
  - "Movers are the forgotten stage: without a review, people accumulate access over the years."
faqs:
  - question: "Should leavers' accounts be deleted straight away?"
    answer: "No. Disable first, keep the account for a short agreed period for handover and investigation, then delete. Deleting immediately can also start the clock on deleting their OneDrive and mailbox."
  - question: "What's different for an urgent or hostile leaver?"
    answer: "Coordinate with HR so access is cut at the moment they're told: disable, revoke sessions, reset the password, remove MFA methods and block devices before or during the meeting."
  - question: "Who should own JML?"
    answer: "HR owns the trigger (start date, role change, leaving date); line managers confirm access; IT carries it out; application owners review access to their systems."
---

# Joiners, Movers and Leavers: An IT Access Checklist That Works

Identity is now the main security perimeter, and the joiners, movers and leavers (JML) process controls it. A slow joiner process frustrates new starters; a weak leaver process leaves former staff with access to email, files and systems.

> **Build a checklist:** The free [Joiner, Mover & Leaver Checklist](https://techieshelp.com/apps/jml-access-checklist) produces step-by-step checklists for a role, with owners, timings and the Microsoft Graph and Exchange Online PowerShell for each step.

## Joiners

- **Trigger from HR** with enough notice: ideally a week before the start date.
- **Create the account** with consistent naming, manager and department set.
- **Add role-based groups**, which grant licences, apps, Teams, SharePoint sites and distribution lists automatically.
- **Prepare the device:** Autopilot or equivalent, assigned and ready.
- **MFA from day one:** a Temporary Access Pass lets them register methods securely on first sign-in.
- **Confirm with the manager** that access matches the role.

## Movers

The stage most often skipped. When someone changes role:

- **Add** the new role's groups.
- **Remove** the old role's groups after an agreed handover period, rather than leaving them forever.
- **Review** application access and shared mailbox permissions.
- **Update** manager, department and job title, which other processes rely on.

Without this, long-serving staff end up with access to everything they've ever touched, which is a gift to an attacker who compromises their account.

## Leavers

**On the last day, at the agreed time:**

1. Disable the account and **revoke all sessions** (disabling alone doesn't end existing sessions immediately).
2. Remove MFA methods and reset the password.
3. Remove from privileged roles and groups.
4. Wipe or retire mobile devices; collect laptops.

**Then, within days:**

5. **Mailbox:** convert to a shared mailbox and grant the manager access, or set an auto-reply and forwarding for an agreed period.
6. **OneDrive:** give the manager access to hand over files before the retention period ends.
7. **Licences:** remove them once the mailbox and OneDrive are dealt with.
8. **Other systems:** remove access to SaaS apps, VPN, building access and anything not connected to single sign-on.
9. **Shared credentials** the person knew: rotate them.

**After the retention period:** delete the account.

## Urgent leavers

For dismissals or anyone likely to cause harm, cut access at the moment HR informs them: everything in the first list, done in the minutes before or during the meeting.

## Useful Microsoft 365 commands

```powershell
Update-MgUser -UserId $upn -AccountEnabled:$false
Revoke-MgUserSignInSession -UserId $upn
Set-Mailbox -Identity $upn -Type Shared
Add-MailboxPermission -Identity $upn -User $manager -AccessRights FullAccess
```

## Review regularly

Quarterly access reviews for privileged and sensitive groups (Entra ID access reviews can automate this) catch what the process misses.

**[Open the Joiner, Mover & Leaver Checklist →](https://techieshelp.com/apps/jml-access-checklist)**

Deciding whether a leaver's mailbox should be shared or a group? See the [Shared Mailbox vs Group vs DL Chooser](https://techieshelp.com/apps/mailbox-type-chooser). Running the commands in bulk? Use the [M365 & Exchange PowerShell Builder](https://techieshelp.com/apps/powershell-admin-builder).
