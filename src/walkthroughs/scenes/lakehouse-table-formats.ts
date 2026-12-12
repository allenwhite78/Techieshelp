import type { Edge, Scene } from '../types'

/**
 * No. 138 (handoff part 2 §3.9): open table formats (Delta Lake, Apache Iceberg, Apache Hudi) turn files in object
 * storage into tables: every commit writes a new snapshot listing the data files, which gives atomic commits,
 * consistent reads, time travel and cleanup. Simplified to the shared idea; copy-on-write shown. ArchiMate
 * Application Components, Data Objects and Artifacts; the table is fictional.
 */
const F = { x: 760, w: 380, h: 64 }
const link = (s: string, f: string): Edge => ({ id: `${s}-${f}`, from: s, to: f, kind: 'archimate:association', fromSide: 'right', toSide: 'left', hidden: true })
export const lakehouseTableFormats: Scene = {
  slug: 'lakehouse-table-formats',
  title: 'Lakehouse table formats: snapshots and time travel',
  summary: 'How open table formats such as Delta Lake, Apache Iceberg and Apache Hudi turn Parquet files in object storage into reliable tables: snapshots, atomic commits, consistent reads, updates, time travel and cleanup.',
  category: 'data-integration',
  notation: 'archimate',
  canvas: { w: 1200, h: 620 },
  groups: [
    { id: 'g-meta', kind: 'zone', label: 'Table metadata (log of snapshots)', x: 300, y: 20, w: 380, h: 560, hidden: true },
    { id: 'g-store', kind: 'zone', label: 'Object storage: orders/', x: 730, y: 20, w: 440, h: 560 },
  ],
  nodes: [
    { id: 'writer', kind: 'archimate:application-component', label: 'Spark job (writer)', x: 20, y: 100, w: 240, h: 70 },
    { id: 'reader', kind: 'archimate:application-component', label: 'SQL engine (reader)', x: 20, y: 400, w: 240, h: 70, hidden: true },
    { id: 's1', kind: 'archimate:data-object', label: 'Snapshot 1', sublabel: 'files A, B', x: 330, y: 90, w: 320, h: 80, hidden: true },
    { id: 's2', kind: 'archimate:data-object', label: 'Snapshot 2', sublabel: 'files A, C', x: 330, y: 250, w: 320, h: 80, hidden: true },
    { id: 's3', kind: 'archimate:data-object', label: 'Snapshot 3', sublabel: 'files A, C, D', x: 330, y: 410, w: 320, h: 80, hidden: true },
    { id: 'fA', kind: 'archimate:artifact', label: 'File A (Parquet): orders 1–500', ...F, y: 70 },
    { id: 'fB', kind: 'archimate:artifact', label: 'File B (Parquet): orders 501–1,000', ...F, y: 180 },
    { id: 'fC', kind: 'archimate:artifact', label: 'File C: orders 501–1,000, corrected', ...F, y: 290, hidden: true },
    { id: 'fD', kind: 'archimate:artifact', label: 'File D: orders 1,001–1,400', ...F, y: 400, hidden: true },
  ],
  edges: [
    link('s1', 'fA'), link('s1', 'fB'), link('s2', 'fA'), link('s2', 'fC'), link('s3', 'fA'), link('s3', 'fC'), link('s3', 'fD'),
    { id: 'w1', from: 'writer', to: 's1', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', hidden: true, text: 'commit' },
    { id: 'w2', from: 'writer', to: 's2', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', offset: [15, 0], hidden: true },
    { id: 'w3', from: 'writer', to: 's3', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', offset: [30, 0], route: [[285, 165], [285, 450]], hidden: true },
    { id: 'r2', from: 'reader', to: 's2', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', offset: [-15, 10], hidden: true },
    { id: 'r1', from: 'reader', to: 's1', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', offset: [-25, 15], route: [[310, 410], [310, 145]], hidden: true },
  ],
  steps: [
    {
      id: 'files', title: 'A lake is just files',
      caption: 'In a plain data lake a table is a folder of Parquet files. Readers list the folder and read whatever is there, so a half-finished write is visible, updates mean rewriting files by hand, and two writers can collide.',
      actions: [{ do: 'highlight', target: ['fA', 'fB'] }],
    },
    {
      id: 'snapshot', title: 'A table format adds a log',
      caption: 'Open table formats such as Delta Lake, Apache Iceberg and Apache Hudi add metadata next to the files. Each commit records a snapshot: the exact list of files that make up the table at that moment.',
      actions: [{ do: 'show', target: ['g-meta', 's1'] }, { do: 'draw', edge: 'w1', at: 400 }, { do: 'draw', edge: 's1-fA', at: 700 }, { do: 'draw', edge: 's1-fB', at: 800 }],
    },
    {
      id: 'atomic', title: 'Commits are all or nothing',
      caption: 'A writer first writes new data files, then commits a new snapshot in one atomic step. Until the commit, readers can’t see the new files; if the job fails, they never appear. Here, corrected orders go into file C.',
      actions: [
        { do: 'show', target: 'fC' }, { do: 'highlight', target: 'fC', colour: 'amber', at: 300 },
        { do: 'show', target: 's2', at: 1000 }, { do: 'draw', edge: 'w2', at: 1200 }, { do: 'draw', edge: 's2-fA', at: 1500 }, { do: 'draw', edge: 's2-fC', at: 1600 },
        { do: 'badge', target: 's2', text: 'Committed', tone: 'ok', at: 1900 },
      ],
    },
    {
      id: 'update', title: 'Updates replace files',
      caption: 'The update didn’t change file B: it wrote file C with the corrected rows and a snapshot that uses C instead of B. That is copy-on-write; formats also offer merge-on-read, which writes small change files and merges at read time.',
      actions: [{ do: 'highlight', target: 'fB', colour: 'rose' }, { do: 'badge', target: 'fB', text: 'Not in snapshot 2', tone: 'warn', at: 400 }],
    },
    {
      id: 'readers', title: 'Readers see one consistent snapshot',
      caption: 'A query picks the latest snapshot when it starts and reads exactly its files, even if a new commit lands meanwhile. A writer adding file D in snapshot 3 doesn’t disturb a report already reading snapshot 2.',
      actions: [
        { do: 'show', target: 'reader' }, { do: 'draw', edge: 'r2', at: 300 }, { do: 'packet', edge: 'r2', label: 'read snapshot 2', at: 600 },
        { do: 'show', target: ['fD', 's3'], at: 900 }, { do: 'draw', edge: 'w3', at: 1100 }, { do: 'draw', edge: 's3-fA', at: 1300 }, { do: 'draw', edge: 's3-fC', at: 1300 }, { do: 'draw', edge: 's3-fD', at: 1400 },
      ],
    },
    {
      id: 'concurrency', title: 'Two writers at once',
      caption: 'If two jobs commit at the same time, the formats use optimistic concurrency: each checks that nothing it depends on changed since it started. If it did, that commit fails or retries, so the table is never corrupted.',
      actions: [{ do: 'packet', edge: 'w3', label: 'commit', colour: 'lime' }, { do: 'packet', edge: 'w2', label: 'conflict: retry', colour: 'rose', at: 300 }],
    },
    {
      id: 'timetravel', title: 'Time travel',
      caption: 'Because old snapshots and their files are kept for a while, you can query the table as it was, for example to rerun last month’s report or check what changed. Query snapshot 1 and you get file B’s original rows.',
      actions: [{ do: 'draw', edge: 'r1' }, { do: 'packet', edge: 'r1', label: 'AS OF snapshot 1', colour: 'violet', at: 400 }, { do: 'highlight', target: ['s1', 'fA', 'fB'], colour: 'violet', at: 1300 }],
    },
    {
      id: 'cleanup', title: 'Cleaning up',
      caption: 'Old snapshots are expired after a retention period, and files no snapshot uses, like file B, are then deleted, with VACUUM in Delta Lake or snapshot expiry in Iceberg. After that, time travel can’t go back that far.',
      actions: [{ do: 'hide', target: ['s1', 's1-fA', 's1-fB', 'r1'] }, { do: 'hide', target: 'fB', at: 600 }],
    },
  ],
  transcript: 'Snapshots, atomic commits, optimistic concurrency, copy-on-write and merge-on-read, time travel and cleanup as found in Delta Lake, Apache Iceberg and Apache Hudi, simplified to the ideas they share and explained in our own words. Each format’s file layout and commands differ; see their documentation. The table is fictional.',
  related: { tools: ['data-pattern-advisor', 'file-format-comparer'], walkthroughs: ['medallion-lakehouse', 'etl-vs-elt', 'star-schema-query'] },
}
