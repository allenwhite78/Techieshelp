---
title: "Kubernetes Cost Allocation: Splitting the Cluster Bill by Namespace"
slug: kubernetes-cost-allocation-namespaces
excerpt: "A shared Kubernetes cluster arrives as one line on the cloud bill. Here's how to split it fairly between teams: requests versus usage, CPU versus memory, and what to do with shared services and idle capacity."
inShort: "Split a shared Kubernetes cluster’s bill by each namespace’s resource requests, because that’s what the scheduler reserves on each node. Turn node prices into a per-core and per-GiB rate, and decide openly how to share the cost of shared services and idle capacity, which are often a third of the bill."
category: cloud-finops
tags: [kubernetes, cost]
seoTitle: "Kubernetes Cost Allocation by Namespace | Techies Help"
metaDescription: "How to split a shared Kubernetes cluster's cost between namespaces and teams: requests vs usage, CPU and memory rates, shared services and idle capacity."
relatedApp: k8s-cost-estimator
keyTakeaways:
  - "Allocate by resource requests, because that's what the scheduler reserves on each node."
  - "Turn node prices into a per-core and per-GiB rate, then multiply by each namespace's requests."
  - "Decide openly how to handle shared services and idle capacity, because they're often a third of the bill."
faqs:
  - question: "What is Kubernetes showback?"
    answer: "Reporting each team's share of cluster cost without actually charging them. Chargeback goes further and bills the cost to the team's budget. Most organisations start with showback."
  - question: "Do I need a tool like OpenCost or Kubecost?"
    answer: "For continuous, per-workload reporting, yes. OpenCost is a CNCF project that does this inside the cluster. For a monthly estimate or to agree an allocation model first, a spreadsheet-style calculation is enough."
  - question: "Why does my cluster cost more than all the namespaces added up?"
    answer: "Because of idle capacity: node CPU and memory that no pod has requested. You pay for it anyway. It's usually caused by over-provisioned node pools or autoscaling headroom."
---

# Kubernetes Cost Allocation by Namespace

Kubernetes is very good at sharing infrastructure, and that makes it bad at telling you who used what. The cloud bill shows a cluster's nodes and a control plane fee; it doesn't show that the search team's pods take a third of the memory, or that monitoring costs more than the payments service.

Allocating that cost fairly between teams changes behaviour. Teams that see their share tune their requests, delete forgotten workloads and question whether they need three replicas in dev.

> **Estimate your split:** The free [Kubernetes cost per namespace estimator](https://techieshelp.com/apps/k8s-cost-estimator) turns node prices and namespace requests into a monthly cost per team, with shared services and idle capacity handled your way.

## Requests or usage?

Every container can declare **requests** (the CPU and memory the scheduler reserves for it) and **limits** (the most it may use). The scheduler places pods using requests, so a pod that requests 4 cores takes 4 cores of a node's capacity away from everyone else, even if it uses 0.5.

That's why **requests** are the usual basis for allocation: they reflect the capacity a team has claimed. Allocating by actual usage sounds fairer but rewards teams that over-request: they get cheap bills while blocking capacity everyone else pays for. Some tools charge the **higher of requests and usage**, which also catches pods that burst well past their requests.

Pods with no requests at all are a problem for both scheduling and cost. Use a LimitRange to give every container a default request.

## Turning a bill into rates

Cloud providers price nodes as a bundle of CPU and memory, so you need to split each node's cost between the two. A practical approach:

1. Add up the monthly cost of all nodes, plus the control plane fee if your provider charges one.
2. Decide the CPU share of that cost. Comparing per-vCPU and per-GiB prices for general purpose instances gives roughly **60–70% CPU and 30–40% memory**.
3. Divide the CPU portion by total node cores, and the memory portion by total node GiB. That gives a **cost per core** and a **cost per GiB** per month.
4. Multiply each namespace's requests by those rates.

Use your real node prices, including reservations, savings plans or committed-use discounts. Otherwise the allocation won't reconcile with the invoice.

## Shared services

Every cluster runs things that serve all tenants: `kube-system`, monitoring and logging, ingress controllers, cert-manager, policy engines and service meshes. They're often 10–20% of requests.

There are two common choices:

- **Show them as a platform cost** owned by the platform team. This is simple and makes the cost of the platform visible.
- **Spread them across tenant namespaces** in proportion to each one's direct cost. This recovers the full bill and reflects that tenants are what the platform exists for.

Either is fine. What matters is choosing one and writing it down.

## Idle capacity

Add up every namespace's share and you'll usually come up short of the bill. The gap is **idle capacity**: node resources no pod has requested. Autoscaler headroom, oversized node pools and fragmentation (a node with 3 cores free that no pending pod fits into) all contribute.

Again, there are two choices. Show idle as its **own line**, which highlights over-provisioning and puts pressure on the platform team to fix it. Or **spread** it across namespaces, which recovers the full cost but hides the inefficiency. Many organisations show it separately for a few months, fix the obvious waste, and then spread what's left.

## Getting the data

`kubectl` can sum requests per namespace for running pods with a little help from `jq`; the estimator includes a ready-made command. For continuous reporting, **OpenCost** (a CNCF project) runs in the cluster and reads your cloud provider's prices, and the managed offerings from the major clouds include cost views for their Kubernetes services.

Whatever you use, review the split with the teams before you send anyone a bill. An allocation model people understand and agree with changes behaviour; one that arrives as a surprise starts an argument. If cluster costs are part of a wider FinOps effort, the [tagging strategy builder](https://techieshelp.com/apps/tag-strategy-builder) helps make the rest of the estate as easy to allocate.
