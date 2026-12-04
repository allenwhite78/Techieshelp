import type { Candidate, Question } from './kit/advisor'

const NO = -Infinity
export const CANDIDATES: Candidate[] = [
  { id: 'rdbms', name: 'Relational (SQL)', summary: 'Tables, joins, transactions and a mature ecosystem. The right default for most business data.', examples: { Engines: 'PostgreSQL, SQL Server, MySQL', AWS: 'RDS, Aurora', Azure: 'Azure SQL Database, Azure Database for PostgreSQL', GCP: 'Cloud SQL, AlloyDB' } },
  { id: 'distsql', name: 'Distributed SQL', summary: 'SQL and transactions that scale writes horizontally and across regions.', examples: { Engines: 'CockroachDB, YugabyteDB', AWS: 'Aurora DSQL', Azure: 'Cosmos DB for PostgreSQL', GCP: 'Spanner' }, watch: ['Higher latency for cross-region writes', 'Costs more than a single relational instance'] },
  { id: 'document', name: 'Document database', summary: 'Flexible JSON documents, fast lookups by key and simple queries, easy horizontal scale.', examples: { Engines: 'MongoDB, Couchbase', AWS: 'DynamoDB, DocumentDB', Azure: 'Cosmos DB (NoSQL)', GCP: 'Firestore' }, watch: ['Model around your access patterns; joins are limited'] },
  { id: 'kv', name: 'Key-value cache', summary: 'In-memory store for sessions, caching and counters with sub-millisecond reads.', examples: { Engines: 'Redis, Valkey, Memcached', AWS: 'ElastiCache, MemoryDB', Azure: 'Azure Managed Redis', GCP: 'Memorystore' }, watch: ['Usually alongside a system of record, not instead of one'] },
  { id: 'widecol', name: 'Wide-column', summary: 'Massive write throughput across many nodes for known query patterns.', examples: { Engines: 'Cassandra, ScyllaDB', AWS: 'Keyspaces', Azure: 'Managed Instance for Apache Cassandra', GCP: 'Bigtable' }, watch: ['Design tables per query', 'Eventual consistency by default'] },
  { id: 'timeseries', name: 'Time-series database', summary: 'Optimised for timestamped metrics and events: fast ingest, downsampling, retention and time-window queries.', examples: { Engines: 'TimescaleDB, InfluxDB, Prometheus', AWS: 'Timestream', Azure: 'Azure Data Explorer', GCP: 'Bigtable, BigQuery' } },
  { id: 'search', name: 'Search engine', summary: 'Full-text search, relevance ranking, facets and log analytics.', examples: { Engines: 'Elasticsearch, OpenSearch', AWS: 'OpenSearch Service', Azure: 'Azure AI Search', GCP: 'Vertex AI Search' }, watch: ['Not a primary store: index from your system of record'] },
  { id: 'graph', name: 'Graph database', summary: 'Relationships as first-class data: traversals across many hops are fast.', examples: { Engines: 'Neo4j', AWS: 'Neptune', Azure: 'Cosmos DB (Gremlin)', GCP: 'Spanner Graph' } },
  { id: 'warehouse', name: 'Data warehouse / lakehouse', summary: 'Columnar analytics over large volumes: aggregations, BI and reporting.', examples: { Engines: 'Snowflake, Databricks', AWS: 'Redshift, Athena', Azure: 'Microsoft Fabric', GCP: 'BigQuery' }, watch: ['Not for transactional, row-by-row workloads'] },
  { id: 'object', name: 'Object storage', summary: 'Cheap, durable storage for files, media, backups and data lake files.', examples: { AWS: 'S3', Azure: 'Blob Storage / ADLS Gen2', GCP: 'Cloud Storage' }, watch: ['Not a database: no queries without another engine'] },
]

