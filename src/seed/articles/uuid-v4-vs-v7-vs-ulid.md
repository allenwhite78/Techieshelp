---
title: "UUID v4 vs v7 vs ULID: Choosing IDs for Databases, APIs and Distributed Systems"
slug: uuid-v4-vs-v7-vs-ulid
excerpt: "Random UUIDs make database indexes slow and bloated at scale. UUID v7 and ULIDs fix that by putting a timestamp first. Here's how the common identifier formats compare, and which one to choose."
inShort: "UUID v4 is fully random, which makes database indexes slow and bloated at scale, while UUID v7 starts with a timestamp so new IDs sort in creation order. ULIDs are time-ordered like v7 but shorter at 26 characters and URL-safe, and a GUID is simply Microsoft’s name for a UUID."
category: dev-utilities
tags: [encoding]
seoTitle: "UUID v4 vs v7 vs ULID: Choosing IDs | Techies Help"
metaDescription: "How UUID v4, v7 and ULID compare, why random UUIDs slow database indexes, and which identifier to choose for databases, APIs and distributed systems."
relatedApp: uuid-ulid-tool
keyTakeaways:
  - "A GUID is Microsoft's name for a UUID. They're the same thing."
  - "UUID v4 is fully random; UUID v7 starts with a timestamp, so new IDs sort in creation order and keep indexes efficient."
  - "ULIDs are time-ordered like v7, but shorter (26 characters) and URL-safe."
faqs:
  - question: "Is a GUID the same as a UUID?"
    answer: "Yes. GUID is Microsoft's name for a UUID. Windows often shows them in upper case inside braces, such as {0F8FAD5B-D9CB-469F-A165-70867728950E}."
  - question: "Should I use UUID v4 or v7?"
    answer: "v7 starts with a timestamp, so new IDs sort after old ones, which keeps database indexes compact and fast. v4 is fully random, which is better when you don't want to reveal when an ID was created."
  - question: "What is a ULID?"
    answer: "A 26-character, time-ordered identifier in Crockford base32. Like UUID v7 it sorts by creation time, and it's shorter and URL-safe."
---

# UUID v4 vs v7 vs ULID: Choosing the Right Identifier

Auto-incrementing integers were the default primary key for decades: 1, 2, 3, simple and compact. Then systems became distributed. IDs needed to be created on clients, in multiple regions, in offline apps and across merged databases, without a central counter. **UUIDs** solved that.

But the most popular kind, random **UUID v4**, has a cost that only appears at scale: it makes database indexes slow and bloated. That's why **UUID v7**, standardised in 2024 in RFC 9562, and **ULIDs** have become the recommended choice for new systems.

> **Generate or decode IDs:** The free [UUID & ULID Generator and Decoder](https://techieshelp.com/apps/uuid-ulid-tool) creates v4, v7 and ULIDs in bulk in any format, and decodes any ID to show its version and creation time. It runs locally in your browser.

## UUIDs and GUIDs

A **UUID** (Universally Unique Identifier) is a 128-bit value, usually written as 32 hex digits in five groups:

```text
0f8fad5b-d9cb-469f-a165-70867728950e
              │    └ variant
              └ version (4)
```

A **GUID** is the same thing under Microsoft's name. Windows usually shows them in upper case inside braces: `{0F8FAD5B-D9CB-469F-A165-70867728950E}`. You'll see them as object IDs in Entra ID, Active Directory `objectGUID`, Azure subscription and tenant IDs, COM class IDs and SQL Server `uniqueidentifier` columns.

The version digit tells you how it was made:

| Version | How it's generated | Notes |
|---|---|---|
| v1 | Timestamp + MAC address | Leaks the machine's MAC address and creation time |
| v4 | 122 random bits | The most common today |
| v6 | Reordered v1 timestamp | Sortable, but v7 is preferred |
| v7 | Unix millisecond timestamp + random bits | Sortable, recommended for new systems |

## The problem with random IDs in databases

Most databases store primary keys in a **B-tree index**, kept in sorted order. When you insert a new row:

- With an **incrementing** key, the new value goes at the end. Pages fill neatly, and recently inserted rows are together in cache.
- With a **random v4 UUID**, the new value lands somewhere random in the index. The database has to load a random page, often splitting it to make room.

At small scale, it doesn't matter. At millions of rows, random inserts cause **page splits, index fragmentation, wasted space and poor cache use**, and insert performance drops noticeably. SQL Server clustered indexes on `NEWID()` are the textbook example.

## UUID v7: time-ordered UUIDs

UUID v7 puts a **48-bit Unix timestamp in milliseconds** at the start, followed by random bits:

```text
019393a4-7c2e-7b3a-9f1d-6e2c5a8b4d10
└─ timestamp ─┘ └ version 7
```

New IDs sort after older ones, so inserts go at the end of the index, like an incrementing key, while keeping all the benefits of UUIDs: generated anywhere, no coordination and effectively no collisions.

The trade-off: **the creation time is visible** in the ID. Anyone who sees it can tell when the record was created. For most internal IDs that's fine, and even useful for debugging. For public IDs where the timing is sensitive, such as user accounts on a site where sign-up dates are private, v4 is safer.

## ULID: shorter and URL-safe

A **ULID** (Universally Unique Lexicographically Sortable Identifier) has the same idea, a timestamp followed by randomness, in a friendlier format:

```text
01JE9K8Z3T4M7Q2V5X8B1N6C0D
```

- **26 characters** instead of 36,
- **Crockford base32**, which avoids ambiguous characters (no I, L, O or U),
- **case-insensitive and URL-safe**,
- sorts correctly as a plain string.

ULIDs are great in URLs, file names and logs. The downside is less native support: most databases have a UUID type, but store ULIDs as text or convert them to binary yourself.

## Which should you choose?

- **New database primary keys:** UUID v7. It's sortable, standard and supported by a growing number of databases and libraries.
- **IDs that mustn't reveal creation time:** UUID v4.
- **Short, readable IDs for URLs and logs:** ULID.
- **Small single-database apps:** honestly, an auto-incrementing integer is still fine.
- **Never use v1** for new systems. It leaks your MAC address.

## Identifiers aren't secrets

UUIDs are hard to guess, but they're designed to be **unique, not secret**. They're logged, put in URLs and shown in interfaces. Never rely on an unguessable ID alone to protect a resource. Check authorisation on every request, and use proper random tokens for secrets.

## How the UUID & ULID Generator and Decoder helps

The [UUID & ULID Generator and Decoder](https://techieshelp.com/apps/uuid-ulid-tool) covers generating and investigating IDs:

- **v4, v7 and ULID:** random UUID v4, time-ordered UUID v7 and ULIDs, up to 1,000 at a time.
- **Any format:** lowercase, uppercase, `{braces}` for Windows GUIDs, no hyphens, or `urn:uuid:`.
- **Decode anything:** shows the version, variant and creation time of UUID v1, v6 and v7 and ULIDs, and spots Microsoft GUIDs, nil and max UUIDs.
- **Secure and local:** generated with your browser's secure random number generator. Nothing is sent anywhere.

## Choose IDs for the scale you'll reach

Changing the ID scheme of a large database later is painful. If you're starting something new, start with time-ordered IDs.

**[Open the UUID & ULID Generator and Decoder →](https://techieshelp.com/apps/uuid-ulid-tool)**

Choosing the database too? Try the [Database & Storage Decision Matrix](https://techieshelp.com/apps/database-storage-selector). Need secrets rather than identifiers? Use the [Password & API Key Generator](https://techieshelp.com/apps/password-key-generator).
