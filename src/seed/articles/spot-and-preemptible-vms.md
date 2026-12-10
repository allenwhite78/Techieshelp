---
title: "Spot and Preemptible VMs: Big Discounts for the Right Workloads"
slug: spot-and-preemptible-vms
excerpt: "Spot VMs can be dramatically cheaper than on-demand, but the cloud can take them back at short notice. Here's which workloads suit spot, how to account for interruptions, and how to set it up in Azure, AWS and Google Cloud."
inShort: "Spot VMs are spare capacity sold at a large discount that the cloud can reclaim with little warning. They suit batch jobs, CI runners, rendering and stateless scaled-out services but not single-instance databases, and the real saving must allow for rework after interruptions, so design jobs to checkpoint and retry."
category: cloud-finops
tags: [finops, azure, aws, kubernetes]
seoTitle: "Spot and Preemptible VMs: When to Use Them | Techies Help"
metaDescription: "When spot and preemptible VMs make sense: suitable workloads, eviction notice periods, savings after interruptions, checkpointing, and spot node pools."
relatedApp: spot-savings-estimator
keyTakeaways:
  - "Spot capacity is spare capacity sold at a large discount that can be reclaimed with little warning."
  - "Batch jobs, CI runners, rendering and stateless scaled-out services suit spot; single-instance databases don't."
  - "Count the cost of rework from interruptions, and design jobs to checkpoint and retry."
faqs:
  - question: "How much notice do I get before eviction?"
    answer: "Around 30 seconds on Azure and Google Cloud, and about two minutes on AWS. Applications should watch for the notice and save state."
  - question: "Can I mix spot and normal VMs?"
    answer: "Yes, and you should for services: AWS Auto Scaling groups with mixed instances, Azure VM scale sets with spot priority mix, and Kubernetes node pools of both types."
  - question: "What happens to the VM after eviction?"
    answer: "Depending on settings, it's deallocated (stopped, disks kept) or deleted. On Azure you choose the eviction policy when you create it."
---

# Spot and Preemptible VMs: Big Discounts for the Right Workloads

Cloud providers sell their spare capacity at steep discounts, often 60–90% off on-demand prices. The catch: when they need it back, your VM is interrupted with seconds of warning. For the right workloads, that trade is excellent.

> **Estimate it:** The free [Spot & Preemptible Savings Estimator](https://techieshelp.com/apps/spot-savings-estimator) rates each workload's suitability, calculates savings after interruptions and rework, and gives set-up commands for Azure, AWS, AKS and Google Cloud.

## Names by cloud

- **Azure:** Spot Virtual Machines and spot node pools in AKS.
- **AWS:** EC2 Spot Instances.
- **Google Cloud:** Spot VMs (the successor to preemptible VMs).

## What suits spot

| Workload | Suitable? | Why |
|---|---|---|
| Batch processing, ETL | Yes | Jobs can retry; checkpoints limit lost work |
| CI/CD build agents | Yes | A failed build just reruns |
| Rendering, simulations | Yes | Highly parallel and restartable |
| Stateless web tier (scaled out) | Partly | Mix with on-demand for a guaranteed baseline |
| Kubernetes workloads | Partly | Spot node pools for tolerant pods, with taints |
| Single-instance databases | No | Interruption is an outage and risks data |
| Stateful legacy apps | No | Can't handle sudden loss |

## Counting the real saving

The headline discount isn't the whole story. If a job is interrupted halfway, that work is lost and has to be redone:

**Effective saving ≈ spot discount − cost of rework from interruptions**

Interruption rates vary by VM size and region (from rare to frequent). **Checkpointing** (saving progress every few minutes) keeps the rework small, so the saving stays close to the headline.

## Designing for interruption

- **Watch for the eviction notice** via the instance metadata service and save state.
- **Diversify:** allow several VM sizes and zones, so capacity is less likely to vanish all at once.
- **Mix capacity:** keep a baseline of on-demand or reserved instances and burst with spot.
- **Make work idempotent** so a retried job doesn't do things twice.
- **In Kubernetes,** taint spot node pools and only tolerate them for pods that can move.

## Setting it up

```bash
# Azure: a spot VM that's deallocated on eviction, paying up to the on-demand price
az vm create --resource-group rg-batch --name vm-batch01 --image Ubuntu2404 \
  --priority Spot --eviction-policy Deallocate --max-price -1
```

On AWS, prefer Auto Scaling groups or EC2 Fleet with a mix of instance types and the capacity-optimized allocation strategy over individual spot requests.

**[Open the Spot & Preemptible Savings Estimator →](https://techieshelp.com/apps/spot-savings-estimator)**

Got steady workloads instead? Compare commitments with the [Reservations & Savings Plan Break-even](https://techieshelp.com/apps/reservation-breakeven) calculator. Non-production VMs idle at night? Try the [Dev/Test Shutdown Savings Calculator](https://techieshelp.com/apps/dev-test-shutdown-savings).
