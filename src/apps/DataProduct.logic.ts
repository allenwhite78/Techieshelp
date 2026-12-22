/**
 * Data product canvas: one page that says what a data product is, who it's for,
 * what it promises and who runs it. Outputs a printable canvas, Markdown and an
 * Open Data Product Standard (ODPS) descriptor.
 */
import type { Source } from './kit/sources'

export const LAST_CHECKED = 'December 2026'
export const SOURCES: Source[] = [
  { label: 'Bitol: Open Data Product Standard v1.1.0', url: 'https://bitol.io/odps/' },
  { label: 'Bitol: ODPS definition', url: 'https://bitol-io.github.io/open-data-product-standard/latest/' },
]
export const ODPS_VERSION = 'v1.1.0'
/** Standards the tool implements, for the About panel. */
export const STANDARDS = [`ODPS ${ODPS_VERSION}`]

export const STATUSES = ['proposed', 'draft', 'active', 'deprecated', 'retired'] as const
export type Status = (typeof STATUSES)[number]
export const KINDS = { source: 'Source-aligned', aggregate: 'Aggregate', consumer: 'Consumer-aligned' } as const
export type Kind = keyof typeof KINDS
export const PORT_TYPES = ['table', 'view', 'file', 'api', 'stream', 'dashboard', 'model'] as const
export type PortType = (typeof PORT_TYPES)[number]
export const CLASSES = ['public', 'internal', 'confidential', 'restricted'] as const
export type Cls = (typeof CLASSES)[number]

export type Spec = {
  name: string; domain: string; version: string; status: Status; kind: Kind
  owner: string; steward: string; team: string; support: string
  purpose: string; consumers: string; useCases: string
  inputs: string; outputs: string; entities: string
  freshnessHours: number; availability: string; quality: string
  classification: Cls; pii: boolean; retention: string; access: string
  metrics: string; costMonthly: number; review: string; limitations: string
}

export const EMPTY: Spec = {
  name: '', domain: '', version: '0.1.0', status: 'proposed', kind: 'aggregate',
  owner: '', steward: '', team: '', support: '',
  purpose: '', consumers: '', useCases: '',
  inputs: '', outputs: '', entities: '',
  freshnessHours: 24, availability: '99.5', quality: '',
  classification: 'internal', pii: false, retention: '', access: '',
  metrics: '', costMonthly: 0, review: '', limitations: '',
}

export const SAMPLE: Spec = {
  name: 'Customer 360', domain: 'Sales', version: '1.2.0', status: 'active', kind: 'aggregate',
  owner: 'Priya Shah (Head of Customer Data)', steward: 'Tom Ellis', team: 'Customer Data Team', support: '#cust-data-help, customer-data@contoso.example',
  purpose: 'One trusted view of each customer across web, store and contact centre, so teams stop reconciling three CRMs by hand.',
  consumers: 'Marketing: segmentation and campaign targeting\nFinance: revenue by customer and churn reporting\nContact centre: customer history on screen',
  useCases: 'Weekly churn-risk list\nCampaign audience build\nLifetime value dashboard',
  inputs: 'crm_accounts: Dynamics 365 (contract crm-accounts v2)\nweb_orders: e-commerce platform (contract web-orders v1)\nstore_sales: EPOS nightly files',
  outputs: 'customer_profile: table: curated.customer_profile (contract cust-profile v1)\ncustomer_events: stream: Event Hubs cust-events\ncustomer_api: api: https://api.contoso.example/customers\nclv_dashboard: dashboard: Power BI Customer Value',
  entities: 'Customer (golden record, one row per person)\nHousehold\nOrder (summarised)\nConsent',
  freshnessHours: 6, availability: '99.5', quality: 'customer_id unique and not null\nemail valid or blank\nmatch rate above 92%\nno record older than 24h unrefreshed',
  classification: 'confidential', pii: true, retention: 'Active customers plus 6 years after last order, then anonymised', access: 'Request in the data catalogue; Marketing and Finance roles approved by the owner',
  metrics: 'Teams using it: 6 by Q2\nHours saved on reconciliation: 40 a month\nMatch rate above 92%', costMonthly: 1850, review: '2027-06-30',
  limitations: 'B2B accounts are not merged with consumers. Store sales arrive next day.',
}

export type Port = { name: string; type: PortType | ''; detail: string; contract: string }

/** "name: type: detail (contract x)" or "name: detail". */
export function ports(text: string, typed: boolean): Port[] {
  return text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map((l) => {
    const contract = l.match(/\(contract\s+([^)]+)\)\s*$/i)?.[1].trim() ?? ''
    const body = l.replace(/\s*\(contract[^)]*\)\s*$/i, '')
    const parts = body.split(/:\s+/)
    const name = parts[0].trim()
    let type: Port['type'] = ''
    let rest = parts.slice(1)
    if (typed && rest.length && (PORT_TYPES as readonly string[]).includes(rest[0].trim().toLowerCase())) { type = rest[0].trim().toLowerCase() as PortType; rest = rest.slice(1) }
    return { name, type, detail: rest.join(': ').trim(), contract }
  })
}

