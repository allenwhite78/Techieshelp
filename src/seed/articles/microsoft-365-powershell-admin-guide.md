---
title: "Microsoft 365 PowerShell in 2026: Graph, Exchange Online and the Modules That Replaced MSOnline"
slug: microsoft-365-powershell-admin-guide
excerpt: "MSOnline and AzureAD are retired, Graph permissions are confusing, and every admin task seems to need a different module. Here's how Microsoft 365 PowerShell works now, the modules you need, and safe habits for scripts that change things."
inShort: "The MSOnline and AzureAD PowerShell modules are retired, so use Microsoft Graph PowerShell and ExchangeOnlineManagement instead. Connect to Graph with only the scopes a task needs rather than Directory.ReadWrite.All, use -WhatIf for a dry run, check the result and disconnect when you’re done."
category: sysadmin
tags: [powershell, exchange, microsoft-365, identity]
seoTitle: "Microsoft 365 PowerShell After MSOnline | Techies Help"
metaDescription: "MSOnline and AzureAD are retired. The Microsoft 365 PowerShell modules to use now, least-privilege Graph scopes and safe habits for admin scripts."
relatedApp: powershell-admin-builder
keyTakeaways:
  - "MSOnline and AzureAD PowerShell are retired. Use Microsoft Graph PowerShell and ExchangeOnlineManagement."
  - "Connect to Graph with only the scopes a task needs, not Directory.ReadWrite.All for everything."
  - "Use -WhatIf for a dry run, check the result, and disconnect when you're done."
faqs:
  - question: "Should I use MSOnline or AzureAD PowerShell?"
    answer: "No. Both modules are retired. Use Microsoft Graph PowerShell (Microsoft.Graph) for users, groups and licences, and ExchangeOnlineManagement for mailboxes."
  - question: "What is the difference between Send As and Send on Behalf?"
    answer: "Send As makes the message look as if it came from the mailbox itself. Send on Behalf shows 'Jane on behalf of Sales', so recipients can see who actually sent it."
  - question: "Can a shared mailbox be used without a licence?"
    answer: "Yes, as long as it's under 50 GB and has no archive or litigation hold. Users who access it need their own licence."
---

# Microsoft 365 PowerShell in 2026: What Replaced MSOnline

If your Microsoft 365 scripts start with `Connect-MsolService` or `Connect-AzureAD`, they've stopped working, or soon will. Microsoft retired both modules, and the replacement, Microsoft Graph PowerShell, works quite differently.

Meanwhile, admin tasks are spread across half a dozen modules, each with its own connection command and permission model. Granting someone access to a shared mailbox needs Exchange Online PowerShell. Assigning their licence needs Graph. Adding them to a Team needs the Teams module.

