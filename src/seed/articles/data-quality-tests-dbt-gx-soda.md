---
title: "Data Quality Tests: What to Check and How"
slug: data-quality-tests-dbt-gx-soda
excerpt: "A handful of well-chosen checks catches most data problems before anyone sees a wrong number. Here's which tests matter, how dbt, Great Expectations, Soda and plain SQL express them, and how to avoid rules that cry wolf."
inShort: "Start with four checks per table: a unique, not-null key, a minimum row count, freshness, and accepted values or ranges on important columns. Unique tests ignore nulls, so always pair them with not_null, and test new rules against real data before switching them on."
category: data
tags: [data-engineering, sql]
seoTitle: "Data Quality Tests in dbt, GX, Soda and SQL | Techies Help"
metaDescription: "Which data quality checks to run and how: keys, nulls, accepted values, ranges, freshness and row counts in dbt, Great Expectations, SodaCL and SQL."
relatedApp: data-quality-rules
keyTakeaways:
  - "Start with four checks per table: a unique, not-null key; a minimum row count; freshness; and accepted values or ranges on important columns."
  - "Unique tests ignore nulls everywhere, so always pair them with not_null on keys."
  - "Test new rules against real data before you switch them on, so they fail for the right reasons."
faqs:
  - question: "Should failed checks stop the pipeline?"
    answer: "For keys, nulls in required columns and empty loads, yes: stop before bad data spreads. For softer rules, such as email format, warn and review. dbt and Soda both support warn-level severity."
  - question: "dbt tests, Great Expectations or Soda?"
    answer: "If you already use dbt, its tests are the natural home. Great Expectations suits Python pipelines and data outside dbt. Soda's YAML checks are easy for non-developers to read and run against many sources."
  - question: "How do I test freshness?"
    answer: "Check that the newest timestamp is within an expected window, such as 24 hours. In dbt use source freshness or dbt_utils.recency; in Soda, freshness(column) < 24h."
---

# Data Quality Tests: What to Check and How

Bad data rarely announces itself. A rerun duplicates a day of orders, a supplier adds a status value, a load silently writes nothing, and the dashboard looks fine until someone in finance asks why revenue doubled. Automated checks catch these before people do.

> **Build yours:** The free [Data Quality Rule Builder](https://techieshelp.com/apps/data-quality-rules) turns one set of rules into dbt tests, Great Expectations, SodaCL and SQL, and can suggest and test rules against a sample in your browser.

## The checks that catch most problems

**Unique and not-null keys.** Duplicates from reruns and bad joins are the commonest silent fault. Every table should have a key you test.

**Row count.** An empty or half-empty load passes every column test, because there's nothing to fail. Test for a minimum number of rows, or a range compared with yesterday.

**Freshness.** Stale data also passes every other test. Check the newest timestamp is recent enough.

**Accepted values.** Status, type and currency columns should contain only known values. A new value is often a real business change nobody told you about.

**Ranges.** Amounts shouldn't be negative, percentages shouldn't exceed 100, dates shouldn't be in 2099.

**References.** Every `customer_id` in orders should exist in customers.

## The same rule in four tools

A unique key in **dbt**:

```yaml
columns:
  - name: order_id
    data_tests:
      - unique
      - not_null
```

Since dbt 1.10.5, arguments to tests such as `accepted_values` go under an `arguments:` block.

In **Great Expectations 1.x**:

```python
suite.add_expectation(gx.expectations.ExpectColumnValuesToBeUnique(column="order_id"))
```

In **SodaCL**:

```yaml
checks for orders:
  - duplicate_count(order_id) = 0
```

In **SQL**:

```sql
SELECT COUNT(*) FROM (
  SELECT order_id FROM orders GROUP BY order_id HAVING COUNT(*) > 1
) d;
```

## Avoid rules that cry wolf

A check that fails every day gets ignored, and then it misses the day that matters. Before switching a rule on, run it against real data. If it fails, decide whether the rule or the data is wrong. Suggesting rules from a sample is a good start, but a sample of 50 rows can't tell a real key from a coincidence, so read every suggestion.

Use severity. Make keys, required fields and row counts errors that stop the pipeline. Make softer rules warnings that someone reviews.

## Where checks belong

- **On arrival**, to reject bad files before they're loaded.
- **After transformation**, to catch join and logic mistakes.
- **On published tables**, as the promise in your data contract.

Put the checks consumers rely on into the data contract for the table, so producers know what they mustn't break.
