---
title: "logrotate Explained: Stop Logs Filling Your Disk"
slug: logrotate-configuration-guide
excerpt: "A full /var partition is one of the most common avoidable outages on Linux. Here's how logrotate works, the directives that matter, create versus copytruncate, and how to test a config before it bites."
inShort: "logrotate runs once a day from cron or a systemd timer, so size limits are only checked then unless you run it more often. Use create with a postrotate reload when the app can reopen its log and copytruncate only when it can’t, and dry-run every new config with logrotate --debug."
category: sysadmin
tags: [linux]
seoTitle: "logrotate Configuration Guide | Techies Help"
metaDescription: "How to configure logrotate: schedules, size limits, retention, compression, create vs copytruncate, postrotate scripts, and testing with --debug."
relatedApp: logrotate-generator
keyTakeaways:
  - "logrotate runs once a day (from cron or a systemd timer), so size limits are only checked then unless you run it more often."
  - "Use create plus a postrotate reload when the app can reopen its log; use copytruncate only when it can't."
  - "Always dry-run a new config with logrotate --debug before trusting it."
faqs:
  - question: "Can I put comments after a directive?"
    answer: "No. logrotate treats the rest of the line as part of the directive. Put comments on their own lines starting with #."
  - question: "What does delaycompress do?"
    answer: "It leaves the most recent rotated file uncompressed until the next rotation, for apps that keep writing to the old file briefly after rotation."
  - question: "Why didn't my size-based rotation happen?"
    answer: "Because logrotate only checks once a day by default. For busy logs, run logrotate hourly or use maxsize alongside a time-based schedule."
---

# logrotate Explained: Stop Logs Filling Your Disk

Applications write logs until something stops them. On Linux that something is usually logrotate, and when it's missing or misconfigured, `/var` fills up and services fall over in odd ways.

> **Generate a config:** The free [logrotate Config Generator](https://techieshelp.com/apps/logrotate-generator) builds a config with presets for Nginx, Apache and Docker, explains each directive and gives you the commands to test it.

## How logrotate runs

On most distributions logrotate runs once a day from `/etc/cron.daily/logrotate` or a `logrotate.timer` systemd unit. It reads `/etc/logrotate.conf`, which includes every file in `/etc/logrotate.d/`. Each file defines rules for one or more log paths.

## A typical config

```text
/var/log/myapp/*.log {
    daily
    rotate 14
    maxsize 200M
    missingok
    notifempty
    compress
    delaycompress
    dateext
    create 0640 myapp adm
    sharedscripts
    postrotate
        systemctl reload myapp >/dev/null 2>&1 || true
    endscript
}
```

## The directives that matter

- **Schedule:** `daily`, `weekly`, `monthly`, or `size 100M` (rotate only when bigger than this).
- **`maxsize`:** rotate early if the file exceeds this, even before the schedule.
- **`rotate 14`:** keep 14 old files, then delete the oldest.
- **`compress` / `delaycompress`:** gzip old logs, but leave the newest one uncompressed for a cycle.
- **`missingok` / `notifempty`:** don't error if the log is missing; don't rotate empty files.
- **`dateext`:** name rotated files by date instead of .1, .2, .3.
- **`su user group`:** needed when the log directory is writable by a non-root user.

## create vs copytruncate

This is the decision that causes most problems.

- **`create`** renames the log and creates a new empty file. The application must be told to reopen its log, usually with a reload in `postrotate`. Nothing is lost.
- **`copytruncate`** copies the log and then empties the original in place. The app keeps writing to the same file handle, so no reload is needed, but anything written between the copy and the truncate is lost.

Use `create` with a reload wherever the application supports it. Use `copytruncate` for apps that can't reopen logs.

## Docker containers

Containers using the json-file logging driver write to `/var/lib/docker/containers/*/*-json.log`. The cleaner fix is Docker's own limits in `/etc/docker/daemon.json` (`"log-opts": {"max-size": "50m", "max-file": "5"}`); logrotate with `copytruncate` is the fallback.

## Test before you trust it

```bash
sudo logrotate --debug /etc/logrotate.d/myapp   # dry run: shows what it would do
sudo logrotate --force /etc/logrotate.d/myapp   # rotate now
cat /var/lib/logrotate/status                   # when each log was last rotated
```

**[Open the logrotate Config Generator →](https://techieshelp.com/apps/logrotate-generator)**

Running the app as a service? Build it with the [systemd Unit File Generator](https://techieshelp.com/apps/systemd-unit-generator). Scheduling your own clean-up jobs? Use the [Cron & Scheduled Task Generator](https://techieshelp.com/apps/cron-task-generator).