> **Get ready-to-run scripts:** The free [M365 & Exchange PowerShell Builder](https://techieshelp.com/apps/powershell-admin-builder) has over 120 admin tasks across Exchange, Entra ID, licences, Intune, Teams, SharePoint and Purview. Pick one, fill in the details and copy a script that connects, makes the change, checks it and disconnects.

## The modules you need now

| Area | Module | Connect with |
|---|---|---|
| Users, groups, licences, Entra ID, Intune, reports | `Microsoft.Graph` | `Connect-MgGraph` |
| Mailboxes, permissions, transport rules | `ExchangeOnlineManagement` | `Connect-ExchangeOnline` |
| Purview (Security & Compliance) | `ExchangeOnlineManagement` | `Connect-IPPSSession` |
| Teams and Teams Phone | `MicrosoftTeams` | `Connect-MicrosoftTeams` |
| SharePoint and OneDrive | `Microsoft.Online.SharePoint.PowerShell` | `Connect-SPOService` |

Install them once, in PowerShell 7:

```powershell
Install-Module Microsoft.Graph -Scope CurrentUser
Install-Module ExchangeOnlineManagement -Scope CurrentUser
```

## Graph: ask for only what you need

The biggest change from MSOnline is **permission scopes**. When you connect to Graph, you request specific permissions, and you (and the app) must be allowed to have them:

```powershell
Connect-MgGraph -Scopes "User.ReadWrite.All","Organization.Read.All"
```

It's tempting to connect with `Directory.ReadWrite.All` for everything. Don't. Request the **least privilege** the task needs: `User.Read.All` to report on users, `User.ReadWrite.All` to change them, `Group.ReadWrite.All` for groups. It limits the damage a mistake, or a stolen session, can do.

For unattended scripts, use an **app registration with certificate authentication** or a **managed identity**, not a stored password.

## Common tasks, the modern way

**Assign a licence (Graph):**

```powershell
$sku = Get-MgSubscribedSku -All | Where-Object SkuPartNumber -eq "SPB"   # Business Premium
Set-MgUserLicense -UserId jane@contoso.com -AddLicenses @{SkuId = $sku.SkuId} -RemoveLicenses @()
```

**Give Full Access to a shared mailbox (Exchange Online):**

```powershell
Add-MailboxPermission -Identity sales@contoso.com -User jane@contoso.com -AccessRights FullAccess -AutoMapping $true
```

**Send As vs Send on Behalf:** *Send As* makes the message appear to come from the mailbox itself. *Send on Behalf* shows "Jane on behalf of Sales", so recipients can see who actually sent it.

```powershell
Add-RecipientPermission -Identity sales@contoso.com -Trustee jane@contoso.com -AccessRights SendAs
Set-Mailbox -Identity sales@contoso.com -GrantSendOnBehalfTo @{Add="jane@contoso.com"}
```

**Auto-mapping** adds a mailbox to the user's Outlook automatically. It's convenient, but for very large mailboxes, or ones with many delegates, it can slow Outlook down. Turn it off with `-AutoMapping $false` where that's a problem.

**Shared mailboxes** don't need a licence as long as they're under 50 GB and have no archive or litigation hold. The users accessing them need their own licences.

## Safe habits for scripts that change things

1. **Dry run first.** Many Exchange and Graph cmdlets support `-WhatIf`. Use it the first time.
2. **Check the result.** After a change, read it back, for example with `Get-MailboxPermission`, rather than assuming it worked.
3. **Keep an undo.** For permission changes, know the matching `Remove-` command before you run the `Add-`.
4. **Disconnect when finished:** `Disconnect-MgGraph` and `Disconnect-ExchangeOnline -Confirm:$false`. Don't leave privileged sessions open.
5. **Log what you changed**, especially for bulk changes driven by a CSV.
6. **Validate input.** One typo in a UPN in a bulk script can apply a change to the wrong person, or fail silently.

## Bulk changes

Most real admin work is bulk work: onboarding a team, offboarding leavers, fixing permissions after a restructure. Drive scripts from a CSV, test on one or two rows, then run the rest, logging each row's result.

## How the M365 & Exchange PowerShell Builder helps

The [M365 & Exchange PowerShell Builder](https://techieshelp.com/apps/powershell-admin-builder) turns admin tasks into reliable scripts:

- **Over 120 admin tasks** across Exchange, Entra ID, licences, Intune, Teams and Teams Phone, SharePoint and OneDrive, Purview, security response and usage reports, with search to find the one you need.
- **Ready to run:** each script connects to exactly the services the task needs (Graph with least-privilege scopes, Exchange, Security & Compliance, Teams or SharePoint), makes the change, checks the result and disconnects.
- **Safe by default:** undo any permission with one tick, and add `-WhatIf` for a dry run.
- **Private:** the addresses you type stay in your browser; the share link only includes the task.

## Stop hunting for the right cmdlet

The modules have changed, but the jobs haven't. Get the right script for the task, run it safely, and get back to the queue.

**[Open the M365 & Exchange PowerShell Builder →](https://techieshelp.com/apps/powershell-admin-builder)**

Working out which licence a user needs? Try the [Microsoft 365 Licence Comparison](https://techieshelp.com/apps/m365-license-matrix). Securing sign-in? Use the [Conditional Access Policy Planner](https://techieshelp.com/apps/conditional-access-planner).
