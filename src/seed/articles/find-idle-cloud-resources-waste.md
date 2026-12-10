---
title: "Finding Idle Cloud Resources: Unattached Disks, Unused IPs and Forgotten Snapshots"
slug: find-idle-cloud-resources-waste
excerpt: "Every cloud bill carries resources nobody uses: disks left behind by deleted VMs, IP addresses holding nothing, snapshots from a change two years ago. Here's where waste hides in Azure, AWS and Google Cloud, and how to find it safely."
inShort: "Unattached disks, unused public IPs and old snapshots are billed whether or not anything uses them, and a stopped VM still pays for its disks. In Azure, a VM that isn’t deallocated still bills for compute. Find waste with read-only scripts, then check with the owner before deleting anything."
category: cloud-finops
tags: [cost, azure, aws, gcp]
seoTitle: "Find Idle Cloud Resources in Azure, AWS, GCP | Techies Help"
metaDescription: "Where cloud waste hides: unattached disks, unused public IPs, stopped VMs, old snapshots and empty resource groups, and how to find them safely."
relatedApp: idle-resource-finder
keyTakeaways:
  - "Unattached disks, unused public IPs and old snapshots are billed whether or not anything uses them."
  - "A stopped VM still costs money for its disks, and in Azure a VM that isn't deallocated still bills for compute."
  - "Find waste with read-only scripts, then check with the owner before deleting anything."
faqs:
  - question: "What are orphaned cloud resources?"
    answer: "Resources left behind when the thing that used them was deleted, such as a disk from a deleted VM, a public IP from a removed load balancer, or a snapshot of a disk that no longer exists."
  - question: "Is it safe to delete unattached disks?"
    answer: "Not automatically. Some are kept deliberately as backups or for a VM that's being rebuilt. Snapshot or tag them, confirm with the owner, and delete after an agreed grace period."
  - question: "How often should I look for idle resources?"
    answer: "Monthly is a good rhythm for most estates. Better still, run the checks on a schedule and send the results to resource owners, so clean-up becomes routine."
---

# Finding Idle Cloud Resources

Cloud waste rarely comes from one big mistake. It builds up quietly, a few pounds at a time: a disk left behind when a VM was deleted, a public IP address holding nothing, a snapshot taken before a change two years ago. Individually they're small. Across a few hundred subscriptions or accounts they add up to a line on the bill that nobody can explain.

The good news is that the usual suspects are easy to find, and finding them needs nothing more than read-only access.

> **Get the scripts:** The free [idle cloud resource finder](https://techieshelp.com/apps/idle-resource-finder) builds read-only Azure CLI, PowerShell, AWS CLI and gcloud scripts that list the resources below.

## Where waste hides

### Unattached disks

When you delete a VM, its data disks (and sometimes its OS disk) often stay behind. Azure managed disks, AWS EBS volumes and Google persistent disks are billed for their **provisioned size**, whether or not anything is attached. A forgotten 1 TB premium SSD costs the same as one in use.

In Azure, look for disks whose state is `Unattached`. In AWS, EBS volumes in the `available` state. In Google Cloud, disks with no `users`.

### Unused public IP addresses

Public IPv4 addresses are scarce and priced accordingly. AWS charges for every public IPv4 address, attached or not. Azure charges for Standard SKU public IPs whether or not they're associated. Google charges for static external addresses that are reserved but not in use. They're left behind by deleted load balancers, NAT gateways and test VMs.

### Stopped VMs

A stopped VM is cheaper than a running one, but it isn't free. Its disks keep billing, and so do any reserved IPs. In **Azure**, there's an extra trap: a VM shut down from inside the operating system is **Stopped**, not **Stopped (deallocated)**, and is still billed for compute. Always deallocate from the portal, CLI or PowerShell.

Long-stopped VMs are also a security problem: they miss patches and come back months later with old vulnerabilities.

### Old snapshots and images

Snapshots are taken before upgrades, migrations and risky changes, and then forgotten. In AWS, every AMI you own keeps its underlying snapshots, so old images cost money too. Look for snapshots older than your backup retention policy. Anything older than 90 days that isn't part of a managed backup deserves a question.

### Clutter that hides problems

Some leftovers are free but still worth cleaning up: network interfaces with no VM, empty resource groups and App Service plans with no apps. An App Service plan isn't free, either: it bills for its instances even with no apps on it. These are often the remains of abandoned projects, and they make cost reports harder to read.

## Find, confirm, then delete

The scripts the tool generates only **list** resources. That's deliberate. Deleting automatically is how a cold-standby server or the only copy of a database disappears. A safe clean-up has three steps:

1. **Find.** Run the read-only scripts across every subscription, account and project, and every region you use. Waste loves the region nobody looks at.
2. **Confirm.** Send each result to its owner (tags help here; see the [tagging strategy builder](https://techieshelp.com/apps/tag-strategy-builder)). Tag anything that's staying with a reason and a review date. For anything doubtful, take a final snapshot first.
3. **Delete.** After an agreed grace period, delete what nobody claimed. Record what was removed and what it was costing, so the savings are visible.

## Make it routine

A one-off clean-up feels good, but waste grows back. Make it a habit instead:

- Run the checks monthly, ideally on a schedule, and send the results to owners.
- Require owner and cost centre tags, so every resource has someone to ask.
- Set budgets and alerts per subscription or account, so unexpected spend gets noticed quickly. The [budget and alert generator](https://techieshelp.com/apps/budget-alert-generator) builds them for Azure, AWS and Google Cloud.
- Turn on the built-in recommendations: Azure Advisor, AWS Trusted Advisor and Compute Optimizer, and Google's Recommender all flag idle resources too.
