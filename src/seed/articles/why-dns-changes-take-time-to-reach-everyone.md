---
title: "Why Does a DNS Change Take Time to Reach Everyone?"
slug: why-dns-changes-take-time-to-reach-everyone
excerpt: "You changed a DNS record, but some people still reach the old server. Nothing is spreading across the internet: resolvers are waiting for cached answers to expire. Here's how TTLs decide how long that takes."
inShort: "DNS changes don't travel anywhere. Resolvers around the world cache the old answer for as long as its TTL says, then ask again and get the new one. So how long a change takes depends on the TTL the old record had. Lower the TTL well before a planned change, and remember that 'not found' answers and delegations are cached too."
layout: explainer
category: networking
tags: [dns, troubleshooting]
seoTitle: "Why DNS Changes Take Time to Reach Everyone | Techies Help"
metaDescription: "DNS propagation explained: resolvers cache answers for the record's TTL, so changes appear as caches expire. How to plan a change and why some see old data."
relatedApp: dns-propagation-checker
keyTakeaways:
  - "There is no push: each resolver keeps the old answer until its TTL runs out, then asks again."
  - "The TTL that matters is the one on the old record, so lower it at least one old TTL before you change anything."
  - "Negative answers (the name doesn't exist) and nameserver delegations are cached too, on their own timers."
citations:
  - title: "RFC 1034: Domain Names: Concepts and Facilities"
    url: "https://www.rfc-editor.org/rfc/rfc1034"
    publisher: "IETF"
  - title: "RFC 1035: Domain Names: Implementation and Specification"
    url: "https://www.rfc-editor.org/rfc/rfc1035"
    publisher: "IETF"
  - title: "RFC 2308: Negative Caching of DNS Queries (DNS NCACHE)"
    url: "https://www.rfc-editor.org/rfc/rfc2308"
    publisher: "IETF"
  - title: "RFC 8767: Serving Stale Data to Improve DNS Resiliency"
    url: "https://www.rfc-editor.org/rfc/rfc8767"
    publisher: "IETF"
faqs:
  - question: "How long does DNS propagation take?"
    answer: "As long as the TTL on the old record, in the worst case. A record with a TTL of 3600 seconds can be served from caches for up to an hour after you change it."
  - question: "Can I force DNS to update faster?"
    answer: "Not for other people's resolvers. You can clear your own computer's and resolver's caches, but everyone else's caches expire on their own. Plan ahead by lowering the TTL before the change."
  - question: "Why do I still get 'not found' after adding a record?"
    answer: "Resolvers also cache the fact that a name doesn't exist. That negative answer is kept for a time taken from the zone's SOA record, so a name someone looked up just before you created it can stay missing for a while."
---

# Why Does a DNS Change Take Time to Reach Everyone?

You update a DNS record, check it, and it's right. Then a colleague in another office still lands on the old server. People call this "propagation", but nothing is spreading: your change is live on your DNS servers straight away. What everyone else sees depends on caches.

## What actually happens when someone looks up my name?

Most devices ask a recursive resolver, run by their ISP, their company or a public service. If the resolver doesn't have the answer, it asks the root servers, then the servers for the top-level domain, then your authoritative servers, and caches what it learns.[^1]

::walkthrough dns-resolution 5

## Why don't resolvers just ask every time?

It would be slow and would put a huge load on authoritative servers. So every record carries a time to live (TTL), in seconds, and a resolver may reuse its cached copy until the TTL runs out.[^2] The next lookup within that time comes straight from the cache.[^1]

That's the whole of "propagation": each resolver picked up your old record at a different moment, so each one's copy expires at a different moment too.

::walkthrough dns-resolution 7

## So how long will my change take?

Up to the TTL **of the old record**, counted from when each resolver last cached it. If the old A record had a TTL of 86,400 seconds (a day), some resolvers can keep serving it for a day after you change it. You can watch the answers converge with the [DNS Propagation Checker](https://techieshelp.com/apps/dns-propagation-checker).

To plan a change:

1. Lower the TTL (for example to 300 seconds) at least one old TTL before the change.
2. Make the change. Caches now expire within minutes.
3. Once everything has settled, put the TTL back up.

## What else gets cached?

- **"This name doesn't exist."** Negative answers are cached too, for a time taken from the zone's SOA record.[^3] If someone looked up a name just before you created it, they may keep getting "not found" for a while.
- **Which servers answer for your domain.** Changing nameservers involves records held by the parent zone, which have their own TTLs. Plan a nameserver move like any other change.
- **Old answers during outages.** Some resolvers are allowed to keep serving expired answers if your servers can't be reached, to keep things working.[^4]

## How do I check what people are actually seeing?

Ask the same question of several resolvers at once and compare the answers and the TTLs they have left. If they differ, you're looking at caches that haven't expired yet, not a broken change. If your own servers give the wrong answer, that's a real problem to fix.
