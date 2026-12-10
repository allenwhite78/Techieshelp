---
title: "Storage Lifecycle Tiering: Hot, Cool, Cold and Archive Without Surprises"
slug: storage-lifecycle-tiering
excerpt: "Moving old data to cheaper storage tiers can cut blob and S3 bills sharply, but retrieval fees and minimum storage periods can wipe out the saving. Here's how tiers work and how to write a lifecycle policy that pays off."
inShort: "Colder storage tiers cost less to store but more to read, and have minimum storage durations, so tier by age and access pattern: data rarely read after 30 to 90 days is the best candidate. Archive tiers take hours to retrieve, so they suit compliance copies rather than data people might need quickly."
category: cloud-finops
tags: [storage, finops, azure, aws]
seoTitle: "Storage Lifecycle Tiering in Azure and S3 | Techies Help"
metaDescription: "How Azure Blob and Amazon S3 tiers work: hot, cool, cold and archive prices, minimum days and early-deletion fees, retrieval costs and lifecycle rules."
relatedApp: storage-lifecycle-savings
keyTakeaways:
  - "Colder tiers cost less to store but more to read, and have minimum storage durations."
  - "Tier by age and access pattern: data rarely read after 30–90 days is the best candidate."
  - "Archive tiers take hours to retrieve, so they suit compliance copies, not data people might need quickly."
faqs:
  - question: "What is an early deletion fee?"
    answer: "Colder tiers have minimum storage periods. Delete or move an object before the minimum and you're charged as if it stayed the full period."
  - question: "How long does archive retrieval take?"
    answer: "Hours. Azure Archive rehydration can take up to 15 hours at standard priority; S3 Glacier Deep Archive standard retrievals take up to 12 hours, bulk up to 48."
  - question: "Is there an automatic option?"
    answer: "Amazon S3 Intelligent-Tiering moves objects between access tiers automatically for a small monitoring fee per object. Azure has lifecycle rules based on last access time when access tracking is enabled."
---

# Storage Lifecycle Tiering: Hot, Cool, Cold and Archive Without Surprises

Object storage grows quietly: logs, backups, exports, old project files. Most of it is never read again after the first few weeks, yet it sits in the hot tier at full price. Lifecycle rules move it to cheaper tiers automatically.

> **Model the savings:** The free [Storage Lifecycle Tiering Savings](https://techieshelp.com/apps/storage-lifecycle-savings) tool splits your data by age, applies tier prices (editable for your region), includes retrieval and early-deletion costs, and generates the lifecycle policy JSON.

## The tiers

| | Azure Blob | Amazon S3 | Minimum storage period |
|---|---|---|---|
| Hot | Hot | S3 Standard | None |
| Cool | Cool | S3 Standard-IA | 30 days |
| Cold | Cold | S3 Glacier Instant Retrieval | 90 days |
| Archive | Archive | S3 Glacier Flexible Retrieval / Deep Archive | 180 days (Azure, Deep Archive); 90 days (Flexible) |

As you go down the table, storage gets cheaper per GB and access gets more expensive.

## The trade-off

Three costs change between tiers:

1. **Storage per GB per month:** falls sharply in colder tiers.
2. **Read and retrieval charges:** rise in colder tiers.
3. **Minimum storage periods:** moving or deleting early triggers a fee.

So the right tier depends on **how often** the data is read and **how long** it will be kept.

## A typical policy

- Hot for the first 30 days.
- Cool after 30 days without modification.
- Cold or archive after 90–180 days, if the data is only kept for compliance.
- Delete after the retention period ends.

```json
{
  "rules": [{
    "name": "logs-tiering",
    "type": "Lifecycle",
    "definition": {
      "filters": { "blobTypes": ["blockBlob"], "prefixMatch": ["logs/"] },
      "actions": { "baseBlob": {
        "tierToCool": { "daysAfterModificationGreaterThan": 30 },
        "tierToArchive": { "daysAfterModificationGreaterThan": 180 },
        "delete": { "daysAfterModificationGreaterThan": 730 }
      } }
    }
  }]
}
```

## Where tiering goes wrong

- **Small objects:** per-object charges and minimum billable sizes can outweigh the per-GB saving for millions of tiny files.
- **Data that's still read:** moving active data to cool or cold increases read costs.
- **Short-lived data:** deleting before the minimum period triggers early-deletion fees.
- **Archive for "just in case":** if someone will need it in an emergency, hours of rehydration may be unacceptable.

## Check the prices for your region

Tier prices differ by region and redundancy option, and change over time. Use your region's current prices, and check your actual read patterns with storage analytics before applying a policy broadly.

**[Open the Storage Lifecycle Tiering Savings tool →](https://techieshelp.com/apps/storage-lifecycle-savings)**

Sizing performance rather than cost? Use the [Storage IOPS & Throughput Calculator](https://techieshelp.com/apps/storage-iops-calculator). Tracking the result? Set up the [Cloud Budget & Alert Generator](https://techieshelp.com/apps/budget-alert-generator).
