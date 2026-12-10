---
title: "Reading SQL: Formatting Queries and Spotting Slow or Dangerous Patterns"
slug: sql-query-formatting-performance-pitfalls
excerpt: "Most SQL problems are visible on the page once the query is formatted: a missing WHERE, a function on an indexed column, a NOT IN that quietly returns nothing. Here's how to read a query and the patterns to look for."
inShort: "Format SQL with one clause and one condition per line, and most mistakes become obvious. Watch for = NULL, NOT IN with subqueries, missing join conditions and UPDATE or DELETE without WHERE, and for functions on columns in WHERE, leading wildcards and large OFFSETs that stop indexes helping."
category: dev-utilities
tags: [databases]
seoTitle: "SQL Formatting and Query Pitfalls | Techies Help"
metaDescription: "How to format and read SQL, plus common correctness and performance traps: = NULL, NOT IN, non-sargable filters, SELECT *, NOLOCK and OFFSET."
relatedApp: sql-formatter
keyTakeaways:
  - "Format first: one clause per line and one condition per line makes most mistakes obvious."
  - "Watch for = NULL, NOT IN with subqueries, missing join conditions and UPDATE or DELETE without WHERE."
  - "Functions on columns in WHERE, leading wildcards and large OFFSETs stop indexes helping."
faqs:
  - question: "Is SELECT * bad?"
    answer: "In application code, usually. It reads every column, stops covering indexes being used, sends more data than needed and breaks when columns are added or reordered. It's fine for quick exploration."
  - question: "Is NOLOCK a good way to fix blocking in SQL Server?"
    answer: "No. NOLOCK allows dirty reads, which can return rows twice, miss rows or show data that's later rolled back. Read committed snapshot isolation fixes most reader-writer blocking without those risks."
  - question: "Why does my query get slower on later pages?"
    answer: "OFFSET makes the database read and discard every skipped row, so page 1,000 reads 1,000 pages of rows. Keyset pagination (WHERE id > last_seen_id ORDER BY id) stays fast."
---

# Reading SQL: Formatting and Spotting Slow or Dangerous Patterns

SQL often arrives as a single line from a log, an ORM or a colleague's chat message. Before you can judge whether it's right, or why it's slow, you need to be able to read it. Formatting does most of that work.

> **Format and check a query:** The free [SQL formatter and explainer](https://techieshelp.com/apps/sql-formatter) formats T-SQL, PostgreSQL and MySQL, explains what the query does in plain English, and flags the patterns below. Your query never leaves the browser.

## Format first

A readable layout puts each clause on its own line, each selected column on its own line, each join with its condition underneath, and each condition in the WHERE clause on its own line:

```sql
SELECT
  c.name,
  SUM(o.total) AS spend
FROM customers c
JOIN orders o
  ON o.customer_id = c.id
WHERE o.created_at >= '2026-01-01'
  AND c.region = 'UK'
GROUP BY c.name
ORDER BY spend DESC;
```

Now you can read it top to bottom: which tables, how they're joined, which rows are kept, how they're grouped and sorted.

## Correctness traps

**`= NULL` is never true.** NULL means unknown, so `WHERE deleted_at = NULL` matches nothing. Use `IS NULL`.

**`NOT IN` with a subquery.** If the subquery returns a single NULL, `NOT IN` returns no rows at all. `NOT EXISTS` doesn't have this problem.

**Missing join conditions.** A `JOIN` without `ON`, or old-style comma joins (`FROM a, b`) with a condition missing from WHERE, give every combination of rows. A 10,000-row table joined to another becomes 100 million rows.

**AND and OR without brackets.** AND binds tighter than OR, so `a AND b OR c` means `(a AND b) OR c`. Add brackets to say what you mean.

**TOP or LIMIT without ORDER BY.** Without a sort order, which rows come back isn't defined and can change between runs.

**BETWEEN with dates.** BETWEEN includes both ends, and `'2026-12-31'` on a datetime column means midnight at the start of that day. Use `>= start AND < next day`.

## Dangerous statements

**UPDATE or DELETE without WHERE** changes or removes every row. Run destructive statements in a transaction, check the row count with a SELECT first, and only then commit.

**INSERT without a column list** depends on the table's column order and breaks when a column is added.

## Performance traps

**Functions on columns in WHERE.** `WHERE YEAR(order_date) = 2026` or `WHERE LOWER(email) = '…'` stops the database using an index on that column; the condition isn't "sargable". Rewrite it as a range on the bare column, or index the expression.

**Leading wildcards.** `LIKE '%smith'` must scan every row. Search from the start of the value, or use full-text search.

**SELECT \*.** Reads every column and prevents covering indexes.

**ORDER BY a random value.** `ORDER BY NEWID()` or `RAND()` generates a value for every row and sorts the whole table.

**Large OFFSETs.** Later pages get slower and slower; use keyset pagination.

**NOLOCK.** Not a performance fix: it trades correctness for less blocking.

**UNION instead of UNION ALL.** UNION removes duplicates, which costs a sort or hash. Use UNION ALL when duplicates can't happen.

## Then check the plan

Pattern checks catch the common mistakes, but only the execution plan tells you what the database actually does with your indexes and data: `EXPLAIN ANALYZE` in PostgreSQL, `EXPLAIN` in MySQL, and the actual execution plan with `SET STATISTICS IO ON` in SQL Server. Look for scans of large tables, big differences between estimated and actual rows, and sorts or hashes that spill to disk.

Working with JSON results from your database or API? The [JSON, YAML and XML formatter](https://techieshelp.com/apps/json-yaml-formatter) makes them readable too.
