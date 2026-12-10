---
title: "Cloud Unit Economics: Cost per Customer, Transaction and GB"
slug: cloud-unit-economics
excerpt: "A rising cloud bill isn't bad news if the business is growing faster. Unit economics (cost per customer, order or transaction) shows whether you're getting more efficient. Here's how to calculate and use it."
inShort: "Unit cost is the cloud cost of a service divided by a business volume such as customers, orders or GB processed. Split fixed platform costs from variable per-unit costs, because fixed costs make unit cost fall as you grow, and track the trend against targets."
category: cloud-finops
tags: [finops, leadership]
seoTitle: "Cloud Unit Economics Explained | Techies Help"
metaDescription: "Calculate cloud unit economics: cost per customer, transaction or GB, fixed vs variable spend, how unit cost changes with growth, and targets for FinOps."
relatedApp: unit-economics-calculator
keyTakeaways:
  - "Unit cost = cloud cost for a service ÷ a business volume such as customers, orders or GB processed."
  - "Split fixed platform costs from variable per-unit costs; fixed costs make unit cost fall as you grow."
  - "Track the trend and set targets: the conversation moves from 'the bill went up' to 'cost per order fell 12%'."
faqs:
  - question: "Which unit should I pick?"
    answer: "One the business already tracks and that drives cloud usage: active customers for SaaS, orders for e-commerce, claims for insurance, GB ingested for data platforms."
  - question: "What about shared costs?"
    answer: "Allocate shared platform costs (networking, monitoring, security tooling) by a sensible key such as usage share, or report them separately as fixed overhead."
  - question: "Is this the same as showback?"
    answer: "Related. Showback reports costs to the teams that incur them. Unit economics relates those costs to business output, so you can judge efficiency, not just size."
---

# Cloud Unit Economics: Cost per Customer, Transaction and GB

"Cloud spend is up 25% this year" sounds alarming. "Customers are up 40%, and cost per customer has fallen 11%" tells a very different story. Unit economics connects cloud costs to what the business actually produces.

> **Calculate yours:** The free [Cloud Unit Economics Calculator](https://techieshelp.com/apps/unit-economics-calculator) turns your bill and business volumes into unit costs, splits fixed and variable spend, and projects how unit cost changes as you grow.

## The basic calculation

**Unit cost = cloud cost ÷ units**

For a service costing £40,000 a month serving 20,000 active customers, the unit cost is £2 per customer per month.

## Fixed vs variable

Not all costs scale with volume:

- **Fixed:** baseline clusters, networking, monitoring, security tools, minimum database sizes. Roughly the same at 10,000 or 30,000 customers.
- **Variable:** compute that autoscales, storage per customer, data transfer, per-request services.

If £16,000 of the £40,000 is fixed and £24,000 variable:

- Variable cost per customer = £24,000 ÷ 20,000 = **£1.20**
- At 30,000 customers: £16,000 + (30,000 × £1.20) = £52,000, or **£1.73 per customer**

Growth spreads the fixed cost, so unit cost falls even though the bill rises.

## What the numbers tell you

- **Unit cost falling as volume grows:** healthy economies of scale.
- **Unit cost flat:** costs scale linearly; work on per-request efficiency.
- **Unit cost rising:** something is getting less efficient, or a new feature costs more per customer than expected.

## Using it

1. **Pick one or two units** per service that the business already measures.
2. **Allocate costs** with tags, subscriptions or accounts per service.
3. **Report monthly** alongside the total bill.
4. **Set targets:** a target unit cost tells engineering what "efficient enough" means.
5. **Use it in design:** estimate the unit cost of a new feature before building it.

## Common pitfalls

- **Untagged spend** that can't be allocated distorts the numbers. Fix tagging first.
- **Choosing a vanity unit** the business doesn't care about.
- **Ignoring commitments:** reservations and savings plans change effective prices; use amortised costs.

**[Open the Cloud Unit Economics Calculator →](https://techieshelp.com/apps/unit-economics-calculator)**

Allocating costs needs tags: start with the [Cloud Tagging Strategy Builder](https://techieshelp.com/apps/tag-strategy-builder). Building a full cost picture? Try the [Cloud vs On-Premises TCO Estimator](https://techieshelp.com/apps/cloud-vs-onprem-tco).
