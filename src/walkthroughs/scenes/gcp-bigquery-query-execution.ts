import type { Scene } from '../types'

/**
 * No. 100 (handoff part 2 §3.5): BigQuery query execution. Separate storage (columnar, in Google's distributed
 * storage) and compute (slots), a query job and its plan of stages with shuffles, columnar reads and bytes billed
 * on demand, partition and cluster pruning, the 24-hour results cache, and capacity pricing. ArchiMate (no vendor
 * icons); the dataset is fictional.
 */
export const gcpBigqueryQueryExecution: Scene = {
  slug: 'gcp-bigquery-query-execution',
  title: 'BigQuery query execution',
  summary: 'What happens when you run a BigQuery query: storage and compute kept apart, a job split into stages run by slots, reading only the columns you ask for, partitions that skip data, the results cache and how bytes turn into cost.',
  category: 'data-integration',
  notation: 'archimate',
  canvas: { w: 1200, h: 640 },
  groups: [
    { id: 'compute', kind: 'archimate:grouping', label: 'Compute: slots', x: 300, y: 40, w: 880, h: 360 },
    { id: 'storage', kind: 'archimate:grouping', label: 'Storage: columnar, separate from compute', x: 300, y: 430, w: 880, h: 190 },
  ],
  nodes: [
    { id: 'user', kind: 'archimate:business-actor', label: 'Analyst', sublabel: 'sales by region, one day', x: 20, y: 160, w: 240, h: 100 },
    { id: 's1', kind: 'archimate:application-process', label: 'Stage 1: read and filter', sublabel: 'many slots in parallel', x: 330, y: 110, w: 200, h: 90, hidden: true },
    { id: 's2', kind: 'archimate:application-process', label: 'Stage 2: aggregate by region', x: 600, y: 110, w: 200, h: 90, hidden: true },
    { id: 'res', kind: 'archimate:data-object', label: 'Result: 12 rows', x: 880, y: 115, w: 200, h: 80, hidden: true },
    { id: 'c-region', kind: 'archimate:artifact', label: 'Column: region', x: 330, y: 500, w: 180, h: 80 },
    { id: 'c-total', kind: 'archimate:artifact', label: 'Column: total', x: 540, y: 500, w: 180, h: 80 },
    { id: 'c-other', kind: 'archimate:artifact', label: '38 other columns', sublabel: 'not read', x: 750, y: 500, w: 180, h: 80 },
    { id: 'parts', kind: 'archimate:artifact', label: 'Partitions by order_date', sublabel: '1 of 1,100 read', x: 960, y: 500, w: 200, h: 80, hidden: true },
    { id: 'cache', kind: 'archimate:data-object', label: 'Cached results (24 h)', x: 870, y: 290, w: 220, h: 80, hidden: true },
  ],
  edges: [
    { id: 'u-s1', from: 'user', to: 's1', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', text: 'query job', hidden: true },
    { id: 'r-s1', from: 'c-region', to: 's1', kind: 'archimate:flow', fromSide: 'top', toSide: 'bottom', offset: [0, -40], hidden: true },
    { id: 't-s1', from: 'c-total', to: 's1', kind: 'archimate:flow', fromSide: 'top', toSide: 'bottom', offset: [0, 40], hidden: true },
    { id: 's1-s2', from: 's1', to: 's2', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'shuffle', hidden: true },
    { id: 's2-r', from: 's2', to: 'res', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'r-u', from: 'res', to: 'user', kind: 'archimate:flow', fromSide: 'top', toSide: 'top', route: [[980, 12], [140, 12]], hidden: true },
    { id: 'r-c', from: 'res', to: 'cache', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
  ],
  steps: [
    {
      id: 'apart', title: 'Storage and compute are separate',
      caption: 'BigQuery keeps table data in columnar storage, managed by Google, and runs queries on a separate pool of compute. Each scales on its own: big tables don’t need big always-on servers.',
      actions: [{ do: 'highlight', target: ['compute', 'storage'], colour: 'violet' }],
    },
    {
      id: 'job', title: 'A query becomes a job',
      caption: 'The analyst runs SQL for sales by region on one day. BigQuery creates a query job and turns the SQL into a plan of stages that can run in parallel.',
      actions: [{ do: 'show', target: ['s1', 's2'] }, { do: 'draw', edge: 'u-s1', at: 300 }, { do: 'packet', edge: 'u-s1', label: 'SQL', at: 600 }],
    },
    {
      id: 'slots', title: 'Slots do the work',
      caption: 'A slot is a unit of compute. Stage 1 is split across many slots, each reading and filtering part of the data at the same time, which is why scans of billions of rows can finish in seconds.',
      actions: [{ do: 'highlight', target: 's1', colour: 'cyan', pulse: true }, { do: 'badge', target: 's1', text: 'Hundreds of workers', at: 800 }],
    },
    {
      id: 'columns', title: 'Only the columns you name',
      caption: 'Data is stored by column, so BigQuery reads only region, total and order_date, not the other 38. On-demand pricing charges for bytes read, so SELECT * on a wide table costs far more.',
      actions: [{ do: 'draw', edge: 'r-s1' }, { do: 'draw', edge: 't-s1' }, { do: 'packet', edge: 'r-s1', label: 'region', at: 300 }, { do: 'packet', edge: 't-s1', label: 'total', at: 300 }, { do: 'badge', target: 'c-other', text: 'Skipped', tone: 'ok', at: 900 }],
    },
    {
      id: 'partitions', title: 'Partitions skip whole days',
      caption: 'The table is partitioned by order_date, so filtering on one date reads one partition of 1,100. Clustering sorts data within partitions so filters on clustered columns skip more blocks.',
      actions: [{ do: 'show', target: 'parts' }, { do: 'badge', target: 'parts', text: '99.9% pruned', tone: 'ok', at: 500 }],
    },
    {
      id: 'shuffle', title: 'Shuffle and aggregate',
      caption: 'Stage 1’s partial results are redistributed by region, a shuffle, so each slot in stage 2 sums one set of regions. The final result is small: 12 rows.',
      actions: [{ do: 'draw', edge: 's1-s2' }, { do: 'packet', edge: 's1-s2', label: 'by region', at: 300 }, { do: 'show', target: 'res', at: 900 }, { do: 'draw', edge: 's2-r', at: 1000 }, { do: 'packet', edge: 's2-r', at: 1200 }],
    },
    {
      id: 'result', title: 'Results and the cache',
      caption: 'The rows go back to the analyst and the results are cached for about 24 hours. Running the same query on unchanged tables returns the cached result at no charge.',
      actions: [{ do: 'draw', edge: 'r-u' }, { do: 'packet', edge: 'r-u', label: '12 rows', colour: 'lime', at: 300 }, { do: 'show', target: 'cache', at: 600 }, { do: 'draw', edge: 'r-c', at: 800 }, { do: 'packet', edge: 'r-c', at: 1000 }],
    },
    {
      id: 'cost', title: 'On-demand or capacity',
      caption: 'On-demand pricing charges per TiB read. Capacity pricing, with BigQuery editions and reservations, buys slots for a steady cost instead. Either way, check the bytes a query will read before you run it.',
      actions: [{ do: 'highlight', target: ['c-region', 'c-total', 'parts'], colour: 'amber' }],
    },
  ],
  transcript: 'BigQuery query execution as documented by Google Cloud: separate storage and compute, query jobs and query plans with stages and shuffles, slots, columnar storage with on-demand billing by bytes processed, partitioning and clustering to prune data, cached query results (about 24 hours), and capacity pricing with editions and reservations. Drawn in ArchiMate rather than vendor icons; the sales dataset is fictional.',
  related: { tools: ['query-cost-estimator', 'partitioning-planner', 'sql-formatter'], articles: ['cut-athena-bigquery-query-costs', 'data-lake-partitioning-guide'], walkthroughs: ['star-schema-query', 'btree-index-vs-scan', 'lakehouse-table-formats'] },
}
