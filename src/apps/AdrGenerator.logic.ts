/** Architecture Decision Record generator: MADR or Nygard-style markdown. */

export type Status = 'Proposed' | 'Accepted' | 'Rejected' | 'Deprecated' | 'Superseded'
export type OptionItem = { name: string; pros: string; cons: string }
export type Adr = {
  number: number
  title: string
  status: Status
  date: string
  deciders: string
  context: string
  drivers: string // one per line
  options: OptionItem[]
  chosen: number // index into options
  rationale: string
  positive: string // one per line
  negative: string // one per line
  links: string // one per line
  supersedes: string
}

export const EMPTY: Adr = {
  number: 1, title: '', status: 'Proposed', date: '', deciders: '', context: '', drivers: '',
  options: [{ name: '', pros: '', cons: '' }, { name: '', pros: '', cons: '' }], chosen: 0,
  rationale: '', positive: '', negative: '', links: '', supersedes: '',
}

export const SAMPLE: Adr = {
  number: 7,
  title: 'Use PostgreSQL for the order service',
  status: 'Accepted',
  date: '2026-12-04',
  deciders: 'Platform architecture group',
  context: 'The order service is moving off the shared SQL Server cluster, which is being retired in Q3. It needs transactional consistency for orders and payments, and the team wants a managed service on AWS.',
  drivers: 'Strong consistency for order and payment writes\nManaged service with automated backups and point-in-time restore\nNo per-core licensing\nTeam already runs PostgreSQL elsewhere',
  options: [
    { name: 'Amazon RDS for PostgreSQL', pros: 'Mature, managed, no licence cost\nTeam skills already exist', cons: 'Vertical scaling only for writes' },
    { name: 'Amazon Aurora PostgreSQL', pros: 'Faster failover, storage auto-scales', cons: 'Higher cost at our size\nI/O pricing harder to predict' },
    { name: 'Amazon DynamoDB', pros: 'Scales without limit, serverless', cons: 'Data model change for relational order data\nNo team experience' },
  ],
  chosen: 0,
  rationale: 'RDS for PostgreSQL meets every driver at the lowest cost and risk. Aurora’s faster failover doesn’t justify the extra cost for a service with a 1-hour RTO.',
  positive: 'Removes SQL Server licensing for this service\nReuses existing runbooks and monitoring',
  negative: 'Need to migrate stored procedures (about 40)\nWrite throughput limited to one instance; revisit above 5,000 orders a minute',
  links: 'ADR-0003 Move workloads off the shared SQL cluster\nhttps://aws.amazon.com/rds/postgresql/',
  supersedes: '',
}

const lines = (s: string) => s.split('\n').map((l) => l.trim()).filter(Boolean)
const bullets = (s: string, prefix = '- ') => lines(s).map((l) => prefix + l).join('\n')

export const adrId = (n: number) => `ADR-${String(Math.max(0, Math.floor(n) || 0)).padStart(4, '0')}`

export function slugify(s: string): string {
  return s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'decision'
}

export const filename = (a: Adr) => `${String(Math.max(0, Math.floor(a.number) || 0)).padStart(4, '0')}-${slugify(a.title)}.md`

function realOptions(a: Adr) {
  return a.options.map((o, i) => ({ ...o, i })).filter((o) => o.name.trim())
}

