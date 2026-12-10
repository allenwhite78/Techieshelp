---
title: "Reverse Proxy Configuration: The Settings People Forget"
slug: reverse-proxy-configuration-guide
excerpt: "Putting an app behind Nginx, Apache, Caddy or Traefik takes five lines, until uploads fail, WebSockets drop and the app logs the proxy's IP for every user. Here are the settings that fix those."
inShort: "Behind a reverse proxy, pass X-Forwarded-For, X-Forwarded-Proto and Host so the app sees the real client and scheme. WebSockets need the Upgrade and Connection headers passed through with longer timeouts, and upload limits should match the app, because Nginx’s default body limit is just 1 MB."
category: sysadmin
tags: [web, security]
seoTitle: "Reverse Proxy Configuration Guide | Techies Help"
metaDescription: "Reverse proxy settings people forget in Nginx, Apache, Caddy and Traefik: forwarded headers, WebSockets, upload limits, timeouts, HTTPS redirects and HSTS."
relatedApp: reverse-proxy-generator
keyTakeaways:
  - "Pass X-Forwarded-For, X-Forwarded-Proto and Host so the app sees the real client and scheme."
  - "WebSockets need the Upgrade and Connection headers passed through, and longer timeouts."
  - "Raise upload limits and timeouts to match the app; Nginx's default body limit is just 1 MB."
faqs:
  - question: "Which reverse proxy should I use?"
    answer: "Caddy is simplest and gets certificates automatically. Nginx is the most widely documented. Traefik suits Docker and Kubernetes because it configures itself from labels. Use what your team can support."
  - question: "Why does my app redirect to http after login?"
    answer: "The app doesn't know the original request was HTTPS. Send X-Forwarded-Proto and configure the app to trust headers from the proxy."
  - question: "Should the app trust X-Forwarded-For?"
    answer: "Only from your proxy's address. Otherwise a client can send a fake header and spoof its IP in your logs and rate limits."
---

# Reverse Proxy Configuration: The Settings People Forget

A reverse proxy sits in front of your application to handle HTTPS, route requests and add security headers. The basic config is short, and that's the trap: the defaults break uploads, WebSockets and logging in ways that only show up later.

> **Generate a config:** The free [Reverse Proxy Config Generator](https://techieshelp.com/apps/reverse-proxy-generator) writes Nginx, Apache, Caddy, Traefik, HAProxy and IIS configuration with forwarded headers, WebSockets, limits and security headers, plus install and test commands.

## A complete Nginx example

```nginx
server {
    listen 443 ssl;
    http2 on;
    server_name app.example.com;

    ssl_certificate     /etc/letsencrypt/live/app.example.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/app.example.com/privkey.pem;

    client_max_body_size 50m;
    add_header Strict-Transport-Security "max-age=31536000" always;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection $connection_upgrade;
        proxy_read_timeout 300s;
    }
}

server {
    listen 80;
    server_name app.example.com;
    return 301 https://$host$request_uri;
}
```

`$connection_upgrade` needs a `map` block in the `http` section that sets it to `upgrade` when an Upgrade header is present and `close` otherwise.

## The settings, one by one

**Forwarded headers.** Without them, the app sees every request coming from the proxy on HTTP. Logs show one IP, rate limiting treats all users as one, and apps generate `http://` links and redirects.

**Trust only your proxy.** Configure the app to read forwarded headers only from the proxy's address (Express `trust proxy`, ASP.NET `ForwardedHeadersOptions`, Django `SECURE_PROXY_SSL_HEADER`).

**WebSockets.** They start as HTTP and "upgrade". The proxy must pass `Upgrade` and `Connection` headers and use HTTP/1.1 to the backend. Without them, live updates and chat features silently fail.

**Upload limits.** Nginx rejects bodies over 1 MB by default with a 413 error. Set `client_max_body_size` to what the app needs.

**Timeouts.** Long reports, exports and WebSockets need longer read timeouts than the default 60 seconds.

**HTTPS redirect and HSTS.** Redirect port 80 to 443, then add HSTS once you're sure everything works over HTTPS.

## Caddy: the short version

```text
app.example.com {
    reverse_proxy 127.0.0.1:3000
}
```

Caddy gets a certificate automatically, redirects HTTP to HTTPS, passes forwarded headers and handles WebSockets by default.

## Test before you reload

```bash
sudo nginx -t && sudo systemctl reload nginx
sudo apachectl configtest && sudo systemctl reload apache2
caddy validate --config /etc/caddy/Caddyfile
```

**[Open the Reverse Proxy Config Generator →](https://techieshelp.com/apps/reverse-proxy-generator)**

Tightening the TLS settings? Use the [TLS Configuration Generator](https://techieshelp.com/apps/tls-config-generator). Adding headers like CSP? Try the [Security Header & CSP Builder](https://techieshelp.com/apps/security-header-builder).