export const lines = (s: string) => s.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'data_product'

/** Blocks on the canvas, in reading order. */
export type Block = { id: string; title: string; prompt: string; items: string[] }
export function blocks(s: Spec): Block[] {
  const outs = ports(s.outputs, true)
  const ins = ports(s.inputs, false)
  return [
    { id: 'purpose', title: 'Purpose', prompt: 'What problem does it solve?', items: s.purpose ? [s.purpose] : [] },
    { id: 'consumers', title: 'Consumers', prompt: 'Who uses it, for what?', items: lines(s.consumers) },
    { id: 'usecases', title: 'Use cases', prompt: 'Decisions or processes it feeds', items: lines(s.useCases) },
    { id: 'inputs', title: 'Input ports', prompt: 'Sources and their contracts', items: ins.map((p) => `${p.name}${p.detail ? `: ${p.detail}` : ''}${p.contract ? ` (contract ${p.contract})` : ''}`) },
    { id: 'outputs', title: 'Output ports', prompt: 'How consumers get the data', items: outs.map((p) => `${p.name}${p.type ? ` [${p.type}]` : ''}${p.detail ? `: ${p.detail}` : ''}${p.contract ? ` (contract ${p.contract})` : ''}`) },
    { id: 'model', title: 'Data model', prompt: 'Key entities and grain', items: lines(s.entities) },
    { id: 'slo', title: 'Service levels', prompt: 'Freshness, availability, quality', items: [`Fresh within ${s.freshnessHours} hours`, ...(s.availability ? [`${s.availability}% available`] : []), ...lines(s.quality)] },
    { id: 'governance', title: 'Governance', prompt: 'Classification, retention, access', items: [`Classification: ${s.classification}${s.pii ? ', contains personal data' : ''}`, ...(s.retention ? [`Retention: ${s.retention}`] : []), ...(s.access ? [`Access: ${s.access}`] : [])] },
    { id: 'team', title: 'Ownership', prompt: 'Who runs it and where to ask', items: [...(s.owner ? [`Owner: ${s.owner}`] : []), ...(s.steward ? [`Steward: ${s.steward}`] : []), ...(s.team ? [`Team: ${s.team}`] : []), ...(s.support ? [`Support: ${s.support}`] : [])] },
    { id: 'metrics', title: 'Success measures', prompt: 'How we know it’s worth it', items: lines(s.metrics) },
    { id: 'cost', title: 'Cost and lifecycle', prompt: 'Run cost, review date, status', items: [...(s.costMonthly ? [`About £${s.costMonthly.toLocaleString('en-GB')} a month to run`] : []), `Status: ${s.status}, version ${s.version}`, ...(s.review ? [`Next review: ${s.review}`] : [])] },
    { id: 'limits', title: 'Limitations', prompt: 'What it doesn’t do', items: s.limitations ? [s.limitations] : [] },
  ]
}

export function completeness(s: Spec): { filled: number; total: number; pct: number; missing: string[] } {
  const need: [string, boolean][] = [
    ['Name', !!s.name.trim()], ['Domain', !!s.domain.trim()], ['Purpose', !!s.purpose.trim()], ['Consumers', lines(s.consumers).length > 0],
    ['Use cases', lines(s.useCases).length > 0], ['Input ports', lines(s.inputs).length > 0], ['Output ports', lines(s.outputs).length > 0],
    ['Data model', lines(s.entities).length > 0], ['Quality rules', lines(s.quality).length > 0], ['Owner', !!s.owner.trim()], ['Support', !!s.support.trim()],
    ['Retention', !!s.retention.trim()], ['Access', !!s.access.trim()], ['Success measures', lines(s.metrics).length > 0], ['Review date', !!s.review.trim()],
  ]
  const filled = need.filter(([, ok]) => ok).length
  return { filled, total: need.length, pct: Math.round((filled / need.length) * 100), missing: need.filter(([, ok]) => !ok).map(([n]) => n) }
}

export type Advice = { level: 'ok' | 'warn' | 'info'; text: string }

