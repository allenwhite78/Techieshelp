/** Technical debt register: score, classify and rank items. Pure functions. */

export type Item = { title: string; area: string; impact: number; risk: number; effort: number; owner: string; notes: string }
export type Quadrant = 'quick-win' | 'major' | 'fill-in' | 'reconsider'

export const QUADRANTS: Record<Quadrant, { label: string; advice: string }> = {
  'quick-win': { label: 'Quick win', advice: 'High value, low effort: fix in the next sprint.' },
  major: { label: 'Major project', advice: 'High value, high effort: plan and fund it like a feature.' },
  'fill-in': { label: 'Fill-in', advice: 'Low value, low effort: do it when touching that code anyway.' },
  reconsider: { label: 'Reconsider', advice: 'Low value, high effort: accept and document the risk, or revisit later.' },
}

/** value = impact + risk (2–10); priority = value ÷ effort, like WSJF. */
export function value(i: Item) { return clamp(i.impact) + clamp(i.risk) }
export function priority(i: Item) { return value(i) / clamp(i.effort) }
export function quadrant(i: Item): Quadrant {
  const high = value(i) >= 6
  const easy = clamp(i.effort) <= 2
  return high ? (easy ? 'quick-win' : 'major') : easy ? 'fill-in' : 'reconsider'
}
const clamp = (n: number) => Math.min(5, Math.max(1, Math.round(Number.isFinite(n) ? n : 1)))

export function ranked(items: Item[]) {
  return items
    .map((it, index) => ({ ...it, index, value: value(it), priority: priority(it), quadrant: quadrant(it) }))
    .filter((x) => x.title.trim())
    .sort((a, b) => b.priority - a.priority || b.value - a.value || a.index - b.index)
}

export function counts(items: Item[]) {
  const r = ranked(items)
  return Object.fromEntries((Object.keys(QUADRANTS) as Quadrant[]).map((q) => [q, r.filter((x) => x.quadrant === q).length])) as Record<Quadrant, number>
}

const csvCell = (s: string) => (/[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s)
const md = (s: string) => s.replace(/\|/g, '\\|').replace(/\n/g, ' ')

export function toCsv(items: Item[]) {
  return [['Rank', 'Title', 'Area', 'Impact', 'Risk', 'Effort', 'Priority', 'Category', 'Owner', 'Notes'], ...ranked(items).map((x, k) => [String(k + 1), x.title, x.area, String(x.impact), String(x.risk), String(x.effort), x.priority.toFixed(2), QUADRANTS[x.quadrant].label, x.owner, x.notes])]
    .map((r) => r.map(csvCell).join(',')).join('\n')
}

export function toMarkdown(items: Item[]) {
  const r = ranked(items)
  return ['# Technical debt register', '', 'Priority = (impact + risk) ÷ effort. Scores are 1–5.', '', '| # | Item | Area | Impact | Risk | Effort | Priority | Category | Owner |', '|---|---|---|---|---|---|---|---|---|',
    ...r.map((x, k) => `| ${k + 1} | ${md(x.title)} | ${md(x.area)} | ${x.impact} | ${x.risk} | ${x.effort} | ${x.priority.toFixed(2)} | ${QUADRANTS[x.quadrant].label} | ${md(x.owner)} |`)].join('\n')
}

export const SAMPLE: Item[] = [
  { title: 'Upgrade .NET 6 API to .NET 8 (out of support)', area: 'Orders API', impact: 3, risk: 5, effort: 3, owner: 'Platform team', notes: 'No security patches since Nov 2024' },
  { title: 'Hard-coded connection strings in config files', area: 'Billing service', impact: 2, risk: 5, effort: 1, owner: 'Billing team', notes: 'Move to Key Vault references' },
  { title: 'No automated tests on the pricing engine', area: 'Pricing', impact: 4, risk: 4, effort: 4, owner: 'Pricing team', notes: '' },
  { title: 'Duplicate customer lookup code in three services', area: 'Shared', impact: 2, risk: 2, effort: 2, owner: '', notes: '' },
  { title: 'Manual deployment of the reporting database', area: 'Reporting', impact: 3, risk: 3, effort: 2, owner: 'Data team', notes: 'Script with a migration tool' },
  { title: 'Rewrite legacy VB6 timesheet app', area: 'HR', impact: 1, risk: 2, effort: 5, owner: '', notes: 'Few users; replacement SaaS planned' },
]
