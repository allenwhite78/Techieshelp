/** Risks, assumptions, issues and dependencies with 5×5 scoring. Pure functions. */

export type Kind = 'R' | 'A' | 'I' | 'D'
export type Status = 'open' | 'monitoring' | 'closed'
export type Response = '' | 'avoid' | 'reduce' | 'transfer' | 'accept'

export type Item = {
  kind: Kind
  title: string
  owner: string
  likelihood: number // 1–5 (risks and assumptions)
  impact: number // 1–5
  status: Status
  response: Response
  action: string
  due: string // YYYY-MM-DD
}
export type Log = { project: string; items: Item[] }

export const KIND_LABEL: Record<Kind, string> = { R: 'Risk', A: 'Assumption', I: 'Issue', D: 'Dependency' }
export const KIND_PLURAL: Record<Kind, string> = { R: 'Risks', A: 'Assumptions', I: 'Issues', D: 'Dependencies' }
export const KIND_HELP: Record<Kind, string> = {
  R: 'Something that might happen and would affect the project',
  A: 'Something you are treating as true without proof; if wrong it becomes a risk',
  I: 'Something that has happened and needs dealing with now',
  D: 'Something you need from another team, supplier or project',
}
export const RESPONSE_LABEL: Record<Exclude<Response, ''>, string> = { avoid: 'Avoid', reduce: 'Reduce', transfer: 'Transfer', accept: 'Accept' }
export const LIKELIHOOD = ['Rare', 'Unlikely', 'Possible', 'Likely', 'Almost certain']
export const IMPACT = ['Negligible', 'Minor', 'Moderate', 'Major', 'Severe']

/** Issues have happened, so likelihood is 5. */
export const score = (i: Item) => (i.kind === 'I' ? 5 : clamp(i.likelihood)) * clamp(i.impact)
const clamp = (n: number) => Math.min(5, Math.max(1, Math.round(n) || 1))

export type Rating = 'low' | 'medium' | 'high' | 'critical'
export function rating(s: number): Rating {
  if (s >= 15) return 'critical'
  if (s >= 8) return 'high'
  if (s >= 4) return 'medium'
  return 'low'
}
export const RATING_LABEL: Record<Rating, string> = { low: 'Low', medium: 'Medium', high: 'High', critical: 'Critical' }

/** 5×5 counts of open risks: grid[impact-1][likelihood-1]. */
export function heatmap(items: Item[]): number[][] {
  const g = Array.from({ length: 5 }, () => Array(5).fill(0) as number[])
  for (const i of items) if (i.kind === 'R' && i.status !== 'closed') g[clamp(i.impact) - 1][clamp(i.likelihood) - 1]++
  return g
}

export type Check = { level: 'error' | 'warn'; msg: string; index: number }
export function checks(items: Item[], today: string): Check[] {
  const out: Check[] = []
  items.forEach((i, index) => {
    const name = i.title.trim() || `${KIND_LABEL[i.kind]} ${index + 1}`
    if (i.status === 'closed') return
    if (!i.title.trim()) out.push({ level: 'error', msg: `${KIND_LABEL[i.kind]} ${index + 1} has no title.`, index })
    if (!i.owner.trim()) out.push({ level: 'error', msg: `“${name}” has no owner.`, index })
    const r = rating(score(i))
    if (i.kind === 'R' && (r === 'high' || r === 'critical') && !i.action.trim()) out.push({ level: 'error', msg: `“${name}” is ${RATING_LABEL[r].toLowerCase()} but has no mitigation action.`, index })
    if (i.kind === 'R' && !i.response) out.push({ level: 'warn', msg: `“${name}” has no response chosen (avoid, reduce, transfer or accept).`, index })
    if (i.kind === 'R' && i.response === 'accept' && r === 'critical') out.push({ level: 'warn', msg: `“${name}” is critical and accepted: make sure the sponsor has signed that off.`, index })
    if (i.due && today && i.due < today) out.push({ level: 'warn', msg: `“${name}” is overdue (due ${i.due}).`, index })
    if ((i.kind === 'I' || i.kind === 'D') && !i.due) out.push({ level: 'warn', msg: `“${name}” needs a date.`, index })
  })
  return out
}

/** Open items first, highest score first. */
export function sorted(items: Item[]): { item: Item; index: number }[] {
  return items.map((item, index) => ({ item, index })).sort((a, b) => Number(a.item.status === 'closed') - Number(b.item.status === 'closed') || score(b.item) - score(a.item) || a.index - b.index)
}

