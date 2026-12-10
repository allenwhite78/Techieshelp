---
title: "Microsoft 365 Governance: Naming, Creation, Guests and Expiry for Teams"
slug: microsoft-365-teams-governance
excerpt: "Without governance, a tenant ends up with hundreds of Teams called 'Test', no owners and guests nobody remembers inviting. Here's a light-touch policy for naming, creation, guest access, expiry and sharing."
inShort: "Keep Teams creation open where you can, but add a naming policy, at least two owners and expiry for inactive groups. Decide who can invite guests and for how long, set SharePoint’s default sharing link to specific people, and limit Anyone links if you allow them at all."
category: microsoft-365
tags: [teams, sharepoint, governance]
seoTitle: "Microsoft 365 and Teams Governance Policy | Techies Help"
metaDescription: "A practical Microsoft 365 governance policy: group naming, who can create Teams, guest access, expiry and owners, SharePoint sharing settings and scripts."
relatedApp: m365-governance-generator
keyTakeaways:
  - "Keep creation open where you can, but add a naming policy, at least two owners and an expiry policy for inactive groups."
  - "Allow guests deliberately: who can invite them, which Teams allow them, and how long they keep access."
  - "Set SharePoint's default sharing link to specific people, and limit 'Anyone' links if you allow them at all."
faqs:
  - question: "Should we stop users creating Teams?"
    answer: "Blocking creation pushes people to shadow tools and email. Most organisations do better with open creation plus naming, ownership and expiry, and a request process only for sensitive areas."
  - question: "What licence does a naming policy need?"
    answer: "Microsoft 365 group naming and expiration policies need Entra ID P1 for the users they apply to; check current licensing for your plans."
  - question: "What happens when a group expires?"
    answer: "Owners are emailed before expiry and can renew with one click. Active groups are renewed automatically. If nobody renews, the group is soft-deleted and can be restored for 30 days."
---

# Microsoft 365 Governance: Naming, Creation, Guests and Expiry for Teams

Every Team creates a Microsoft 365 group, a SharePoint site, a mailbox and more. Left alone, a tenant fills with duplicates, orphaned sites and guests from long-finished projects. A small set of decisions, written down and applied as settings, prevents most of it.

> **Build the policy:** The free [M365 Naming & Governance Policy Generator](https://techieshelp.com/apps/m365-governance-generator) produces a plain-English governance policy and the Microsoft Graph and SharePoint Online PowerShell to apply it.

## Naming

A group naming policy adds prefixes or suffixes automatically, using fixed text or user attributes:

- `GRP-[Department]-<name>` becomes `GRP-Finance-Budget 2027`
- Blocked words stop names like "CEO", "Payroll" or "HR" being used by anyone.

Keep it short and meaningful. Long prefixes eat into the name length limit and clutter Teams' sidebar. Admins can bypass the policy when needed.

## Who can create

Options, from open to locked down:

1. **Everyone** can create Teams and groups.
2. **Members of a security group** (for example, everyone who's completed a short training).
3. **IT only**, through a request.

Most organisations choose 1 or 2, with naming, ownership and expiry controlling the sprawl.

## Owners

Require **at least two owners** per Team so it survives someone leaving. Owners are responsible for membership, guests and content.

## Guests

Decide:

- **Who can invite** guests: everyone, members, or only admins and specific roles.
- **Which domains** are allowed or blocked.
- **Which Teams** allow guests (sensitivity labels can control this per Team).
- **How long guest access lasts:** Entra access reviews can ask owners to confirm guests every quarter and remove the rest.

## Expiry

An expiration policy (for example 180 or 365 days) emails owners to renew inactive groups. Groups in active use renew automatically, so only genuinely abandoned ones expire.

## SharePoint and OneDrive sharing

- **External sharing level:** usually "New and existing guests" for SharePoint, and the same or stricter for OneDrive.
- **Default link type:** **Specific people**, not "People in your organisation", which quietly overshares.
- **Anyone links:** off, or with a short expiry and view-only by default.
- **Guest access expiry** for SharePoint, so guest accounts lose site access after a set period.

## Write it down

Publish the policy in plain English: how to name a Team, who owns it, how to add guests, what happens when it expires. People follow rules they can find.

**[Open the M365 Naming & Governance Policy Generator →](https://techieshelp.com/apps/m365-governance-generator)**

Planning site permissions? Use the [SharePoint Permission Planner](https://techieshelp.com/apps/sharepoint-permission-planner). Getting ready for Copilot? Start with the [Copilot Readiness Checklist](https://techieshelp.com/apps/copilot-readiness-checklist).
