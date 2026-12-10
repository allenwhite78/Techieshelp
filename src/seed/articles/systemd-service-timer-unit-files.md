---
title: "Writing systemd Unit Files: Services, Timers and Sandboxing Done Properly"
slug: systemd-service-timer-unit-files
excerpt: "Most systemd services in the wild run as root, restart badly and have no sandboxing at all. Here's how to write a unit file that waits for the network, restarts sensibly, runs as an unprivileged user and locks itself down, plus timers as a better cron."
inShort: "A good systemd service runs as a dedicated unprivileged user, waits for the network properly and uses Restart=on-failure with RestartSec so crash loops don’t hammer the system. A few sandboxing lines such as ProtectSystem, NoNewPrivileges and PrivateTmp limit the damage if it’s compromised, and timers make a better cron."
category: sysadmin
tags: [linux, automation]
seoTitle: "systemd Unit Files: Services and Timers | Techies Help"
metaDescription: "How to write a systemd service that waits for the network, restarts sensibly, runs unprivileged and is sandboxed, plus timers as a better cron."
relatedApp: systemd-unit-generator
keyTakeaways:
  - "Run services as a dedicated unprivileged user, not root."
  - "Restart=on-failure suits most daemons; add RestartSec so a crash loop doesn't hammer the system."
  - "A few lines of sandboxing (ProtectSystem, NoNewPrivileges, PrivateTmp) cut the damage a compromised service can do."
faqs:
  - question: "Should I use a systemd timer or cron?"
    answer: "Timers log to the journal, can catch up on runs missed while the machine was off (Persistent=true), add a random delay, and reuse the service's sandboxing. Cron is simpler for one-liners."
  - question: "What does Restart=on-failure do?"
    answer: "Restarts the service if it exits with an error, crashes or times out, but not if it exits cleanly or you stop it. It's the right choice for most daemons."
  - question: "How do I check how well a service is sandboxed?"
    answer: "Run systemd-analyze security name.service. It scores the exposure and lists every setting you could tighten."
---

# Writing systemd Unit Files: Services, Timers and Sandboxing

Most custom systemd services start life as a copy of a Stack Overflow answer: four lines, `ExecStart=`, `Restart=always`, and running as root because that's the default. It works, so nobody touches it again.

Then the app crashes in a tight loop and fills the disk with logs, or starts before the network is up and fails, or gets compromised and has root on the whole machine. A good unit file avoids all three, and it's only a dozen more lines.

> **Generate a proper unit file:** The free [systemd Unit File Generator](https://techieshelp.com/apps/systemd-unit-generator) builds service and timer units with sensible defaults, restart policies and sandboxing, plus the commands to install and test them.

## Anatomy of a good service

```ini
# /etc/systemd/system/myapp.service
[Unit]
Description=My application
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=myapp
Group=myapp
WorkingDirectory=/opt/myapp
EnvironmentFile=/etc/myapp/env
ExecStart=/opt/myapp/bin/myapp --config /etc/myapp/config.yml
Restart=on-failure
RestartSec=5

# Sandboxing
NoNewPrivileges=true
ProtectSystem=strict
ProtectHome=true
PrivateTmp=true
ReadWritePaths=/var/lib/myapp

[Install]
WantedBy=multi-user.target
```

Let's go through the parts that matter.

## Wait for the network properly

`After=network.target` only means the network *stack* has started, not that you have an IP address. Services that connect to databases or APIs at start-up should use:

```ini
After=network-online.target
Wants=network-online.target
```

If the service depends on another local service, such as a database, add `After=` and `Requires=` (or the softer `Wants=`) for that unit too.

## Run as a dedicated user

Create a system user with no login shell and run the service as it:

```bash
sudo useradd --system --no-create-home --shell /usr/sbin/nologin myapp
```

Then set `User=` and `Group=`. If the service only needs a throwaway identity, `DynamicUser=yes` creates one automatically each time it starts.

## Restart sensibly

- **`Restart=on-failure`** restarts the service if it crashes, exits with an error or times out, but not if it exits cleanly or you stop it. It's right for most daemons.
- **`Restart=always`** restarts even after a clean exit. Use it for things that should never stop.
- **`RestartSec=5`** waits between attempts, so a crash loop doesn't thrash the system.
- **`StartLimitIntervalSec` and `StartLimitBurst`** (in `[Unit]`) stop retrying after too many failures in a short time, so a broken service doesn't restart forever.

## Keep secrets out of the unit file

Unit files are world-readable. Put environment variables with secrets in an `EnvironmentFile=` with `600` permissions, or use systemd's credentials feature (`LoadCredential=`) on newer versions.

## Sandboxing: the part almost everyone skips

systemd can restrict what a service can see and do, with no code changes. A few lines block whole classes of attack:

- **`NoNewPrivileges=true`** stops the process gaining privileges through setuid binaries.
- **`ProtectSystem=strict`** makes the whole filesystem read-only, apart from paths you list in `ReadWritePaths=`.
- **`ProtectHome=true`** hides `/home`, `/root` and `/run/user`.
- **`PrivateTmp=true`** gives the service its own `/tmp`, invisible to other processes.
- **`PrivateDevices=true`**, **`ProtectKernelTunables=true`**, **`ProtectControlGroups=true`** and **`RestrictAddressFamilies=AF_INET AF_INET6 AF_UNIX`** go further for services that don't need hardware, kernel settings or unusual sockets.

Check the result:

```bash
systemd-analyze security myapp.service
```

It scores the service's exposure from 0 (locked down) to 10 (wide open) and lists every setting you could tighten. Most hand-written services score around 9.

## Timers: a better cron

For scheduled jobs, pair a **oneshot** service with a **timer**:

```ini
# /etc/systemd/system/backup.service
[Service]
Type=oneshot
User=backup
ExecStart=/usr/local/bin/backup.sh

# /etc/systemd/system/backup.timer
[Timer]
OnCalendar=*-*-* 02:00:00
Persistent=true
RandomizedDelaySec=15m

[Install]
WantedBy=timers.target
```

Compared with cron, timers:

- **log to the journal**, so `journalctl -u backup` shows every run and its output,
- **catch up** on runs missed while the machine was off (`Persistent=true`),
- **spread load** with a random delay,
- **reuse the service's sandboxing** and user settings.

Test a schedule expression before you rely on it:

```bash
systemd-analyze calendar "Mon..Fri 09:30"
```

## Installing and checking

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now myapp.service     # or backup.timer
systemctl status myapp.service
journalctl -u myapp.service -f
systemctl list-timers
```

## How the systemd Unit File Generator helps

The [systemd Unit File Generator](https://techieshelp.com/apps/systemd-unit-generator) gives you a solid starting point:

- **Services and timers:** a long-running service, or a oneshot job with a matching timer as a modern cron replacement.
- **Sensible defaults:** waits for the network, restarts on failure, runs as an unprivileged user.
- **Sandboxing levels:** basic or strict hardening, with each setting explained.
- **Install commands:** copy, reload, enable and check, plus how to test the schedule.

## Twelve lines more, far less risk

A proper unit file takes a few minutes longer to write than a minimal one, and you write it once. The difference shows up the first time something crashes or gets compromised.

**[Open the systemd Unit File Generator →](https://techieshelp.com/apps/systemd-unit-generator)**

Prefer classic cron, or need a Windows equivalent? Use the [Cron & Scheduled Task Generator](https://techieshelp.com/apps/cron-task-generator). Setting file permissions for the service? The [chmod & umask Calculator](https://techieshelp.com/apps/chmod-calculator) helps.
