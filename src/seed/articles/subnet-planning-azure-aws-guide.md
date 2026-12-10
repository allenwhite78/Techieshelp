---
title: "How to Plan Subnets for Azure and AWS Without Painting Yourself Into a Corner"
slug: subnet-planning-azure-aws-guide
excerpt: "Subnet mistakes are cheap to make and expensive to fix, because re-addressing a subnet usually means redeploying what's in it. Here's how to size VNets and VPCs, allow for reserved addresses and service subnets, and leave room to grow."
inShort: "Azure and AWS each reserve five addresses in every subnet, so a /28 gives 11 usable addresses, not 14, and several managed services need dedicated subnets with minimum sizes. Allocate the largest subnets first on correct boundaries and keep the free space contiguous so you can grow without re-addressing."
category: networking
tags: [subnetting, networking, azure, aws, terraform]
seoTitle: "Subnet Planning for Azure and AWS | Techies Help"
metaDescription: "How to size VNets, VPCs and subnets in Azure and AWS: the five reserved addresses, service subnets, Kubernetes IP use and leaving room to grow."
relatedApp: cidr-subnet-planner
keyTakeaways:
  - "Azure and AWS each reserve five addresses in every subnet, so a /28 gives 11 usable addresses, not 14."
  - "Several managed services need their own dedicated subnets with minimum sizes. Plan for them up front."
  - "Allocate the largest subnets first on correct boundaries, and keep free space contiguous at the end of the range."
faqs:
  - question: "How many IP addresses does Azure reserve in a subnet?"
    answer: "Five: the network address, the default gateway, two addresses for Azure DNS, and the broadcast address. A /29 therefore gives you 3 usable addresses."
  - question: "How many IP addresses does AWS reserve in a subnet?"
    answer: "Five: the network address, the VPC router, the DNS server, one reserved for future use, and the broadcast address. The smallest subnet AWS allows is a /28."
  - question: "What is a wildcard mask?"
    answer: "The inverse of the subnet mask, used in Cisco ACLs and OSPF. For a /24 (255.255.255.0) the wildcard mask is 0.0.0.255."
---

# How to Plan Subnets for Azure and AWS Without Painting Yourself Into a Corner

Subnetting is one of those skills everyone learned once for an exam and has half-forgotten since. In the cloud, that's a problem, because subnet decisions are surprisingly permanent. You can't resize most subnets with resources in them, and you can't move resources between subnets without redeploying them.

The usual story: someone creates a VNet with a few /24s for a pilot. The pilot becomes production. Then the business wants AKS, a firewall, Bastion and private endpoints, and there's nowhere to put them.

> **Plan it properly in seconds:** The free [CIDR & Subnet Planner](https://techieshelp.com/apps/cidr-subnet-planner) sizes and packs your subnets with no overlaps, allows for Azure's and AWS's reserved addresses, and exports CSV or Terraform.

## Start with the address space

Before thinking about subnets, choose the VNet or VPC range, and choose it as part of an **organisation-wide plan**:

- **Use private ranges** from RFC 1918: `10.0.0.0/8`, `172.16.0.0/12` or `192.168.0.0/16`.
- **Never overlap** with on-premises networks, other VNets or VPCs, partner networks or VPN users. Overlapping ranges can't be peered or routed without NAT.
- **Avoid common defaults** such as `192.168.0.0/24` and `192.168.1.0/24` (home routers), `172.17.0.0/16` (Docker) and `10.0.0.0/16` (everyone's first VNet).
- **Size generously.** A /16 per region per environment is common in larger estates. Unused private address space costs nothing; running out costs a migration.

A typical hub-and-spoke plan might give the hub `10.100.0.0/22` and each spoke a /20 or /21 from a block reserved for that region.

## The five reserved addresses

Classic subnetting loses two addresses per subnet: network and broadcast. **Azure and AWS each lose five.**

- **Azure:** network address, default gateway, two addresses mapped to Azure DNS, and broadcast. Smallest subnet: /29 (3 usable).
- **AWS:** network address, VPC router, DNS, one reserved for future use, and broadcast. Smallest subnet: /28 (11 usable).

```text
/29  →   8 addresses →   3 usable (Azure only)
/28  →  16 addresses →  11 usable
/27  →  32 addresses →  27 usable
/26  →  64 addresses →  59 usable
/24  → 256 addresses → 251 usable
```

On a /24 it hardly matters. On the small subnets people create for appliances and service endpoints, it decides whether things fit.

## Don't forget the service subnets

Several managed services need **dedicated subnets** with specific names or minimum sizes. Plan for them from day one, even if you won't deploy them yet:

- **Azure:** `GatewaySubnet` for VPN and ExpressRoute gateways (/27 or larger recommended), `AzureFirewallSubnet` (/26), `AzureBastionSubnet` (/26 or larger), `RouteServerSubnet` (/26), Application Gateway (its own subnet, /24 recommended for v2 autoscaling), and delegated subnets for services such as App Service VNet integration, Container Apps and SQL Managed Instance.
- **AWS:** subnets for NAT gateways, load balancers, Transit Gateway attachments and interface endpoints, usually repeated in each availability zone.

## Size for what will run there

For each workload subnet, ask what will consume addresses:

- **VMs and their NICs**, including scale sets at their maximum size.
- **Private endpoints**: one IP each, and they add up quickly.
- **Kubernetes.** With Azure CNI or the AWS VPC CNI, **every pod** gets a VNet IP, so a node pool can consume hundreds. Overlay networking modes reduce this.
- **Load balancer front ends** and internal service IPs.
- **Growth**, ideally at least double what you need today.

## Pack subnets on correct boundaries

A subnet must start on a boundary that matches its size: a /24 must start on a multiple of 256 addresses, a /26 on a multiple of 64. If you allocate small subnets first, larger ones can't fit in the gaps between them and you waste space.

The fix is simple: **allocate the largest subnets first**, then work down. Unused space stays together at the end of the range, ready for the next subnet.

## Write it down, ideally as code

A subnet plan that lives in someone's head, or a spreadsheet nobody updates, will be ignored. Keep it:

- **in your infrastructure code** (Terraform, Bicep or CloudFormation), so it's what actually gets deployed,
- **in your IPAM or documentation**, with a column for what each subnet is for.

## How the CIDR & Subnet Planner helps

The [CIDR & Subnet Planner](https://techieshelp.com/apps/cidr-subnet-planner) does the arithmetic and the packing:

- **Cloud-aware sizing** that allows for the five addresses Azure and AWS reserve, and each platform's minimum subnet size.
- **No overlaps.** It packs the largest subnets first on correct boundaries, leaving free space in one block.
- **A subnet calculator** for any address: network, broadcast, usable range, subnet mask and wildcard mask for ACLs.
- **Export and share:** CSV or Terraform, or a link to the exact plan for a teammate to review.

## Ten minutes now saves a migration later

Every VNet you deploy without a plan is a future re-addressing project. Plan the next one properly.

**[Open the CIDR & Subnet Planner →](https://techieshelp.com/apps/cidr-subnet-planner)**

Connecting it to other networks? Check for clashes first with the [VNet / VPC Address Overlap Checker](https://techieshelp.com/apps/address-overlap-checker). Planning IPv6 too? Use the [IPv6 Address Planner](https://techieshelp.com/apps/ipv6-planner), and name everything consistently with the [Cloud Resource Naming Generator](https://techieshelp.com/apps/cloud-naming-generator).