export const QUESTIONS: Question[] = [
  { id: 'data', text: 'What kind of data is it?', choices: [
    { v: 'business', label: 'Business records (orders, customers)', effects: [{ c: 'rdbms', w: 5, why: 'Structured records with relationships and transactions' }, { c: 'distsql', w: 2 }, { c: 'document', w: 1 }, { c: 'object', w: NO }] },
    { v: 'json', label: 'Varied JSON documents', effects: [{ c: 'document', w: 5, why: 'Schema-flexible JSON' }, { c: 'rdbms', w: 1, why: 'PostgreSQL JSONB works well too' }] },
    { v: 'metrics', label: 'Metrics, IoT or logs over time', effects: [{ c: 'timeseries', w: 6, why: 'Built for timestamped data and retention' }, { c: 'widecol', w: 2 }, { c: 'search', w: 2, why: 'Good for searching logs' }] },
    { v: 'text', label: 'Text to search', effects: [{ c: 'search', w: 6, why: 'Full-text relevance and facets' }] },
    { v: 'graph', label: 'Highly connected data (networks, permissions)', effects: [{ c: 'graph', w: 6, why: 'Multi-hop relationship queries' }, { c: 'rdbms', w: 1 }] },
    { v: 'files', label: 'Files, images, backups', effects: [{ c: 'object', w: 7, why: 'Cheapest durable storage for files' }] },
    { v: 'cache', label: 'Sessions or cached results', effects: [{ c: 'kv', w: 7, why: 'In-memory, sub-millisecond' }] },
    { v: 'analytics', label: 'Large history for reports and BI', effects: [{ c: 'warehouse', w: 6, why: 'Columnar storage for aggregations' }, { c: 'object', w: 1, why: 'Lake files feed the warehouse' }] },
  ] },
  { id: 'consistency', text: 'How important are transactions and consistency?', choices: [
    { v: 'strict', label: 'Critical: money, stock, bookings', effects: [{ c: 'rdbms', w: 4, why: 'ACID transactions across tables' }, { c: 'distsql', w: 4, why: 'ACID with horizontal scale' }, { c: 'widecol', w: -3, why: 'Eventual consistency by default' }, { c: 'search', w: -3 }, { c: 'kv', w: -2 }] },
    { v: 'some', label: 'Per record is enough', effects: [{ c: 'document', w: 2 }, { c: 'rdbms', w: 1 }] },
    { v: 'eventual', label: 'Eventual is fine', effects: [{ c: 'widecol', w: 2 }, { c: 'search', w: 1 }, { c: 'timeseries', w: 1 }] },
  ] },
  { id: 'scale', text: 'How big and busy?', choices: [
    { v: 'small', label: 'Up to a few TB, thousands of requests a second', effects: [{ c: 'rdbms', w: 2, why: 'One well-sized instance handles this comfortably' }, { c: 'distsql', w: -2, why: 'More than you need' }, { c: 'widecol', w: -2 }] },
    { v: 'large', label: 'Tens of TB, very high write rates', effects: [{ c: 'widecol', w: 3, why: 'Scales writes across nodes' }, { c: 'distsql', w: 3 }, { c: 'document', w: 2 }, { c: 'rdbms', w: -1, why: 'Single-writer limit' }] },
    { v: 'global', label: 'Users on several continents, local writes', effects: [{ c: 'distsql', w: 4, why: 'Multi-region writes with consistency' }, { c: 'document', w: 3, why: 'Multi-region replication (e.g. Cosmos DB, DynamoDB global tables)' }, { c: 'rdbms', w: -2 }] },
  ] },
  { id: 'access', text: 'How will it be queried?', choices: [
    { v: 'adhoc', label: 'Flexible, ad-hoc queries and joins', effects: [{ c: 'rdbms', w: 3, why: 'SQL handles questions you didn’t plan for' }, { c: 'warehouse', w: 3 }, { c: 'document', w: -1 }, { c: 'widecol', w: -3, why: 'Only the queries you design tables for' }, { c: 'kv', w: -3 }] },
    { v: 'key', label: 'Mostly by key or ID', effects: [{ c: 'kv', w: 2 }, { c: 'document', w: 3, why: 'Fast key lookups at any scale' }, { c: 'widecol', w: 2 }] },
    { v: 'agg', label: 'Aggregations over lots of rows', effects: [{ c: 'warehouse', w: 4 }, { c: 'timeseries', w: 2 }, { c: 'kv', w: -3 }] },
  ] },
  { id: 'ops', text: 'Who runs it?', choices: [
    { v: 'managed', label: 'Fully managed cloud service', effects: [] },
    { v: 'self', label: 'We run it ourselves', effects: [{ c: 'distsql', w: -1, why: 'Complex to operate yourself' }, { c: 'widecol', w: -1, why: 'Cassandra clusters need specialist care' }] },
  ] },
]
