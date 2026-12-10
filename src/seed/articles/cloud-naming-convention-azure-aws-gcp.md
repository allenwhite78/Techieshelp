---
title: "Cloud Naming Conventions That Survive Contact With Production: Azure, AWS and GCP"
slug: cloud-naming-convention-azure-aws-gcp
excerpt: "A naming convention is the cheapest governance control you'll ever deploy, and the hardest to fix later. Here's how to design one that works across Azure, AWS and Google Cloud, and how to generate compliant names in seconds."
inShort: "Agree a cloud naming convention before the first deployment, because names are almost impossible to change later. Keep names to type, workload, environment, region and instance, put owners and cost centres in tags, and check each resource type’s rules, such as storage accounts allowing no hyphens."
category: architecture
tags: [azure, aws, automation]
seoTitle: "Cloud Naming Conventions for Azure, AWS, GCP | Techies Help"
metaDescription: "How to design a cloud resource naming convention that works across Azure, AWS and GCP, with CAF abbreviations and the length rules that catch people out."
relatedApp: cloud-naming-generator
keyTakeaways:
  - "Names are almost impossible to change later, so agree the convention before the first resource is deployed."
  - "Keep names to type, workload, environment, region and instance. Owners and cost centres belong in tags."
  - "Every resource type has its own length and character rules. Storage accounts allow no hyphens; Windows VM names stop at 15 characters."
faqs:
  - question: "Why do storage account names have no hyphens?"
    answer: "Storage account names must be 3–24 lowercase letters and numbers, and globally unique, because they form part of the account's public URL."
  - question: "Should names include the cost centre or owner?"
    answer: "No. Owners and cost centres change often and names are hard to change. Put that information in tags."
  - question: "What naming standard does Microsoft recommend?"
    answer: "The Cloud Adoption Framework (CAF) recommends a resource-type abbreviation followed by workload, environment, region and instance, such as vnet-payments-prod-uksouth-001."
---

# Cloud Naming Conventions That Survive Contact With Production

Every cloud estate has a resource called something like `test2-final-NEW`. It was meant to be temporary. Three years later it runs payroll, nobody wants to touch it, and nobody can tell from the name what it is, who owns it or whether it's production.

Naming feels like housekeeping. It isn't. A good naming convention is a governance control that costs nothing to deploy. A bad one, or none at all, turns every incident, cost review and audit into detective work. Most resources can't be renamed either: in Azure and AWS, renaming usually means redeploying.

> **Want the short version?** The free [Cloud Resource Naming Generator](https://techieshelp.com/apps/cloud-naming-generator) builds CAF-style names for Azure, AWS and GCP and checks each one against the resource type's length and character rules.

## What a name should actually tell you

When an on-call engineer sees a resource name in an alert at 3am, it should answer four questions straight away:

1. **What is it?** A virtual network, a key vault, a storage account.
2. **What does it belong to?** The workload or application.
3. **Is it production?** The environment.
4. **Where is it?** The region, plus an instance number if there's more than one.

Microsoft's Cloud Adoption Framework (CAF) builds names from exactly those parts, in that order:

```text
<type>-<workload>-<environment>-<region>-<instance>
vnet-payments-prod-uksouth-001
kv-payments-prod-uksouth-001
stpaymentsproduksouth001    ← storage account: no hyphens, 24 characters max
```

AWS has no single official convention, but the same pattern works there and in Google Cloud. What matters is that it's consistent, predictable and short enough to fit every resource type.

## What doesn't belong in a name

The most common mistake is putting information in names that changes over time:

- **Owner or team.** People move on and teams get reorganised.
- **Cost centre.** Finance codes change every year or two.
- **Project codes or ticket numbers.** These mean nothing a month later.
- **Data classification.** Classifications get reviewed and changed.

All of this belongs in **tags**. Tags can be changed at any time, enforced with Azure Policy or AWS tag policies, and used in cost reports. Names should only hold things that are true for the whole life of the resource.

## The rules that catch people out

This is where hand-made naming conventions fall apart. Each resource type has its own rules, and they're far from consistent:

- **Azure storage accounts:** 3–24 characters, lowercase letters and numbers only, and globally unique because the name becomes part of a public URL. Your convention needs a hyphen-free variant.
- **Azure Key Vault:** 3–24 characters, globally unique. Long workload names run out of space quickly.
- **Windows VMs:** Azure uses the VM name as the computer name by default, and Windows NetBIOS names are limited to **15 characters**. `vm-payments-prod-uks-001` won't fit.
- **AWS S3 buckets:** globally unique across *all* AWS customers, lowercase, 3–63 characters, and no underscores.
- **Resource groups and VNets:** these allow up to 80–90 characters, which tempts people into names that break everywhere else.

The usual result is a convention that works for 80% of resource types and quietly fails for the rest. Then someone improvises, and you're back to `test2-final-NEW`.

## Abbreviations and regions

Two decisions take up more time in design meetings than they should:

**Resource type abbreviations.** Don't invent your own. CAF publishes a standard list (`vnet`, `snet`, `nsg`, `kv`, `st`, `vm`, `aks`, `rg` and so on), and using it means new engineers and contractors already know it.

**Region codes.** Full region names (`uksouth`, `eu-west-2`) are clear but long. Short codes (`uks`, `euw2`) save characters for tightly limited resources. Pick one style and write it down. Mixing `uks` and `uksouth` across an estate is worse than either.

## Making it stick

A naming convention only works if it's followed. In practice that means three things.

**Generate names, don't type them.** People make mistakes and get creative. Generated names are consistent. If your infrastructure is in Terraform or Bicep, generate names in one locals block or module and reference them everywhere.

**Enforce it with policy.** Azure Policy can deny resources whose names don't match a pattern. AWS Service Control Policies and Config rules can do much the same for tags and some names. Start in audit mode, then enforce once the reports are clean.

**Document it once and share it.** Put the convention in your landing zone documentation, with examples for every resource type you use, and link to it from your pull request template.

## How the Cloud Resource Naming Generator helps

The [Cloud Resource Naming Generator](https://techieshelp.com/apps/cloud-naming-generator) turns the convention into a tool:

- **CAF-style names** built from an optional organisation prefix, workload, environment, region and instance number.
- **Rule checking for every resource type**, covering length limits, allowed characters and global uniqueness. Hyphens are removed automatically where a resource doesn't allow them.
- **Red rows** for any name that breaks a rule, so you can shorten the workload name before it becomes a problem in production.
- **CSV export** for your design documentation, and a **Terraform locals block** you can paste straight into your code.
- **A shareable link**, so the team can review and agree a convention without a meeting.

It runs entirely in your browser, and nothing you type is stored.

## Agree it before the first deployment

Every week without a naming convention adds resources you'll have to work around, document or eventually rebuild. Agreeing one takes an hour. Generating compliant names for a new workload takes about a minute.

**[Open the Cloud Resource Naming Generator →](https://techieshelp.com/apps/cloud-naming-generator)**

Planning the network as well? Use the [CIDR & Subnet Planner](https://techieshelp.com/apps/cidr-subnet-planner) to size your VNets and subnets before you name them.
