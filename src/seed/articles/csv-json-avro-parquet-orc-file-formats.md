---
title: "CSV, JSON, Avro, Parquet or ORC? Choosing a Data File Format"
slug: csv-json-avro-parquet-orc-file-formats
excerpt: "The file format decides how big your data is, how fast it can be queried and what each query costs. Here's how row and columnar formats differ, why Parquet usually wins for analytics, and where CSV, JSON and Avro still make sense."
inShort: "Use Parquet or ORC for analytics, because columnar formats read only the columns a query needs and cut scan costs dramatically. Avro suits streaming and messages and CSV suits exchange with people, and whatever the format, aim for files of 128 MB to 1 GB partitioned by the column most queries filter on."
category: data
tags: [data-engineering, storage]
seoTitle: "CSV vs JSON vs Avro vs Parquet vs ORC | Techies Help"
metaDescription: "How CSV, JSON, Avro, Parquet and ORC compare on size, query speed and scan cost, how columnar storage and compression work, and when to use each."
relatedApp: file-format-comparer
keyTakeaways:
  - "Columnar formats (Parquet, ORC) read only the columns a query needs, which cuts scan costs dramatically."
  - "Avro suits streaming and messages; Parquet suits analytics; CSV suits exchange with people."
  - "Aim for files of 128 MB to 1 GB, partitioned by the column most queries filter on."
faqs:
  - question: "Is Parquet always smaller than CSV?"
    answer: "Almost always for real data, often 5–10 times smaller, because similar values in a column compress well and repeated values are dictionary-encoded. Very small files can be larger because of Parquet's metadata overhead."
  - question: "What compression should I use with Parquet?"
    answer: "Snappy is the common default and fast to read. zstd gives noticeably smaller files at similar read speed and is supported by most modern engines. gzip is smaller still but slower."
  - question: "Can I update rows in Parquet files?"
    answer: "Not in place: files are immutable. Table formats such as Apache Iceberg, Delta Lake and Hudi add updates, deletes and time travel on top of Parquet files."
---

# CSV, JSON, Avro, Parquet or ORC? Choosing a Data File Format

Data lakes and query engines such as Athena, BigQuery, Spark and DuckDB charge, or spend time, according to how many bytes they read. The same data can be 10 times smaller and 50 times cheaper to query depending on how it's stored.

> **Compare them:** The free [File Format Comparer](https://techieshelp.com/apps/file-format-comparer) estimates size, bytes scanned and monthly query cost for each format and compression codec from a description of your data.

## Row formats: CSV, JSON and Avro

Row formats store each record together. That's natural for writing (append a record, done) and for reading whole records, but a query that needs two columns still reads every byte of every row.

- **CSV** is universal and human-readable, but has no types or schema, and quoting rules vary between tools.
- **JSON lines** handles nested data and changing fields, but repeats every field name on every row.
- **Avro** is binary with a schema stored in the file, so it's compact and type-safe. It's the usual choice for Kafka and event streaming.

## Columnar formats: Parquet and ORC

Columnar formats store each column together, in row groups. That brings three big wins:

1. **Column pruning.** A query reading 4 of 20 columns reads roughly a fifth of the data.
2. **Better compression.** Values in a column are similar, so they compress well. Repeated values (status codes, country names) are dictionary-encoded as small integers.
3. **Skipping.** Each row group stores minimum and maximum values, so engines skip blocks that can't match a filter.

**Parquet** is the default for analytics almost everywhere. **ORC** is similar and common in Hive and Trino environments.

## Partitioning and file size

Format is half the story. **Partition** data into folders by the column most queries filter on, usually a date (for example `year=2026/month=12/`), so the engine skips whole folders. Keep **files between 128 MB and 1 GB**: thousands of tiny files spend more time opening files than reading data. And avoid single huge gzip-compressed CSV or JSON files: gzip can't be split, so one worker reads the whole file.

## Choosing

- Exchanging data with people or spreadsheets: **CSV**.
- Logs and APIs with nested, changing data: **JSON lines**, converted to Parquet for analysis.
- Streaming and messaging: **Avro**.
- Analytics on a data lake: **Parquet** (with Snappy or zstd), in a table format such as Iceberg or Delta if you need updates.

Convert a sample of your real data and measure: estimates are a guide, but your data's repetition and types decide the real ratios.
