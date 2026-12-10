---
title: "From Sample Data to Schema: Choosing Types for SQL, Avro and Parquet"
slug: infer-schema-json-csv-sql-avro-parquet
excerpt: "Turning a JSON or CSV sample into a table definition is quick, but the defaults catch people out: money stored as floats, IDs that lose their leading zeros, and timestamps without time zones. Here's how to choose types that hold up."
inShort: "When turning sample data into a schema, use DECIMAL rather than FLOAT for money, and keep codes with leading zeros such as postcodes and account numbers as text. Store timestamps with a time zone, or always in UTC."
category: data
tags: [data-engineering, sql]
seoTitle: "From Sample Data to SQL, Avro & Parquet | Techies Help"
metaDescription: "How to infer a schema from JSON or CSV and choose the right types for SQL, Avro and Parquet: decimals vs floats, timestamps, IDs and nested data."
relatedApp: schema-converter
keyTakeaways:
  - "Use DECIMAL, not FLOAT, for money; floating-point can't represent most decimal fractions exactly."
  - "Keep codes with leading zeros (postcodes, account numbers, product codes) as text."
  - "Store timestamps with a time zone (timestamptz, TIMESTAMP_TZ) or always in UTC."
faqs:
  - question: "How many sample rows do I need?"
    answer: "Enough to include the awkward cases: empty values, the longest strings and the largest numbers. A few hundred varied rows usually work; a sample of one row makes every field look required and nothing look unique."
  - question: "Should nested JSON become columns or a JSON column?"
    answer: "If you filter or join on nested fields, flatten them or use native nested types (BigQuery STRUCT, Parquet struct). If they're mostly passed through, a JSON column (PostgreSQL jsonb, Snowflake VARIANT) is simpler and copes with changes."
  - question: "What's the difference between Avro and Parquet?"
    answer: "Avro is row-based and good for streaming and messages, with the schema travelling alongside the data. Parquet is columnar and good for analytics, because queries read only the columns they need."
---

# From Sample Data to Schema: Choosing Types for SQL, Avro and Parquet

Most data pipelines start with a sample: an API response, a CSV export, a few lines of a log. Working out the schema by hand is slow, and letting a loader guess is risky. The best approach is to infer the types automatically, then check the handful of decisions that tools get wrong.

> **Try it:** The free [Schema Converter](https://techieshelp.com/apps/schema-converter) infers a schema from JSON or CSV in your browser and writes DDL for PostgreSQL, SQL Server, Snowflake and BigQuery, plus Avro, Glue, JSON Schema, Pydantic and TypeScript.

## Numbers: integer, big integer, decimal or float?

Whole numbers that fit in 32 bits (up to about 2.1 billion) can be INTEGER; anything larger, such as millisecond timestamps or large IDs, needs BIGINT. Fractional numbers are the trap. FLOAT and DOUBLE store binary fractions, so 0.1 + 0.2 isn't exactly 0.3, and sums of prices drift. **Use DECIMAL or NUMERIC for money and quantities**, with enough precision for your largest value and the decimal places you need.

## Text that looks like a number

Postcodes, phone numbers, account numbers and product codes often start with zero. Load them as integers and "007" becomes 7. If it's an identifier rather than something you'd add up, store it as text. The same goes for anything with a fixed format, such as sort codes.

## Dates and timestamps

ISO 8601 strings (2026-12-06 and 2026-12-06T09:14:22Z) are easy to recognise. Choose a type that keeps the time zone, such as PostgreSQL timestamptz or Snowflake TIMESTAMP_TZ, or agree that everything is UTC. A plain timestamp with no zone becomes ambiguous the moment data crosses a region or a clock change.

## Nullable and optional fields

A field can be present with a null value, or missing entirely. Both mean the column must allow nulls, and in JSON Schema and TypeScript a missing field is also optional. A sample where every value is filled in will make every column NOT NULL, so check the fields you know can be empty.

## Nested objects and arrays

JSON loves nesting; relational tables don't. Each platform handles it differently:

- **BigQuery** and **Parquet/Glue** have native STRUCT and ARRAY types you can query directly.
- **Snowflake** has OBJECT, ARRAY and VARIANT with path syntax.
- **PostgreSQL** stores it as jsonb, which can be indexed.
- **SQL Server** stores JSON as text, queried with JSON_VALUE and OPENJSON.
- **Avro** uses nested records and arrays.

If you regularly filter on a nested field, promote it to its own column.

## Sizing text columns

Inferred maximum lengths come from your sample, so add headroom (25% or more) or use unbounded text where the database doesn't penalise it. PostgreSQL treats varchar and text almost identically; SQL Server's nvarchar(max) has trade-offs, so size those columns deliberately.

## Before you load production data

Run the generated DDL against a copy, load the full dataset, and look at the rejects. Types inferred from a sample are a starting point that saves an hour, not a guarantee.
