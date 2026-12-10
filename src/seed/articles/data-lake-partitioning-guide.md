---
title: "Data Lake Partitioning: Keys, Grain and File Sizes"
slug: data-lake-partitioning-guide
excerpt: "Partitioning decides how much data every query reads and how many files your lake has to manage. Here's how to choose the grain, when to add a second key, why small files hurt, and how Iceberg and Delta change the picture."
inShort: "Partition data lake tables on what queries filter by, almost always a date, at a grain that gives files of 128 MB to 1 GB. Only add a second partition key with a few stable values; cluster high-cardinality columns instead, and plan compaction from day one if loads are small and frequent."
category: data
tags: [data-engineering, storage]
seoTitle: "Data Lake Partitioning: Keys and File Sizes | Techies Help"
metaDescription: "How to partition data lake tables on S3 or ADLS: choosing date grain, second keys, target file sizes, and what Iceberg and Delta Lake change."
relatedApp: partitioning-planner
keyTakeaways:
  - "Partition on what queries filter by, almost always a date, at a grain that gives files of 128 MB to 1 GB."
  - "Only add a second partition key with a few stable values that queries usually filter on; cluster high-cardinality columns instead."
  - "Frequent small loads create small files. Plan compaction from day one."
faqs:
  - question: "Is hourly partitioning a good idea?"
    answer: "Only for very large tables, roughly tens of gigabytes an hour, where queries read a few hours at a time. For most tables hourly partitions are tiny and full of small files; daily is the better default."
  - question: "How many partitions is too many?"
    answer: "There's no hard limit, but query planning slows as partition counts reach the tens of thousands, especially with Hive-style tables. Athena partition projection and Iceberg metadata avoid most of that overhead."
  - question: "Should I partition by customer ID?"
    answer: "No. Thousands of values create thousands of tiny folders. Sort or cluster by customer ID inside larger partitions so engines can skip files using column statistics."
---

# Data Lake Partitioning: Keys, Grain and File Sizes

Partitioning splits a table's files into folders by the value of a column, usually a date. When a query filters on that column, the engine reads only the matching folders. Get it right and queries read a fraction of the table. Get it wrong and you pay to scan everything, or you drown in millions of tiny files.

> **Plan yours:** The free [Data Lake Partitioning Planner](https://techieshelp.com/apps/partitioning-planner) takes your volumes and query patterns and gives a grain, folder layout, file-size target and DDL for Athena, Iceberg or Delta.

## Start with the queries

Partition on the column your queries filter on most. For event, log and transaction data that's nearly always the date. If most queries read the last seven days, daily partitions let them read 7 days out of 730, not the whole table.

A partition key nobody filters on adds folders without saving anything.

## Choose the grain from the volume

The grain is how much time one partition covers. The aim is partitions that hold a sensible number of reasonably large files, typically 128 MB to 1 GB each in Parquet.

- **Daily** is the right default for most tables between a few hundred megabytes and tens of gigabytes a day.
- **Monthly** suits small tables, where a day's data is only a few megabytes.
- **Hourly** is only worth it for very large tables queried a few hours at a time.

If a day's data is 50 MB, daily partitions mean every file is small no matter what you do, so go monthly.

## Second keys: partition, cluster or nothing

A second key such as region helps only when queries usually filter on it and it has a handful of stable values. Each value multiplies the number of folders, so five regions turn 730 daily partitions into 3,650.

High-cardinality columns like customer or device ID should never be partition keys. Sort or cluster the data by them instead: Parquet keeps minimum and maximum values per file and row group, so engines skip files that can't match.

## The small-files problem

Every load writes at least one file per partition it touches. A table loaded every hour into daily partitions gets 24 files a day, and if each is 20 MB, queries open many small files instead of a few big ones. Object storage requests cost money and add latency, and query planning slows down.

The fix is compaction: a scheduled job that rewrites a partition's small files into a few large ones, usually once the day is complete. Iceberg (`rewrite_data_files`) and Delta (`OPTIMIZE`) have it built in. For Hive-style tables you rewrite the partition yourself.

## What Iceberg and Delta change

**Apache Iceberg** uses hidden partitioning. You partition on `day(event_ts)` and queries that filter on the timestamp prune automatically, with no separate date column to keep in step. You can also change the partition scheme later without rewriting old data.

**Delta Lake** offers liquid clustering (`CLUSTER BY`), which replaces fixed partitions for most tables and adapts as data grows. Databricks recommends it for new tables.

**Hive-style** folders still work well with Athena. Partition projection lets Athena work out partitions from the path pattern, without you adding them to the Glue catalog.

## A quick checklist

1. Partition on the column queries filter on.
2. Pick a grain that gives files of 128 MB or more after compaction.
3. Add a second key only with few values that queries usually filter on.
4. Cluster or sort by high-cardinality columns.
5. Schedule compaction if you load more than once a day.
6. Check that your queries actually filter on the partition column. One that doesn't scans everything.