export function toMadr(a: Adr): string {
  const opts = realOptions(a)
  const chosen = opts.find((o) => o.i === a.chosen) ?? opts[0]
  const out: string[] = [
    '---',
    `status: ${a.status.toLowerCase()}`,
    ...(a.date ? [`date: ${a.date}`] : []),
    ...(a.deciders.trim() ? [`decision-makers: ${a.deciders.trim()}`] : []),
    '---',
    '',
    `# ${adrId(a.number)}: ${a.title.trim() || 'Untitled decision'}`,
    '',
    '## Context and problem statement',
    '',
    a.context.trim() || '_What is the issue that we’re seeing that motivates this decision?_',
    '',
  ]
  if (lines(a.drivers).length) out.push('## Decision drivers', '', bullets(a.drivers), '')
  if (opts.length) out.push('## Considered options', '', opts.map((o) => `- ${o.name.trim()}`).join('\n'), '')
  out.push('## Decision outcome', '')
  out.push(chosen ? `Chosen option: **${chosen.name.trim()}**${a.rationale.trim() ? `, because ${lowerFirst(a.rationale.trim())}` : '.'}` : '_Not decided yet._', '')
  if (a.supersedes.trim()) out.push(`Supersedes ${a.supersedes.trim()}.`, '')
  if (lines(a.positive).length || lines(a.negative).length) {
    out.push('### Consequences', '')
    out.push(...lines(a.positive).map((l) => `- Good, because ${lowerFirst(l)}`))
    out.push(...lines(a.negative).map((l) => `- Bad, because ${lowerFirst(l)}`))
    out.push('')
  }
  if (opts.length) {
    out.push('## Pros and cons of the options', '')
    for (const o of opts) {
      out.push(`### ${o.name.trim()}`, '')
      out.push(...lines(o.pros).map((l) => `- Good, because ${lowerFirst(l)}`))
      out.push(...lines(o.cons).map((l) => `- Bad, because ${lowerFirst(l)}`))
      if (!lines(o.pros).length && !lines(o.cons).length) out.push('- _No pros or cons recorded_')
      out.push('')
    }
  }
  if (lines(a.links).length) out.push('## More information', '', bullets(a.links), '')
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trimEnd() + '\n'
}

export function toNygard(a: Adr): string {
  const opts = realOptions(a)
  const chosen = opts.find((o) => o.i === a.chosen) ?? opts[0]
  const out: string[] = [
    `# ${a.number}. ${a.title.trim() || 'Untitled decision'}`,
    '',
    ...(a.date ? [`Date: ${a.date}`, ''] : []),
    '## Status',
    '',
    `${a.status}${a.supersedes.trim() ? `. Supersedes ${a.supersedes.trim()}` : ''}`,
    '',
    '## Context',
    '',
    a.context.trim() || '_The forces at play._',
  ]
  if (lines(a.drivers).length) out.push('', bullets(a.drivers))
  if (opts.length > 1) out.push('', `Options considered: ${opts.map((o) => o.name.trim()).join('; ')}.`)
  out.push('', '## Decision', '', chosen ? `We will use ${chosen.name.trim()}.${a.rationale.trim() ? ` ${a.rationale.trim()}` : ''}` : '_Not decided yet._')
  out.push('', '## Consequences', '')
  const cons = [...lines(a.positive), ...lines(a.negative)]
  out.push(cons.length ? bullets(cons.join('\n')) : '_What becomes easier or harder because of this change?_')
  if (lines(a.links).length) out.push('', '## Links', '', bullets(a.links))
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trimEnd() + '\n'
}

function lowerFirst(s: string) {
  // keep acronyms and proper nouns: only lower-case a capitalised ordinary word
  return /^[A-Z][a-z]/.test(s) && !/^(I|AWS|Azure|Amazon|Microsoft|Google|SQL|API)\b/.test(s) ? s[0].toLowerCase() + s.slice(1) : s
}

export function completeness(a: Adr): { score: number; missing: string[] } {
  const checks: [boolean, string][] = [
    [!!a.title.trim(), 'a title'],
    [a.context.trim().length >= 40, 'enough context (why this decision is needed now)'],
    [realOptions(a).length >= 2, 'at least two options'],
    [!!a.rationale.trim(), 'the reason for the choice'],
    [lines(a.negative).length > 0, 'at least one downside: every decision has trade-offs'],
    [!!a.deciders.trim(), 'who decided'],
  ]
  return { score: Math.round((checks.filter(([ok]) => ok).length / checks.length) * 100), missing: checks.filter(([ok]) => !ok).map(([, m]) => m) }
}
