import type { Candidate, Question } from './kit/advisor'

const NO = -Infinity

export const CANDIDATES: Candidate[] = [
  { id: 'batch', name: 'Scheduled batch (ETL/ELT)', summary: 'Extract on a schedule, load into the platform, transform there. Simple, cheap and easy to rerun.', examples: { Tools: 'AWS Glue, Azure Data Factory, Fabric pipelines, dbt, Airflow, SnapLogic, Fivetran' }, watch: ['Data is only as fresh as the last run', 'Full extracts get slow and load the source as volumes grow'] },
  { id: 'incremental', name: 'Incremental loads by watermark', summary: 'Each run fetches only rows changed since the last high-water mark (an updated_at column or increasing ID), then merges them.', examples: { Pattern: 'MERGE / upsert into the target', Tools: 'Glue job bookmarks, ADF incremental copy, dbt incremental models' }, watch: ['Misses deletes unless the source soft-deletes', 'Relies on the source updating its timestamp reliably'] },
  { id: 'cdc', name: 'Change data capture (log-based)', summary: 'Read inserts, updates and deletes from the database transaction log and apply them downstream, in near real time and with little load on the source.', examples: { Tools: 'Debezium, AWS DMS, Azure SQL / SQL Server CDC, Fivetran, Qlik Replicate, Snowflake Openflow' }, watch: ['Needs log access and DBA support', 'Schema changes in the source need handling'] },
  { id: 'stream', name: 'Event streaming', summary: 'Applications publish events to a durable log; many consumers read them independently, in order, in seconds.', examples: { Tools: 'Apache Kafka / Confluent, Amazon Kinesis or MSK, Azure Event Hubs, Google Pub/Sub' }, watch: ['More moving parts: schemas, partitions, retention, consumer lag', 'Exactly-once end to end needs care'] },
  { id: 'api', name: 'API-led integration (iPaaS)', summary: 'Call and expose APIs through an integration platform: request/response or orchestrated flows between SaaS and internal systems.', examples: { Tools: 'SnapLogic, MuleSoft, Boomi, Azure Logic Apps and API Management, AWS Step Functions with API Gateway' }, watch: ['Rate limits and pagination on SaaS APIs', 'Not built for bulk data volumes'] },
  { id: 'webhook', name: 'Event-driven webhooks and queues', summary: 'The source pushes a notification when something happens; a queue buffers it and a function processes it.', examples: { Tools: 'Webhooks into Amazon EventBridge or SQS, Azure Event Grid or Service Bus, functions' }, watch: ['Need retries, idempotency and a dead-letter queue', 'Webhooks can be missed; add periodic reconciliation'] },
  { id: 'files', name: 'Managed file transfer', summary: 'The source drops files (CSV, XML, EDI) on a schedule into SFTP or object storage, and a pipeline picks them up.', examples: { Tools: 'AWS Transfer Family, Azure Blob SFTP, GoAnywhere, S3 or Blob event triggers' }, watch: ['Watch for partial files: use manifests or rename on completion', 'Schema drift arrives silently'] },
  { id: 'federate', name: 'Query in place (federation / virtualisation)', summary: 'Query the source where it lives instead of copying it, for occasional or exploratory access.', examples: { Tools: 'Athena federated query, Trino / Starburst, Fabric shortcuts and mirroring, Synapse serverless, BigQuery Omni' }, watch: ['Each query loads the source', 'Performance depends on the slowest system'] },
  { id: 'share', name: 'Zero-copy data sharing', summary: 'Share live tables between accounts or organisations without pipelines: the consumer reads the producer’s data directly under governed access.', examples: { Tools: 'Snowflake data sharing, Delta Sharing, BigQuery Analytics Hub, Fabric OneLake shortcuts, AWS Lake Formation and Redshift data sharing' }, watch: ['Both sides usually need the same platform or open protocol', 'Govern access and cost of consumer queries'] },
  { id: 'reverse', name: 'Reverse ETL', summary: 'Push modelled data from the warehouse back into operational tools such as CRM, marketing and support systems.', examples: { Tools: 'Hightouch, Census, or iPaaS flows reading from the warehouse' }, watch: ['Respect the target’s API limits and field ownership', 'Avoid loops with the source’s own sync'] },
]

