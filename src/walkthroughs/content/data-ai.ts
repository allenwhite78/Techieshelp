import type { WalkthroughContent } from './types'

/** Wave 16 (handoff part 2 §3.9–3.10): data and AI walkthroughs. */
export const DATA_AI: Record<string, WalkthroughContent> = {
  'star-schema-query': {
    topic: 'Star schema queries',
    description: 'See how a star schema answers a business question: a fact table at a clear grain, dimensions around it, and a query that filters, joins and aggregates.',
    inShort: 'A star schema puts a fact table of measurable events, at a clearly defined grain, in the middle, with dimension tables for when, what, where and who around it. A query filters the small dimensions, joins their keys to the facts and adds up the measures, which is simple for people to understand and for databases and BI tools to run.',
    keyPoints: [
      'Decide the grain of the fact table first.',
      'Facts hold numbers you can add up; dimensions hold the descriptions.',
      'Queries filter dimensions, join once per dimension and aggregate.',
      'Snowflake schemas normalise dimensions at the cost of more joins.',
      'Slowly changing dimensions control how history is kept.',
    ],
    faqs: [
      { question: 'What is the difference between a fact table and a dimension table?', answer: 'A fact table records measurable events, such as sales lines, with keys and numbers; dimension tables describe the context of those events, such as dates, products and stores.' },
      { question: 'What is the grain of a fact table?', answer: 'The level of detail one row represents, for example one item on one receipt. It should be decided before anything else.' },
      { question: 'What is a type 2 slowly changing dimension?', answer: 'A dimension that keeps history by adding a new row when an attribute changes, so older facts stay linked to the values that applied at the time.' },
    ],
    teaches: ['Star schemas', 'Fact and dimension tables', 'Slowly changing dimensions'],
    level: 'Beginner',
  },
  'kafka-partitions-consumer-groups': {
    topic: 'Kafka partitions and consumer groups',
    description: 'Learn how Kafka spreads topics across partitions, keeps order per key, shares partitions in a consumer group, tracks offsets and rebalances.',
    inShort: 'A Kafka topic is split into partitions: ordered, append-only logs. The message key decides the partition, so messages with the same key stay in order. In a consumer group each partition is read by one consumer, which commits offsets to record progress. Other groups read independently, and when a consumer fails the group rebalances.',
    keyPoints: [
      'Order is guaranteed within a partition, not across a topic.',
      'Messages with the same key go to the same partition.',
      'Each partition is read by one consumer in a group.',
      'Committed offsets let consumers resume where they left off.',
      'The partition count limits how many consumers in a group can work in parallel.',
    ],
    faqs: [
      { question: 'How does Kafka decide which partition a message goes to?', answer: 'By default it hashes the message key, so the same key always goes to the same partition; messages without a key are spread across partitions.' },
      { question: 'Can two consumers in the same group read one partition?', answer: 'No. Within a consumer group each partition is assigned to one consumer at a time; extra consumers beyond the partition count sit idle.' },
      { question: 'What is a consumer offset in Kafka?', answer: 'The position a consumer group has reached in a partition. Consumers commit offsets so they can resume from the right place after a restart or rebalance.' },
    ],
    teaches: ['Kafka topics and partitions', 'Consumer groups', 'Offsets and rebalancing'],
    level: 'Intermediate',
  },
  'stream-processing-windows': {
    topic: 'Stream processing windows',
    description: 'Compare tumbling, hopping and session windows on the same events, then see event time, watermarks and what stream processors do with late events.',
    inShort: 'Stream processors group endless events into windows. Tumbling windows are fixed and don’t overlap, hopping windows are fixed but overlap, and session windows close after a gap in activity. Windows should use event time, and watermarks decide when a window is complete; late events are dropped, sent aside or used to update results within an allowed lateness.',
    keyPoints: [
      'Tumbling windows: fixed size, no overlap, each event counted once.',
      'Hopping windows: fixed size, overlapping, for moving totals.',
      'Session windows: close after a period of inactivity.',
      'Use event time, not arrival time.',
      'Watermarks trade completeness against delay.',
    ],
    faqs: [
      { question: 'What is the difference between tumbling and hopping windows?', answer: 'Tumbling windows sit back to back without overlapping, so each event is in one window; hopping windows start more often than they last, so they overlap and an event can be in several.' },
      { question: 'What is a watermark in stream processing?', answer: 'An estimate that no events older than a given time are still to arrive, used to decide when a window can be closed and its result emitted.' },
      { question: 'What happens to late events in stream processing?', answer: 'Depending on configuration they are dropped, sent to a side output, or used to update an already emitted result if they arrive within the allowed lateness.' },
    ],
    teaches: ['Tumbling, hopping and session windows', 'Event time and watermarks', 'Handling late data'],
    level: 'Intermediate',
  },
  'lambda-vs-kappa': {
    topic: 'Lambda vs Kappa architecture',
    description: 'Compare Lambda architecture, with batch, speed and serving layers, against Kappa architecture, which uses one stream and reprocesses by replaying the log.',
    inShort: 'Lambda architecture runs a batch layer that recomputes accurate views from all history and a speed layer for recent events, merging both when serving queries; the cost is the same logic in two pipelines. Kappa architecture uses one streaming pipeline over a replayable log and reprocesses by running a new job version from the start of the log.',
    keyPoints: [
      'Lambda: batch for accuracy, speed layer for freshness, merged at serving time.',
      'Lambda’s drawback is maintaining the same logic twice.',
      'Kappa: one stream job over a log that keeps history.',
      'Kappa reprocesses by replaying the log into a new job version.',
      'Kappa needs enough log retention and fast reprocessing.',
    ],
    faqs: [
      { question: 'What is the Lambda architecture?', answer: 'A data architecture, described by Nathan Marz, with a batch layer over all data, a speed layer for recent data, and a serving layer that merges their results.' },
      { question: 'What is the Kappa architecture?', answer: 'An alternative proposed by Jay Kreps that processes everything as a stream from a replayable log and reprocesses by replaying the log, avoiding a separate batch layer.' },
      { question: 'Which is better, Lambda or Kappa?', answer: 'Neither in general. Kappa is simpler when the log keeps enough history and streaming can reprocess quickly; Lambda suits cases where batch recomputation over large history is cheaper.' },
    ],
    teaches: ['Lambda architecture', 'Kappa architecture', 'Reprocessing data'],
    level: 'Intermediate',
  },
  'data-mesh': {
    topic: 'Data mesh',
    description: 'Learn the four data mesh principles: domain ownership, data as a product, a self-serve platform and federated governance, and when it is a fit.',
    inShort: 'Data mesh replaces a central data team bottleneck with four principles: domains own their analytical data, publish it as discoverable, trustworthy data products, build them on a self-serve data platform, and follow shared standards agreed federally and enforced by the platform. It is mainly an organisational change.',
    keyPoints: [
      'Domain teams own the data they create, including for analytics.',
      'Data products are documented, discoverable and have owners and quality guarantees.',
      'A platform team provides self-service tools.',
      'Federated governance sets shared standards, enforced automatically where possible.',
      'It suits large organisations where a central team has become the bottleneck.',
    ],
    faqs: [
      { question: 'What are the four principles of data mesh?', answer: 'Domain-oriented ownership, data as a product, self-serve data infrastructure as a platform, and federated computational governance.' },
      { question: 'Who created data mesh?', answer: 'Zhamak Dehghani introduced data mesh while at Thoughtworks.' },
      { question: 'Is data mesh a technology?', answer: 'No. It is mainly an organisational and architectural approach; technology such as a self-serve platform supports it.' },
    ],
    teaches: ['Data mesh principles', 'Data products', 'Federated governance'],
    level: 'Intermediate',
  },
  'data-mesh-vs-fabric': {
    topic: 'Data mesh vs data fabric',
    description: 'Compare data mesh and data fabric on the same sources: mesh changes who owns data, fabric adds a metadata-driven integration layer, and they can combine.',
    inShort: 'Data mesh and data fabric both address scattered data. Data mesh is organisational: domain teams own and publish data products. Data fabric, a design described by Gartner, is technological: an integration layer driven by active metadata connects sources and serves consumers. They answer different questions and are often combined.',
    keyPoints: [
      'Mesh decides who is responsible for data; fabric decides how data is connected.',
      'Mesh relies on domain teams publishing data products.',
      'Fabric relies on active metadata to automate integration.',
      'Fabric can leave data and ownership where they are.',
      'Fabric-style tooling can serve as a mesh’s self-serve platform.',
    ],
    faqs: [
      { question: 'What is the main difference between data mesh and data fabric?', answer: 'Data mesh is an organisational approach that gives domains ownership of data products; data fabric is a technology layer that uses metadata to integrate data across sources.' },
      { question: 'What is active metadata?', answer: 'Metadata that is continuously collected and used, for example about how data is used and related, to recommend, automate and govern integration rather than just describe data.' },
      { question: 'Can you use data mesh and data fabric together?', answer: 'Yes. A common combination uses fabric-style tools for the self-serve platform on which domain teams build their data products.' },
    ],
    teaches: ['Data mesh versus data fabric', 'Active metadata', 'Choosing a data architecture'],
    level: 'Intermediate',
  },
}
