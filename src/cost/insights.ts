/**
 * Pure calculations behind the Cost Explorer views (quality bar §1): the month-end forecast, the "what changed"
 * waterfall and its plain-language summary (rules, no AI), unusual days, the spend map layout and the heat
 * calendar grid. No engine here, so all of it is unit-tested directly.
 */
import type { Day, Mover } from './analysis'

const DAY_MS = 86_400_000
const dayNum = (d: string) => Date.parse(`${d}T00:00:00Z`) / DAY_MS
const dayStr = (n: number) => new Date(n * DAY_MS).toISOString().slice(0, 10)
const weekday = (d: string) => new Date(`${d}T00:00:00Z`).getUTCDay()
export const daysInMonth = (period: string) => { const [y, m] = period.split('-').map(Number) as [number, number]; return new Date(Date.UTC(y, m, 0)).getUTCDate() }
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0)
const median = (xs: number[]) => { if (!xs.length) return 0; const s = [...xs].sort((a, b) => a - b); const m = s.length >> 1; return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2 }

export type Forecast = {
  /** True when the month's data runs to its last day: the total is actual, not forecast. */
  complete: boolean
  observed: number
  /** Observed plus the projection for the remaining days. */
  total: number
  low: number
  high: number
  /** Projected cost per remaining day (for the band on the trend chart). */
  projected: (Day & { low: number; high: number })[]
}

/**
 * Month-end forecast: the recent level (last 14 days, weekday pattern removed), a damped trend from the last 28
 * days, and each weekday's usual share, from up to 8 weeks of history. The band is a 90% range from how much
 * days have varied. Labelled an estimate wherever it's shown.
 */
export function forecastMonth(history: Day[], period: string): Forecast {
  const inMonth = history.filter((d) => d.day.startsWith(period))
  const observed = inMonth.reduce((a, d) => a + d.cost, 0)
  const last = inMonth.at(-1)?.day
  const end = `${period}-${String(daysInMonth(period)).padStart(2, '0')}`
  if (!last || last >= end) return { complete: !!last, observed, total: observed, low: observed, high: observed, projected: [] }
  const hist = history.filter((d) => d.day <= last && dayNum(d.day) > dayNum(last) - 56)
  const overall = mean(hist.map((d) => d.cost)) || 1
  const w = Array.from({ length: 7 }, (_, i) => { const xs = hist.filter((d) => weekday(d.day) === i).map((d) => d.cost); return xs.length ? mean(xs) / overall : 1 })
  const des = hist.map((d) => ({ x: dayNum(d.day), y: d.cost / (w[weekday(d.day)] || 1) }))
  const recent = des.filter((p) => p.x > dayNum(last) - 14)
  const level = mean(recent.map((p) => p.y))
  const fit = des.filter((p) => p.x > dayNum(last) - 28)
  const mx = mean(fit.map((p) => p.x)); const my = mean(fit.map((p) => p.y))
  const sxx = fit.reduce((a, p) => a + (p.x - mx) ** 2, 0)
  const slope = sxx ? (fit.reduce((a, p) => a + (p.x - mx) * (p.y - my), 0) / sxx) * 0.5 : 0
  const sd = Math.sqrt(mean(recent.map((p) => (p.y - level) ** 2)))
  const projected: Forecast['projected'] = []
  let sum = 0
  for (let n = dayNum(last) + 1, k = 1; n <= dayNum(end); n++, k++) {
    const d = dayStr(n)
    const cost = Math.max(0, (level + slope * k) * (w[weekday(d)] || 1))
    sum += cost
    const spread = 1.645 * sd * (w[weekday(d)] || 1)
    projected.push({ day: d, cost, low: Math.max(0, cost - spread), high: cost + spread })
  }
  const band = 1.645 * sd * Math.sqrt(projected.length)
  return { complete: false, observed, total: observed + sum, low: Math.max(observed, observed + sum - band), high: observed + sum + band, projected }
}

export type WaterfallStep = { label: string; kind: 'start' | 'up' | 'down' | 'other' | 'end'; value: number; from: number; to: number }