export function ids(items: Item[]): string[] {
  const n: Record<Kind, number> = { R: 0, A: 0, I: 0, D: 0 }
  return items.map((i) => `${i.kind}${String(++n[i.kind]).padStart(2, '0')}`)
}

const csvCell = (v: string | number) => {
  const s = String(v)
  return /[",\n\r]/.test(s) || /^[=+\-@]/.test(s) ? `"${(/^[=+\-@]/.test(s) ? "'" : '') + s.replace(/"/g, '""')}"` : s
}

export function toCsv(log: Log): string {
  const id = ids(log.items)
  const rows = [['ID', 'Type', 'Title', 'Owner', 'Likelihood', 'Impact', 'Score', 'Rating', 'Response', 'Action', 'Due', 'Status']]
  sorted(log.items).forEach(({ item: i, index }) => rows.push([id[index], KIND_LABEL[i.kind], i.title, i.owner, i.kind === 'I' ? '' : String(clamp(i.likelihood)), String(clamp(i.impact)), String(score(i)), RATING_LABEL[rating(score(i))], i.response ? RESPONSE_LABEL[i.response] : '', i.action, i.due, i.status]))
  return rows.map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n'
}

const md = (s: string) => s.replace(/\|/g, '\\|').replace(/\n/g, ' ')
export function toMarkdown(log: Log, today = ''): string {
  const id = ids(log.items)
  const open = log.items.filter((i) => i.status !== 'closed')
  const out = [`# RAID log${log.project.trim() ? `: ${md(log.project.trim())}` : ''}`, '']
  if (today) out.push(`Updated ${today}. ${open.length} open: ${(['R', 'A', 'I', 'D'] as Kind[]).map((k) => `${open.filter((i) => i.kind === k).length} ${(open.filter((i) => i.kind === k).length === 1 ? KIND_LABEL[k] : KIND_PLURAL[k]).toLowerCase()}`).join(', ')}.`, '')
  for (const k of ['R', 'I', 'A', 'D'] as Kind[]) {
    const rows = sorted(log.items).filter(({ item }) => item.kind === k)
    if (!rows.length) continue
    out.push(`## ${KIND_PLURAL[k]}`, '', '| ID | Title | Owner | Score | Action | Due | Status |', '| --- | --- | --- | --- | --- | --- | --- |')
    for (const { item: i, index } of rows) out.push(`| ${id[index]} | ${md(i.title)} | ${md(i.owner)} | ${score(i)} ${RATING_LABEL[rating(score(i))]} | ${md(i.action)} | ${i.due} | ${i.status} |`)
    out.push('')
  }
  return out.join('\n')
}

export const blank = (kind: Kind = 'R'): Item => ({ kind, title: '', owner: '', likelihood: 3, impact: 3, status: 'open', response: '', action: '', due: '' })

export const SAMPLE: Log = {
  project: 'Contoso intranet migration to SharePoint Online',
  items: [
    { kind: 'R', title: 'Content owners not available to review sites before cut-over', owner: 'Project manager', likelihood: 4, impact: 3, status: 'open', response: 'reduce', action: 'Book review slots with each department head now; escalate gaps to the sponsor', due: '2027-01-15' },
    { kind: 'R', title: 'Overshared content becomes visible in search and Copilot', owner: 'M365 lead', likelihood: 3, impact: 5, status: 'open', response: 'reduce', action: 'Run oversharing reports and fix permissions before migrating each site', due: '2027-01-31' },
    { kind: 'R', title: 'Migration tool licence renewal delayed', owner: 'Procurement', likelihood: 2, impact: 3, status: 'monitoring', response: 'accept', action: '', due: '' },
    { kind: 'A', title: 'Network can carry 2 TB of migration traffic over weekends', owner: 'Network team', likelihood: 2, impact: 4, status: 'open', response: '', action: 'Confirm with a 200 GB pilot', due: '2026-12-20' },
    { kind: 'I', title: 'Legacy intranet search is down for some users', owner: 'Service desk', likelihood: 5, impact: 2, status: 'open', response: '', action: 'Restart crawl; communicate workaround', due: '2026-12-10' },
    { kind: 'D', title: 'Entra ID group clean-up by the identity team', owner: 'Identity lead', likelihood: 3, impact: 4, status: 'open', response: '', action: 'Agreed in the identity team sprint plan', due: '2027-01-10' },
  ],
}
