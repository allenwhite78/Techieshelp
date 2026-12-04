import type { Candidate, Question } from './kit/advisor'

export const CANDIDATES: Candidate[] = [
  { id: 'rest', name: 'REST API (HTTP + JSON)', summary: 'Resource-based HTTP API: the most widely understood choice for public and partner APIs.', examples: { Tools: 'OpenAPI, API gateways (Azure API Management, Amazon API Gateway, Kong)' }, watch: ['Chatty clients may need many calls'] },
  { id: 'graphql', name: 'GraphQL', summary: 'Clients ask for exactly the fields they need in one request, across several back ends.', examples: { Tools: 'Apollo, AWS AppSync, Hot Chocolate' }, watch: ['Harder to cache', 'Needs query cost limits'] },
  { id: 'grpc', name: 'gRPC', summary: 'Binary, contract-first RPC over HTTP/2 with streaming. Fast for service-to-service calls.', examples: { Tools: 'Protocol Buffers, Envoy, gRPC-Web for browsers' }, watch: ['Not directly usable from browsers'] },
  { id: 'realtime', name: 'WebSockets / Server-Sent Events', summary: 'A persistent connection to push updates to clients as they happen.', examples: { Tools: 'SignalR / Azure Web PubSub, API Gateway WebSockets, Socket.IO' }, watch: ['Connection state complicates scaling'] },
  { id: 'webhook', name: 'Webhooks', summary: 'You call the consumer’s URL when something happens. Simple event notifications to third parties.', examples: { Tools: 'Signed payloads (HMAC), retries with back-off, Svix' }, watch: ['Consumers must be reachable and idempotent'] },
  { id: 'queue', name: 'Message queue', summary: 'Producers drop messages on a queue; consumers process them at their own pace with retries.', examples: { Tools: 'RabbitMQ, Azure Service Bus, Amazon SQS' }, watch: ['Design for at-least-once delivery'] },
  { id: 'stream', name: 'Event streaming', summary: 'An ordered, replayable log of events that many consumers read independently.', examples: { Tools: 'Apache Kafka, Azure Event Hubs, Amazon Kinesis / MSK' }, watch: ['More to run and reason about than a queue'] },
  { id: 'batch', name: 'File / batch transfer', summary: 'Scheduled exports and imports of files: simple and robust for bulk data.', examples: { Tools: 'SFTP, object storage drops, ETL (SnapLogic, Azure Data Factory, AWS Glue)' }, watch: ['Data is only as fresh as the last run'] },
]

export const QUESTIONS: Question[] = [
  { id: 'who', text: 'Who calls it?', multi: true, choices: [
    { v: 'public', label: 'Public or partner developers', effects: [{ c: 'rest', w: 4, why: 'Universally understood and easy to document' }, { c: 'webhook', w: 2 }, { c: 'grpc', w: -2 }] },
    { v: 'frontend', label: 'Our web or mobile front end', effects: [{ c: 'rest', w: 2 }, { c: 'graphql', w: 4, why: 'Front ends fetch exactly what each screen needs' }, { c: 'grpc', w: -2, why: 'Browsers need gRPC-Web and a proxy' }] },
    { v: 'internal', label: 'Our own back-end services', effects: [{ c: 'grpc', w: 4, why: 'Fast, typed service-to-service calls' }, { c: 'queue', w: 2 }, { c: 'stream', w: 2 }] },
    { v: 'systems', label: 'Other business systems (ERP, CRM)', effects: [{ c: 'rest', w: 2 }, { c: 'queue', w: 2 }, { c: 'batch', w: 3, why: 'Many enterprise systems integrate best through scheduled files' }] },
  ] },
  { id: 'timing', text: 'Does the caller need an answer straight away?', choices: [
    { v: 'sync', label: 'Yes, it waits for the result', effects: [{ c: 'rest', w: 2 }, { c: 'graphql', w: 2 }, { c: 'grpc', w: 2 }, { c: 'queue', w: -3, why: 'Asynchronous by design' }, { c: 'stream', w: -3 }, { c: 'batch', w: -5 }] },
    { v: 'async', label: 'No, it can be processed later', effects: [{ c: 'queue', w: 4, why: 'Decouples sender and receiver; absorbs spikes' }, { c: 'stream', w: 2 }, { c: 'webhook', w: 2 }, { c: 'batch', w: 1 }] },
    { v: 'push', label: 'Clients need live updates', effects: [{ c: 'realtime', w: 6, why: 'Pushes changes the moment they happen' }, { c: 'webhook', w: 2, why: 'Pushes to servers rather than browsers' }, { c: 'graphql', w: 1, why: 'GraphQL subscriptions' }] },
  ] },
  { id: 'fanout', text: 'How many systems react to the same event?', choices: [
    { v: 'one', label: 'One', effects: [{ c: 'queue', w: 2 }] },
    { v: 'many', label: 'Several, now or in future', effects: [{ c: 'stream', w: 4, why: 'Many consumers read the same events independently' }, { c: 'queue', w: 1, why: 'Topics with subscriptions (Service Bus, SNS + SQS) also fan out' }, { c: 'webhook', w: 1 }] },
    { v: 'replay', label: 'Several, and they must be able to replay history', effects: [{ c: 'stream', w: 6, why: 'Events are kept and can be replayed' }, { c: 'queue', w: -2, why: 'Messages are deleted once processed' }] },
  ] },
  { id: 'volume', text: 'Volume and performance', choices: [
    { v: 'low', label: 'Modest', effects: [{ c: 'rest', w: 1 }, { c: 'stream', w: -2, why: 'Overkill at low volume' }] },
    { v: 'high', label: 'High throughput or low latency between services', effects: [{ c: 'grpc', w: 3, why: 'Compact binary messages over HTTP/2' }, { c: 'stream', w: 3, why: 'Millions of events a second' }] },
    { v: 'bulk', label: 'Large bulk data loads', effects: [{ c: 'batch', w: 5, why: 'Moves large datasets efficiently' }, { c: 'stream', w: 1 }, { c: 'realtime', w: -2 }] },
  ] },
  { id: 'change', text: 'How often do consumers’ needs change?', choices: [
    { v: 'often', label: 'Often: many different screens or clients', effects: [{ c: 'graphql', w: 3, why: 'New fields without new endpoints' }] },
    { v: 'stable', label: 'Rarely: a stable contract', effects: [{ c: 'grpc', w: 1 }, { c: 'rest', w: 1 }] },
  ] },
]
