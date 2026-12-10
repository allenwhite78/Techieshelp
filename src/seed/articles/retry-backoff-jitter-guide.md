---
title: "Retries, Backoff and Jitter: Getting Them Right"
slug: retry-backoff-jitter-guide
excerpt: "Retries turn brief blips into non-events, but done badly they turn a small outage into a big one and charge customers twice. Here's how to choose attempts, backoff and jitter, what to retry, and where dead-letter queues fit."
inShort: "Use exponential backoff with full jitter, a cap on each wait and a timeout on each attempt. Retry timeouts, connection errors and 408, 429, 502, 503 and 504 responses, never 400, 401, 403, 404, 409 or 422, and only retry idempotent operations, at one layer only."
category: data
tags: [api, automation]
seoTitle: "Retries, Exponential Backoff and Jitter | Techies Help"
metaDescription: "How to design retries: exponential backoff, jitter, which errors to retry, idempotency keys, layered retries, timeouts and dead-letter queues."
relatedApp: integration-retry-builder
keyTakeaways:
  - "Use exponential backoff with full jitter, a cap on each wait and a timeout on each attempt."
  - "Retry timeouts, connection errors, 408, 429, 502, 503 and 504. Never 400, 401, 403, 404, 409 or 422."
  - "Only retry operations that are idempotent or carry an idempotency key, and retry at one layer only."
faqs:
  - question: "How many retries should I use?"
    answer: "Three to five attempts in total is typical for calls someone is waiting on. Background work can retry longer, ideally through a queue that redelivers with growing delays before dead-lettering."
  - question: "What is a dead-letter queue?"
    answer: "Where messages go after their last attempt fails, so they aren't lost. Someone needs to be alerted when it isn't empty, fix the cause and replay the messages."
  - question: "What is a circuit breaker?"
    answer: "A switch that stops calling a failing service for a while once errors pass a threshold, then lets a few test calls through. It protects both sides during an outage, where retries alone would keep the pressure on."
---

# Retries, Backoff and Jitter: Getting Them Right

Networks drop packets, services restart and APIs throttle. A retry turns most of these blips into non-events. But a careless retry policy can turn a brief slowdown into a full outage, or charge a customer twice.

> **Design yours:** The free [Integration Retry & Error Handling Builder](https://techieshelp.com/apps/integration-retry-builder) shows your retry timeline and writes config for Step Functions, Azure Functions, Logic Apps, tenacity, Polly, TypeScript, SQS, Service Bus and SnapLogic.

## Exponential backoff

Wait longer after each failure: 1 second, then 2, 4, 8. The service gets room to recover and you don't hammer it. Cap the longest wait (say 30 seconds) so waits don't grow absurdly.

## Jitter

If 500 clients fail at the same moment and all wait exactly 2 seconds, they all retry at the same moment too. That synchronised wave can knock a recovering service over again.

Jitter randomises each wait. With **full jitter**, each client waits a random time between zero and the backoff value, spreading the 500 retries across the whole window. AWS's analysis found full jitter does the least total work while still finishing quickly. **Equal jitter** keeps half the wait fixed, and **decorrelated jitter** bases each wait on the previous one.

## What to retry

Retry what might succeed next time:

- timeouts and connection errors
- **408** Request Timeout
- **429** Too Many Requests, waiting as long as the `Retry-After` header says
- **502**, **503** and **504** gateway and availability errors

Don't retry **400**, **401**, **403**, **404**, **409** or **422**. They'll fail the same way every time. **500** is debatable: often a bug, sometimes a blip.

## Idempotency

A timeout doesn't tell you whether the request failed. The payment may have gone through and only the response was lost. Retrying a non-idempotent operation can create a second order or a second charge.

Reads, PUTs and DELETEs are usually safe. For POSTs, send an **idempotency key**: a unique ID generated once per logical request and sent on every attempt, which the server uses to recognise duplicates.

## Retry at one layer

If the browser retries 3 times, the API gateway 3 times and the SDK 3 times, one failing request becomes 27 calls. Retry at one layer, usually the outermost, and fail fast elsewhere.

## Time budgets

Add up the worst case: every attempt's timeout plus every wait. If the caller gives up after 29 seconds, as API Gateway REST APIs do by default, retries that run to 60 seconds are wasted. Shorten them, or move the work to a queue.

## When retries run out

For background work, failed messages should go to a **dead-letter queue**, not disappear. SQS uses a redrive policy with `maxReceiveCount`; Azure Service Bus moves messages to the dead-letter queue after `MaxDeliveryCount` deliveries (10 by default). Alert when the DLQ isn't empty.

For high-traffic callers, add a **circuit breaker** so they stop calling a service that's clearly down, giving it room to recover.
