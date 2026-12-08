import type { Edge, Node, Scene } from '../types'

/**
 * No. 142 (handoff part 2 §3.9): data quality checks placed along a pipeline: a contract at the source, schema and
 * freshness checks on arrival, row-level rules with quarantine, reconciliation, anomaly detection on volume, and
 * alerts to an owner. ArchiMate Data Objects, Application Components and Constraints. Fictional pipeline and numbers.
 */
const S = { y: 220, w: 200, h: 80 }
const C = { y: 400, w: 200, h: 70 }
const X = [20, 260, 500, 740, 980]
const stages: Node[] = [
  { id: 'src', kind: 'archimate:system-software', label: 'Orders system', x: X[0]!, ...S },
  { id: 'land', kind: 'archimate:data-object', label: 'Landing: raw orders', x: X[1]!, ...S },
  { id: 'stg', kind: 'archimate:data-object', label: 'Staging: clean orders', x: X[2]!, ...S },
  { id: 'mart', kind: 'archimate:data-object', label: 'Mart: daily sales', x: X[3]!, ...S },
  { id: 'bi', kind: 'archimate:application-component', label: 'Sales dashboard', x: X[4]!, ...S },
]
const checks: Node[] = [
  { id: 'k0', kind: 'archimate:constraint', label: 'Data contract', x: X[0]!, ...C, hidden: true },
  { id: 'k1', kind: 'archimate:constraint', label: 'Schema and freshness', x: X[1]!, ...C, hidden: true },
  { id: 'k2', kind: 'archimate:constraint', label: 'Row rules: nulls, ranges, duplicates', x: X[2]!, ...C, hidden: true },
  { id: 'k3', kind: 'archimate:constraint', label: 'Reconcile totals', x: X[3]!, ...C, hidden: true },
  { id: 'k4', kind: 'archimate:constraint', label: 'Volume anomaly check', x: X[4]!, ...C, hidden: true },
]
const flow = (from: string, to: string): Edge => ({ id: `${from}>${to}`, from, to, kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight' })
const guard = (k: string, n: string): Edge => ({ id: `${k}-${n}`, from: k, to: n, kind: 'archimate:association', fromSide: 'top', toSide: 'bottom', route: 'straight', hidden: true })

export const dataQualityChecks: Scene = {
  slug: 'data-quality-checks',
  title: 'Data quality checks in a pipeline',
  summary: 'Where to check data quality along a pipeline and what each check catches: a data contract at the source, schema and freshness on arrival, row rules with quarantine, reconciliation, volume anomalies and alerts to an owner.',
  category: 'data-integration',
  notation: 'archimate',
  canvas: { w: 1200, h: 520 },
  nodes: [
    ...stages, ...checks,
    { id: 'quar', kind: 'archimate:data-object', label: 'Quarantine: 37 bad rows', x: 500, y: 40, w: 200, h: 70, hidden: true },
    { id: 'alert', kind: 'archimate:business-role', label: 'Pipeline owner (alerted)', x: 980, y: 40, w: 200, h: 70, hidden: true },
  ],
  edges: [
    flow('src', 'land'), flow('land', 'stg'), flow('stg', 'mart'), flow('mart', 'bi'),
    guard('k0', 'src'), guard('k1', 'land'), guard('k2', 'stg'), guard('k3', 'mart'), guard('k4', 'bi'),
    { id: 'q', from: 'stg', to: 'quar', kind: 'archimate:flow', fromSide: 'top', toSide: 'bottom', route: 'straight', hidden: true },
    { id: 'a', from: 'bi', to: 'alert', kind: 'archimate:flow', fromSide: 'top', toSide: 'bottom', route: 'straight', hidden: true },
  ],
  steps: [
    {
      id: 'pipeline', title: 'Bad data travels',
      caption: 'Orders flow from the orders system through landing and staging into a daily sales mart and a dashboard. A problem at any stage that isn’t caught ends up as a wrong number in front of an executive.',
      actions: [{ do: 'packet', edge: 'src>land', label: 'orders' }, { do: 'packet', edge: 'land>stg', at: 700 }, { do: 'packet', edge: 'stg>mart', at: 1400 }, { do: 'packet', edge: 'mart>bi', at: 2100 }],
    },
    {
      id: 'contract', title: 'Agree a contract at the source',
      caption: 'The cheapest place to stop bad data is where it is made. A data contract between the source team and the data team states the schema, meanings, allowed values and how fresh the data will be.',
      actions: [{ do: 'show', target: 'k0' }, { do: 'draw', edge: 'k0-src', at: 300 }],
    },
    {
      id: 'arrival', title: 'Schema and freshness on arrival',
      caption: 'When a batch lands, check it before anything uses it: are the expected columns and types there, and is the data as recent as promised? A renamed column or a feed that stopped yesterday is caught here.',
      actions: [{ do: 'show', target: 'k1' }, { do: 'draw', edge: 'k1-land', at: 300 }, { do: 'badge', target: 'land', text: 'Schema OK · 6 min old', tone: 'ok', at: 700 }],
    },
    {
      id: 'rows', title: 'Row rules, with quarantine',
      caption: 'In staging, rules check each row: no missing order IDs, no duplicates, amounts in a sensible range, customers that exist. Failing rows go to a quarantine table to be fixed, instead of stopping the whole load.',
      actions: [
        { do: 'show', target: 'k2' }, { do: 'draw', edge: 'k2-stg', at: 300 },
        { do: 'show', target: 'quar', at: 700 }, { do: 'draw', edge: 'q', at: 900 }, { do: 'packet', edge: 'q', label: '37 rows', colour: 'rose', at: 1200 },
      ],
    },
    {
      id: 'reconcile', title: 'Reconcile the totals',
      caption: 'After transformation, compare totals with the source: row counts and the sum of order values, allowing for quarantined rows. If staging has fewer orders than the source sent, something was lost on the way.',
      actions: [{ do: 'show', target: 'k3' }, { do: 'draw', edge: 'k3-mart', at: 300 }, { do: 'badge', target: 'mart', text: '12,410 = 12,447 − 37', tone: 'ok', at: 700 }],
    },
    {
      id: 'anomaly', title: 'Watch for odd volumes',
      caption: 'Some problems pass every rule: the data is valid, just half of it is missing. Anomaly checks compare today’s volume with history. Sales down 60% on a normal Tuesday triggers an alert before the dashboard refreshes.',
      actions: [
        { do: 'show', target: 'k4' }, { do: 'draw', edge: 'k4-bi', at: 300 }, { do: 'highlight', target: 'k4', colour: 'rose', pulse: true, at: 700 },
        { do: 'show', target: 'alert', at: 1000 }, { do: 'draw', edge: 'a', at: 1200 }, { do: 'packet', edge: 'a', label: 'alert', colour: 'rose', at: 1500 },
      ],
    },
    {
      id: 'dimensions', title: 'What the checks cover',
      caption: 'Together the checks cover the usual quality dimensions: completeness, validity, uniqueness, consistency, timeliness and, where you can compare against a trusted source, accuracy. Each check has an owner who gets the alert.',
      actions: [{ do: 'highlight', target: ['k0', 'k1', 'k2', 'k3', 'k4'], colour: 'lime' }],
    },
  ],
  transcript: 'Data contracts, schema and freshness checks, row-level validation with quarantine, reconciliation, volume anomaly detection and the common data quality dimensions, explained in our own words. The pipeline and numbers are fictional.',
  related: { tools: ['data-quality-rules', 'data-contract-generator'], walkthroughs: ['dbt-model-dag', 'data-lineage', 'medallion-lakehouse'] },
}
