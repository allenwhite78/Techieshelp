import type { Action, Edge, Node, Scene } from '../types'

/**
 * No. 140 (handoff part 2 §3.9): data lineage from a source system to a dashboard: how lineage is captured from the
 * jobs that move data (for example as OpenLineage events), table and column level, impact analysis downstream,
 * root-cause tracing upstream and tags that follow the data. ArchiMate elements; names are fictional.
 */
const CH: [string, string, string, Node['kind']][] = [
  ['crm', 'CRM database', 'orders.amount', 'archimate:system-software'],
  ['raw', 'raw.crm_orders', 'amount', 'archimate:data-object'],
  ['stg', 'stg_orders', 'amount_gbp', 'archimate:data-object'],
  ['mart', 'fct_revenue', 'net_revenue', 'archimate:data-object'],
  ['model', 'BI semantic model', 'Net revenue', 'archimate:data-object'],
  ['dash', 'Dashboard: revenue by region', '', 'archimate:application-component'],
]
const X = (i: number) => 20 + i * 195
const nodes: Node[] = [
  ...CH.map(([id, label, col, kind], i): Node => ({ id, kind, label, sublabel: col || undefined, x: X(i), y: 200, w: 175, h: 90 })),
  { id: 'cat', kind: 'archimate:application-component', label: 'Data catalogue: lineage graph', x: 400, y: 440, w: 400, h: 70, hidden: true },
]
const edges: Edge[] = [
  ...CH.slice(1).map(([id], i): Edge => ({ id: `l${i}`, from: CH[i]![0], to: id, kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight' })),
  ...[1, 2, 3].map((i): Edge => ({ id: `ev${i}`, from: CH[i]![0], to: 'cat', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', offset: [0, (i - 2) * 120], hidden: true })),
]
const chain = (ids: string[], colour: 'amber' | 'rose' | 'violet' | 'cyan', step = 300): Action[] => ids.map((id, i) => ({ do: 'highlight', target: id, colour, pulse: true, at: i * step }))

export const dataLineage: Scene = {
  slug: 'data-lineage',
  title: 'Data lineage from source to dashboard',
  summary: 'Follow one dashboard number back to its source: how lineage is captured from the jobs that move data, table and column level lineage, impact analysis before a change, root-cause tracing after a wrong number, and tags that travel with the data.',
  category: 'data-integration',
  notation: 'archimate',
  canvas: { w: 1200, h: 560 },
  nodes,
  edges,
  steps: [
    {
      id: 'question', title: 'Where does this number come from?',
      caption: 'A director asks why net revenue on the regional dashboard differs from finance’s figure. Answering means knowing every hop the data took, from the CRM through ingestion, transformations and the BI model.',
      actions: [{ do: 'highlight', target: 'dash', colour: 'amber', pulse: true }],
    },
    {
      id: 'path', title: 'The path, table by table',
      caption: 'Lineage is that path drawn as a graph: CRM orders are ingested to a raw table, cleaned in staging, aggregated into a revenue fact table, modelled for BI and shown on the dashboard.',
      actions: CH.slice(1).map((_, i): Action => ({ do: 'packet', edge: `l${i}`, at: i * 600 })),
    },
    {
      id: 'capture', title: 'Captured, not drawn by hand',
      caption: 'Hand-drawn lineage goes stale. Instead, the jobs report what they read and wrote each time they run, for example as OpenLineage events, or the catalogue reads query logs. The graph updates itself.',
      actions: [{ do: 'show', target: 'cat' }, ...[1, 2, 3].map((i): Action => ({ do: 'draw', edge: `ev${i}`, at: 300 + i * 150 })), ...[1, 2, 3].map((i): Action => ({ do: 'packet', edge: `ev${i}`, label: 'run event', colour: 'violet', at: 900 + i * 300 }))],
    },
    {
      id: 'columns', title: 'Column-level lineage',
      caption: 'Table lineage says which tables feed which. Column lineage goes further: Net revenue on the dashboard comes from net_revenue, which comes from amount_gbp, which comes from amount in the CRM’s orders table.',
      actions: chain(['dash', 'model', 'mart', 'stg', 'raw', 'crm'], 'cyan'),
    },
    {
      id: 'impact', title: 'Impact analysis: before a change',
      caption: 'The CRM team plans to change amount to include tax. Lineage shows everything downstream that will be affected, the staging model, the fact table, the BI model and the dashboard, so their owners can be told first.',
      actions: [{ do: 'badge', target: 'crm', text: 'Change planned', tone: 'warn' }, ...chain(['raw', 'stg', 'mart', 'model', 'dash'], 'amber')],
    },
    {
      id: 'root', title: 'Root cause: after a wrong number',
      caption: 'Back to the director’s question. Tracing upstream from the dashboard, each hop can be checked in turn. The difference appears in stg_orders, whose currency conversion uses an old exchange rate.',
      actions: [...chain(['dash', 'model', 'mart'], 'cyan', 400), { do: 'highlight', target: 'stg', colour: 'rose', pulse: true, at: 1300 }, { do: 'badge', target: 'stg', text: 'Old FX rate', tone: 'fail', at: 1500 }],
    },
    {
      id: 'tags', title: 'Tags travel with the data',
      caption: 'Lineage also carries classifications. If the CRM’s customer email column is tagged as personal data, every column derived from it can inherit the tag, so access rules and retention follow the data downstream.',
      actions: [{ do: 'badge', target: 'crm', text: 'PII', tone: 'warn', sticky: true }, ...['raw', 'stg'].map((id, i): Action => ({ do: 'badge', target: id, text: 'PII (inherited)', tone: 'warn', sticky: true, at: 500 + i * 400 }))],
    },
  ],
  transcript: 'Table and column-level lineage, automated capture (for example with the OpenLineage open standard), impact analysis, root-cause tracing and tag propagation, explained in our own words. The systems, numbers and the exchange-rate fault are fictional.',
  related: { tools: ['data-pattern-advisor'], walkthroughs: ['dbt-model-dag', 'data-quality-checks', 'master-data-golden-record'] },
}
