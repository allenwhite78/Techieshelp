---
title: "How Many Hosts Do You Need? VM Consolidation, vCPU Ratios and N+1 Explained"
slug: vm-host-sizing-consolidation-vcpu-ratio
excerpt: "Hardware refreshes and hypervisor migrations both start with the same question: how many hosts? Here's how to size a cluster from your VM estate, right-size before you buy, choose a vCPU ratio and leave room for failures and growth."
inShort: "Size a virtualisation cluster on measured use rather than allocated resources, because right-sizing VMs first often saves whole hosts. Start from about 4 vCPUs per physical core, or 2:1 or less for busy or latency-sensitive VMs, avoid memory overcommit in production, and always size for N+1."
category: infrastructure
tags: [vmware, cost]
seoTitle: "VM Host Sizing: vCPU Ratios and N+1 | Techies Help"
metaDescription: "Size a virtualisation cluster from your VMs: right-size first, choose a vCPU ratio, avoid memory overcommit, add N+1 and count licensing cores."
relatedApp: vm-rightsizing-calculator
keyTakeaways:
  - "Size on measured use, not allocated resources. Right-sizing VMs first often saves whole hosts."
  - "4:1 vCPU to physical core is a common starting point; use 2:1 or less for busy or latency-sensitive VMs."
  - "Avoid memory overcommit in production, and always size for N+1 so you can lose a host."
faqs:
  - question: "What vCPU to physical core ratio should I use?"
    answer: "4:1 is a common starting point for general server workloads. Use 2:1 or less for busy, latency-sensitive or database VMs, and check CPU ready time in production to tune it."
  - question: "Should I overcommit memory?"
    answer: "Avoid it for production: when memory runs short, hypervisors fall back to ballooning, compression and swapping, which hurt performance. It can be acceptable for VDI or test environments."
  - question: "What is N+1?"
    answer: "Enough hosts that the cluster can lose one (to failure or maintenance) and still run every VM. Larger or critical clusters often use N+2."
---

# How Many Hosts Do You Need? VM Consolidation and Right-sizing

There are two moments when every infrastructure team has to size a virtualisation cluster from scratch: a hardware refresh, and a hypervisor migration. Since Broadcom changed VMware's licensing, many teams are facing both at once.

The tempting approach is to add up what the VMs are allocated and buy enough hosts to match. That almost always overbuys, because most VMs are allocated far more than they use. And with per-core licensing for VMware and Windows Server, every unnecessary core costs money every year.

> **Size your cluster:** The free [VM Consolidation & Right-sizing Calculator](https://techieshelp.com/apps/vm-rightsizing-calculator) works out how many hosts you need for CPU, RAM and storage, right-sizes VMs to measured use, adds N+x and headroom, and counts licensing cores.

## Step 1: get the real numbers

Start with an inventory of your VMs and, crucially, **what they actually use**:

- **RVTools** (for VMware) exports every VM's allocated vCPU, RAM and disk, plus host details.
- **vCenter or Hyper-V performance data**, ideally over at least a month, including month-end.
- **Azure Migrate or similar assessment tools** collect utilisation over time and work for VMware, Hyper-V and physical servers.

You want **peak or 95th-percentile** CPU and RAM use, not averages. Averages hide the busy hour.

## Step 2: right-size before you size

Most estates are heavily over-allocated. VMs were built with 8 vCPUs "to be safe", or copied from a template sized for something else. Typical findings:

- average CPU use under 10–20%,
- VMs with twice the RAM they've ever used,
- powered-off VMs nobody has touched in a year.

Shrinking allocations towards measured peak plus a margin, and removing dead VMs, often cuts the requirement by a third or more. That can mean **fewer hosts and fewer licensed cores**, which is real money every year.

## Step 3: choose a vCPU ratio

Hypervisors share physical cores between virtual CPUs, so you can allocate more vCPUs than you have cores. How far you can go depends on the workload:

| Workload | Typical vCPU : core ratio |
|---|---|
| General server workloads | 4:1 |
| Busy application servers | 2:1 to 3:1 |
| Databases, latency-sensitive apps | 1:1 to 2:1 |
| VDI, light test and dev | 6:1 to 10:1 |

These are starting points. In production, watch **CPU ready time** (VMware) or **CPU wait time per dispatch** (Hyper-V). Rising values mean VMs are waiting for physical cores, and the ratio is too high.

## Step 4: be careful with memory

CPU overcommits gracefully: VMs just wait a little. **Memory doesn't.** When a host runs short, hypervisors fall back to ballooning, compression and finally swapping to disk, and performance collapses.

For production, size **physical RAM to cover allocated (right-sized) RAM**, plus hypervisor overhead. Memory overcommit is reasonable for VDI and test environments where VMs are similar and lightly loaded.

## Step 5: storage

Add up used capacity, not provisioned, then add growth and snapshot space. With hyperconverged storage, such as vSAN, Storage Spaces Direct or Ceph, remember that **replication multiplies raw capacity**: two-way mirroring needs twice the usable space in raw disk, and three-way needs three times.

## Step 6: find the bottleneck, then add spares

Work out how many hosts each resource needs on its own:

```text
CPU:     420 vCPU ÷ 4 ratio ÷ 64 cores per host        = 1.6 hosts
RAM:     2,400 GB ÷ (1,024 GB per host × 0.9 usable)   = 2.6 hosts
Storage: (fits within the hyperconverged design)
→ RAM-bound: 3 hosts
```

The largest number is your requirement, and the resource behind it is what drives the design. Here it's RAM, so buying hosts with more memory might reduce the count.

Then add:

- **N+1**, so the cluster can lose a host to failure or maintenance and still run everything. Larger or critical clusters use **N+2**.
- **Headroom** for growth over the hardware's life, typically 20–30%.

In the example: 3 hosts + 1 for N+1 = **4 hosts**.

## Step 7: count the licences

Per-core licensing makes host design a licensing decision:

- **Windows Server Datacenter** must license every physical core, with a minimum of 8 cores per CPU and 16 per host.
- **VMware vSphere Foundation and Cloud Foundation** license every core, with a minimum of 16 cores per CPU.

Fewer, larger hosts often reduce RAM and storage overhead but may raise per-host licensing minimums less than you'd think. More cores per host can be cheaper or more expensive depending on the products. Run the numbers both ways.

## How the VM Consolidation & Right-sizing Calculator helps

The [VM Consolidation & Right-sizing Calculator](https://techieshelp.com/apps/vm-rightsizing-calculator) does the sizing in one place:

- **CPU, RAM or storage bound:** shows how many hosts each resource needs and which one drives the design.
- **Right-sizing:** shrinks allocations to measured use before sizing, often saving whole hosts.
- **N+x and headroom:** spare hosts for failures and maintenance, and free capacity for growth.
- **Licensing cores:** Windows Server and VMware core counts with their minimums.

## Buy for what you use

The cheapest host is the one you don't need to buy, power, cool and license. Right-size first, then size the cluster.

**[Open the VM Consolidation & Right-sizing Calculator →](https://techieshelp.com/apps/vm-rightsizing-calculator)**

Deciding whether to stay on VMware at all? Compare the options with the [VMware Exit Calculator](https://techieshelp.com/apps/vmware-exit-calculator). Thinking about cloud instead? The [Cloud vs On-Premises TCO Estimator](https://techieshelp.com/apps/cloud-vs-onprem-tco) puts both on the same timeline.
