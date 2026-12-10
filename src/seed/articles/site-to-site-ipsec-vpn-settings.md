---
title: "Site-to-Site IPsec VPNs: Matching Settings Between Vendors"
slug: site-to-site-ipsec-vpn-settings
excerpt: "Most site-to-site VPNs that won't come up have one mismatched setting between the two ends. Here's how IKE phase 1 and phase 2 work, which settings must match, and sensible modern choices."
inShort: "Most site-to-site VPNs that won’t come up have one setting that doesn’t match: the phase 1 (IKE) and phase 2 (IPsec) encryption, integrity, DH group, lifetimes and PFS must agree on both ends. Use IKEv2 with AES-GCM or AES-256 and SHA-256 or better, and mirror the local and remote networks exactly."
category: networking
tags: [vpn, security]
seoTitle: "Site-to-Site IPsec VPN Settings Explained | Techies Help"
metaDescription: "How IPsec site-to-site VPNs work: IKE phase 1 and 2, settings that must match between Azure, AWS and firewalls, strong ciphers and troubleshooting."
relatedApp: vpn-tunnel-builder
keyTakeaways:
  - "Phase 1 (IKE) and phase 2 (IPsec) proposals must match on both ends: encryption, integrity, DH group, lifetimes and PFS."
  - "Use IKEv2, AES-GCM or AES-256 with SHA-256 or better, and ECP DH groups (19, 20) where both ends support them."
  - "Traffic selectors (local and remote networks) must mirror each other exactly, and must not overlap."
faqs:
  - question: "Why does my tunnel come up but pass no traffic?"
    answer: "Usually mismatched traffic selectors, a missing route on one side, or a firewall policy that doesn't allow the traffic through the tunnel."
  - question: "Policy-based or route-based?"
    answer: "Route-based (a tunnel interface with routes) is more flexible and supports dynamic routing with BGP. Policy-based ties the tunnel to specific network pairs and is mainly for older devices."
  - question: "How long should the pre-shared key be?"
    answer: "At least 32 random characters, generated rather than typed, and shared over a secure channel. Certificates are stronger if both ends support them."
---

# Site-to-Site IPsec VPNs: Matching Settings Between Vendors

Connecting an office firewall to Azure, AWS or another site with an IPsec VPN is routine, until the tunnel won't come up. Almost always, one setting differs between the two ends, and each vendor names things differently.

> **Build both ends:** The free [IPsec VPN Tunnel Config Builder](https://techieshelp.com/apps/vpn-tunnel-builder) produces matching settings for Azure, AWS, FortiGate, Palo Alto, Cisco, strongSwan and pfSense, and flags mismatches and weak options. Your IPs stay in your browser.

## Two phases

**Phase 1 (IKE SA)** authenticates the two gateways and sets up a secure channel to negotiate keys. Settings:

- IKE version (v2 preferred)
- encryption (AES-256, AES-GCM)
- integrity or PRF (SHA-256 or better)
- Diffie-Hellman group
- lifetime
- authentication (pre-shared key or certificate)

**Phase 2 (IPsec / Child SA)** carries your traffic. Settings:

- encryption and integrity (or an AEAD cipher like AES-GCM, which does both)
- PFS group (a fresh DH exchange for each key)
- lifetime (time and sometimes data volume)
- traffic selectors: the local and remote networks

## What must match

| Setting | Must match? |
|---|---|
| IKE version | Yes |
| Phase 1 encryption, integrity, DH group | Yes (one common proposal) |
| Phase 2 encryption, integrity | Yes |
| PFS on or off, and the group | Yes |
| Traffic selectors | Yes, mirrored: my local = your remote |
| Lifetimes | Ideally; mismatches usually work but cause odd rekey drops |
| Pre-shared key | Exactly, including case |

Cloud gateways often have fixed defaults or limited custom policy options, so start from what the cloud side supports and configure the firewall to match.

## Modern, compatible choices

- **IKEv2** rather than IKEv1.
- **AES-256-GCM** (or AES-256 with SHA-256) rather than 3DES or AES-128 with SHA-1.
- **DH groups 19 or 20** (elliptic curve), or group 14 as the minimum if one end can't do better. Avoid groups 1, 2 and 5.
- **PFS enabled** in phase 2.
- **A long random pre-shared key**, or certificates.

## Networks and routing

- **No overlaps:** if both sites use 192.168.1.0/24, the tunnel can't route between them without NAT. Plan address space early.
- **Route-based tunnels** with BGP make failover and adding networks much easier, and are what Azure and AWS expect for redundant connections.
- **Two tunnels:** AWS gives you two tunnel endpoints per connection, and Azure supports active-active gateways. Configure both for resilience.

## Troubleshooting order

1. **Phase 1 up?** If not: PSK, IKE version, proposals, or UDP 500/4500 blocked.
2. **Phase 2 up?** If not: proposals, PFS or traffic selectors.
3. **Traffic flowing?** If not: routes, firewall policies, or NAT applying to VPN traffic.

Read the logs on the side that *receives* the proposal; it usually names the setting it rejected.

**[Open the IPsec VPN Tunnel Config Builder →](https://techieshelp.com/apps/vpn-tunnel-builder)**

Planning address space so sites don't overlap? Use the [CIDR & Subnet Planner](https://techieshelp.com/apps/cidr-subnet-planner). Summarising the routes you send over the tunnel? Try the [Route Summarisation Calculator](https://techieshelp.com/apps/route-summarisation-calculator).