/** Last month → the biggest movers → everything else → this month. Totals are passed in, so the steps always add up. */
export function waterfall(m: Mover[], previous: number, current: number, startLabel: string, endLabel: string, top = 6): WaterfallStep[] {
  const steps: WaterfallStep[] = [{ label: startLabel, kind: 'start', value: previous, from: 0, to: previous }]
  let run = previous
  const picked = [...m].filter((x) => Math.abs(x.delta) >= 0.005).sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta)).slice(0, top)
  for (const x of picked) { steps.push({ label: x.key, kind: x.delta >= 0 ? 'up' : 'down', value: x.delta, from: run, to: run + x.delta }); run += x.delta }
  const rest = current - run
  if (Math.abs(rest) >= 0.005) steps.push({ label: 'Everything else', kind: 'other', value: rest, from: run, to: current })
  steps.push({ label: endLabel, kind: 'end', value: current, from: 0, to: current })
  return steps
}

export type SummaryInput = {
  current: number
  previous: number
  currentLabel: string
  previousLabel: string
  /** Movers by service (or the reader's chosen dimension). */
  movers: Mover[]
  /** Unusual days found in the current month. */
  unusualDays: number
  /** Format an amount in the billing currency. */
  money: (n: number) => string
}

/** "What changed", in plain words from fixed rules. Every number is from the data; nothing is guessed. */
export function summarise(i: SummaryInput): string[] {
  const out: string[] = []
  const diff = i.current - i.previous
  const pct = i.previous ? (diff / Math.abs(i.previous)) * 100 : null
  if (i.previous === 0) out.push(`Spend in ${i.currentLabel} was ${i.money(i.current)}. There’s nothing to compare it with yet; add ${i.previousLabel}’s bill to see what changed.`)
  else if (pct !== null && Math.abs(pct) < 1) out.push(`Spend was flat: ${i.money(i.current)} in ${i.currentLabel}, within 1% of ${i.previousLabel}.`)
  else out.push(`Spend ${diff > 0 ? 'rose' : 'fell'} ${i.money(Math.abs(diff))} (${Math.abs(pct!).toFixed(0)}%) to ${i.money(i.current)}, compared with ${i.previousLabel}.`)
  if (i.previous !== 0) {
    const ups = i.movers.filter((m) => m.delta > 0.5).sort((a, b) => b.delta - a.delta)
    const downs = i.movers.filter((m) => m.delta < -0.5).sort((a, b) => a.delta - b.delta)
    const describe = (m: Mover, verb: 'up' | 'down') =>
      m.previous === 0 ? `${m.key} is new (${i.money(m.current)})` : m.current === 0 ? `${m.key} stopped (it was ${i.money(m.previous)})` : `${m.key} ${verb === 'up' ? 'added' : 'cut'} ${i.money(Math.abs(m.delta))}`
    const parts: string[] = []
    if (ups[0]) parts.push(describe(ups[0], 'up'))
    if (ups[1] && ups[1].delta >= Math.abs(diff) * 0.15) parts.push(describe(ups[1], 'up'))
    if (downs[0]) parts.push(describe(downs[0], 'down'))
    if (parts.length) out.push(`${parts.join('; ')}.`.replace(/^./, (c) => c.toUpperCase()))
  }
  if (i.unusualDays > 0) out.push(`${i.unusualDays} day${i.unusualDays === 1 ? '' : 's'} had unusual spend for a service: see the markers on the trend.`)
  return out
}

export type Sensitivity = 'low' | 'normal' | 'high'
export type Anomaly = { service: string; day: string; cost: number; expected: number; excess: number }
const Z: Record<Sensitivity, number> = { low: 4.5, normal: 3.5, high: 2.5 }

/**
 * Unusual days per service: a day well above what that service usually costs on that weekday (median of the
 * same weekday over the previous 4 weeks), measured against how much it normally varies (median absolute
 * deviation). Needs 2 weeks of history; small amounts are ignored.
 */
