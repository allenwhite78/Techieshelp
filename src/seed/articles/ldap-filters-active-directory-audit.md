---
title: "LDAP Filters for Active Directory: Find Stale, Disabled and Risky Accounts Correctly"
slug: ldap-filters-active-directory-audit
excerpt: "LDAP filter syntax is unforgiving: prefix notation, bitwise matching rules and 18-digit dates. Here's how to write AD queries that actually work, including nested groups, disabled accounts, stale computers and Kerberoastable users."
inShort: "LDAP filters use prefix notation, with the operator first as in (&(a)(b)). Test userAccountControl flags with the bitwise AND matching rule rather than equality, and use the in-chain rule (1.2.840.113556.1.4.1941) to find nested group members."
category: sysadmin
tags: [active-directory, powershell, identity]
seoTitle: "LDAP Filters for Active Directory Audits | Techies Help"
metaDescription: "Write Active Directory LDAP filters that work: disabled and stale accounts, nested groups, Kerberoastable users, FILETIME dates and common mistakes."
relatedApp: ldap-filter-builder
keyTakeaways:
  - "LDAP filters use prefix notation: the operator comes first, as in (&(a)(b))."
  - "userAccountControl flags need the bitwise AND matching rule, not an equality test."
  - "Use the in-chain matching rule (1.2.840.113556.1.4.1941) to find nested group members."
faqs:
  - question: "How do I find nested group members with LDAP?"
    answer: "Use the LDAP_MATCHING_RULE_IN_CHAIN rule: (memberOf:1.2.840.113556.1.4.1941:=CN=Group,OU=…,DC=…). It walks every level of nesting."
  - question: "How do I find disabled accounts?"
    answer: "Test bit 2 of userAccountControl with the bitwise AND rule: (userAccountControl:1.2.840.113556.1.4.803:=2). Put ! in front to find enabled accounts."
  - question: "Why isn't lastLogonTimestamp exact?"
    answer: "It only replicates when it changes by more than about 9–14 days, to reduce replication traffic. It's right for finding stale accounts, but use lastLogon on each DC or sign-in logs for precise times."
---

# LDAP Filters for Active Directory: Writing Queries That Work

Active Directory audits all come down to queries. Which accounts haven't signed in for 90 days? Who's in Domain Admins, including through nested groups? Which service accounts have SPNs and could be Kerberoasted? Which computers still run Windows Server 2012?

LDAP filters answer all of these, quickly and without extra tools. But the syntax is unforgiving. Get one bracket wrong, test `userAccountControl` with `=` instead of a bitwise rule, or forget that dates are 18-digit FILETIME numbers, and you get no results or, worse, the wrong ones.

