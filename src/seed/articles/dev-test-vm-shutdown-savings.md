---
title: "Shutting Down Dev and Test VMs Out of Hours: How Much You Save"
slug: dev-test-vm-shutdown-savings
excerpt: "Non-production VMs running 24/7 are paid for 168 hours a week but used for about 50. Scheduling them off out of hours is one of the quickest cloud savings. Here's the maths and how to set it up."
inShort: "Running non-production VMs 12 hours on weekdays instead of 24/7 cuts compute hours by about 64%. Deallocated VMs stop compute charges, but disks, snapshots and some public IPs keep costing money, so use built-in schedulers or tag-based automation and make it easy for people to start a VM when they need it."
category: cloud-finops
tags: [finops, azure, aws]
seoTitle: "Dev/Test VM Shutdown Savings Explained | Techies Help"
metaDescription: "How much you save stopping dev and test VMs out of hours: the hours maths, what still charges (disks, IPs), and scheduling in Azure, AWS and GCP."
relatedApp: dev-test-shutdown-savings
keyTakeaways:
  - "Running 12 hours on weekdays instead of 24/7 cuts compute hours by about 64%."
  - "Stopped (deallocated) VMs stop compute charges, but disks, snapshots and some public IPs still cost money."
  - "Use built-in schedulers and tag-based automation, with an easy way for people to start a VM when they need it."
faqs:
  - question: "Does stopping a VM in Azure always stop billing?"
    answer: "Only if it's deallocated (Stopped (deallocated)). Shutting down from inside the operating system leaves it allocated and still charged for compute."
  - question: "What about reserved instances?"
    answer: "Reservations are paid whether the VM runs or not, so don't schedule VMs covered by reservations. Shutdown schedules suit pay-as-you-go VMs."
  - question: "Can databases and Kubernetes be scheduled too?"
    answer: "Many can: Azure SQL serverless pauses automatically, AKS clusters can be stopped, and EKS or AKS node pools can scale to zero out of hours."
---

# Shutting Down Dev and Test VMs Out of Hours: How Much You Save

Development and test environments are usually only used during working hours, but they're often left running all week. That's paying for the weekends, every night and every bank holiday.

> **Calculate it:** The free [Dev/Test Shutdown Savings Calculator](https://techieshelp.com/apps/dev-test-shutdown-savings) estimates the saving for your VMs, schedule and time zone, and gives the auto-shutdown setup for Azure, AWS and Google Cloud.

## The hours maths

A week has **168 hours**. Common schedules:

| Schedule | Hours per week | Saving vs 24/7 |
|---|---|---|
| 24/7 | 168 | 0% |
| 07:00–19:00, Monday–Friday | 60 | 64% |
| 08:00–18:00, Monday–Friday | 50 | 70% |
| 08:00–20:00, every day | 84 | 50% |

So a VM costing £200 a month at 24/7 costs about £72 on a 12-hour weekday schedule, saving roughly £128 a month, or over £1,500 a year per VM.

## What keeps charging

Stopping a VM saves **compute**. These continue:

- **Managed disks and EBS volumes:** charged by provisioned size whether the VM runs or not.
- **Snapshots and backups.**
- **Static public IP addresses** in many cases.
- **Licences** billed separately.

The calculator shows these separately so the saving isn't overstated.

## Make sure it really stops

- **Azure:** the VM must be **deallocated**. Use Azure's auto-shutdown, Azure Automation, or Logic Apps; stopping from inside Windows or Linux doesn't deallocate.
- **AWS:** stopped EC2 instances aren't charged for compute. EventBridge Scheduler or the Instance Scheduler solution can start and stop by tag.
- **Google Cloud:** instance schedule policies start and stop VMs on a timetable.

## Make it easy to opt out

People work late and at weekends sometimes. A shutdown schedule needs:

- A **tag** to exclude a VM (for example `autoshutdown: off`), with an owner and reason.
- A simple way to **start** a VM on demand, such as a self-service button or a chat command.
- **Notifications** before shutdown, so nobody loses unsaved work.

## Beyond VMs

The same idea applies to Kubernetes node pools (scale to zero overnight), serverless databases that pause, and test environments that can be torn down and recreated from infrastructure as code.

**[Open the Dev/Test Shutdown Savings Calculator →](https://techieshelp.com/apps/dev-test-shutdown-savings)**

Running workloads that can be interrupted? Compare the [Spot & Preemptible Savings Estimator](https://techieshelp.com/apps/spot-savings-estimator). Tracking the savings? Set up the [Cloud Budget & Alert Generator](https://techieshelp.com/apps/budget-alert-generator).
