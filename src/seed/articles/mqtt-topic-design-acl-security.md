---
title: "MQTT Topic Design and Access Control That Scales"
slug: mqtt-topic-design-acl-security
excerpt: "MQTT topics cost nothing to create, which is why many IoT projects end up with a tangle nobody can secure. Here's how to design a topic tree, the naming rules that avoid subtle bugs, and how to make sure each device can only use its own topics."
inShort: "Put the device ID in every MQTT topic a device publishes to, so the broker can enforce that it only uses its own. Use lower case with no leading slash or spaces, keep wildcards for subscriptions, use QoS 1 with idempotent handling for most messages, and retain only state such as online or offline."
category: iot
tags: [mqtt, iot]
seoTitle: "MQTT Topic Design and Access Control | Techies Help"
metaDescription: "How to design MQTT topics: hierarchy, naming rules, wildcards, retained messages and QoS, and least-privilege ACLs for Mosquitto and AWS IoT Core."
relatedApp: mqtt-topic-designer
keyTakeaways:
  - "Put the device ID in every topic a device publishes to, so the broker can enforce that it only uses its own."
  - "No leading slash, no spaces, lower case, and wildcards only in subscriptions."
  - "Use QoS 1 with idempotent handling for most messages, and retain only state such as online/offline."
faqs:
  - question: "Should I use one topic per sensor or one per device?"
    answer: "Usually one per device and message type (telemetry, status, commands), with all readings in the payload. Hundreds of tiny topics per device make ACLs and subscriptions harder without much benefit."
  - question: "What is a Last Will message?"
    answer: "A message the broker publishes on a device's behalf if it disconnects unexpectedly. Combined with a retained status topic, it gives every subscriber an accurate online/offline view."
  - question: "Is MQTT secure?"
    answer: "MQTT itself is just the messaging; security comes from TLS on port 8883, authentication (client certificates or credentials per device) and topic-level ACLs. Never run an internet-facing broker without all three."
---

# MQTT Topic Design and Access Control That Scales

MQTT's publish-subscribe model is easy to start with: pick a topic name and publish. Six months and five hundred devices later, the topic tree is a mix of conventions, and nobody's sure whether a compromised sensor could publish commands to every other device. A little design up front avoids both problems.

> **Design yours:** The free [MQTT Topic & ACL Designer](https://techieshelp.com/apps/mqtt-topic-designer) checks topic names, shows who receives each message, and generates a Mosquitto ACL and an AWS IoT Core policy.

## Build a hierarchy around how you'll subscribe

Topics are levels separated by slashes, and subscribers use wildcards to pick levels: `site/+` matches one level below site, and `site/#` matches everything below it. Design the hierarchy so the subscriptions you need are simple:

`contoso/{site}/{device}/telemetry`
`contoso/{site}/{device}/status`
`contoso/{site}/{device}/cmd`

A dashboard for one site subscribes to `contoso/sunderland/+/telemetry`; the backend takes everything with `contoso/+/+/telemetry`.

## Naming rules that avoid bugs

- **No leading slash.** `/contoso/...` creates an empty first level and is a different topic from `contoso/...`.
- **Lower case.** Topics are case-sensitive; `Telemetry` and `telemetry` are different.
- **No spaces or special characters**, and never a wildcard (`a/+` or `a/#`) in a topic you publish to.
- **Don't start with `$`.** That's reserved for broker topics such as `$SYS` and AWS's `$aws`.
- **Keep it shallow.** AWS IoT Core allows at most eight levels; four or five is plenty.

## Each device uses only its own topics

The most important rule: **every topic a device publishes to includes its own ID**, and the broker enforces it. Then a compromised device can't impersonate another or send commands.

In Mosquitto, ACL patterns substitute the client ID (`%c`) or username (`%u`):

`pattern write contoso/+/%c/telemetry`
`pattern read contoso/+/%c/cmd`

In AWS IoT Core, policies use the thing name: `topic/contoso/*/${iot:Connection.Thing.ThingName}/telemetry`. Backend services get broader access through their own users or roles.

## QoS and retained messages

- **QoS 0** (at most once) suits frequent readings where the next one will arrive soon.
- **QoS 1** (at least once) suits most messages; make handlers idempotent because duplicates happen.
- **QoS 2** (exactly once) is slow and not supported by AWS IoT Core; you rarely need it.
- **Retain** only state, such as online/offline status, so new subscribers get the latest value. Retained commands are replayed when devices reconnect, which is rarely what you want.

## Secure the broker

Use TLS on port 8883, authenticate every device (client certificates are best), apply the ACL, and set a Last Will on a retained status topic so you always know which devices are online.