export function checks(s: Spec, today = new Date()): Advice[] {
  const out: Advice[] = []
  const outs = ports(s.outputs, true)
  const cons = lines(s.consumers)
  if (!s.owner.trim()) out.push({ level: 'warn', text: 'No owner. A data product needs one accountable person who decides what changes and answers for its quality.' })
  if (!cons.length) out.push({ level: 'warn', text: 'No named consumers. Without someone who uses it, this is a dataset, not a product. Name at least one team and what they do with it.' })
  if (!outs.length) out.push({ level: 'warn', text: 'No output ports. Say how consumers get the data: a table, API, file, stream or dashboard.' })
  const noContract = outs.filter((p) => !p.contract && p.type !== 'dashboard')
  if (outs.length && noContract.length) out.push({ level: 'warn', text: `Output ports without a data contract: ${noContract.map((p) => p.name).join(', ')}. Consumers need a written promise about schema and quality before they build on it.` })
  const untyped = outs.filter((p) => !p.type)
  if (untyped.length) out.push({ level: 'info', text: `Port type not given for ${untyped.map((p) => p.name).join(', ')}. Write name: table: location (types: ${PORT_TYPES.join(', ')}).` })
  if (!lines(s.quality).length) out.push({ level: 'warn', text: 'No quality rules. Name the few checks consumers rely on (keys, completeness, freshness) and test them on every load.' })
  if (s.pii && !s.retention.trim()) out.push({ level: 'warn', text: 'Holds personal data but has no retention period. UK GDPR’s storage limitation principle needs one you can justify.' })
  if (s.pii && s.classification === 'public') out.push({ level: 'warn', text: 'Marked public but contains personal data. Reclassify, or remove the personal data from the published ports.' })
  if ((s.classification === 'confidential' || s.classification === 'restricted') && !s.access.trim()) out.push({ level: 'warn', text: `${s.classification[0].toUpperCase()}${s.classification.slice(1)} data with no access process. Say how people request access and who approves.` })
  if (s.status === 'active' && !s.support.trim()) out.push({ level: 'warn', text: 'Active with no support channel. Consumers need somewhere to report problems.' })
  if (!lines(s.metrics).length) out.push({ level: 'info', text: 'No success measures. Pick one or two (teams using it, time saved, decisions supported) so you can decide later whether to keep funding it.' })
  if (s.kind === 'consumer' && cons.length > 3) out.push({ level: 'info', text: 'Consumer-aligned products usually serve one use case. With several consumer groups, consider an aggregate product that they each build on.' })
  if (s.kind === 'source' && lines(s.inputs).length > 2) out.push({ level: 'info', text: 'Source-aligned products usually mirror one system. With several inputs, this is probably an aggregate product.' })
  if (outs.length > 6) out.push({ level: 'info', text: `${outs.length} output ports. Each is a promise to maintain; check they’re all used.` })
  if (s.freshnessHours > 0 && s.freshnessHours < 1 && !outs.some((p) => p.type === 'stream' || p.type === 'api')) out.push({ level: 'info', text: 'Sub-hour freshness usually needs a stream or API port, not only tables.' })
  if (s.review) {
    const d = Date.parse(s.review)
    if (!Number.isNaN(d) && d < today.getTime()) out.push({ level: 'warn', text: `Review date ${s.review} has passed. Check it still has consumers and still earns its cost.` })
  } else out.push({ level: 'info', text: 'No review date. Products without one tend to outlive their usefulness; set one 6 to 12 months out.' })
  if (s.status === 'deprecated' && !s.limitations.toLowerCase().includes('replace')) out.push({ level: 'info', text: 'Deprecated: say in Limitations what replaces it and when it will be retired.' })
  if (!out.some((a) => a.level === 'warn')) out.unshift({ level: 'ok', text: 'Owner, consumers, contracted outputs, quality and governance are all covered.' })
  return out
}

// ---------- Outputs ----------

export function markdown(s: Spec): string {
  const L = [`# ${s.name || 'Data product'}`, '', `**Domain:** ${s.domain || 'not set'} · **Type:** ${KINDS[s.kind]} · **Status:** ${s.status} · **Version:** ${s.version}`, '']
  for (const b of blocks(s)) {
    L.push(`## ${b.title}`, '')
    if (!b.items.length) L.push(`_${b.prompt}_`)
    else if (b.items.length === 1 && (b.id === 'purpose' || b.id === 'limits')) L.push(b.items[0])
    else for (const i of b.items) L.push(`- ${i}`)
    L.push('')
  }
  return L.join('\n')
}