> **Build filters by ticking boxes:** The free [LDAP & AD Filter Builder](https://techieshelp.com/apps/ldap-filter-builder) builds correct LDAP filters for common audit questions, with matching `Get-ADUser` / `Get-ADComputer` PowerShell and `ldapsearch` commands.

## The syntax: prefix notation

Every condition is in brackets, and the operator comes **first**:

```text
(objectClass=user)                                  one condition
(&(objectCategory=person)(objectClass=user))        AND
(|(department=Sales)(department=Marketing))          OR
(!(description=*))                                  NOT: no description set
```

Operators: `=` equals, `>=` and `<=` comparisons, `=*` "has a value", and `*` wildcards inside values (`(cn=svc-*)`).

**Always include `(objectCategory=person)(objectClass=user)`** when looking for user accounts. `objectClass=user` alone also matches computer accounts, because computers inherit from the user class.

## Bitwise flags: userAccountControl

Many account settings are bits inside one attribute, `userAccountControl`. You can't test them with `=` because other bits are usually set too. Use the **bitwise AND matching rule**, OID `1.2.840.113556.1.4.803`:

```text
(userAccountControl:1.2.840.113556.1.4.803:=2)        disabled
(!(userAccountControl:1.2.840.113556.1.4.803:=2))     enabled
(userAccountControl:1.2.840.113556.1.4.803:=65536)    password never expires
(userAccountControl:1.2.840.113556.1.4.803:=32)       password not required
(userAccountControl:1.2.840.113556.1.4.803:=4194304)  Kerberos pre-auth not required (AS-REP roastable)
```

## Nested groups: the in-chain rule

`(memberOf=CN=Domain Admins,...)` only finds **direct** members. Anyone in a group that's in Domain Admins is missed, and those are exactly the accounts audits need to find.

The **LDAP_MATCHING_RULE_IN_CHAIN**, OID `1.2.840.113556.1.4.1941`, walks every level of nesting:

```text
(memberOf:1.2.840.113556.1.4.1941:=CN=Domain Admins,CN=Users,DC=contoso,DC=com)
```

You need the group's full distinguished name, and special characters in it must be escaped according to RFC 4515.

## Dates: FILETIME numbers

Attributes such as `lastLogonTimestamp`, `pwdLastSet` and `accountExpires` are stored as **Windows FILETIME**: the number of 100-nanosecond intervals since 1 January 1601 UTC. To find accounts not used in 90 days, you need that cut-off as an 18-digit number:

```powershell
$cutoff = (Get-Date).AddDays(-90).ToFileTimeUtc()
"(lastLogonTimestamp<=$cutoff)"
```

**`lastLogonTimestamp` isn't exact.** It only replicates when it changes by more than about 9–14 days, to save replication traffic. That's fine for finding stale accounts with a 90-day threshold. For precise "when did this person last sign in", query `lastLogon` on every DC, or use sign-in logs.

## Audit queries worth running

```text
Stale enabled users (no logon in 90 days):
(&(objectCategory=person)(objectClass=user)
  (!(userAccountControl:1.2.840.113556.1.4.803:=2))
  (lastLogonTimestamp<=<FILETIME>))

Kerberoastable accounts (users with an SPN):
(&(objectCategory=person)(objectClass=user)(servicePrincipalName=*))

Old operating systems:
(&(objectCategory=computer)(operatingSystem=*Server 2012*))

Empty groups:
(&(objectCategory=group)(!(member=*)))
```

## Running them

In PowerShell, pass the filter with `-LDAPFilter`, and request the attributes you need:

```powershell
Get-ADUser -LDAPFilter "(servicePrincipalName=*)" -Properties servicePrincipalName, pwdLastSet |
  Select-Object SamAccountName, @{n='PwdLastSet';e={[datetime]::FromFileTimeUtc($_.pwdLastSet)}} |
  Export-Csv kerberoastable.csv -NoTypeInformation
```

From Linux, `ldapsearch` uses the same filter. Limit the search to an OU with `-SearchBase` (PowerShell) or `-b` (ldapsearch) to make queries faster and more targeted.

## Mistakes that return the wrong answer

Some filter errors fail loudly. The dangerous ones return plausible results that are wrong:

- **Missing `objectCategory=person`.** Your "users" report quietly includes every computer account.
- **Testing flags with `=`.** `(userAccountControl=514)` finds disabled normal accounts, but misses disabled accounts with any other flag set, such as password never expires (66050).
- **Direct membership only.** An audit of Domain Admins that ignores nested groups misses exactly the indirect admins attackers look for.
- **Local time instead of UTC.** FILETIME values are UTC. Converting a local date shifts your cut-off by an hour, which rarely matters for stale accounts but matters for incident timelines.
- **Unescaped characters.** A group name containing `(`, `)`, `*` or `\` must be escaped (`\28`, `\29`, `\2a`, `\5c`), or the filter breaks or matches the wrong thing.

## Act on what you find

A query is only useful if someone acts on it. For stale accounts, disable first, move them to a quarantine OU, and delete after a grace period. For Kerberoastable accounts, use long random passwords or convert them to group Managed Service Accounts. For unexpected admins, remove the membership and find out how it got there.

## How the LDAP & AD Filter Builder helps

The [LDAP & AD Filter Builder](https://techieshelp.com/apps/ldap-filter-builder) gets the syntax right every time:

- **Point and click:** tick conditions such as disabled, stale, password never expires or nested group membership.
- **Correct by construction:** bitwise `userAccountControl` rules, the in-chain rule for nested groups, FILETIME dates and RFC 4515 escaping.
- **Three outputs:** the raw LDAP filter, a `Get-ADUser` / `Get-ADComputer` command that exports CSV with readable dates, and `ldapsearch`.
- **Audit presets:** stale accounts, Kerberoastable users, old operating systems, empty groups and more.

## Audit regularly, not once

Stale accounts, unexpected admins and forgotten service accounts are among the first things attackers look for. Run these queries monthly and act on what you find.

**[Open the LDAP & AD Filter Builder →](https://techieshelp.com/apps/ldap-filter-builder)**

Need to read a FILETIME value from an attribute? The [Timestamp & Time-zone Converter](https://techieshelp.com/apps/timestamp-converter) decodes it. Managing Entra ID as well? The [M365 & Exchange PowerShell Builder](https://techieshelp.com/apps/powershell-admin-builder) covers the cloud side.
