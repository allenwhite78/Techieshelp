---
title: "Azure Hybrid Benefit Explained: Using Your Windows and SQL Licences"
slug: azure-hybrid-benefit-explained
excerpt: "If you own Windows Server or SQL Server licences with Software Assurance, Azure Hybrid Benefit lets you stop paying for the licence part of Azure VMs. Here's how the core rules work and how to check you're covered."
inShort: "Azure Hybrid Benefit removes the Windows Server or SQL Server licence charge from Azure VMs when you bring eligible licences with Software Assurance or subscriptions. Licences are counted in cores, with minimums of 8 per VM for Windows Server and 4 for SQL Server, and only Datacenter edition can run on-premises and in Azure at once."
category: cloud-finops
tags: [azure, licensing, finops]
seoTitle: "Azure Hybrid Benefit Explained | Techies Help"
metaDescription: "How Azure Hybrid Benefit works for Windows Server and SQL Server: Software Assurance, minimum core licences per VM, 180-day dual use and coverage."
relatedApp: hybrid-benefit-calculator
keyTakeaways:
  - "Azure Hybrid Benefit removes the Windows Server or SQL Server licence charge from Azure VMs when you bring eligible licences with Software Assurance or subscriptions."
  - "Licences are counted in cores with per-VM minimums: 8 cores per VM for Windows Server and 4 for SQL Server."
  - "Datacenter edition can be used on-premises and in Azure at once; Standard edition can't, apart from a 180-day migration period."
faqs:
  - question: "Do I need Software Assurance?"
    answer: "Yes, or qualifying subscription licences. Licences without active Software Assurance aren't eligible."
  - question: "Can I combine Hybrid Benefit with reservations?"
    answer: "Yes. Reservations reduce the compute price and Hybrid Benefit removes the licence price, so they stack."
  - question: "Is this licensing advice?"
    answer: "No. Licensing terms change and depend on your agreements. Use the calculator for estimates and confirm with your licensing partner or Microsoft."
---

# Azure Hybrid Benefit Explained: Using Your Windows and SQL Licences

An Azure Windows VM's price includes a Windows Server licence. If you already own Windows Server licences with Software Assurance, you're paying twice. Azure Hybrid Benefit (AHB) lets you apply the licences you own and pay only for the compute.

> **Estimate your savings:** The free [Azure Hybrid Benefit Calculator](https://techieshelp.com/apps/hybrid-benefit-calculator) works out the core licences your VMs need, compares them with what you own, and gives Azure CLI and Resource Graph queries to switch it on.

## Who's eligible

- **Windows Server** Standard or Datacenter core licences with active **Software Assurance** or qualifying subscriptions.
- **SQL Server** Standard or Enterprise core licences with Software Assurance or subscriptions.

Linux subscriptions (Red Hat, SUSE) have their own Hybrid Benefit arrangement too.

## Counting cores: Windows Server

- Licences are per core, sold in packs.
- Each VM needs a **minimum of 8 core licences**, even if it has fewer vCPUs.
- A VM with 16 vCPUs needs 16.
- **Datacenter** licences can be used on-premises **and** in Azure at the same time.
- **Standard** licences are used either on-premises or in Azure, except during a **180-day** dual-use period for migration.

## Counting cores: SQL Server

- Each VM needs a **minimum of 4 core licences**.
- One **Enterprise** core licence with SA can cover **four vCPUs of SQL Server Standard** in Azure (a 1:4 ratio), which is useful if you own Enterprise but run Standard workloads.
- AHB also applies to Azure SQL Database and SQL Managed Instance on the vCore model.

## Worked example

Ten Windows VMs: six with 4 vCPUs and four with 8 vCPUs.

- The 4-vCPU VMs each need the 8-core minimum: 6 × 8 = 48.
- The 8-vCPU VMs need 8 each: 4 × 8 = 32.
- **Total: 80 core licences.**

If you own 64 Windows Server Standard cores with SA that you're retiring on-premises, you can cover eight of the ten VMs and pay the licence price only on two.

## Switching it on

In the portal, set **Licence type** on each VM. At scale, use Azure CLI or Policy:

```bash
az vm update --resource-group rg-apps --name vm-app01 --set licenseType=Windows_Server
```

Use Azure Resource Graph to find Windows VMs not yet using it, and Cost Management to confirm the saving.

## Keep records

Microsoft can ask you to show your licences cover what you've applied. Track which licences are assigned to Azure and which remain on-premises, especially after the 180-day period ends.

**[Open the Azure Hybrid Benefit Calculator →](https://techieshelp.com/apps/hybrid-benefit-calculator)**

Comparing reservations and savings plans too? See the [Reservations & Savings Plan Break-even](https://techieshelp.com/apps/reservation-breakeven) calculator. Planning a VMware exit to Azure? Try the [VMware Exit Calculator](https://techieshelp.com/apps/vmware-exit-calculator).
