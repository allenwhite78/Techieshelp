---
title: "Epoch, FILETIME and ISO 8601: Converting Timestamps and Lining Up Logs Across Time Zones"
slug: epoch-filetime-iso-8601-timestamp-conversion
excerpt: "Incident timelines fall apart when one system logs in UTC, another in local time and AD stores dates as 18-digit numbers. Here's how to read every common timestamp format, and how to line up events across systems without being an hour out."
inShort: "Ten-digit Unix timestamps are seconds and thirteen digits are milliseconds, while Active Directory dates such as pwdLastSet are Windows FILETIME: 100-nanosecond ticks since 1601. Convert everything to UTC before building an incident timeline."
category: dev-utilities
tags: [troubleshooting]
seoTitle: "Epoch, FILETIME and ISO 8601 Conversion | Techies Help"
metaDescription: "Convert Unix epoch, Windows FILETIME, AD timestamps and ISO 8601, and line up logs across time zones so incident timelines are not an hour out."
relatedApp: timestamp-converter
keyTakeaways:
  - "Ten-digit Unix timestamps are seconds; thirteen digits are milliseconds."
  - "Active Directory dates such as lastLogonTimestamp and pwdLastSet are Windows FILETIME: 100-nanosecond ticks since 1601."
  - "Convert everything to UTC before building an incident timeline."
faqs:
  - question: "How do I convert lastLogonTimestamp or pwdLastSet?"
    answer: "They're Windows FILETIME values: the number of 100-nanosecond intervals since 1 January 1601 UTC. In PowerShell use [datetime]::FromFileTimeUtc(value)."
  - question: "Is a Unix timestamp in seconds or milliseconds?"
    answer: "Ten digits (e.g. 1796381769) is seconds, used by most Unix tools and APIs. Thirteen digits is milliseconds, used by JavaScript, Java and many logging systems."
  - question: "Why are my log times an hour out?"
    answer: "Usually one system logs in UTC and another in local time with daylight saving. Syslog lines often have no time zone at all, so check each source and convert everything to UTC before comparing."
---

# Epoch, FILETIME and ISO 8601: Converting Timestamps

You're building an incident timeline. The firewall says the connection happened at 14:02. The Windows event log says the login was at 15:01. The application log says `1796381769`. Active Directory says the account's password was last set at `134085123456789012`.

Were these events seconds apart, or hours? Until every timestamp is in the same format and the same time zone, you can't tell. And getting it wrong means a timeline that points investigators in the wrong direction.

> **Convert any timestamp:** The free [Timestamp & Time-zone Converter](https://techieshelp.com/apps/timestamp-converter) reads Unix epoch, ISO 8601, Windows FILETIME, .NET ticks, Excel serials and log formats, shows every plausible reading, and displays the moment in all your time zones at once.

## Unix epoch time

The most common machine timestamp: the number of seconds since **1 January 1970 00:00:00 UTC**.

```text
1796381769      → seconds        (10 digits)
1796381769000   → milliseconds   (13 digits)
1796381769000000 → microseconds  (16 digits)
```

**Count the digits.** Ten digits is seconds, used by most Unix tools, APIs and JWT `exp` claims. Thirteen is milliseconds, used by JavaScript, Java, Elasticsearch and many logging platforms. Treat milliseconds as seconds and you land tens of thousands of years in the future.

```bash
date -u -d @1796381769          # Linux
```

```powershell
[DateTimeOffset]::FromUnixTimeSeconds(1796381769).UtcDateTime
```

## Windows FILETIME (and Active Directory)

Windows counts in **100-nanosecond intervals since 1 January 1601 UTC**. These 18-digit numbers appear in Active Directory attributes such as `lastLogonTimestamp`, `pwdLastSet`, `accountExpires` and `badPasswordTime`, and in many Windows APIs and forensic artefacts.

```powershell
[datetime]::FromFileTimeUtc(134085123456789012)
(Get-Date).AddDays(-90).ToFileTimeUtc()    # for LDAP filters: "90 days ago"
```

Two special values: `0` means "never", and `9223372036854775807` in `accountExpires` also means "never".

## .NET ticks and Excel serials

- **.NET ticks** are also 100-nanosecond intervals, but since **1 January 0001**. They're 18 digits too, so they're easily confused with FILETIME.
- **Excel serial dates** count days since 1900 (with a famous bug that treats 1900 as a leap year), so `46361.5` is a date plus half a day.

## ISO 8601: the format to standardise on

```text
2026-12-05T14:02:49Z
2026-12-05T14:02:49.123+00:00
2026-12-05T15:02:49+01:00
```

ISO 8601 is unambiguous: year first, 24-hour time, and an explicit offset or `Z` for UTC. It sorts correctly as text. If you control a system's log format, use ISO 8601 in UTC.

Compare that with `05/12/2026`, which is 5 December in the UK and 12 May in the US.

## Log formats without a time zone

Many log formats give no clue about the time zone:

```text
Dec  5 14:02:49 web01 sshd[2211]: Accepted publickey for deploy   (syslog: no year, no zone)
05/Dec/2026:14:02:49 +0000                                          (Apache: has offset)
2026-12-05 14:02:49                                                (application: no zone)
```

Classic syslog lines have **no year and no time zone**. You have to know the server's configuration. That's one of the most common reasons incident timelines are an hour out.

## Building a timeline that works

1. **Find out each source's time zone.** Is the server on UTC or local time? Does the log format record an offset?
2. **Convert everything to UTC.** UK local time switches between GMT and BST, and other offices have their own rules. UTC doesn't change.
3. **Check clock accuracy.** A server whose NTP is broken can be minutes out. Compare an event that appears in two systems to measure the skew.
4. **Then sort.** Only once every timestamp is in the same zone does the order mean anything.

Daylight saving makes this harder. On the night the clocks go back, local times between 01:00 and 02:00 happen twice in the UK, so an ambiguous local timestamp can't be placed without its offset.

## How the Timestamp & Time-zone Converter helps

The [Timestamp & Time-zone Converter](https://techieshelp.com/apps/timestamp-converter) handles all of this in one paste:

- **Reads anything:** Unix seconds, milliseconds, microseconds or nanoseconds, ISO 8601, Windows FILETIME and AD timestamps, .NET ticks, Excel, Apache, syslog and M/D/YYYY.
- **Shows the alternatives:** when a number could be more than one format, every plausible reading is offered.
- **Any time zone:** see the same moment in UTC and your chosen zones, with offsets and daylight saving applied.
- **Converts back:** every format, ready to copy, including FILETIME for LDAP filters.

## Get the clocks straight first

Before you draw any conclusions from an incident timeline, make sure every event is in UTC and every clock was right. It's the least glamorous part of an investigation, and the one that most often changes the answer.

**[Open the Timestamp & Time-zone Converter →](https://techieshelp.com/apps/timestamp-converter)**

Searching the logs themselves? Use the [Regex Tester & IT Pattern Library](https://techieshelp.com/apps/regex-tester). Finding stale AD accounts by date? The [LDAP & AD Filter Builder](https://techieshelp.com/apps/ldap-filter-builder) does the FILETIME maths for you.
