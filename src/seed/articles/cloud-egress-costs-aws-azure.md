---
title: "Cloud Egress Costs Explained: Why Data Transfer Charges Surprise Everyone, and How to Cut Them"
slug: cloud-egress-costs-aws-azure
excerpt: "Getting data into the cloud is free. Getting it out, across regions or between availability zones isn't, and those charges hide in the bill until they're large. Here's how AWS and Azure charge for data transfer, and the design changes that reduce it."
inShort: "Data coming into the cloud is free, but you pay when it leaves, crosses regions or, on AWS, crosses availability zones. NAT gateway processing and cross-zone traffic are the most common surprises, and CDNs, private endpoints, keeping chatty services together and compression cut the bill most."
category: cloud-finops
tags: [cost, azure, aws, networking]
seoTitle: "Cloud Egress Costs: AWS and Azure Explained | Techies Help"
metaDescription: "How AWS and Azure charge for data transfer out, across regions and between zones, the NAT gateway trap, and the design changes that cut egress costs."
relatedApp: egress-cost-estimator
keyTakeaways:
  - "Inbound data from the internet is free; you pay when data leaves the cloud, crosses regions or, on AWS, crosses availability zones."
  - "NAT gateway processing charges and cross-zone traffic are the most common surprise lines."
  - "CDNs, private endpoints, keeping chatty services in the same zone, and compression usually make the biggest difference."
faqs:
  - question: "Is data coming into the cloud free?"
    answer: "Yes. AWS, Azure and Google Cloud don't charge for data transfer in from the internet. You pay when data leaves, crosses regions or, on AWS, crosses availability zones."
  - question: "Does AWS charge for traffic between availability zones?"
    answer: "Yes, typically $0.01 per GB in each direction, so $0.02 per GB for a round trip. Traffic within one zone over private IPs is free."
  - question: "How can I reduce egress costs?"
    answer: "Serve downloads through a CDN, keep chatty services in the same zone, use private or gateway endpoints instead of NAT for cloud services, compress data, and use ExpressRoute or Direct Connect for heavy on-premises traffic."
---

# Cloud Egress Costs Explained, and How to Cut Them

Cloud cost estimates usually focus on compute and storage. Then the first real bill arrives, with a line nobody budgeted for: **data transfer**. Sometimes it's a few percent of the bill. For data-heavy workloads, such as media, backups, analytics, APIs with large responses, or multi-region designs, it can be one of the biggest lines.

Data transfer charges are confusing because they depend on **where** data is going, not just how much. The same gigabyte can be free, cost a cent, or cost nine cents, depending on its route.

> **Estimate it before the bill does:** The free [Cloud Egress Cost Estimator](https://techieshelp.com/apps/egress-cost-estimator) compares AWS and Azure internet egress tiers, cross-zone, inter-region and NAT gateway charges side by side, in your currency.

## The basic rule: in is free, out costs

All the major clouds follow the same principle:

- **Inbound from the internet:** free.
- **Within the same zone, over private IPs:** free.
- **Out to the internet:** charged per GB, with a free allowance (typically the first 100 GB a month) and **cheaper rates at higher volumes**.
- **Between regions:** charged, more between continents.
- **Between availability zones:** charged on **AWS** (typically $0.01 per GB in **each direction**). **Azure** stopped charging for traffic between availability zones in May 2024.

Internet egress list prices for the first tier are typically **around $0.08–$0.09 per GB** on AWS and Azure, falling with volume. Moving 50 TB a month out to the internet can easily cost several thousand dollars.

## The charges that surprise people

### Cross-zone traffic

Highly available designs spread instances across availability zones, which is good. But on AWS, if your app servers in zone A talk constantly to a database or cache in zone B, every byte is charged in both directions. Chatty microservices spread across zones can rack up large bills.

### NAT gateways

Private subnets reach the internet, and often cloud services, through a **NAT gateway**. On AWS, NAT gateways charge an hourly fee **plus a per-GB processing charge** on everything that passes through, *on top of* any egress charge. A workload that pulls container images, OS updates or S3 data through a NAT gateway can generate a large NAT bill without anyone noticing.

### Inter-region replication

Disaster recovery and multi-region designs replicate data between regions. That's often the right call, but every replicated gigabyte is charged. Database replication, storage replication and log shipping all add up.

### Logging and monitoring

Sending logs from one region, cloud or SaaS service to another, or out to an on-premises SIEM, is data transfer too.

## How to reduce egress costs

**Use a CDN.** For downloads, websites, images and video, a CDN such as CloudFront, Azure Front Door or Cloudflare serves content from edge locations. Origin-to-CDN transfer is often discounted or free, and CDN egress is usually cheaper than direct egress at volume.

**Use private and gateway endpoints.** On AWS, **gateway endpoints for S3 and DynamoDB are free** and keep that traffic off the NAT gateway. Interface endpoints (PrivateLink) and Azure Private Endpoints have their own charges, but they're often cheaper than NAT processing for heavy traffic.

**Keep chatty services together.** Use zone-aware routing so app servers prefer a cache or database replica in their own zone. Many load balancers and service meshes support this.

**Compress.** Enable gzip or Brotli on APIs and web content, and compress backups and exports. Text-heavy data often shrinks by 70–90%.

**Use dedicated connections for heavy hybrid traffic.** **ExpressRoute** and **Direct Connect** have lower per-GB data transfer rates than internet egress, and some ExpressRoute plans include unlimited data. They're worth it once on-premises traffic is large and steady.

**Question the architecture.** Do you really need to replicate everything to another region, or only critical data? Does the analytics job need to pull the whole dataset out, or can it run where the data is?

## Find out where it's going

You can't reduce what you can't see:

- **AWS Cost Explorer**: group by usage type to see `DataTransfer-Out`, `DataTransfer-Regional` (cross-zone) and `NatGateway-Bytes`.
- **Azure Cost Management**: filter by meter category "Bandwidth".
- **VPC Flow Logs** and **NSG / VNet flow logs** show which resources are talking to what.

## How the Cloud Egress Cost Estimator helps

The [Cloud Egress Cost Estimator](https://techieshelp.com/apps/egress-cost-estimator) makes data transfer visible before it's billed:

- **AWS and Azure side by side:** internet egress tiers, cross-zone, inter-region and NAT gateway charges in one table.
- **Real tiers:** applies the 100 GB free allowance and volume tiers from the providers' price lists.
- **Your currency:** 15 currencies at today's ECB rate.
- **How to cut it:** the design changes that usually make the biggest difference.

## Design for where the data flows

Egress is one of the few cloud costs that's set almost entirely by architecture. Estimate it during design, and the fixes are cheap. Find it on the bill, and they mean rework.

**[Open the Cloud Egress Cost Estimator →](https://techieshelp.com/apps/egress-cost-estimator)**

Building the full business case? Use the [Cloud vs On-Premises TCO Estimator](https://techieshelp.com/apps/cloud-vs-onprem-tco). Planning a big one-off transfer? The [Bandwidth & Transfer Time Calculator](https://techieshelp.com/apps/bandwidth-calculator) tells you how long it'll take.