const yq = (v: string) => (v === '' || /^[-?:,[\]{}#&*!|>'"%@`\s]|\s$|: | #/.test(v) || /^(true|false|null|yes|no|~|[\d.+-]+)$/i.test(v) ? JSON.stringify(v) : v)

export function odps(s: Spec, id = '00000000-0000-4000-8000-000000000000'): string {
  const L = [
    `apiVersion: ${ODPS_VERSION}`,
    'kind: DataProduct',
    `id: ${id}`,
    `name: ${yq(s.name || 'Data product')}`,
    `version: ${yq(`v${s.version.replace(/^v/, '')}`)}`,
    `status: ${s.status}`,
    ...(s.domain ? [`domain: ${yq(s.domain)}`] : []),
    'description:',
    `  purpose: ${yq(s.purpose)}`,
    `  limitations: ${yq(s.limitations)}`,
    `  usage: ${yq(lines(s.useCases).join('; '))}`,
    `tags: [${[s.kind, s.classification, ...(s.pii ? ['pii'] : [])].join(', ')}]`,
  ]
  const ins = ports(s.inputs, false)
  if (ins.length) {
    L.push('inputPorts:')
    for (const p of ins) L.push(`  - name: ${yq(slug(p.name))}`, '    version: 1.0.0', `    contractId: ${yq(p.contract || 'TODO')}`)
  }
  const outs = ports(s.outputs, true)
  if (outs.length) {
    L.push('outputPorts:')
    for (const p of outs) {
      L.push(`  - name: ${yq(slug(p.name))}`)
      if (p.detail) L.push(`    description: ${yq(p.detail)}`)
      if (p.type) L.push(`    type: ${p.type === 'table' || p.type === 'view' ? 'tables' : p.type}`)
      L.push('    version: 1.0.0')
      L.push(`    contractId: ${yq(p.contract || 'TODO')}`)
    }
  }
  const sup = s.support.split(/[,;]/).map((x) => x.trim()).filter(Boolean)
  if (sup.length) {
    L.push('support:')
    for (const c of sup) {
      const email = /@/.test(c) && !c.startsWith('#')
      L.push(`  - channel: ${yq(email ? 'email' : c.replace(/^#/, ''))}`, `    url: ${yq(email ? `mailto:${c}` : c)}`, `    tool: ${email ? 'email' : c.startsWith('#') ? 'slack' : 'other'}`)
    }
  }
  if (s.owner || s.steward) {
    L.push('team:', `  name: ${yq(s.team || `${s.name} team`)}`, '  members:')
    if (s.owner) L.push(`    - username: ${yq(slug(s.owner.replace(/\(.*\)/, '')))}`, `      name: ${yq(s.owner.replace(/\s*\(.*\)/, ''))}`, '      role: owner')
    if (s.steward) L.push(`    - username: ${yq(slug(s.steward))}`, `      name: ${yq(s.steward)}`, '      role: data steward')
  }
  L.push('customProperties:',
    `  - property: freshnessHours\n    value: ${s.freshnessHours}`,
    ...(s.availability ? [`  - property: availabilityPercent\n    value: ${yq(s.availability)}`] : []),
    ...(s.retention ? [`  - property: retention\n    value: ${yq(s.retention)}`] : []),
    ...(s.access ? [`  - property: accessProcess\n    value: ${yq(s.access)}`] : []),
    ...(s.review ? [`  - property: reviewDate\n    value: ${yq(s.review)}`] : []),
    ...(s.costMonthly ? [`  - property: monthlyCostGbp\n    value: ${s.costMonthly}`] : []),
  )
  return L.join('\n') + '\n'
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** A standalone A3 landscape page to print or save as PDF. */
export function canvasHtml(s: Spec): string {
  const bs = blocks(s)
  const cell = (b: Block) => `<section class="b-${b.id}"><h2>${esc(b.title)}</h2>${b.items.length ? `<ul>${b.items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>` : `<p class="empty">${esc(b.prompt)}</p>`}</section>`
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>${esc(s.name || 'Data product')} – data product canvas</title>
<style>
@page { size: A3 landscape; margin: 10mm; }
* { box-sizing: border-box; }
body { font: 12px/1.4 system-ui, -apple-system, "Segoe UI", sans-serif; color: #1a1a1a; margin: 16px; }
header { display: flex; justify-content: space-between; align-items: baseline; border-bottom: 2px solid #1a1a1a; margin-bottom: 8px; }
header h1 { font-size: 22px; margin: 0 0 4px; }
header p { margin: 0; color: #444; }
.grid { display: grid; grid-template-columns: repeat(4, 1fr); grid-auto-rows: minmax(120px, auto); gap: 6px; }
section { border: 1px solid #999; border-radius: 4px; padding: 6px 8px; break-inside: avoid; }
section h2 { font-size: 12px; text-transform: uppercase; letter-spacing: .04em; margin: 0 0 4px; color: #333; }
ul { margin: 0; padding-left: 16px; } li { margin: 2px 0; }
.empty { color: #999; font-style: italic; margin: 0; }
.b-purpose { grid-column: span 2; } .b-limits { grid-column: span 2; }
footer { margin-top: 6px; color: #666; font-size: 10px; }
</style></head><body>
<header><div><h1>${esc(s.name || 'Data product')}</h1><p>${esc(s.domain || 'Domain not set')} · ${KINDS[s.kind]} · ${s.status} · v${esc(s.version.replace(/^v/, ''))}</p></div><p>Data product canvas</p></header>
<div class="grid">${bs.map(cell).join('\n')}</div>
<footer>Made with the data product canvas at techieshelp.com</footer>
</body></html>
`
}
