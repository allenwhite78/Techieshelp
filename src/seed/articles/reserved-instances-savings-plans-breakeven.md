---
title: "Reserved Instances and Savings Plans: When Does a Cloud Commitment Actually Pay Off?"
slug: reserved-instances-savings-plans-breakeven
excerpt: "Commitments can cut cloud compute bills by 30–70%, or lock you into paying for capacity you've stopped using. Here's how to work out the break-even point, choose between reservations and savings plans, and decide between one and three years."
inShort: "A cloud commitment pays off when your utilisation is above one minus the discount, so a 40% discount needs the resource running more than 60% of the time. Savings plans trade a slightly smaller discount for flexibility, and a sensible approach is to commit to your steady baseline, typically 60 to 80% of usage, after right-sizing."
category: cloud-finops
tags: [cost, azure, aws]
seoTitle: "Reserved Instances & Savings Plans Break-even | Techies Help"
metaDescription: "When do reserved instances and savings plans pay off? The break-even rule, reservations vs savings plans, 1 vs 3 years, and how much to commit."
relatedApp: reservation-breakeven
keyTakeaways:
  - "The break-even utilisation is one minus the discount: a 40% discount pays off if you'd run the resource more than 60% of the time."
  - "Savings plans trade a slightly smaller discount for flexibility across instance types and regions."
  - "Cover your steady baseline, typically 60–80% of usage, and leave the rest on demand."
faqs:
  - question: "What is the break-even point for a reservation?"
    answer: "One minus the discount. A 40% discount breaks even if you'd otherwise run the instance more than 60% of the time; below that, pay-as-you-go is cheaper."
  - question: "Reserved instances or savings plans?"
    answer: "Savings plans commit to an hourly spend and apply across instance types, sizes and often regions, so they survive right-sizing and migrations. Reserved instances can be slightly cheaper but lock you to more specific choices."
  - question: "Should I commit for 3 years?"
    answer: "Only for a steady baseline you're confident will exist for three years. Many teams cover 60–80% of steady usage with commitments and leave the rest on demand."
---

# Reserved Instances and Savings Plans: When Do They Pay Off?

Pay-as-you-go pricing is the cloud's headline feature, and its most expensive option. For anything that runs steadily, AWS, Azure and Google Cloud all offer substantial discounts in exchange for a commitment: **30–40% for one year, and 50–70% or more for three**, depending on the service and payment option.

That's real money. But a commitment you don't use is money spent on nothing. The question isn't "should we use reservations?" It's "**how much should we commit, for how long, and in what form?**"

> **Work out the break-even:** The free [Reservations & Savings Plan Break-even](https://techieshelp.com/apps/reservation-breakeven) calculator compares on-demand, 1-year and 3-year commitments over three years, shows the usage you need to break even, and how long an upfront payment takes to pay back.

## The break-even rule

Here's the one number to remember:

```text
break-even utilisation = 1 − discount
```

With a **40% discount**, the commitment pays off if you'd otherwise run the resource **more than 60% of the time**. With a **65% discount**, the break-even is just **35%**.

Example: a VM costs $0.20 an hour on demand. A one-year reservation is 40% off, so $0.12 an hour, paid for every hour of the year whether you use it or not.

```text
Reservation:          $0.12 × 8,760 h = $1,051
On demand, 100% use:  $0.20 × 8,760 h = $1,752   → reservation saves $701
On demand, 50% use:   $0.20 × 4,380 h = $876     → on demand is $175 cheaper
```

A dev server that runs only during working hours (around 25–30% of the week) is better off on demand, or scheduled to shut down. A production database running 24/7 is an obvious candidate for a commitment.

## Reservations vs savings plans

**Reserved instances** (AWS) and **reservations** (Azure) commit to a **specific** resource: an instance family or size, in a region, sometimes an availability zone. They give the biggest discounts, but if you resize, change family or move region, the reservation may no longer apply. Some flexibility exists (instance size flexibility, exchanges), with conditions.

**Savings plans** (AWS Compute Savings Plans, Azure savings plan for compute) commit to an **hourly spend**, say $5 an hour, and apply automatically across instance types, sizes, regions and, on AWS, Fargate and Lambda. The discount is a little smaller, but the commitment survives right-sizing, modernisation and migrations.

For most organisations, savings plans are the safer default for compute, with reservations for things that won't change, such as a large database you've already sized.

Commitments also exist for **databases** (RDS, Azure SQL), **caches**, **storage** and other services, each with its own rules.

## One year or three?

Three-year commitments give much bigger discounts, but three years is a long time in IT. Ask:

- **Will this workload exist in three years?**
- **Will it still be this size?** Right-sizing and optimisation tend to shrink usage.
- **Will it still be on this kind of compute?** Moving to containers, serverless or a newer instance generation can strand a reservation.

A common approach: **three-year commitments for a stable core** you're confident about, **one-year commitments** for the next layer, and on demand for everything else.

## Compare over the same period

To compare fairly, look at **three years** in every case: three years on demand, a one-year commitment renewed three times, and a single three-year commitment. A one-year option can win if you expect usage to drop or change.

## Upfront payment

Most commitments offer **no upfront**, **partial upfront** or **all upfront** payment. Paying more upfront increases the discount slightly. Work out the **payback period**, the months until the upfront payment has paid for itself, and consider whether your organisation's cost of capital makes it worthwhile.

## How much to commit

Don't commit to your peak. Commit to your **baseline**:

1. Look at at least **30–90 days** of hourly usage.
2. Find the level you **never drop below**, or rarely do.
3. Cover **60–80%** of steady usage with commitments, and leave the rest flexible.
4. **Review quarterly** and add commitments as the baseline grows. Buying in smaller tranches over time is less risky than one big purchase.

Both AWS Cost Explorer and Azure Advisor recommend commitment amounts from your usage. Use them as a starting point, not an answer.

## Right-size first

Commit after you right-size, not before. Reserving an oversized instance locks in the waste for one or three years.

## How the Reservations & Savings Plan Break-even calculator helps

The [Reservations & Savings Plan Break-even](https://techieshelp.com/apps/reservation-breakeven) calculator makes the decision clear:

- **Break-even usage:** the share of hours you must run an instance for a commitment to beat pay-as-you-go.
- **1 vs 3 years:** compares on-demand, renewed 1-year and 3-year commitments over the same three years.
- **Upfront payback:** how many months until an upfront payment has paid for itself.
- **Any cloud:** uses your own prices and discounts for AWS, Azure or Google Cloud, in your currency.

## Commit to what you know

Commitments are one of the easiest cloud savings there are, provided you commit to what you'll actually use. Run the numbers before you click buy.

**[Open the Reservations & Savings Plan Break-even calculator →](https://techieshelp.com/apps/reservation-breakeven)**

Building a wider business case? Use the [Cloud vs On-Premises TCO Estimator](https://techieshelp.com/apps/cloud-vs-onprem-tco). Network charges creeping up? Check them with the [Cloud Egress Cost Estimator](https://techieshelp.com/apps/egress-cost-estimator).
