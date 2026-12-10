---
title: "One Firewall Rule, Eight Syntaxes: iptables, nftables, Windows, Cisco ASA, pfSense, Azure NSG and AWS"
slug: firewall-rule-syntax-iptables-asa-nsg-aws
excerpt: "Every firewall platform says \"allow TCP 443 from this subnet\" in a different way, with different rule-ordering logic. Here's how the main platforms compare, the quirks that cause mistakes, and how to translate a rule reliably."
inShort: "Most firewalls use first-match-wins rule ordering, but in Windows Firewall block rules beat allow rules. AWS security groups can only allow, so denies need a network ACL or AWS Network Firewall, and on modern Linux nftables does the work even when you type iptables commands."
category: networking
tags: [firewall]
seoTitle: "Firewall Rule Syntax: iptables, ASA, NSG, AWS | Techies Help"
metaDescription: "The same firewall rule in iptables, nftables, Windows Firewall, Cisco ASA, pfSense, Azure NSG and AWS security groups, plus the rule-order traps."
relatedApp: firewall-rule-translator
keyTakeaways:
  - "Most firewalls use first-match-wins ordering. Windows Firewall is the exception: block rules beat allow rules."
  - "AWS security groups can only allow. To deny specific traffic, use a network ACL or AWS Network Firewall."
  - "nftables has replaced iptables in the Linux kernel, even when you type iptables commands."
faqs:
  - question: "Are firewall rules processed in order?"
    answer: "On most platforms, yes: the first matching rule wins (iptables, ASA, pf with quick, NSGs by priority). Windows Firewall is different: block rules take precedence over allow rules."
  - question: "What is the difference between iptables and nftables?"
    answer: "nftables is the modern replacement for iptables in the Linux kernel, with one tool for IPv4, IPv6 and bridging, sets and better performance. Most current distributions use nftables underneath."
  - question: "Why can't I deny traffic in an AWS security group?"
    answer: "Security groups are allow-lists: anything not allowed is denied. To block specific addresses explicitly, use a network ACL on the subnet, or AWS Network Firewall."
---

# One Firewall Rule, Eight Syntaxes

The change request is simple: allow the new monitoring server, `10.20.30.40`, to reach the web servers on TCP 443. In practice it means a Windows Firewall rule on the servers, an NSG rule in Azure, a security group update in AWS, a line on the Cisco ASA at the data centre edge and an iptables rule on the Linux reverse proxy.

Same intent, five syntaxes, five chances for a typo. And each platform has its own idea of rule order, direction and what "deny" means.

