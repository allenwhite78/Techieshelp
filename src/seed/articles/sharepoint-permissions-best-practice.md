---
title: "SharePoint Permissions Done Right: Groups, Inheritance and Oversharing"
slug: sharepoint-permissions-best-practice
excerpt: "SharePoint permissions start simple and end up as a maze of broken inheritance, direct user grants and 'Everyone except external users'. Here's a model that stays manageable, and what to check before Copilot finds your overshared content."
inShort: "Give SharePoint access at site level through the Owners, Members and Visitors groups, using groups rather than individuals, and create a new site rather than breaking inheritance on folders. Everyone except external users makes content visible to the whole organisation, including through search and Copilot."
category: microsoft-365
tags: [microsoft-365]
seoTitle: "SharePoint Permissions Best Practice | Techies Help"
metaDescription: "How to plan SharePoint Online permissions: site groups, Edit vs Contribute, breaking inheritance, Everyone except external users and oversharing."
relatedApp: sharepoint-permission-planner
keyTakeaways:
  - "Give access at site level through the Owners, Members and Visitors groups, using groups rather than individuals."
  - "Create a new site rather than breaking inheritance on folders: folder permissions are hard to see and easy to lose."
  - "Everyone except external users makes content visible to the whole organisation, including through search and Copilot."
faqs:
  - question: "How many unique permissions can a SharePoint library have?"
    answer: "The supported limit is 50,000 unique permission scopes per list or library, with a recommended maximum of 5,000. Long before that, it becomes impossible for people to understand who can see what."
  - question: "What permission level should members have?"
    answer: "The default Members group has Edit, which also allows creating and deleting lists and libraries. Contribute lets people add, edit and delete documents without changing the site structure, which suits most users."
  - question: "How do I find overshared SharePoint content?"
    answer: "SharePoint Advanced Management includes data access governance reports that list sites shared with Everyone except external users, sites with many sharing links and sites with sensitive content. It's included with Microsoft 365 Copilot licences."
---

# SharePoint Permissions Done Right

SharePoint permissions usually start well. A site is created with its three groups, a team gets access, work begins. Then someone needs a folder only managers can see, a partner needs one library, a colleague in another team needs "just this document", and a few years later nobody can answer the simplest question: who can see this?

That question has become urgent. Microsoft 365 Copilot and search show people everything they have access to, so content that was technically shared but practically hidden is now one prompt away.

> **Plan it first:** The free [SharePoint permission planner](https://techieshelp.com/apps/sharepoint-permission-planner) lets you design sites, libraries and folders, shows who can reach what, flags oversharing and generates PnP PowerShell to apply the plan.

## The model that stays manageable

Every SharePoint site comes with three groups:

- **Owners** (Full Control): manage the site and its access. Have at least two, so access can still be managed when someone leaves.
- **Members** (Edit): do the work.
- **Visitors** (Read): see but don't change.

For a Teams-connected site, Owners and Members are the Microsoft 365 group's owners and members; add people in Teams and SharePoint follows.

Three rules keep this simple:

1. **Give access at site level.** If a group of people needs different access, that's usually a sign they need a different site.
2. **Use groups, not individuals.** Add Entra ID security groups (or the Microsoft 365 group) to the site groups. When someone changes role, their access changes with their group membership.
3. **Prefer Contribute to Edit for most people.** Edit also lets users create and delete libraries, which is rarely what you want.

## When to break inheritance

Breaking inheritance gives a library, folder or file its own permissions. It's sometimes right: a "Management" library in a department site, or a "Partner exchange" library on a project site. But every break makes access harder to see, and folder-level permissions are the worst:

- They don't show up in the site's permissions page at a glance.
- Moving files can change their effective permissions.
- Nested folders with their own permissions become almost impossible to audit.

If you find yourself breaking inheritance more than a couple of times on one site, create a separate site, or a private or shared channel for Teams-connected sites, instead.

## Everyone, guests and sharing

**Everyone except external users** (EEEU) is a built-in group containing every internal account. It's fine for an intranet's visitors group or a library of templates meant for everyone. On a confidential site it's a data leak waiting to happen, and Copilot will happily summarise it for anyone who asks.

**Guests** should only appear where the site's sharing setting allows them and its classification says external sharing is acceptable. A sensible mapping:

| Classification | Most permissive sharing |
| --- | --- |
| Public | Anyone (links without sign-in) |
| Internal | New and existing guests |
| Confidential | Existing guests only |
| Highly confidential | Only people in your organisation |

Also set the **default sharing link** to "Specific people", so people share with named recipients rather than creating organisation-wide links by default.

## Checking what you have

For an existing tenant, start with the **SharePoint Advanced Management** data access governance reports to find sites shared with EEEU or with lots of sharing links. Then, site by site:

- Confirm every site has at least two active owners.
- Look for direct user grants and replace them with groups.
- Find libraries and folders with unique permissions, and restore inheritance where the permissions match the parent.
- Remove EEEU from anything confidential, and use Restricted Content Discovery to hide sites from Copilot while you fix them.

Planning a Copilot rollout? The [Copilot readiness checklist](https://techieshelp.com/apps/copilot-readiness-checklist) covers the rest of the preparation.
