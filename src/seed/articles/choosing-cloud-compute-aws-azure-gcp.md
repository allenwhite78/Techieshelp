---
title: "VMs, Containers, Kubernetes or Serverless? Choosing the Right Compute on AWS, Azure and Google Cloud"
slug: choosing-cloud-compute-aws-azure-gcp
excerpt: "Every cloud offers a dozen ways to run your code, and the names don't match between providers. Here's how to pick the right compute model for a workload, and the matching service on AWS, Azure and Google Cloud."
inShort: "Choose the compute model first (VMs, PaaS, serverless containers, functions or Kubernetes) and then the matching AWS, Azure or Google Cloud service. Serverless containers such as Cloud Run, Azure Container Apps and App Runner suit most new web workloads, while Kubernetes pays off with many services and a team to run it."
category: architecture
tags: [aws, azure, gcp]
seoTitle: "VMs, Containers or Serverless? Cloud Compute | Techies Help"
metaDescription: "How to choose between VMs, PaaS, serverless containers, functions and Kubernetes, with the matching AWS, Azure and Google Cloud services for each."
relatedApp: cloud-service-selector
keyTakeaways:
  - "Choose the compute model first (VMs, PaaS, serverless containers, functions or Kubernetes), then the provider's service."
  - "Serverless containers such as Cloud Run, Azure Container Apps and App Runner now suit most new web workloads."
  - "Kubernetes pays off with many services and a team to run it. For a handful of apps it's usually overkill."
faqs:
  - question: "Serverless functions or containers?"
    answer: "Functions suit short, event-driven code and cost nothing when idle. Serverless containers run any container image, handle longer requests and move more easily between clouds, while still scaling to zero."
  - question: "When is Kubernetes worth it?"
    answer: "When you run many services, need fine control over networking and scheduling, or want one platform across clouds, and have people to run it."
  - question: "Should I just lift and shift to VMs?"
    answer: "It's the fastest way to leave a data centre and a reasonable first step. Plan to modernise the busiest or most expensive workloads afterwards, and use reservations for steady VMs."
---

# VMs, Containers, Kubernetes or Serverless? Choosing Cloud Compute

Ask five engineers how to host a new application in the cloud and you'll get six answers. One wants Kubernetes because it's the industry standard. One wants Lambda because it's serverless. One wants a VM because it's what they know. All of them may be right for *some* workload. The question is which one is right for *yours*.

Making it harder, every provider uses different names for the same thing. Azure Container Apps, AWS App Runner and Google Cloud Run are all close cousins, but you wouldn't guess it from the names.

> **Get a recommendation in two minutes:** The free [Cloud Architecture & Service Selector](https://techieshelp.com/apps/cloud-service-selector) asks five questions about your workload and recommends the top three compute models, with the matching AWS, Azure and GCP services.

## Pick the model before the product

There are really only five compute models. Choose the model first, then map it to your provider.

| Model | AWS | Azure | Google Cloud |
|---|---|---|---|
| Virtual machines | EC2 | Virtual Machines | Compute Engine |
| Managed app platform (PaaS) | Elastic Beanstalk | App Service | App Engine |
| Serverless containers | App Runner, ECS on Fargate | Container Apps | Cloud Run |
| Functions | Lambda | Functions | Cloud Run functions |
| Managed Kubernetes | EKS | AKS | GKE |

## The five questions that decide it

### 1. What are you running?

An off-the-shelf application that needs a Windows server and an installer points to **VMs**. A web app or API you're building points to **PaaS or serverless containers**. Small pieces of code that react to events (a file upload, a queue message, a schedule) point to **functions**.

### 2. Is it stateful?

Stateless services, where any instance can handle any request, fit every model and scale easily. Stateful services that keep data on local disk or in memory are harder. Keep state in a managed database or cache wherever you can, and save VMs or StatefulSets for when you can't.

### 3. What does the traffic look like?

- **Steady, predictable load:** VMs or PaaS with reservations are the cheapest.
- **Spiky or unpredictable load:** serverless containers and functions scale quickly and charge only for what you use.
- **Long periods of nothing:** scale-to-zero platforms cost almost nothing when idle.

### 4. How much do you want to manage?

This is the question teams most often answer wrongly. Every step from functions to VMs adds work: patching, scaling, monitoring and capacity planning. That work is ongoing, and it's done by your most expensive people. Choose the least you can get away with.

### 5. Any special needs?

GPUs, specific kernel modules, licensed software tied to cores, very long-running jobs or strict network control can rule options out. Functions have execution time limits. Some PaaS platforms restrict what you can install.

## The default for new web workloads

For most new APIs and web apps, **serverless containers** are now the sensible default. Cloud Run, Azure Container Apps and App Runner:

- run any container image, so there's no lock-in to a function framework,
- scale to zero when idle and scale out quickly under load,
- handle long requests and WebSockets better than functions,
- need no cluster to patch or upgrade.

Move to Kubernetes when you outgrow them, not before.

## When Kubernetes is the right answer

Kubernetes is excellent at what it does: running many services with fine control over networking, scheduling, scaling and deployment. It's worth it when:

- you run dozens of services, not three,
- you need features such as service mesh, custom schedulers or operators,
- you want one platform across several clouds or on-premises,
- **and** you have a platform team to run it.

That last point matters. Even managed Kubernetes leaves you with upgrades, add-ons, ingress, policies and security to manage. For a small team, that time is better spent on the product.

## Lift and shift is fine, as a first step

If you're leaving a data centre against a deadline, moving VMs as they are is quick and low risk. The mistake is stopping there. Once you've moved, pick the most expensive or most troublesome workloads and modernise those, and buy reservations for VMs that will stay.

## How the Cloud Architecture & Service Selector helps

The [Cloud Architecture & Service Selector](https://techieshelp.com/apps/cloud-service-selector) turns this reasoning into a quick decision:

- **Five questions:** what you're running, state, traffic shape, how much you want to manage, and any special needs.
- **The top three compute models, ranked**, with why each one fits and what to watch out for, plus the options it ruled out.
- **All three clouds:** the matching AWS, Azure and Google Cloud services for each recommendation.
- **A shareable link** with your answers, so the team can review the recommendation together.

## Make the choice on purpose

The wrong compute choice isn't fatal, but it's expensive to undo once you have data, pipelines and people built around it. Spend two minutes thinking it through before you commit.

**[Open the Cloud Architecture & Service Selector →](https://techieshelp.com/apps/cloud-service-selector)**

Then pick the data layer with the [Database & Storage Decision Matrix](https://techieshelp.com/apps/database-storage-selector) and record the decision with the [ADR Generator](https://techieshelp.com/apps/adr-generator).
