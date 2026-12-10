---
title: "Conditional Access Without the Lockout: How to Plan, Automate and Roll Out Entra Policies Safely"
slug: conditional-access-planning-automation
excerpt: "Conditional Access is the heart of Microsoft Entra security, and one wrong click can lock you out. Here's what a good baseline looks like in 2026, why building it by hand doesn't scale, and how to plan, script and roll out policies safely."
inShort: "Every Microsoft Entra ID P1 tenant needs a Conditional Access baseline: phishing-resistant MFA for admins, MFA for everyone, and legacy authentication and device code flow blocked. Define policies as Graph JSON in Git, exclude two break-glass accounts, and start each policy in report-only mode before switching it on."
category: microsoft-365
tags: []
seoTitle: "Conditional Access: Plan & Automate Safely | Techies Help"
metaDescription: "How to plan, script and roll out Microsoft Entra Conditional Access policies without locking anyone out, from baseline policies to report-only rollout."
relatedApp: conditional-access-planner
keyTakeaways:
  - "Every tenant with Entra ID P1 needs a baseline: phishing-resistant MFA for admins, MFA for everyone, and legacy authentication and device code flow blocked."
  - "Treat Conditional Access as code: define policies as Graph JSON, deploy with PowerShell and keep them in Git."
  - "Exclude two break-glass accounts, start every policy in report-only mode, and switch them on one at a time."
faqs:
  - question: "What is a break-glass account?"
    answer: "An emergency access account excluded from Conditional Access, so you can still sign in if a policy or MFA service goes wrong. Microsoft recommends two cloud-only accounts with FIDO2 keys, monitored for any sign-in."
  - question: "Should I use Security defaults or Conditional Access?"
    answer: "Security defaults are free and require MFA for everyone and block legacy authentication. If you have Entra ID P1 or P2, Conditional Access gives you finer control. You can't use both at once."
  - question: "What is report-only mode?"
    answer: "The policy is evaluated at every sign-in and the result is logged, but nothing is enforced. It shows exactly who would have been blocked or prompted before you switch it on."
  - question: "What happened to 'Require approved client app'?"
    answer: "Microsoft retired it in June 2026. Use 'Require app protection policy' on iOS and Android instead."
---

# Conditional Access Without the Lockout: How to Plan, Automate and Roll Out Entra Policies Safely

Most identity admins have a Conditional Access story, and it usually doesn't end well. It might be the "block legacy auth" policy that broke a printer nobody knew about. It might be the MFA policy that caught the service account running payroll. Or it might be the moment someone enabled a policy for "All users" and realised, too late, that "All users" included them.

Conditional Access is the most powerful security control in Microsoft Entra ID. It's also one of the easiest to get wrong. This guide covers what good Conditional Access looks like in 2026, why building it by hand in the portal doesn't scale, and how automation lets you deploy a solid baseline in an afternoon instead of a quarter.

