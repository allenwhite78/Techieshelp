---
title: "Cron Expressions Explained: Five Fields, Common Traps and the Windows Equivalent"
slug: cron-expressions-explained
excerpt: "Cron syntax is short, powerful and easy to get subtly wrong: jobs that run on every Friday instead of Friday the 13th, or an hour early after the clocks change. Here's how cron really works, plus systemd timers and Windows Task Scheduler."
inShort: "A cron expression has five fields: minute, hour, day of month, month and day of week. If you give values for both day fields, cron runs when either matches, not both. It uses the server’s time zone, usually UTC on cloud VMs, so check before scheduling anything time-critical."
category: sysadmin
tags: [linux, windows, automation, powershell]
seoTitle: "Cron Expressions Explained, With Examples | Techies Help"
metaDescription: "The five cron fields, special characters and common examples, plus the day-of-week trap, time zone issues, systemd timers and Task Scheduler."
relatedApp: cron-task-generator
keyTakeaways:
  - "The five fields are minute, hour, day of month, month and day of week."
  - "If you give values for both day of month and day of week, cron runs when either matches. If one of them starts with an asterisk, such as */2, both must match."
  - "Cron uses the server's time zone, usually UTC on cloud VMs. Check before you schedule anything time-critical."
faqs:
  - question: "What do the five cron fields mean?"
    answer: "In order: minute (0–59), hour (0–23), day of month (1–31), month (1–12) and day of week (0–7, where 0 and 7 are Sunday). An asterisk means every."
  - question: "What does */5 mean in cron?"
    answer: "A step: */5 in the minute field means every 5 minutes (0, 5, 10 … 55). 9-17/2 means every 2 hours from 09:00 to 17:00."
  - question: "Which time zone does cron use?"
    answer: "The server's system time zone, which on most cloud VMs is UTC. Some cron implementations support a CRON_TZ variable to override it per crontab."
---

# Cron Expressions Explained

Cron has been scheduling jobs on Unix systems since the 1970s, and its syntax hasn't changed much. Five fields, a few special characters, and you can describe almost any schedule in a dozen characters.

That compactness is also the problem. `0 0 13 * 5` looks like "midnight on Friday the 13th". It actually runs **every Friday and on the 13th of every month**. Cron syntax is easy to write and easy to misread, and the mistakes usually only show up when a job runs at the wrong time, or not at all.