export const QUESTIONS: Question[] = [
  { id: 'direction', text: 'Where is the data going?', choices: [
    { v: 'in', label: 'From operational systems into our data platform', effects: [{ c: 'reverse', w: NO }] },
    { v: 'out', label: 'From our data platform back into business applications', effects: [{ c: 'reverse', w: 7, why: 'Built to sync modelled data into SaaS tools' }, { c: 'api', w: 3 }, { c: 'cdc', w: NO }, { c: 'files', w: -2 }, { c: 'federate', w: -3 }] },
    { v: 'app', label: 'Between applications (not analytics)', effects: [{ c: 'api', w: 5, why: 'Orchestrates calls between systems' }, { c: 'webhook', w: 4 }, { c: 'stream', w: 2 }, { c: 'reverse', w: NO }, { c: 'federate', w: NO }, { c: 'share', w: NO }] },
    { v: 'partner', label: 'To or from another organisation', effects: [{ c: 'share', w: 4, why: 'No pipelines to run between organisations' }, { c: 'files', w: 3, why: 'The lowest common denominator between companies' }, { c: 'api', w: 3 }] },
  ] },
  { id: 'source', text: 'What is the source?', choices: [
    { v: 'db', label: 'A relational database we run', effects: [{ c: 'cdc', w: 4, why: 'Reads the transaction log without querying tables' }, { c: 'incremental', w: 3 }, { c: 'batch', w: 2 }, { c: 'federate', w: 1 }] },
    { v: 'saas', label: 'A SaaS application (CRM, ERP, HR)', effects: [{ c: 'api', w: 4, why: 'SaaS data is usually only available through APIs' }, { c: 'batch', w: 3, why: 'Managed connectors handle API paging and limits' }, { c: 'webhook', w: 2 }, { c: 'cdc', w: -3, why: 'No access to the SaaS database log' }] },
    { v: 'apps', label: 'Our own applications or devices producing events', effects: [{ c: 'stream', w: 5, why: 'Events are the natural output' }, { c: 'webhook', w: 3 }, { c: 'cdc', w: -1 }] },
    { v: 'files', label: 'Files from a supplier or legacy system', effects: [{ c: 'files', w: 6, why: 'Designed for file drops' }, { c: 'batch', w: 2 }, { c: 'cdc', w: NO }, { c: 'stream', w: -2 }] },
    { v: 'platform', label: 'Another data platform or warehouse', effects: [{ c: 'share', w: 5 }, { c: 'federate', w: 3 }, { c: 'batch', w: 1 }] },
  ] },
  { id: 'latency', text: 'How fresh must it be?', choices: [
    { v: 'daily', label: 'Daily is fine', effects: [{ c: 'batch', w: 4, why: 'Simplest option that meets a daily need' }, { c: 'files', w: 2 }, { c: 'stream', w: -3, why: 'Overkill for daily data' }, { c: 'cdc', w: -1 }] },
    { v: 'hourly', label: 'Within an hour', effects: [{ c: 'incremental', w: 4 }, { c: 'batch', w: 1 }, { c: 'cdc', w: 1 }] },
    { v: 'minutes', label: 'Within minutes', effects: [{ c: 'cdc', w: 4 }, { c: 'stream', w: 3 }, { c: 'webhook', w: 3 }, { c: 'incremental', w: 1 }, { c: 'batch', w: -3 }, { c: 'files', w: -3 }] },
    { v: 'seconds', label: 'Within seconds', effects: [{ c: 'stream', w: 5, why: 'Seconds-level latency with many consumers' }, { c: 'cdc', w: 3 }, { c: 'webhook', w: 3 }, { c: 'api', w: 1 }, { c: 'batch', w: NO }, { c: 'files', w: NO }, { c: 'incremental', w: -4 }] },
    { v: 'live', label: 'Always current, queried on demand', effects: [{ c: 'federate', w: 5, why: 'Reads the source live' }, { c: 'share', w: 5, why: 'Consumers read the producer’s live tables' }, { c: 'api', w: 2 }] },
  ] },
  { id: 'changes', text: 'What changes do you need?', choices: [
    { v: 'snapshot', label: 'A full snapshot each time is fine', effects: [{ c: 'batch', w: 3 }, { c: 'files', w: 1 }] },
    { v: 'new', label: 'New and updated rows', effects: [{ c: 'incremental', w: 3 }, { c: 'cdc', w: 1 }] },
    { v: 'all', label: 'Every change, including deletes and history', effects: [{ c: 'cdc', w: 5, why: 'Captures deletes and every intermediate change' }, { c: 'stream', w: 3 }, { c: 'incremental', w: -3, why: 'Watermarks miss hard deletes' }, { c: 'batch', w: -2 }] },
  ] },
  { id: 'volume', text: 'How much data?', choices: [
    { v: 'small', label: 'Thousands of records', effects: [{ c: 'api', w: 2 }, { c: 'webhook', w: 1 }] },
    { v: 'medium', label: 'Millions of records', effects: [] },
    { v: 'large', label: 'Billions of records or terabytes', effects: [{ c: 'cdc', w: 2 }, { c: 'stream', w: 2 }, { c: 'share', w: 2 }, { c: 'api', w: -4, why: 'APIs choke on bulk volumes' }, { c: 'webhook', w: -3 }, { c: 'federate', w: -2 }] },
  ] },
  { id: 'source-load', text: 'Can the source take extra load?', choices: [
    { v: 'fine', label: 'Yes, within reason', effects: [] },
    { v: 'fragile', label: 'No: it’s busy or fragile', effects: [{ c: 'cdc', w: 3, why: 'Log-based capture barely touches the database' }, { c: 'federate', w: -5, why: 'Every query hits the source' }, { c: 'batch', w: -2 }, { c: 'files', w: 1 }] },
  ] },
  { id: 'team', text: 'Who will run it?', choices: [
    { v: 'small', label: 'A small team; we want managed services', effects: [{ c: 'batch', w: 2 }, { c: 'api', w: 1 }, { c: 'share', w: 1 }, { c: 'stream', w: -3, why: 'Streaming platforms need operational skill' }, { c: 'cdc', w: -1 }] },
    { v: 'platform', label: 'A data platform team', effects: [{ c: 'stream', w: 1 }, { c: 'cdc', w: 1 }] },
  ] },
]
