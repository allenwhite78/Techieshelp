---
title: "The Ports Every Sysadmin Should Know: Active Directory, Exchange, SQL, VMware and More"
slug: common-tcp-udp-ports-sysadmins
excerpt: "\"Which ports does it need?\" is the first question in every firewall change. Here are the TCP and UDP ports behind Active Directory, email, databases, virtualisation and remote access, which ones are encrypted, and which should never face the internet."
inShort: "Active Directory needs DNS, Kerberos, LDAP, RPC with dynamic ports, SMB and Global Catalog, not just LDAP. Know which protocols are cleartext, such as Telnet, FTP and LDAP without TLS, and never expose RDP, SMB or database ports directly to the internet."
category: networking
tags: [firewall, troubleshooting]
seoTitle: "Common TCP and UDP Ports for Sysadmins | Techies Help"
metaDescription: "The ports behind Active Directory, email, databases, remote access and virtualisation, which are encrypted, and which should never face the internet."
relatedApp: port-lookup
keyTakeaways:
  - "Active Directory needs far more than LDAP: DNS, Kerberos, RPC with dynamic ports, SMB and Global Catalog too."
  - "Know which protocols are cleartext. Telnet, FTP, LDAP without TLS and SMBv1 should never cross untrusted networks."
  - "RDP, SMB, SQL and database ports should never be exposed directly to the internet."
faqs:
  - question: "Which ports does Active Directory need?"
    answer: "DNS 53, Kerberos 88 and 464, NTP 123, RPC 135 plus dynamic 49152–65535, LDAP 389 (and LDAPS 636), SMB 445, and Global Catalog 3268/3269. AD Web Services uses 9389."
  - question: "What is the difference between TCP and UDP?"
    answer: "TCP sets up a connection and guarantees delivery and order, so it suits web, email and file transfer. UDP just sends packets with no guarantees, which suits DNS, VoIP, video and VPNs."
  - question: "How do I check whether a port is open?"
    answer: "From Windows: Test-NetConnection server -Port 443. From Linux or macOS: nc -vz server 443. To see what's listening locally: ss -tulpn on Linux or netstat -ano on Windows."
---

# The Ports Every Sysadmin Should Know

Every firewall change, every new server and every "it works from here but not from there" problem eventually comes down to the same question: **which ports does it need?**

Vendor documentation answers it eventually, scattered across a dozen pages. Meanwhile, the change window is tonight. This guide collects the ports that come up most in real infrastructure work, and the security notes that go with them.

> **Look any port up instantly:** The free [Port & Protocol Lookup](https://techieshelp.com/apps/port-lookup) searches TCP and UDP ports by number, range or keyword, and shows whether each protocol is encrypted and what never to expose.

## Port ranges in one paragraph

Ports run from 0 to 65535. **Well-known ports** (0–1023) are for core services such as HTTP and SSH. **Registered ports** (1024–49151) are assigned to specific applications, such as SQL Server on 1433. **Dynamic or ephemeral ports** (49152–65535) are used temporarily for the client side of connections and for some services that pick a port at runtime, notably Windows RPC.

## Active Directory

AD is the classic case of "it needs more than you think". Between clients and domain controllers, and between DCs:

| Port | Protocol | Used for |
|---|---|---|
| 53 | TCP/UDP | DNS |
| 88 | TCP/UDP | Kerberos authentication |
| 123 | UDP | NTP time sync (Kerberos fails if clocks drift more than 5 minutes) |
| 135 | TCP | RPC endpoint mapper |
| 389 | TCP/UDP | LDAP |
| 445 | TCP | SMB (Group Policy, SYSVOL, NETLOGON) |
| 464 | TCP/UDP | Kerberos password change |
| 636 | TCP | LDAPS (LDAP over TLS) |
| 3268 / 3269 | TCP | Global Catalog / Global Catalog over TLS |
| 9389 | TCP | AD Web Services (PowerShell AD module) |
| 49152–65535 | TCP | Dynamic RPC (replication and many management tasks) |

The dynamic RPC range is the one people forget, and it's why AD across a firewall is painful. You can restrict replication to a fixed port with a registry setting if you need to.

## Email

| Port | Used for | Notes |
|---|---|---|
| 25 | SMTP between mail servers | Usually cleartext with optional STARTTLS |
| 587 | SMTP submission from clients | STARTTLS, authenticated |
| 465 | SMTP submission over implicit TLS | Encrypted from the start |
| 993 | IMAP over TLS | Use instead of 143 |
| 995 | POP3 over TLS | Use instead of 110 |
| 443 | Exchange Online, OWA, EWS, Outlook | HTTPS |

## Databases

| Port | Service |
|---|---|
| 1433 | SQL Server (default instance) |
| 1434 UDP | SQL Server Browser (named instances) |
| 1521 | Oracle |
| 3306 | MySQL / MariaDB |
| 5432 | PostgreSQL |
| 6379 | Redis |
| 27017 | MongoDB |

None of these should ever be reachable from the internet. Exposed databases and Redis instances are found and attacked within hours.

## Remote access and management

| Port | Service | Notes |
|---|---|---|
| 22 | SSH / SFTP | Encrypted. Use keys, not passwords |
| 23 | Telnet | Cleartext. Replace with SSH |
| 3389 | RDP | Never expose directly. Use a VPN, Bastion or a gateway |
| 5985 / 5986 | WinRM HTTP / HTTPS | PowerShell remoting |
| 161 / 162 UDP | SNMP / traps | Use SNMPv3. v1 and v2c send community strings in cleartext |
| 514 UDP | Syslog | Cleartext. 6514 for syslog over TLS |

## Virtualisation and containers

| Port | Service |
|---|---|
| 443 | vCenter and ESXi management |
| 902 | ESXi host agent (console, provisioning) |
| 8006 | Proxmox VE web interface |
| 2179 | Hyper-V VMConnect |
| 6443 | Kubernetes API server |
| 10250 | Kubelet API |
| 2376 | Docker daemon over TLS. 2375 is unencrypted and must never be exposed |

## TCP or UDP?

**TCP** sets up a connection and guarantees delivery and order, so it suits web traffic, email, file transfer and databases. **UDP** sends packets with no guarantees, so it suits DNS lookups, VoIP, video, NTP and VPNs like WireGuard, where speed matters more than perfect delivery. Some services, such as DNS and Kerberos, use both.

## Testing a port

```powershell
# Windows
Test-NetConnection dc01.contoso.local -Port 389
netstat -ano | findstr LISTENING
```

```bash
# Linux / macOS
nc -vz dc01.contoso.local 389
ss -tulpn
```

Remember that a successful test proves only that *something* is listening and reachable. It doesn't prove the right service is there or that the application works.

## How the Port & Protocol Lookup helps

The [Port & Protocol Lookup](https://techieshelp.com/apps/port-lookup) is built for change windows:

- **Instant search** by port number, range (such as `1-1024`) or keyword (`ldap`, `database`, `vpn`).
- **Security at a glance:** each port is marked encrypted, cleartext or optional TLS, with notes on what never to expose.
- **Enterprise focus:** AD, Exchange, SQL, VMware, Hyper-V, Kubernetes, Docker and VPN ports, not just the basics.
- **Port ranges explained:** whether a number is well-known, registered or ephemeral.

## Look it up before you open it

Every open port is attack surface. Know what it's for, whether it's encrypted and who should be able to reach it, then open it as narrowly as you can.

**[Open the Port & Protocol Lookup →](https://techieshelp.com/apps/port-lookup)**

Ready to write the rule? The [Firewall Rule & NAT Translator](https://techieshelp.com/apps/firewall-rule-translator) generates it for eight platforms.
