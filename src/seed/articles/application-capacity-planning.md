---
title: "Application Capacity Planning: From Users to Instances"
slug: application-capacity-planning
excerpt: "How many servers or pods does an application need? Work it out from users, activity and peaks: requests per second, CPU time per request, Little's law for concurrency, and enough headroom to lose a zone."
inShort: "Size an application from its peak requests per second, not its total users: instances needed equals peak RPS times CPU seconds per request, divided by usable CPU per instance. Then add headroom and enough spare to lose a zone, and use Little’s law to size connection pools and thread counts."
category: architecture
tags: [performance, cloud]
seoTitle: "Application Capacity Planning Guide | Techies Help"
metaDescription: "Size an application from users to instances: peak requests per second, CPU per request, Little's law for concurrency, N+1 headroom and autoscaling limits."
relatedApp: capacity-planner
keyTakeaways:
  - "Start from peak requests per second, not total users: most users aren't active at the same moment, but peaks are much higher than averages."
  - "Instances needed = peak RPS × CPU seconds per request ÷ usable CPU per instance, then add headroom and enough spare to lose a zone."
  - "Little's law (concurrency = arrival rate × time in system) sizes connection pools and thread counts."
faqs:
  - question: "What CPU utilisation should I plan for?"
    answer: "Around 60–70% at peak is a common target. It leaves room for garbage collection, noisy neighbours and the time autoscaling takes to react."
  - question: "Where do I get CPU time per request?"
    answer: "From a load test or production metrics: total CPU seconds used in an interval divided by requests served. Measure it for your busiest endpoints, not a health check."
  - question: "Does autoscaling remove the need for capacity planning?"
    answer: "No. You still need a sensible minimum to survive a zone failure, a maximum to cap cost, and enough warm capacity to cover the minutes it takes new instances to start."
---

# Application Capacity Planning: From Users to Instances

"How many servers do we need?" usually gets answered with a guess, then corrected by an outage or a large bill. A few lines of arithmetic get you much closer, and make the assumptions visible so they can be challenged.

> **Work it out:** The free [Application Capacity Planner](https://techieshelp.com/apps/capacity-planner) turns users and activity into requests per second, concurrency and instance counts, with headroom and zone failure built in.

## Step 1: from users to peak requests per second

Total users is the wrong starting number. What matters is how many are active at the busiest moment and what they do.

1. **Active users at peak:** for an internal business app, often 10–30% of all users in the busiest hour.
2. **Actions per active user:** page loads, API calls or transactions per hour.
3. **Requests per action:** a single page can make ten or more API calls.
4. **Peak factor:** traffic isn't flat within the hour. Multiply the hourly average by 2–5 for the busiest minute, more for spiky events such as month end or a 9am login rush.

Peak RPS = active users × actions per hour × requests per action ÷ 3,600 × peak factor.

## Step 2: from requests to instances

You need one measured number: **CPU seconds per request**. If an endpoint uses 50 ms of CPU, one fully busy core can serve 20 requests a second.

Instances = peak RPS × CPU seconds per request ÷ (cores per instance × target utilisation).

Plan for 60–70% utilisation, not 100%. Then add:

- **N+1 or zone spare:** if you run across three availability zones, losing one removes a third of capacity. Size so the remaining two can carry the peak.
- **Growth:** whatever the business expects over the planning period.

## Step 3: concurrency with Little's law

Little's law says the average number of requests in the system equals the arrival rate times the time each spends there. At 200 RPS with a 300 ms response time, about 60 requests are in flight at once.

That number sizes thread pools, database connection pools and load balancer limits. If your database allows 100 connections and ten instances each open a pool of 20, you'll run out at peak.

## Step 4: bandwidth

Peak RPS × average response size gives peak throughput. 200 RPS at 150 KB is 30 MB/s, or about 240 Mbit/s: worth knowing for egress costs and firewall sizing.

## Step 5: autoscaling limits

- **Minimum:** enough to survive a zone failure at normal daytime load, not just one instance.
- **Maximum:** your calculated peak plus growth, as a cost and safety cap.
- **Scale-out trigger:** CPU around 60–70%, or requests per target, with a short warm-up allowance.

## Test it

These numbers are a hypothesis. Run a load test at the calculated peak, measure CPU per request and response times, and update the plan.

**[Open the Application Capacity Planner →](https://techieshelp.com/apps/capacity-planner)**

Writing the targets down? Turn them into measurable requirements with the [Non-Functional Requirements Builder](https://techieshelp.com/apps/nfr-builder).
