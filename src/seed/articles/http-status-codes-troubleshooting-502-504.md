---
title: "HTTP Status Codes for Troubleshooters: 401 vs 403, 502 vs 504, and Where to Look"
slug: http-status-codes-troubleshooting-502-504
excerpt: "A status code tells you more than \"it's broken\". It tells you which side failed and which component to look at. Here's a troubleshooter's guide to the HTTP codes that matter, the headers behind them, and the proxy codes that confuse everyone."
inShort: "A 4xx code means the request was the problem and a 5xx means the server or something in front of it failed. A 401 means not authenticated and a 403 means authenticated but not allowed, while 502 and 504 come from a proxy or load balancer: a bad response and a timeout respectively."
category: dev-utilities
tags: [http, troubleshooting, api]
seoTitle: "HTTP Status Codes: 401 vs 403, 502 vs 504 | Techies Help"
metaDescription: "A troubleshooter's guide to HTTP status codes: what 401, 403, 502, 503 and 504 mean, Nginx 499 and Cloudflare 52x, and which log to open first."
relatedApp: http-reference
keyTakeaways:
  - "4xx means the request was the problem; 5xx means the server or something in front of it failed."
  - "401 means not authenticated; 403 means authenticated but not allowed."
  - "502 and 504 come from a proxy or load balancer: 502 is a bad or missing response, 504 is a timeout."
faqs:
  - question: "What is the difference between 502 and 504?"
    answer: "Both come from a proxy or load balancer. 502 means the server behind it sent a bad response or none at all (crashed, wrong port, connection reset). 504 means it waited too long for an answer."
  - question: "What is the difference between 401 and 403?"
    answer: "401 means you aren't authenticated, or your credentials failed. 403 means the server knows who you are but you aren't allowed."
  - question: "Why do I see 499 in Nginx logs?"
    answer: "499 is Nginx's own code for 'client closed the request': the client or an upstream proxy gave up before the server replied, usually because the backend was slow."
---

# HTTP Status Codes for Troubleshooters

"The site's down" could mean a dozen things. The HTTP status code narrows it down immediately. It tells you whether the problem is the request or the server, whether it's authentication or authorisation, and whether the error came from your application or from the load balancer, CDN or proxy in front of it.

Read it carefully and you know which team to call, and which log to open.

> **Look up any code or header:** The free [HTTP Status Code & Header Reference](https://techieshelp.com/apps/http-reference) explains every standard code plus IIS, Nginx and Cloudflare codes, the headers behind them, and can explain a whole response pasted from `curl -I` or your browser's developer tools.

## The five classes

| Class | Meaning | Who's at fault, usually |
|---|---|---|
| 1xx | Informational | — |
| 2xx | Success | — |
| 3xx | Redirection | Configuration |
| 4xx | Client error | The request: URL, auth, data |
| 5xx | Server error | The server, or something in front of it |

## The ones that matter most

### 301, 302, 307, 308: redirects

`301` and `308` are permanent; `302` and `307` are temporary. `307` and `308` keep the HTTP method, so a POST stays a POST. **Redirect loops** (too many redirects) usually come from HTTP-to-HTTPS rules fighting a load balancer that terminates TLS and forwards plain HTTP. Check `X-Forwarded-Proto`.

### 400 Bad Request

The server couldn't understand the request: malformed JSON, a missing required field, a header that's too large (often oversized cookies), or an invalid character in the URL.

### 401 Unauthorized vs 403 Forbidden

The most commonly confused pair:

- **401** means **not authenticated**: no credentials, expired token, wrong password. The response should include a `WWW-Authenticate` header saying how to authenticate.
- **403** means **authenticated, but not allowed**: the server knows who you are and the answer is no. Missing role, wrong scope, IP restriction, or a WAF rule.

With OAuth APIs, decode the access token: a wrong audience or expired token usually gives 401; a missing scope or role usually gives 403.

### 404 Not Found and 405 Method Not Allowed

`404` can mean the path is wrong, the resource doesn't exist, or the route isn't deployed. Some APIs return 404 instead of 403 to avoid revealing that a resource exists. `405` means the path exists but not for that method, such as a POST to a GET-only endpoint.

### 408, 413, 429

- **408 Request Timeout:** the client was too slow sending the request.
- **413 Content Too Large:** an upload exceeded a limit, often in the proxy (Nginx `client_max_body_size`, IIS `maxAllowedContentLength`) rather than the app.
- **429 Too Many Requests:** rate limiting. Check the `Retry-After` header and back off.

### 500 Internal Server Error

The application failed in a way it didn't handle. The answer is in the **application logs**, not the web server logs. In IIS, a substatus such as **500.19** (configuration error) or **500.30** (ASP.NET Core failed to start) narrows it down.

### 502 Bad Gateway vs 504 Gateway Timeout

Both come from a **proxy, load balancer or gateway**, not your application. The difference:

- **502:** the proxy got a **bad response, or none at all**, from the backend. The app crashed, it's listening on a different port, the connection was reset, or TLS between proxy and backend failed.
- **504:** the proxy **waited too long**. The backend is slow or stuck: a long database query, a deadlock, or a timeout shorter than the work takes.

For 502, check that the backend is running and reachable on the right port. For 504, check backend performance and compare the proxy's timeout with how long requests really take.

### 503 Service Unavailable

The server is temporarily unable to handle requests: overloaded, in maintenance, or with no healthy backends behind the load balancer. In IIS, it often means the **application pool has stopped**, frequently after repeated crashes triggered rapid-fail protection.

## Non-standard codes you'll see in logs

- **Nginx 499:** the client closed the connection before the server responded, usually because the backend was slow and the client, or an upstream proxy, gave up.
- **Cloudflare 520–527:** Cloudflare's own errors about your origin. 521 means the origin refused the connection; 522 means it timed out; 525 and 526 are TLS handshake and certificate problems between Cloudflare and your origin.
- **IIS substatus codes:** `401.1` (logon failed), `403.14` (directory listing denied), `404.3` (MIME type not configured) and many more.

## Read the headers too

The status code says what happened; the headers often say why:

- `WWW-Authenticate` on a 401 says which auth scheme is expected and sometimes why the token failed.
- `Retry-After` on a 429 or 503 says when to try again.
- `Location` on a redirect says where it's going.
- `Server`, `Via` and `X-Cache` reveal which layer answered: the app, a proxy or the CDN.
- `Access-Control-Allow-Origin` and friends explain most CORS failures.

```bash
curl -sSI https://app.contoso.com/api/orders
```

## How the HTTP Status Code & Header Reference helps

The [HTTP Status Code & Header Reference](https://techieshelp.com/apps/http-reference) is built for troubleshooting:

- **Every status code:** all standard codes plus common IIS, Nginx and Cloudflare codes, with common causes and which side to look at.
- **Headers explained:** routing, auth, caching, CORS, security and diagnostic headers, with examples and gotchas.
- **Explain a response:** paste `curl -I` or developer tools output and get each status and header explained.
- **Search your way:** by number, by class (5xx) or by words such as "timeout" or "cors".

## Let the code point you to the log

Before you start guessing, read the status code, work out which layer sent it, and open that layer's log first.

**[Open the HTTP Status Code & Header Reference →](https://techieshelp.com/apps/http-reference)**

Getting 401s from an API? Decode the token with the [JWT Decoder](https://techieshelp.com/apps/jwt-decoder). Setting response headers? Build them with the [Security Header & CSP Builder](https://techieshelp.com/apps/security-header-builder).
