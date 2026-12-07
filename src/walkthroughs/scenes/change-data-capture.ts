import type { Scene } from '../types'

/**
 * Log-based change data capture (for example Debezium on PostgreSQL WAL or MySQL binlog, or SQL Server CDC):
 * initial snapshot, then streaming changes with before/after images and an operation type, consumers applying
 * upserts and deletes, and resuming from a stored log position. Tool names are examples only.
 */
export const changeDataCapture: Scene = {
  slug: 'change-data-capture',
  title: 'Change data capture (CDC) replication',
  summary: 'How change data capture reads a database’s transaction log to stream every insert, update and delete to other systems in near real time, without nightly extracts.',
  category: 'data-integration',
  notation: 'c4',
  canvas: { w: 1200, h: 600 },
  nodes: [
    { id: 'app', kind: 'c4:container', label: 'Order app', x: 40, y: 50, w: 200, h: 110 },
    { id: 'db', kind: 'c4:database', label: 'Orders database', sublabel: 'transaction log', x: 40, y: 300, w: 200, h: 140 },
    { id: 'cdc', kind: 'c4:container', label: 'CDC connector', sublabel: 'reads the log', x: 330, y: 315, w: 220, h: 110 },
    { id: 'stream', kind: 'c4:container', label: 'Event stream', sublabel: 'topic per table', x: 640, y: 315, w: 220, h: 110 },
    { id: 'wh', kind: 'c4:database', label: 'Data warehouse', x: 960, y: 40, w: 200, h: 130 },
    { id: 'search', kind: 'c4:container', label: 'Search index', x: 960, y: 315, w: 200, h: 110 },
    { id: 'cache', kind: 'c4:container', label: 'Cache', x: 960, y: 470, w: 200, h: 110 },
  ],
  edges: [
    { id: 'write', from: 'app', to: 'db', kind: 'c4:rel', fromSide: 'bottom', toSide: 'top', route: 'straight', text: 'INSERT / UPDATE / DELETE' },
    { id: 'read', from: 'db', to: 'cdc', kind: 'c4:rel', fromSide: 'right', toSide: 'left', route: 'straight', text: 'tail log' },
    { id: 'emit', from: 'cdc', to: 'stream', kind: 'c4:rel', fromSide: 'right', toSide: 'left', route: 'straight', text: 'change events' },
    { id: 'to-wh', from: 'stream', to: 'wh', kind: 'c4:rel', fromSide: 'right', toSide: 'left', offset: [-30, 0], route: [[910, 340], [910, 105]] },
    { id: 'to-search', from: 'stream', to: 'search', kind: 'c4:rel', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'to-cache', from: 'stream', to: 'cache', kind: 'c4:rel', fromSide: 'right', toSide: 'left', offset: [30, 0], route: [[910, 400], [910, 525]] },
  ],
  steps: [
    {
      id: 'problem', title: 'Keeping other systems in step',
      caption: 'The warehouse, search index and cache all need the latest orders. Nightly full extracts are slow and stale, and polling for changed timestamps misses deletes and loads the database.',
      actions: [{ do: 'highlight', target: ['wh', 'search', 'cache'] }],
    },
    {
      id: 'log', title: 'Every change is already written to a log',
      caption: 'Before a database confirms a write, it records it in its transaction log, for crash recovery and replicas. That log already holds every insert, update and delete, in commit order.',
      actions: [{ do: 'packet', edge: 'write', label: 'UPDATE order 1042' }, { do: 'badge', target: 'db', text: 'Logged at position 8812', tone: 'ok', at: 1300 }],
    },
    {
      id: 'snapshot', title: 'Snapshot, then stream',
      caption: 'A CDC connector first takes a consistent snapshot of the existing rows, then follows the log from that point onward. Reading the log adds little load and needs no triggers or changes to the app.',
      actions: [{ do: 'packet', edge: 'read', label: 'snapshot', count: 3 }, { do: 'packet', edge: 'read', label: 'log entries', at: 1800 }],
    },
    {
      id: 'event', title: 'Change events',
      caption: 'Each change becomes an event with the table, the key, the operation (create, update or delete), the row before and after, and its log position. Events are published to a topic for that table.',
      actions: [{ do: 'packet', edge: 'emit', label: 'u: 1042 status paid→shipped', colour: 'violet' }],
    },
    {
      id: 'apply', title: 'Every target applies it',
      caption: 'Consumers apply each event in their own way: the warehouse upserts the row, the search index updates the document and the cache refreshes or drops its entry. All within seconds of the commit.',
      actions: [
        { do: 'packet', edge: 'to-wh', label: 'upsert', colour: 'lime' }, { do: 'packet', edge: 'to-search', label: 'reindex', colour: 'lime', at: 100 },
        { do: 'packet', edge: 'to-cache', label: 'refresh', colour: 'lime', at: 200 },
      ],
    },
    {
      id: 'deletes', title: 'Deletes are captured too',
      caption: 'When an order is deleted, the log records it, so a delete event flows out and each target removes the row. Polling a last-modified column can never see a row that no longer exists.',
      actions: [
        { do: 'packet', edge: 'write', label: 'DELETE order 977', colour: 'rose' }, { do: 'packet', edge: 'read', label: 'd: 977', colour: 'rose', at: 1100 },
        { do: 'packet', edge: 'emit', label: 'd: 977', colour: 'rose', at: 2100 }, { do: 'packet', edge: 'to-search', label: 'remove', colour: 'rose', at: 3100 },
      ],
    },
    {
      id: 'resume', title: 'Restarting without losing changes',
      caption: 'The connector regularly saves the last log position it handled. After a restart it resumes from there. The database must keep its log long enough to cover an outage, or a fresh snapshot is needed.',
      actions: [{ do: 'badge', target: 'cdc', text: 'Resume from 8812', tone: 'ok' }, { do: 'highlight', target: ['db', 'cdc'], colour: 'amber' }],
    },
    {
      id: 'care', title: 'Things to plan for',
      caption: 'Schema changes in the source must flow through to every consumer. Ordering is guaranteed per key, not across tables. And targets are eventually consistent, a few seconds behind the source.',
      actions: [{ do: 'highlight', target: ['stream', 'wh', 'search', 'cache'], colour: 'lime' }],
    },
  ],
  related: { tools: [], articles: ['rest-graphql-grpc-events-integration-patterns'], walkthroughs: ['event-driven-pub-sub', 'etl-vs-elt', 'medallion-lakehouse'] },
}
