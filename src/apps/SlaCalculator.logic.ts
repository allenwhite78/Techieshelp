/** SLA & Downtime Calculator — pure logic. A year is 365.25 days; a month is a year / 12 (30.44 days). */

export const PERIODS = [
  { key: 'day', label: 'Per day', seconds: 86400 },
  { key: 'week', label: 'Per week', seconds: 7 * 86400 },
  { key: 'month', label: 'Per month', seconds: (365.25 / 12) * 86400 },
  { key: 'quarter', label: 'Per quarter', seconds: (365.25 / 4) * 86400 },
  { key: 'year', label: 'Per year', seconds: 365.25 * 86400 },
] as const
export type PeriodKey = (typeof PERIODS)[number]['key']

export const NINES = [99, 99.5, 99.9, 99.95, 99.99, 99.995, 99.999]

/** "8h 45m 57s", "52m 35.7s", "864ms" */
export function formatDuration(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '—'
  if (sec === 0) return '0s'
  if (sec < 1) return `${Math.round(sec * 1000)}ms`
  const d = Math.floor(sec / 86400)
  const h = Math.floor((sec % 86400) / 3600)
  const m = Math.floor((sec % 3600) / 60)
  const s = sec % 60
  const parts: string[] = []
  if (d) parts.push(`${d}d`)
  if (h) parts.push(`${h}h`)
  if (m) parts.push(`${m}m`)
  if (s >= 0.05 && d === 0) parts.push(`${h || m ? Math.round(s) : Number(s.toFixed(1))}s`)
  return parts.join(' ') || '0s'
}

export function parsePercent(v: string | number): number | string {
  const n = typeof v === 'number' ? v : Number(String(v).replace('%', '').trim())
  if (String(v).trim() === '' || !Number.isFinite(n)) return 'Enter an availability percentage, e.g. 99.95'
  if (n <= 0 || n > 100) return 'Availability must be more than 0% and at most 100%'
  return n
}

export const allowedDowntime = (pct: number) => PERIODS.map((p) => ({ ...p, downtime: ((100 - pct) / 100) * p.seconds }))

/** Downtime experienced in a period → availability %. */
export function availabilityFrom(downtimeSeconds: number, period: PeriodKey): number {
  const p = PERIODS.find((x) => x.key === period)!
  return Math.max(0, 100 * (1 - downtimeSeconds / p.seconds))
}

export type Component = { name: string; sla: number; copies: number }

/** A component with n redundant copies is down only when all copies are down. */
export const componentAvailability = (c: Component) => 1 - Math.pow(1 - c.sla / 100, Math.max(1, c.copies))

/** Components in series (all needed): multiply availabilities. */
export function composite(cs: Component[]): number {
  if (!cs.length) return 100
  return 100 * cs.reduce((a, c) => a * componentAvailability(c), 1)
}

/** Show a percentage with enough decimals to be meaningful (99.9849 not 100). */
export function fmtPct(p: number): string {
  if (p >= 100) return '100%'
  const nines = Math.max(2, Math.min(6, Math.ceil(-Math.log10(1 - p / 100)) - 1))
  return `${p.toFixed(nines)}%`.replace(/(\.\d*?[1-9])0+%$/, '$1%').replace(/\.0+%$/, '%')
}

export const encodeComponents = (cs: Component[]) => cs.map((c) => `${c.name.replace(/[:;]/g, '')}:${c.sla}:${c.copies}`).join(';')
export const decodeComponents = (s: string): Component[] =>
  s.split(';').filter(Boolean).slice(0, 30).map((p, i) => {
    const [name, sla, copies] = p.split(':')
    return { name: (name || `Component ${i + 1}`).slice(0, 60), sla: Math.min(100, Math.max(0, Number(sla) || 0)), copies: Math.min(10, Math.max(1, Number(copies) || 1)) }
  })
