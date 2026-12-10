---
title: "Load Balancer Health Checks: How Fast Do Failures Get Removed?"
slug: load-balancer-health-checks
excerpt: "A health check's interval and thresholds decide how long users keep hitting a dead server and how quickly a fixed one comes back. Here's how to calculate it and choose a probe that tells the truth."
inShort: "A failed backend is removed after roughly the probe interval times the unhealthy threshold, and restored after the interval times the healthy threshold, which should be higher to avoid flapping. Probe a lightweight endpoint that checks the app itself, not one that fails when a shared dependency is down."
category: infrastructure
tags: [networking, availability]
seoTitle: "Load Balancer Health Checks Explained | Techies Help"
metaDescription: "How load balancer health checks work: interval, timeout and thresholds, failover and recovery time, choosing a probe path, avoiding flapping and cascades."
relatedApp: load-balancer-health-check-planner
keyTakeaways:
  - "Time to remove a failed backend ≈ interval × unhealthy threshold (plus the timeout of the last probe)."
  - "Time to restore ≈ interval × healthy threshold; a higher healthy threshold avoids flapping."
  - "Probe a lightweight endpoint that checks the app itself, not one that fails when a shared dependency is down."
faqs:
  - question: "Should the health check test the database?"
    answer: "Usually not directly. If the database is down, every backend fails its check and the load balancer has nothing to send traffic to. Check that the app process is up and can serve; report dependencies separately."
  - question: "Why does my backend keep going in and out of service?"
    answer: "Flapping: the probe is borderline, often because the timeout is close to the response time under load. Lengthen the timeout, raise the healthy threshold, or make the probe endpoint cheaper."
  - question: "TCP or HTTP checks?"
    answer: "HTTP checks are better: a TCP check only proves the port is open, not that the app works. Use TCP for non-HTTP services."
---

# Load Balancer Health Checks: How Fast Do Failures Get Removed?

A load balancer only spreads traffic to backends it believes are healthy. How quickly it notices a failure, and how quickly it trusts a recovered server, comes down to three numbers most people leave at the default.

> **Work out the timing:** The free [Load Balancer Health Check Planner](https://techieshelp.com/apps/load-balancer-health-check-planner) calculates removal and recovery times from your settings, checks platform limits, and gives matching config for Azure, AWS, HAProxy, Nginx and F5.

## The settings

- **Interval:** how often the probe runs.
- **Timeout:** how long to wait for a response before counting a failure.
- **Unhealthy threshold:** consecutive failures before removing the backend.
- **Healthy threshold:** consecutive successes before adding it back.

## The maths

**Time to remove ≈ interval × unhealthy threshold** (plus up to one timeout)

**Time to restore ≈ interval × healthy threshold**

With a 30-second interval and a threshold of 2, a dead server can keep receiving traffic for about a minute. With a 5-second interval and a threshold of 2, it's about ten seconds.

## Choosing values

- **Fast removal** matters for user-facing web apps: short intervals (5–10 s) and an unhealthy threshold of 2–3.
- **Slow, careful restoration** avoids sending traffic to a server that's still warming up: a healthy threshold of 3–5.
- **Timeout** should be well above normal response time under load, and shorter than the interval.
- **Don't go too aggressive:** very short intervals with a threshold of 1 remove servers on a single slow response, which can cascade under load.

## What to probe

The probe endpoint should answer one question: can this instance serve requests?

- **Use a dedicated path** like `/healthz` that's cheap to serve, unauthenticated and not cached.
- **Check local things:** the process is running, it can reach its own config, it's not shutting down.
- **Be careful with shared dependencies.** If the health check fails whenever the database is slow, every backend fails at once and the load balancer removes them all. A separate readiness or diagnostics endpoint can report dependencies for monitoring.
- **Return 200 for healthy**, a non-2xx code for unhealthy; some platforms let you match specific codes.

## Graceful shutdown

During deployments, fail the health check first (or deregister the instance), wait for connections to drain, then stop the app. Most platforms support connection draining or a deregistration delay for this.

## Platforms differ

Each platform has its own ranges and defaults for interval, timeout and thresholds, and some (such as network load balancers) only support TCP or HTTP without content matching. Check the limits before copying values between platforms.

**[Open the Load Balancer Health Check Planner →](https://techieshelp.com/apps/load-balancer-health-check-planner)**

Sizing how many backends you need? Use the [Application Capacity Planner](https://techieshelp.com/apps/capacity-planner). Configuring the proxy in front? Try the [Reverse Proxy Config Generator](https://techieshelp.com/apps/reverse-proxy-generator).
