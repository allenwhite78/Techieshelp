---
title: "Windows Event IDs Every Admin Should Know"
slug: windows-event-ids-every-admin-should-know
excerpt: "A handful of Windows event IDs answer most troubleshooting and security questions: who logged on, why an account locked, what changed and why a server rebooted. Here they are, with logon types and failure codes decoded."
inShort: "Events 4624 and 4625 record successful and failed logons, with the logon type and status code explaining how and why, and 4740 on a domain controller names the computer behind a lockout. Alert on 1102 (audit log cleared), 4720 (user created), group additions such as 4728 and 7045 (service installed)."
category: sysadmin
tags: [windows, security]
seoTitle: "Windows Event IDs Every Admin Should Know | Techies Help"
metaDescription: "The Windows event IDs that matter: logons (4624, 4625), lockouts (4740), group changes, Kerberos, service installs, reboots, with codes and queries."
relatedApp: windows-event-id-lookup
keyTakeaways:
  - "4624 and 4625 are successful and failed logons; the logon type and status code tell you how and why."
  - "4740 on a domain controller names the computer that caused a lockout."
  - "1102 (audit log cleared), 4720 (user created), 4728/4732/4756 (added to a group) and 7045 (service installed) are worth alerting on."
faqs:
  - question: "Why don't I see 4625 events?"
    answer: "Logon auditing may be off. Enable 'Audit Logon' for success and failure in Advanced Audit Policy Configuration, usually through Group Policy."
  - question: "Where do domain logon events appear?"
    answer: "Kerberos and NTLM authentication events (4768, 4769, 4771, 4776) are logged on the domain controller that handled the request. 4624/4625 are logged on the machine being logged on to."
  - question: "How long are events kept?"
    answer: "Until the log fills and wraps, which on a busy DC can be hours. Forward important events to a SIEM such as Microsoft Sentinel if you need history."
---

# Windows Event IDs Every Admin Should Know

Windows logs thousands of event types, but a few dozen answer nearly every question you'll be asked: who logged on, why someone is locked out, who added that account to Domain Admins, and why the server restarted at 3am.

> **Look them up:** The free [Windows Event ID Lookup](https://techieshelp.com/apps/windows-event-id-lookup) explains each event, decodes logon types and failure codes, and builds PowerShell, XML filters and KQL to find them.

## Logons

- **4624:** successful logon.
- **4625:** failed logon.
- **4634 / 4647:** logoff.
- **4648:** logon with explicit credentials (runas, or a script using other credentials).
- **4672:** special privileges assigned: an admin logged on.

### Logon types

| Type | Meaning |
|---|---|
| 2 | Interactive (at the console) |
| 3 | Network (file shares, most remote access) |
| 4 | Batch (scheduled task) |
| 5 | Service |
| 7 | Unlock |
| 8 | Network with cleartext password (worth checking) |
| 9 | New credentials (runas /netonly) |
| 10 | Remote interactive (RDP) |
| 11 | Cached domain credentials |

### Common 4625 status codes

- **0xC000006A:** wrong password.
- **0xC0000064:** user name doesn't exist (many of these suggest password spraying).
- **0xC0000234:** account locked out.
- **0xC0000072:** account disabled.
- **0xC0000071 / 0xC0000193:** password or account expired.
- **0xC000006F / 0xC0000070:** outside allowed hours or workstations.

## Lockouts

- **4740:** account locked out. On a domain controller, the *Caller Computer Name* is where the bad passwords came from: usually a phone, a mapped drive or a service with an old password.
- **4767:** account unlocked.

## Kerberos and NTLM (domain controllers)

- **4768:** Kerberos ticket-granting ticket requested.
- **4769:** service ticket requested. Many requests for RC4 tickets can indicate Kerberoasting.
- **4771:** Kerberos pre-authentication failed. Code **0x18** is a bad password; **0x25** is clock skew.
- **4776:** NTLM credential validation.

## Account and group changes

- **4720:** user created. **4726:** user deleted.
- **4722 / 4725:** enabled / disabled.
- **4724:** password reset by someone else.
- **4728, 4732, 4756:** member added to a global, local or universal security group. Alert on these for privileged groups.

## Signs of tampering or persistence

- **1102:** the Security log was cleared. Rarely legitimate.
- **7045 / 4697:** a service was installed.
- **4698:** a scheduled task was created.
- **4688:** a process was created (needs process auditing; include the command line).
- **4104:** PowerShell script block logging captured a script.

## Reboots and crashes

- **1074:** a shutdown or restart was initiated, and by which process or user.
- **6005 / 6006:** the event log service started / stopped (boot and clean shutdown).
- **6008:** the previous shutdown was unexpected.
- **41 (Kernel-Power):** the system rebooted without shutting down cleanly.
- **7031 / 7034:** a service stopped unexpectedly.
- **1000:** an application crashed.

## Querying them

PowerShell's `Get-WinEvent` with a hashtable filter is fast even on large logs:

```powershell
Get-WinEvent -FilterHashtable @{ LogName = 'Security'; Id = 4740; StartTime = (Get-Date).AddDays(-1) }
```

**[Open the Windows Event ID Lookup →](https://techieshelp.com/apps/windows-event-id-lookup)**

Writing detection rules from these? The [Alert Rule Builder](https://techieshelp.com/apps/alert-rule-builder) can help, and the [Log Query Translator](https://techieshelp.com/apps/log-query-translator) converts searches between KQL, SPL and other query languages.
