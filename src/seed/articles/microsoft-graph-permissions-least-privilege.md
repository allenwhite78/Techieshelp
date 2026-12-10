---
title: "Microsoft Graph Permissions: Delegated vs Application, Least Privilege"
slug: microsoft-graph-permissions-least-privilege
excerpt: "Scripts and apps that call Microsoft Graph often ask for far more than they need: Directory.ReadWrite.All for a job that reads a calendar. Here's how delegated and application permissions work and how to scope them down."
inShort: "Delegated Microsoft Graph permissions act as the signed-in user and can’t exceed their rights, while application permissions act across the whole tenant. Pick the narrowest permission for each call, such as User.Read.All rather than Directory.ReadWrite.All, and scope app access further with Sites.Selected and RBAC for Applications."
category: microsoft-365
tags: [identity, security, dev-utilities]
seoTitle: "Microsoft Graph Permissions: Least Privilege | Techies Help"
metaDescription: "Microsoft Graph permissions explained: delegated vs application, admin consent, least-privilege scopes for common calls, Sites.Selected and Exchange RBAC."
relatedApp: graph-permission-finder
keyTakeaways:
  - "Delegated permissions act as the signed-in user and can't exceed their rights; application permissions act as the app across the whole tenant."
  - "Pick the narrowest permission for each call, such as User.Read.All rather than Directory.ReadWrite.All."
  - "Scope application access further with Sites.Selected for SharePoint and RBAC for Applications in Exchange Online."
faqs:
  - question: "What needs admin consent?"
    answer: "All application permissions, and delegated permissions that reach beyond the user's own data (for example reading all users' profiles) or that your tenant's consent settings restrict."
  - question: "Why can my script read every mailbox?"
    answer: "Application permissions such as Mail.Read apply to every mailbox in the tenant. Use Exchange Online RBAC for Applications to limit the app to specific mailboxes."
  - question: "Should apps use client secrets?"
    answer: "Prefer certificates or managed identities. Secrets are easy to leak and must be rotated; managed identities need no stored credential at all."
---

# Microsoft Graph Permissions: Delegated vs Application, Least Privilege

Microsoft Graph is the API behind Microsoft 365 and Entra ID, and every script, integration and automation that uses it needs permissions. Granting too much is easy, because the broad permissions always work.

> **Look up a call:** The free [Microsoft Graph Permission Finder](https://techieshelp.com/apps/graph-permission-finder) shows the least-privileged delegated and application permissions for about 50 common calls, whether admin consent is needed, and the matching PowerShell.

## Delegated vs application

| | Delegated | Application |
|---|---|---|
| Acts as | The signed-in user | The app itself |
| Scope | What the permission allows **and** the user can access | Everything the permission allows, tenant-wide |
| Used by | Interactive apps, admin scripts run by a person | Background jobs, daemons, integrations |
| Consent | User or admin, depending on the permission | Always admin |

Application permissions are far more powerful: `Mail.Read` as an application permission can read **every** mailbox.

## Choosing the narrowest permission

| Job | Least privileged |
|---|---|
| Read the signed-in user's profile | `User.Read` (delegated) |
| List all users | `User.Read.All` |
| Read group membership | `GroupMember.Read.All` |
| Read a user's calendar | `Calendars.Read` (or `Calendars.ReadBasic` for free/busy-style detail) |
| Send mail as one mailbox | `Mail.Send` scoped with Exchange RBAC |
| Read sign-in logs | `AuditLog.Read.All` |
| Manage Intune devices | `DeviceManagementManagedDevices.ReadWrite.All` |

Avoid `Directory.ReadWrite.All` and `*.ReadWrite.All` unless the job genuinely writes across the directory.

## Scoping application access further

- **SharePoint:** `Sites.Selected` grants nothing until an admin grants the app access to specific sites.
- **Exchange Online:** RBAC for Applications limits mail, calendar and contacts permissions to a management scope, such as one department's mailboxes.
- **Teams:** resource-specific consent lets Team owners grant an app access to just their Team.

## In PowerShell

Request only the scopes you need when connecting:

```powershell
Connect-MgGraph -Scopes "User.Read.All","GroupMember.Read.All"
```

For unattended scripts, use an app registration with a certificate or a managed identity:

```powershell
Connect-MgGraph -ClientId $appId -TenantId $tenantId -CertificateThumbprint $thumb
```

## Review what's already granted

In the Entra admin centre, check **Enterprise applications → Permissions** for each app, and review apps with high-privilege application permissions regularly. Remove ones nobody owns.

**[Open the Microsoft Graph Permission Finder →](https://techieshelp.com/apps/graph-permission-finder)**

Assigning roles to people rather than apps? Use the [Entra Admin Role Finder](https://techieshelp.com/apps/entra-role-finder). Writing the script? Start with the [M365 & Exchange PowerShell Builder](https://techieshelp.com/apps/powershell-admin-builder).