> **Plain English in, cron out:** The free [Cron & Scheduled Task Generator](https://techieshelp.com/apps/cron-task-generator) turns a schedule like "every weekday at 9:30" into a crontab line, a systemd timer or a Windows scheduled task, and shows the next five run times.

## The five fields

```text
┌───────── minute        (0–59)
│ ┌─────── hour          (0–23)
│ │ ┌───── day of month  (1–31)
│ │ │ ┌─── month         (1–12 or JAN–DEC)
│ │ │ │ ┌─ day of week   (0–7 or SUN–SAT; 0 and 7 are both Sunday)
│ │ │ │ │
30 9 * * 1-5   /usr/local/bin/report.sh
```

That example runs at 09:30, Monday to Friday.

## The special characters

- **`*`** means every value: `*` in the hour field means every hour.
- **`,`** lists values: `0,30` means on the hour and half past.
- **`-`** gives a range: `1-5` means Monday to Friday.
- **`/`** gives a step: `*/15` in the minute field means every 15 minutes. `9-17/2` in the hour field means 09:00, 11:00, 13:00, 15:00 and 17:00.

Some implementations add shortcuts such as `@daily`, `@hourly` and `@reboot`.

## Useful examples

```text
*/5 * * * *       every 5 minutes
0 * * * *         every hour, on the hour
0 2 * * *         every day at 02:00
30 9 * * 1-5      weekdays at 09:30
0 0 * * 0         every Sunday at midnight
0 6 1 * *         06:00 on the 1st of every month
0 0 1 1,4,7,10 *  midnight on the first day of each quarter
```

## Trap 1: day of month OR day of week

When neither the day-of-month nor the day-of-week field starts with `*`, standard cron runs the job when **either** matches. So:

```text
0 0 13 * 5
```

runs at midnight on the 13th of every month **and** every Friday. To run only on Friday the 13th, schedule it for every 13th and check the day inside the script:

```bash
0 0 13 * * [ "$(date +\%u)" = 5 ] && /path/to/job.sh
```

(Note the escaped `%`. In a crontab, an unescaped `%` is treated as a newline.)

There’s a catch. If either day field **starts with `*`**, even with a step such as `*/2`, the common Linux versions of cron need **both** to match:

```text
0 0 */2 * 1      midnight on Mondays, but only on odd dates (1st, 3rd, 5th …)
0 0 1-31/2 * 1   midnight on every odd date, and also every Monday
```

`*/2` and `1-31/2` mean the same days, but the first starts with `*` and the second doesn’t. Other schedulers can treat this differently, so check the next few run times before you rely on it.

## Trap 2: there's no "last day of the month"

Standard cron has no way to say "last day of the month". The common workaround runs on days 28–31 and checks whether tomorrow is the 1st:

```bash
0 23 28-31 * * [ "$(date -d tomorrow +\%d)" = 01 ] && /path/to/job.sh
```

Quartz and some cloud schedulers support `L` for this, but classic cron doesn't.

## Trap 3: time zones and daylight saving

Cron uses the **system time zone**. On most cloud VMs and containers that's **UTC**, so `0 9 * * *` runs at 09:00 UTC, which is 10:00 in London during British Summer Time.

If the server *does* use a local time zone, daylight saving changes cause their own problems: jobs scheduled between 01:00 and 02:00 can be skipped or run twice when the clocks change. Either keep servers on UTC and convert, or use `CRON_TZ` where your cron supports it.

## Trap 4: the environment

Cron runs jobs with a minimal environment: a short `PATH`, no shell profile, and often a different shell. Scripts that work from your terminal fail from cron because they can't find commands. Use **full paths** for commands and files, set any variables the script needs, and **redirect output to a log** so you can see what happened:

```text
0 2 * * * /usr/local/bin/backup.sh >> /var/log/backup.log 2>&1
```

## Beyond cron: systemd timers

On modern Linux, **systemd timers** are often a better choice. They log to the journal, can catch up on runs missed while the machine was off (`Persistent=true`), add a random delay to spread load, and reuse the service's security sandboxing. The equivalent of the weekday example:

```ini
[Timer]
OnCalendar=Mon..Fri 09:30
Persistent=true
```

## Windows Task Scheduler

On Windows, the same schedule is a scheduled task, best created with PowerShell so it's repeatable:

```powershell
$trigger = New-ScheduledTaskTrigger -Weekly -DaysOfWeek Monday,Tuesday,Wednesday,Thursday,Friday -At 09:30
$action  = New-ScheduledTaskAction -Execute "pwsh.exe" -Argument "-File C:\Scripts\report.ps1"
Register-ScheduledTask -TaskName "Daily report" -Trigger $trigger -Action $action
```

## How the Cron & Scheduled Task Generator helps

The [Cron & Scheduled Task Generator](https://techieshelp.com/apps/cron-task-generator) removes the guesswork:

- **Plain English in:** type "every weekday at 9:30" or paste a cron expression. Either works.
- **Explained and previewed:** a readable description plus the next five run times in your time zone.
- **Three platforms:** a crontab line, a systemd timer, and Windows Task Scheduler (PowerShell and `schtasks`).
- **Shareable:** copy a link to the exact schedule for a review or a ticket.

## Check the next run before you rely on it

The best habit with any scheduled job is to look at the next few run times before you save it, especially around weekends, month ends and clock changes.

**[Open the Cron & Scheduled Task Generator →](https://techieshelp.com/apps/cron-task-generator)**

Need the full systemd service as well? Use the [systemd Unit File Generator](https://techieshelp.com/apps/systemd-unit-generator). Copying files on a schedule? Build the command with the [Robocopy & Rsync Command Builder](https://techieshelp.com/apps/robocopy-rsync-builder).