/** `perService` overrides the sensitivity for named services (personal thresholds, quality bar §2). */
export function findAnomalies(rows: { service: string; day: string; cost: number }[], period: string, sensitivity: Sensitivity = 'normal', minExcess = 5, perService: Record<string, Sensitivity> = {}): Anomaly[] {
  const by = new Map<string, Map<number, number>>()
  for (const r of rows) { const m = by.get(r.service) ?? new Map<number, number>(); m.set(dayNum(r.day), (m.get(dayNum(r.day)) ?? 0) + r.cost); by.set(r.service, m) }
  const out: Anomaly[] = []
  for (const [service, m] of by) {
    for (const [n, cost] of m) {
      const d = dayStr(n)
      if (!d.startsWith(period)) continue
      const prior: number[] = []
      for (let k = 1; k <= 28; k++) { const v = m.get(n - k); if (v !== undefined) prior.push(v) }
      if (prior.length < 14) continue
      const same = [7, 14, 21, 28].map((k) => m.get(n - k)).filter((v): v is number => v !== undefined)
      const expected = same.length >= 2 ? median(same) : median(prior)
      const med = median(prior)
      const spread = Math.max(1.4826 * median(prior.map((v) => Math.abs(v - med))), expected * 0.05, 0.01)
      const excess = cost - expected
      if (excess >= minExcess && excess > Z[perService[service] ?? sensitivity] * spread && cost > expected * 1.3) out.push({ service, day: d, cost, expected, excess })
    }
  }
  return out.sort((a, b) => b.excess - a.excess)
}

export type Rect = { x: number; y: number; w: number; h: number }
export type Tile<T> = Rect & { item: T; value: number }

/** Squarified treemap (Bruls, Huizing and van Wijk): tiles close to square, biggest first. Values must be > 0. */
export function treemap<T>(items: { item: T; value: number }[], box: Rect): Tile<T>[] {
  const list = items.filter((i) => i.value > 0).sort((a, b) => b.value - a.value)
  const total = list.reduce((a, i) => a + i.value, 0)
  if (!total || box.w <= 0 || box.h <= 0) return []
  const scale = (box.w * box.h) / total
  const out: Tile<T>[] = []
  let rest = { ...box }
  let row: { item: T; value: number; area: number }[] = []
  const worst = (r: { area: number }[], side: number) => {
    const s = r.reduce((a, x) => a + x.area, 0)
    const max = Math.max(...r.map((x) => x.area)); const min = Math.min(...r.map((x) => x.area))
    return Math.max((side * side * max) / (s * s), (s * s) / (side * side * min))
  }
  const layout = () => {
    const s = row.reduce((a, x) => a + x.area, 0)
    const horizontal = rest.w >= rest.h
    const thick = horizontal ? s / rest.h : s / rest.w
    let off = 0
    for (const r of row) {
      const len = r.area / thick
      out.push(horizontal ? { x: rest.x, y: rest.y + off, w: thick, h: len, item: r.item, value: r.value } : { x: rest.x + off, y: rest.y, w: len, h: thick, item: r.item, value: r.value })
      off += len
    }
    rest = horizontal ? { x: rest.x + thick, y: rest.y, w: rest.w - thick, h: rest.h } : { x: rest.x, y: rest.y + thick, w: rest.w, h: rest.h - thick }
    row = []
  }
  for (const i of list) {
    const cell = { ...i, area: i.value * scale }
    const side = Math.min(rest.w, rest.h)
    if (row.length && worst([...row, cell], side) > worst(row, side)) layout()
    row.push(cell)
  }
  if (row.length) layout()
  return out
}

export type CalendarCell = { day: string; week: number; weekday: number; cost: number | null }

/** A year-at-a-glance grid: one column per week (Monday first), from the first to the last day with data. */
export function calendarGrid(days: Day[]): { cells: CalendarCell[]; weeks: number; months: { label: string; week: number }[] } {
  if (!days.length) return { cells: [], weeks: 0, months: [] }
  const map = new Map(days.map((d) => [d.day, d.cost]))
  const first = dayNum(days[0]!.day); const last = dayNum(days.at(-1)!.day)
  const mon = (n: number) => (new Date(n * DAY_MS).getUTCDay() + 6) % 7
  const start = first - mon(first)
  const cells: CalendarCell[] = []
  const months: { label: string; week: number }[] = []
  for (let n = first; n <= last; n++) {
    const d = dayStr(n)
    const week = Math.floor((n - start) / 7)
    if (d.endsWith('-01') || n === first) months.push({ label: new Date(n * DAY_MS).toLocaleDateString('en-GB', { month: 'short', timeZone: 'UTC' }), week })
    cells.push({ day: d, week, weekday: mon(n), cost: map.get(d) ?? null })
  }
  return { cells, weeks: Math.floor((last - start) / 7) + 1, months }
}