> **Short on time?** Our free [Conditional Access Policy Planner](https://techieshelp.com/apps/conditional-access-planner) builds your policy set from Microsoft's recommended templates and generates the PowerShell to deploy it. It runs entirely in your browser.

## What Conditional Access actually does

At its simplest, Conditional Access is an **if-then engine** for sign-ins:

- **If** *this user or workload* signs in to *this app*, from *this location, device or risk level*...
- **Then** *require MFA*, *require a compliant device*, *limit the session*, or *block access*.

Every sign-in is checked against every enabled policy. The results combine, so all the conditions that apply must be met. That's what makes Conditional Access so effective, and it's also what makes it risky. A single over-broad policy can affect every account in your tenant, including the ones you need to fix the problem.

## The baseline every tenant needs

Microsoft's guidance has settled on a fairly consistent core. If your tenant has Entra ID P1 (included in Business Premium and E3), you should have at least these policies:

1. **Phishing-resistant MFA for administrators.** Use FIDO2 keys, Windows Hello for Business or passkeys for privileged roles. Admin accounts are where attackers aim first.
2. **MFA for all users.** This one isn't optional any more.
3. **MFA for Azure management.** Protect the portal, the CLI and PowerShell, not just Microsoft 365.
4. **Block legacy authentication.** Old protocols can't do MFA, so they bypass everything else you build.
5. **Block device code flow.** It has become a common phishing route, and most organisations never need it.
6. **Secure MFA registration.** Without this, an attacker with a stolen password can register *their own* MFA method.
7. **Guest MFA.** B2B users get the same bar as everyone else.

With P2 (E5), you can add **risk-based policies** that use Identity Protection signals. These challenge or block sign-ins and users that Microsoft scores as high risk. With Workload Identities Premium, you can apply the same controls to service principals. That matters because user-scoped policies don't cover service principals at all.

## Why doing it by hand breaks down

Building the policies one at a time in the Entra admin centre works for one tenant, once. It falls apart quickly after that.

**It's slow and error-prone.** Each policy means a dozen screens of users, apps, conditions and controls. Miss one exclusion and you have an outage.

**It isn't repeatable.** If you look after several tenants, or need a test tenant that matches production, clicking through the portal guarantees drift.

**It isn't documented.** Six months later, nobody remembers why CA007 excludes a particular group.

**The platform keeps moving.** Microsoft changes Conditional Access behaviour all the time. In 2026, policies that target *All resources* but include resource exclusions started being enforced for sign-ins that only request basic OIDC and directory scopes. Before that, those sign-ins skipped enforcement. Tools like the Azure CLI and VS Code started seeing MFA prompts they hadn't seen before. Controls get retired too: *Require approved client app* is gone, and the policies that used it need converting. If your policies only exist as portal clicks, keeping up means doing it all by hand again.

## Policy as code: the better way

The answer is to treat Conditional Access like infrastructure. Every policy is a JSON object in the Microsoft Graph API, so you can:

- **Define** policies as JSON files with consistent names (CA001, CA002...).
- **Deploy** them with PowerShell and the Microsoft Graph SDK.
- **Export** what's already live, so you can review, compare and back it up.
- **Version** the lot in Git, so every change has a history and a reason.

The catch is that writing Graph-valid Conditional Access JSON by hand is fiddly. You need object IDs instead of names, the right condition schemas, beta endpoints for some newer controls, and a way to avoid creating duplicates when the script runs twice.

## Where the Conditional Access Policy Planner fits

We built the [Conditional Access Policy Planner](https://techieshelp.com/apps/conditional-access-planner) to handle that fiddly part for you. Here's how it works:

1. **Tell it what you're licensed for.** Choose Free, P1 or P2, plus add-ons such as Intune, Workload Identities Premium and Defender for Cloud Apps. The planner only offers policies you can actually use.
2. **Pick from 38 templates.** They're grouped by area: admin protection, secure foundation, devices, identity protection, emerging threats, guests and partners, and workload identities. Tick what you need and customise any of them.
3. **Add your named locations.** Enter office and VPN ranges as trusted locations, and add country lists for geo-blocking.
4. **Review the plain-English summary.** Each policy is explained in normal language. The planner also flags configurations that Graph would reject or that could lock you out.
5. **Download your deployment kit.** You get a PowerShell script that creates your break-glass exclusion group and named locations. It resolves names to IDs in *your* tenant, skips policies that already exist, and creates everything else in **report-only mode**.

It works in reverse too. An export script reads your existing policies to JSON (read-only), and you can import that JSON back into the planner to review, tidy up and redeploy. Retired controls are converted and flagged when you import.

Everything runs in your browser. Your tenant details and IP ranges never leave your machine.

## Rolling out without regrets

Automation gets the policies into your tenant. A careful rollout keeps users working. The planner produces a rollout plan along these lines:

- **Create two break-glass accounts first**, and exclude them from every policy. Store their credentials securely and alert on any sign-in.
- **Start everything in report-only mode.** Leave it for at least a week or two, then check the sign-in logs and the Conditional Access insights workbook to see what *would* have been blocked.
- **Check MFA registration** before you enforce MFA. Users who haven't registered will be stuck.
- **Turn policies on one at a time**, starting with admins, and watch the logs between each change.
- **Review your Microsoft-managed policies.** Microsoft now creates some policies automatically, in report-only mode, and enables them if you don't act. Decide for yourself rather than leaving it to the deadline.

## Get your baseline in place today

Conditional Access is no longer a nice-to-have. It's the front door to everything in your Microsoft cloud. The good news is that a strong, Microsoft-aligned baseline doesn't have to take weeks of clicking or end in a 2am lockout.

**[Open the Conditional Access Policy Planner →](https://techieshelp.com/apps/conditional-access-planner)**

Pick your licence, tick your templates, and download a deployment script you can review, version and run with confidence. It's free, and nothing leaves your browser.