> **Write it once:** The free [Firewall Rule & NAT Translator](https://techieshelp.com/apps/firewall-rule-translator) takes one rule, plus an optional port forward, and generates the syntax for iptables, nftables, ufw, Windows Firewall, Cisco ASA, pfSense, Azure NSGs and AWS security groups.

## The same rule, side by side

Allow TCP 443 from `10.20.30.40` to `10.20.1.0/24`:

```bash
# iptables
iptables -A INPUT -p tcp -s 10.20.30.40 -d 10.20.1.0/24 --dport 443 -j ACCEPT

# nftables
nft add rule inet filter input ip saddr 10.20.30.40 ip daddr 10.20.1.0/24 tcp dport 443 accept

# ufw
ufw allow proto tcp from 10.20.30.40 to 10.20.1.0/24 port 443
```

```powershell
# Windows Firewall
New-NetFirewallRule -DisplayName "Allow HTTPS from monitoring" -Direction Inbound `
  -Protocol TCP -LocalPort 443 -RemoteAddress 10.20.30.40 -Action Allow
```

```text
! Cisco ASA
access-list OUTSIDE_IN extended permit tcp host 10.20.30.40 10.20.1.0 255.255.255.0 eq 443

# pfSense / pf
pass in quick proto tcp from 10.20.30.40 to 10.20.1.0/24 port 443
```

```bash
# Azure NSG
az network nsg rule create -g rg-web -n allow-https-monitoring --nsg-name nsg-web \
  --priority 200 --direction Inbound --access Allow --protocol Tcp \
  --source-address-prefixes 10.20.30.40/32 --destination-address-prefixes 10.20.1.0/24 \
  --destination-port-ranges 443

# AWS security group
aws ec2 authorize-security-group-ingress --group-id sg-0abc123 \
  --ip-permissions IpProtocol=tcp,FromPort=443,ToPort=443,IpRanges='[{CidrIp=10.20.30.40/32}]'
```

Notice the differences: subnet masks versus CIDR prefixes, `host` keywords, priorities, `quick`, and the fact that the AWS rule has no destination because it applies to whatever the security group is attached to.

## Rule order: the most common source of mistakes

**First match wins** on most platforms:

- **iptables and nftables** evaluate rules top to bottom in each chain. `-A` appends to the end; `-I` inserts at the top. A broad `DROP` above your new `ACCEPT` means it never matches.
- **Cisco ASA** access lists are processed in order, with an implicit deny at the end.
- **pf / pfSense** is "last match wins" by default, but `quick` makes a rule final as soon as it matches. pfSense's GUI rules use `quick`.
- **Azure NSGs** are processed by **priority number**, lowest first (100–4096), then the default rules.

The exception is **Windows Firewall**, where **block rules take precedence over allow rules**, regardless of order. If a block rule matches, no allow rule can override it, apart from authenticated-bypass rules.

The practical rule: put **specific rules above general ones**, and always check what's above a new rule.

## Stateful vs stateless

Almost every modern firewall here is **stateful**: allow the inbound connection and the reply traffic is allowed automatically. The notable exception is **AWS network ACLs**, which are **stateless**. You must allow the return traffic, usually ephemeral ports 1024–65535, explicitly.

## AWS can't deny in a security group

AWS **security groups are allow-lists only**. There's no deny rule: anything not allowed is denied. To block a specific address or range explicitly, you need a **network ACL** on the subnet (stateless, numbered rules, first match wins) or **AWS Network Firewall**. A translator that turns "deny from X" into a security group rule is wrong.

## iptables or nftables?

nftables replaced iptables in the Linux kernel years ago. On most current distributions, the `iptables` command is actually `iptables-nft`, a compatibility layer that writes nftables rules. For new configurations, write nftables directly: one tool covers IPv4, IPv6 and bridging, and **sets** make large allow and block lists efficient. On Ubuntu, `ufw` is a friendly front end for simple host firewalls.

## Port forwards (NAT)

Publishing an internal service adds a NAT rule as well as a filter rule, and each platform does it differently: DNAT in iptables and nftables, static PAT objects on the ASA, `rdr` rules in pf, and load balancers or NAT gateways in the cloud. Getting the filter rule to match the *translated* or *original* address is a classic trap. On the ASA, for example, ACLs reference the real internal IP since version 8.3.

## How the Firewall Rule & NAT Translator helps

The [Firewall Rule & NAT Translator](https://techieshelp.com/apps/firewall-rule-translator) takes the syntax out of the equation:

- **Eight platforms:** iptables, nftables, ufw, Windows Firewall (PowerShell), Cisco ASA, pfSense/pf, Azure NSG and AWS security groups.
- **Port forwards too:** add a NAT port forward and get matching DNAT, static PAT or `rdr` rules.
- **Validated input:** IPv4 addresses, CIDR ranges and port lists are checked before anything is generated.
- **Platform quirks handled:** for example, a deny on AWS produces a network ACL entry instead of an impossible security group rule.

## Get the intent right, then translate

Agree the rule in plain terms first: action, direction, protocol, source, destination and port. Then translate it consistently for every platform it touches.

**[Open the Firewall Rule & NAT Translator →](https://techieshelp.com/apps/firewall-rule-translator)**

Not sure which ports a service needs? Check the [Port & Protocol Lookup](https://techieshelp.com/apps/port-lookup). Working out source ranges? The [CIDR & Subnet Planner](https://techieshelp.com/apps/cidr-subnet-planner) gives you network and wildcard masks.
