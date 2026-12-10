---
title: "SSH Config, Keys and Jump Hosts: A Practical Guide"
slug: ssh-config-and-keys-guide
excerpt: "Stop typing long ssh commands. Here's how ~/.ssh/config, modern Ed25519 and FIDO2 keys, ProxyJump through bastions, and restricted authorized_keys entries make SSH easier and safer."
inShort: "Use ~/.ssh/config so a short alias replaces a long command with the user, port, key and jump host. Generate Ed25519 keys, or ed25519-sk on a FIDO2 security key, protected by a passphrase, and restrict automation keys in authorized_keys with from=, command= and no-forwarding options."
category: sysadmin
tags: [linux, security]
seoTitle: "SSH Config, Keys and Jump Hosts Guide | Techies Help"
metaDescription: "A practical SSH guide: ~/.ssh/config aliases, Ed25519 and FIDO2 keys with ssh-keygen, ProxyJump through bastions, and restricting keys in authorized_keys."
relatedApp: ssh-config-builder
keyTakeaways:
  - "Use ~/.ssh/config so 'ssh web1' replaces a long command with user, port, key and jump host."
  - "Generate Ed25519 keys, or ed25519-sk on a FIDO2 security key, and protect them with a passphrase."
  - "Restrict automation keys in authorized_keys with from=, command= and no-forwarding options."
faqs:
  - question: "Is RSA still OK?"
    answer: "RSA keys of 3072 bits or more are still secure, and needed for some older systems. Ed25519 is shorter, faster and the better default for anything modern."
  - question: "What's the difference between ProxyJump and agent forwarding?"
    answer: "ProxyJump tunnels your connection through the bastion so your key never leaves your machine. Agent forwarding lets the bastion use your agent, which anyone with root there could abuse. Prefer ProxyJump."
  - question: "Why does SSH ignore my key?"
    answer: "Usually permissions: ~/.ssh must be 700 and authorized_keys 600 on the server, owned by the user. Run ssh -v to see which keys are tried."
---

# SSH Config, Keys and Jump Hosts: A Practical Guide

Most people use SSH with long commands they retype from memory. A few minutes spent on `~/.ssh/config` and good keys makes daily work faster and closes some common security gaps.

> **Build it:** The free [SSH Config & Key Builder](https://techieshelp.com/apps/ssh-config-builder) writes config entries, the ssh-keygen command for a modern key, and restricted authorized_keys lines. Your hosts stay in your browser.

## ~/.ssh/config

```text
Host *
    ServerAliveInterval 60
    AddKeysToAgent yes
    IdentitiesOnly yes

Host bastion
    HostName bastion.example.com
    User alex
    IdentityFile ~/.ssh/id_ed25519

Host web1
    HostName 10.20.1.15
    User alex
    ProxyJump bastion
```

Now `ssh web1` connects through the bastion with the right user and key. SSH uses the **first** value it finds for each setting, so put specific hosts before general patterns, or keep `Host *` defaults that you don't need to override. `IdentitiesOnly yes` stops SSH offering every key in your agent, which avoids "too many authentication failures".

## Modern keys

```bash
ssh-keygen -t ed25519 -C "alex@laptop-2026"
```

- **Ed25519** is the default choice: small, fast and secure.
- **ed25519-sk** (or ecdsa-sk) stores the key on a FIDO2 security key such as a YubiKey, so it can't be copied off your laptop and needs a physical touch to use: `ssh-keygen -t ed25519-sk`.
- **RSA** only for old systems, at 3072 or 4096 bits.

Always set a passphrase and let the agent remember it for the session. Copy the public key to a server with `ssh-copy-id web1`.

## Jump hosts

`ProxyJump` (or `ssh -J bastion web1`) tunnels through the bastion. Your private key stays on your machine and the bastion only relays the encrypted connection. Avoid `ForwardAgent yes` to hosts you don't fully trust: root on that host can use your agent while you're connected.

## Port forwarding

```text
Host db-tunnel
    HostName bastion.example.com
    LocalForward 5433 db.internal:5432
```

`ssh -N db-tunnel` makes the internal database reachable on `localhost:5433`.

## Restricting keys in authorized_keys

Keys for automation should be able to do one thing from one place:

```text
from="192.0.2.10",command="/usr/local/bin/backup-receive",no-port-forwarding,no-agent-forwarding,no-pty,no-X11-forwarding ssh-ed25519 AAAA... backup@server
```

Newer OpenSSH also supports `restrict` (all restrictions at once) and `expiry-time="20271231"`.

## Server side checklist

- `PasswordAuthentication no` once keys work.
- `PermitRootLogin no` or `prohibit-password`.
- Permissions: `~/.ssh` 700, `authorized_keys` 600.

**[Open the SSH Config & Key Builder →](https://techieshelp.com/apps/ssh-config-builder)**

Giving the same people admin rights? Write narrow rules with the [sudoers Builder](https://techieshelp.com/apps/sudoers-builder).
