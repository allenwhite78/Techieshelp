---
title: "PowerShell vs Bash: Equivalent Commands for Everyday Tasks"
slug: powershell-vs-bash-commands
excerpt: "Moving between Windows and Linux? Here are the PowerShell and Bash equivalents for files, text, processes, services and networking, and the differences that trip people up: objects versus text, case sensitivity and encodings."
inShort: "PowerShell pipes objects while Bash pipes text, which is why PowerShell filters on properties and Bash on columns. PowerShell comparisons are case-insensitive by default while most Linux tools are case-sensitive, and although PowerShell 7 runs on Linux, native tools are still the norm in Bash scripts."
category: sysadmin
tags: [powershell, linux]
seoTitle: "PowerShell vs Bash: Equivalent Commands | Techies Help"
metaDescription: "PowerShell and Bash equivalents for files, text search, processes, services and networking, plus the key differences: objects vs text and case sensitivity."
relatedApp: powershell-bash-translator
keyTakeaways:
  - "PowerShell pipes objects; Bash pipes text. That's why PowerShell filters on properties and Bash on columns."
  - "PowerShell comparisons are case-insensitive by default; most Linux tools are case-sensitive."
  - "PowerShell 7 runs on Linux and macOS, but native Linux tools are still the norm in Bash scripts."
faqs:
  - question: "Do Linux aliases like ls and cat work in PowerShell?"
    answer: "On Windows, PowerShell aliases ls, cat and rm to its own cmdlets, which take different options. On Linux, PowerShell 7 doesn't define those aliases, so the native tools run."
  - question: "What's the PowerShell equivalent of grep?"
    answer: "Select-String for text in files or pipelines, and Where-Object for filtering objects by property."
  - question: "How do I run a Bash script on Windows?"
    answer: "Use Windows Subsystem for Linux (WSL), or Git Bash for simple scripts."
---

# PowerShell vs Bash: Equivalent Commands for Everyday Tasks

Most admins now work across both Windows and Linux. The tasks are the same (find a file, search a log, restart a service) but the commands and the way they think are different.

> **Look up any task:** The free [PowerShell ↔ Bash Translator](https://techieshelp.com/apps/powershell-bash-translator) has over 80 everyday tasks side by side, searchable by task, cmdlet or Linux command.

## The big difference: objects vs text

Bash pipes **text** between programs; you cut columns with `awk` or `cut`. PowerShell pipes **objects** with properties; you pick properties by name.

```bash
ps aux --sort=-%mem | head -5
```

```powershell
Get-Process | Sort-Object WorkingSet64 -Descending | Select-Object -First 5
```

## Files

| Task | PowerShell | Bash |
|---|---|---|
| List files | `Get-ChildItem` | `ls -la` |
| Find by name | `Get-ChildItem -Recurse -Filter *.log` | `find . -name "*.log"` |
| Read a file | `Get-Content file.txt` | `cat file.txt` |
| Last 50 lines, live | `Get-Content app.log -Tail 50 -Wait` | `tail -n 50 -f app.log` |
| Copy | `Copy-Item a b` | `cp a b` |
| Delete a folder | `Remove-Item dir -Recurse` | `rm -r dir` |
| Disk usage | `Get-PSDrive` / `Get-Volume` | `df -h` |

## Text

| Task | PowerShell | Bash |
|---|---|---|
| Search in files | `Select-String -Pattern error -Path *.log` | `grep -i error *.log` |
| Count lines | `(Get-Content f).Count` | `wc -l f` |
| Replace text | `(Get-Content f) -replace 'a','b'` | `sed 's/a/b/g' f` |
| Unique values | `Sort-Object -Unique` | `sort -u` |

## Processes and services

| Task | PowerShell | Bash |
|---|---|---|
| List processes | `Get-Process` | `ps aux` |
| Stop a process | `Stop-Process -Name app` | `pkill app` |
| Service status | `Get-Service spooler` | `systemctl status cups` |
| Restart service | `Restart-Service spooler` | `sudo systemctl restart cups` |
| Recent errors | `Get-WinEvent -LogName System -MaxEvents 20` | `journalctl -p err -n 20` |

## Networking

| Task | PowerShell | Bash |
|---|---|---|
| IP addresses | `Get-NetIPAddress` | `ip addr` |
| Test a port | `Test-NetConnection host -Port 443` | `nc -zv host 443` |
| DNS lookup | `Resolve-DnsName host` | `dig host` |
| Listening ports | `Get-NetTCPConnection -State Listen` | `ss -tlnp` |
| HTTP request | `Invoke-RestMethod url` | `curl -s url` |

## Differences that catch people out

- **Case:** `-eq`, `-like` and `-match` ignore case in PowerShell (use `-ceq` and friends for case-sensitive). `grep` is case-sensitive unless you add `-i`.
- **Encodings:** Windows PowerShell 5.1 writes UTF-16 by default with `>`; PowerShell 7 uses UTF-8 without BOM. Linux tools expect UTF-8.
- **Line endings:** scripts edited on Windows can carry CRLF endings that break Bash (`/bin/bash^M: bad interpreter`).
- **Quoting:** Bash expands variables in double quotes; PowerShell does too, but escapes with a backtick rather than a backslash.

**[Open the PowerShell ↔ Bash Translator →](https://techieshelp.com/apps/powershell-bash-translator)**

Building a longer script? Try the [M365 & Exchange PowerShell Builder](https://techieshelp.com/apps/powershell-admin-builder) for Microsoft 365 admin tasks, or schedule it with the [Cron & Scheduled Task Generator](https://techieshelp.com/apps/cron-task-generator).
