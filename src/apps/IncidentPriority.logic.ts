/**
 * Incident priority = impact × urgency (ITIL). Configurable levels, matrix and targets, a guided
 * classifier that explains its answer, and due times in 24×7 or business hours (UK bank holidays).
 */
export type Priority = 1 | 2 | 3 | 4 | 5
export type Target = { response: number; resolution: number; update: number; hours: '24x7' | 'business'; major: boolean } // minutes
export type Config = { size: 3 | 4; impact: string[]; urgency: string[]; matrix: Priority[][]; targets: Record<Priority, Target>; dayStart: string; dayEnd: string }

export const IMPACT_HELP: Record<3 | 4, string[]> = {
  3: ['Many users, a whole site or a business-critical service', 'A department, a group of users or a non-critical service', 'One user or a small part of a service'],
  4: ['Organisation-wide or a business-critical service down', 'A site, department or many users', 'A team or a small group of users', 'One user'],
}
export const URGENCY_HELP: Record<3 | 4, string[]> = {
  3: ['Damage is immediate or growing fast; no workaround', 'Work is slowed; a workaround exists or deadline is today', 'Can wait; little effect on work'],
  4: ['Immediate: loss of money, safety or regulatory breach', 'High: work stopped, no workaround', 'Medium: slowed, workaround available', 'Low: cosmetic or a request'],
}

/** ServiceNow-style 3 × 3 and a common 4 × 4 matrix. Rows = impact (1 = highest), columns = urgency. */
export const PRESETS: Record<3 | 4, Pick<Config, 'size' | 'impact' | 'urgency' | 'matrix'>> = {
  3: { size: 3, impact: ['High', 'Medium', 'Low'], urgency: ['High', 'Medium', 'Low'], matrix: [[1, 2, 3], [2, 3, 4], [3, 4, 5]] },
  4: { size: 4, impact: ['Extensive', 'Significant', 'Moderate', 'Minor'], urgency: ['Critical', 'High', 'Medium', 'Low'], matrix: [[1, 1, 2, 3], [1, 2, 3, 4], [2, 3, 4, 5], [3, 4, 5, 5]] },
}
export const DEFAULT_TARGETS: Record<Priority, Target> = {
  1: { response: 15, resolution: 4 * 60, update: 30, hours: '24x7', major: true },
  2: { response: 30, resolution: 8 * 60, update: 60, hours: '24x7', major: false },
  3: { response: 2 * 60, resolution: 3 * 8.5 * 60, update: 8 * 60, hours: 'business', major: false },
  4: { response: 8 * 60, resolution: 5 * 8.5 * 60, update: 0, hours: 'business', major: false },
  5: { response: 2 * 8.5 * 60, resolution: 10 * 8.5 * 60, update: 0, hours: 'business', major: false },
}
export const DEFAULT_CONFIG: Config = { ...PRESETS[4], targets: DEFAULT_TARGETS, dayStart: '09:00', dayEnd: '17:30' }
export const P_LABEL: Record<Priority, string> = { 1: 'Critical', 2: 'High', 3: 'Moderate', 4: 'Low', 5: 'Planning' }

// ---------- Guided classification ----------

export type Answers = { users: 'org' | 'site' | 'team' | 'one'; critical: boolean; regulated: boolean; vip: boolean; workaround: boolean; growing: boolean; deadline: boolean; request: boolean }
export const DEFAULT_ANSWERS: Answers = { users: 'team', critical: false, regulated: false, vip: false, workaround: true, growing: false, deadline: false, request: false }

export type Classification = { impact: number; urgency: number; priority: Priority; reasons: string[] }

/** Map answers to impact and urgency levels (0 = highest) for the configured matrix size. */
export function classify(a: Answers, c: Config): Classification {
  const reasons: string[] = []
  const n = c.size
  let impact4 = { org: 0, site: 1, team: 2, one: 3 }[a.users]
  reasons.push({ org: 'It affects the whole organisation', site: 'It affects a site, department or many users', team: 'It affects a team or small group', one: 'It affects one person' }[a.users])
  if (a.critical && impact4 > 0) { impact4 = Math.max(0, impact4 - 2); reasons.push('A business-critical service is affected, so impact goes up') }
  if (a.regulated && impact4 > 0) { impact4 = Math.max(0, impact4 - 1); reasons.push('There’s a safety, security, legal or regulatory angle, so impact goes up') }
  if (a.vip && impact4 > 1) { impact4 -= 1; reasons.push('A VIP or customer-facing role is affected (your policy may differ)') }
  let urgency4 = a.request ? 3 : a.workaround ? 2 : 1
  reasons.push(a.request ? 'It’s a request rather than a break, so urgency is low' : a.workaround ? 'A workaround exists, so urgency is medium' : 'No workaround: work has stopped')
  if (a.growing) { urgency4 = 0; reasons.push('The damage is growing (data loss, spreading outage, money lost by the minute), so urgency is critical') }
  else if (a.deadline && urgency4 > 1) { urgency4 -= 1; reasons.push('A deadline is close, so urgency goes up') }
  // Scale the 4-level answers onto a 3-level matrix if that’s what is configured.
  const scale = (v: number) => (n === 4 ? v : [0, 1, 1, 2][v])
  const impact = scale(impact4), urgency = scale(urgency4)
  return { impact, urgency, priority: c.matrix[impact][urgency], reasons }
}

// ---------- Due times ----------

