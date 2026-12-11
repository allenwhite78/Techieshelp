---
title: "Why Is the First HTTPS Visit to a Site Slower?"
slug: why-first-https-visit-is-slower
excerpt: "The first request to a new HTTPS site waits on a DNS lookup, a TCP handshake and a TLS handshake before any content moves. Here's where the time goes, and why the second visit is faster."
inShort: "Before the first byte of a page arrives, the browser has to look up the name in DNS, open a TCP connection and complete a TLS handshake: each costs at least one round trip. Later requests reuse the cached DNS answer and the open connection, so they need only one round trip. HTTP/3 and TLS session resumption shrink the first visit too."
layout: explainer
category: networking
tags: [networking, certificates]
seoTitle: "Why the First HTTPS Visit Is Slower | Techies Help"
metaDescription: "Where the time goes on a first HTTPS visit: DNS, the TCP handshake, the TLS handshake and the request, round trip by round trip, and why later visits are fast."
relatedApp: latency-throughput-calculator
keyTakeaways:
  - "A brand-new HTTPS connection over TCP needs about three round trips (TCP, TLS 1.3, the request itself) plus a DNS lookup before the first byte arrives."
  - "Later requests reuse the cached DNS answer and the open connection, so they cost one round trip."
  - "TLS 1.3, HTTP/3 (QUIC) and session resumption all cut round trips from the first visit."
citations:
  - title: "RFC 9293: Transmission Control Protocol (TCP)"
    url: "https://www.rfc-editor.org/rfc/rfc9293"
    publisher: "IETF"
  - title: "RFC 8446: The Transport Layer Security (TLS) Protocol Version 1.3"
    url: "https://www.rfc-editor.org/rfc/rfc8446"
    publisher: "IETF"
  - title: "RFC 5246: The Transport Layer Security (TLS) Protocol Version 1.2"
    url: "https://www.rfc-editor.org/rfc/rfc5246"
    publisher: "IETF"
  - title: "RFC 1034: Domain Names: Concepts and Facilities"
    url: "https://www.rfc-editor.org/rfc/rfc1034"
    publisher: "IETF"
  - title: "RFC 9113: HTTP/2"
    url: "https://www.rfc-editor.org/rfc/rfc9113"
    publisher: "IETF"
  - title: "RFC 9000: QUIC: A UDP-Based Multiplexed and Secure Transport"
    url: "https://www.rfc-editor.org/rfc/rfc9000"
    publisher: "IETF"
faqs:
  - question: "How many round trips does a new HTTPS connection take?"
    answer: "Over TCP with TLS 1.3, one round trip for the TCP handshake, one for the TLS handshake and one for the request and response: three, plus any DNS lookup. With TLS 1.2 the handshake takes two round trips, so four."
  - question: "Why is the second request to the same site faster?"
    answer: "The DNS answer is cached and the browser keeps the connection open, so the next request goes straight out on the existing encrypted connection: one round trip."
  - question: "Does HTTP/3 make the first visit faster?"
    answer: "Yes. QUIC combines the transport and TLS 1.3 handshakes into one round trip, so a new HTTP/3 connection needs two round trips to the first byte instead of three."
---

# Why Is the First HTTPS Visit to a Site Slower?

Open a site you've never visited and the first response takes noticeably longer than every click after it. Most of that wait isn't the server thinking. It's setup: a series of round trips that have to finish before your browser is allowed to ask for the page.

## Where does the time go before the first byte?

Four things happen in order, and each one waits for the network to carry a message there and back (a round trip):

1. **DNS lookup.** The browser needs the site's IP address. If it isn't cached, it asks a recursive resolver, which may in turn ask other servers.[^4]
2. **TCP handshake.** SYN, SYN-ACK, ACK: one round trip before the browser can send anything.[^1]
3. **TLS handshake.** Agree keys and check the server's certificate. TLS 1.3 needs one round trip;[^2] TLS 1.2 needs two.[^3]
4. **The request itself.** Send the GET, wait for the response: one more round trip.

::walkthrough tcp-handshake 4

## How much does each round trip cost?

A round trip is limited by distance and the path, not bandwidth. As a worked example: at 40 ms round-trip time, a new TLS 1.3 connection over TCP spends about 120 ms (three round trips) before the first byte arrives, plus the DNS lookup. With TLS 1.2 it's about 160 ms. A faster connection doesn't change this, because the handshakes are small messages waiting on each other.

You can try the arithmetic for your own links with the [Latency & Throughput Calculator](https://techieshelp.com/apps/latency-throughput-calculator).

::walkthrough tls-13-handshake 7

## Why is the second request so much quicker?

Almost all of the setup is reused:

- **The DNS answer is cached** for its TTL, so there's no lookup.[^4]
- **The connection stays open.** Browsers keep HTTPS connections alive, and HTTP/2 sends many requests over one connection at the same time.[^5]
- **The keys are already agreed**, so each request is just one round trip.

Even a later visit that needs a new connection can skip part of the TLS work: TLS 1.3 session resumption reuses a key from the earlier session, and 0-RTT lets the client send its request in the very first message.[^2] 0-RTT data can be replayed by an attacker, so it's only safe for requests that don't change anything.

::walkthrough tls-13-handshake 8

## How do sites make the first visit faster?

- **Use TLS 1.3.** It saves a whole round trip over TLS 1.2.[^2]
- **Offer HTTP/3.** QUIC does the transport and TLS 1.3 handshakes together in one round trip.[^6]
- **Serve from close to the user.** A CDN shortens every round trip at once.
- **Keep connections few.** Each extra domain on a page can mean another DNS lookup, TCP handshake and TLS handshake. Fewer domains means fewer handshakes.

## What should I check when a site feels slow on first load?

Open the browser's developer tools, go to the Network tab and look at the timing for the first request. It splits the wait into DNS, connection (TCP) and SSL/TLS, so you can see whether the time goes on setup or on the server. If setup dominates, the round-trip time to the server is the thing to fix.