/** UK bank holidays in England and Wales, 2026 and 2027 (gov.uk). */
export const BANK_HOLIDAYS = ['2026-01-01', '2026-04-03', '2026-04-06', '2026-05-04', '2026-05-25', '2026-08-31', '2026-12-25', '2026-12-28', '2027-01-01', '2027-03-26', '2027-03-29', '2027-05-03', '2027-05-31', '2027-08-30', '2027-12-27', '2027-12-28']

const mins = (hhmm: string) => { const [h, m] = hhmm.split(':').map(Number); return (h || 0) * 60 + (m || 0) }
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const isWorkday = (d: Date) => d.getDay() !== 0 && d.getDay() !== 6 && !BANK_HOLIDAYS.includes(iso(d))

/** Add `minutes` to `start`, counting only business hours when asked. Uses the local clock of the Date. */
export function addTime(start: Date, minutes: number, hours: '24x7' | 'business', dayStart = '09:00', dayEnd = '17:30'): Date {
  if (hours === '24x7') return new Date(start.getTime() + minutes * 60000)
  const s = mins(dayStart), e = mins(dayEnd)
  const d = new Date(start)
  let left = minutes
  for (let guard = 0; guard < 4000; guard++) {
    const now = d.getHours() * 60 + d.getMinutes()
    if (!isWorkday(d) || now >= e) { d.setDate(d.getDate() + 1); d.setHours(Math.floor(s / 60), s % 60, 0, 0); continue }
    if (now < s) { d.setHours(Math.floor(s / 60), s % 60, 0, 0); continue }
    const avail = e - now
    if (left <= avail) { d.setMinutes(d.getMinutes() + left); return d }
    left -= avail
    d.setDate(d.getDate() + 1); d.setHours(Math.floor(s / 60), s % 60, 0, 0)
  }
  return d
}

export function fmtDuration(m: number, hours: '24x7' | 'business', dayLen = 510): string {
  if (!m) return '–'
  if (hours === 'business' && m >= dayLen && m % dayLen === 0) return `${m / dayLen} business day${m / dayLen === 1 ? '' : 's'}`
  if (m < 60) return `${m} min`
  const h = m / 60
  return `${+h.toFixed(1)} ${hours === 'business' ? 'business ' : ''}hour${h === 1 ? '' : 's'}`
}

// ---------- Checks and outputs ----------

export function checks(c: Config): string[] {
  const w: string[] = []
  for (let i = 0; i < c.size; i++) for (let j = 0; j < c.size; j++) {
    if (i + 1 < c.size && c.matrix[i + 1][j] < c.matrix[i][j]) w.push(`Lower impact “${c.impact[i + 1]}” gets a higher priority than “${c.impact[i]}” at urgency “${c.urgency[j]}”.`)
    if (j + 1 < c.size && c.matrix[i][j + 1] < c.matrix[i][j]) w.push(`Lower urgency “${c.urgency[j + 1]}” gets a higher priority than “${c.urgency[j]}” at impact “${c.impact[i]}”.`)
  }
  const ps = ([1, 2, 3, 4, 5] as Priority[])
  for (const p of ps.slice(0, 4)) {
    const a = c.targets[p], b = c.targets[(p + 1) as Priority]
    if (a.hours === b.hours && a.resolution > b.resolution) w.push(`P${p} has a longer resolution target than P${p + 1}.`)
    if (a.hours === 'business' && b.hours === '24x7') w.push(`P${p} runs in business hours but P${p + 1} runs 24×7.`)
    if (a.response > a.resolution) w.push(`P${p}’s response target is longer than its resolution target.`)
  }
  const p1 = c.matrix.flat().filter((x) => x === 1).length
  if (p1 > Math.ceil(c.size * c.size / 4)) w.push(`${p1} of ${c.size * c.size} cells are P1. If too much is P1, nothing is: keep P1 for real business-stopping incidents.`)
  if (!c.matrix.flat().includes(1)) w.push('No cell is P1, so a major incident has nowhere to go.')
  if (c.targets[1].hours === 'business') w.push('P1 targets in business hours mean a Friday-evening outage waits until Monday. Most organisations run P1 24×7.')
  return w
}

export function matrixMarkdown(c: Config): string {
  const out = ['# Incident priority matrix', '', `| Impact \\ Urgency | ${c.urgency.join(' | ')} |`, `|---|${c.urgency.map(() => '---').join('|')}|`]
  c.impact.forEach((im, i) => out.push(`| **${im}** | ${c.matrix[i].map((p) => `P${p}`).join(' | ')} |`))
  out.push('', '## Targets', '', '| Priority | Response | Resolution | Updates | Hours | Major incident |', '|---|---|---|---|---|---|')
  for (const p of [1, 2, 3, 4, 5] as Priority[]) {
    const t = c.targets[p]
    out.push(`| P${p} ${P_LABEL[p]} | ${fmtDuration(t.response, t.hours)} | ${fmtDuration(t.resolution, t.hours)} | ${t.update ? `every ${fmtDuration(t.update, t.hours)}` : 'on change'} | ${t.hours === '24x7' ? '24×7' : `Business hours (${c.dayStart}–${c.dayEnd}, Mon–Fri)`} | ${t.major ? 'Yes' : 'No'} |`)
  }
  out.push('', '## Impact', '', ...c.impact.map((x, i) => `- **${x}**: ${IMPACT_HELP[c.size][i] ?? ''}`), '', '## Urgency', '', ...c.urgency.map((x, i) => `- **${x}**: ${URGENCY_HELP[c.size][i] ?? ''}`))
  return out.join('\n') + '\n'
}
