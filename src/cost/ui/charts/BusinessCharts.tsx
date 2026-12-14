'use client'
/**
 * C3's smaller charts: the budget burn (running total against the budget line, with the estimate to month end),
 * cost per unit by month, and the commitments timeline with end dates. One axis each, 2px lines, a crosshair or
 * per-mark tooltip, direct labels, and a table view through ChartFrame.
 */
import { useState } from 'react'
import type { Day } from '../../analysis'
import type { Commitment } from '../../business'
import { daysUntil } from '../../business'
import ChartFrame, { Tip } from './ChartFrame'

const W = 760
const H = 240
const PAD = { l: 64, r: 16, t: 14, b: 28 }

function useHover() {
  const [hover, setHover] = useState<{ i: number; x: number; w: number } | null>(null)
  return { hover, setHover }
}

/** Running total for the month against the budget (and the amber level), with the estimate to month end. */
export function BudgetBurn({ title, actual, projected, budget, amber, days, money, summary }: { title: string; actual: Day[]; projected: Day[]; budget: number; amber: number; days: number; money: (n: number) => string; summary: React.ReactNode }) {
  const { hover, setHover } = useHover()
  const all = [...actual, ...projected]
  const max = Math.max(budget * 1.1, ...all.map((d) => d.cost), 1)
  const dom = (d: string) => Number(d.slice(8, 10))
  const x = (n: number) => PAD.l + ((n - 1) / Math.max(1, days - 1)) * (W - PAD.l - PAD.r)
  const y = (v: number) => PAD.t + (1 - v / max) * (H - PAD.t - PAD.b)
  const path = (pts: Day[]) => pts.map((p, i) => `${i ? 'L' : 'M'}${x(dom(p.day)).toFixed(1)},${y(p.cost).toFixed(1)}`).join('')
  const est = actual.length && projected.length ? [actual.at(-1)!, ...projected] : projected
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => max * t)
  const amberV = (budget * amber) / 100
  const at = (n: number) => actual.find((d) => dom(d.day) === n) ?? projected.find((d) => dom(d.day) === n)
  const h = hover ? at(hover.i) : undefined
  const table = (
    <table className="ce-table">
      <thead><tr><th scope="col">Day</th><th scope="col" className="num">Running total</th><th scope="col">Kind</th></tr></thead>
      <tbody>{all.map((d) => <tr key={d.day}><th scope="row">{d.day}</th><td className="num">{money(d.cost)}</td><td>{actual.includes(d) ? 'Actual' : 'Estimate'}</td></tr>)}</tbody>
    </table>
  )
  return (
    <ChartFrame title={title} summary={summary} table={table}>
      <div className="ce-legend" aria-hidden="true">
        <span><i className="ce-key line s1" />Spent so far</span>
        {projected.length > 0 && <span><i className="ce-key line s1" style={{ borderTopStyle: 'dashed' }} />Estimate to month end</span>}
        <span><i className="ce-key budget" />Budget {money(budget)}</span>
        <span><i className="ce-key amber" />Amber at {amber}%</span>
      </div>
      <div className="ce-plot">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${title}. Use View as table for the figures.`}
          onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); const px = ((e.clientX - r.left) / r.width) * W; const n = Math.round(((px - PAD.l) / (W - PAD.l - PAD.r)) * (days - 1)) + 1; setHover(n >= 1 && n <= days ? { i: n, x: e.clientX - r.left, w: r.width } : null) }}
          onPointerLeave={() => setHover(null)}>
          {ticks.map((t) => <g key={t}><line className="ce-grid" x1={PAD.l} x2={W - PAD.r} y1={y(t)} y2={y(t)} /><text className="ce-axis" x={PAD.l - 8} y={y(t) + 4} textAnchor="end">{money(t).replace(/\.\d\d$/, '')}</text></g>)}
          {[1, 8, 15, 22, days].map((n) => <text key={n} className="ce-axis" x={x(n)} y={H - 8} textAnchor="middle">{n}</text>)}
          <line className="ce-amber-line" x1={PAD.l} x2={W - PAD.r} y1={y(amberV)} y2={y(amberV)} />
          <line className="ce-budget-line" x1={PAD.l} x2={W - PAD.r} y1={y(budget)} y2={y(budget)} />
          {est.length > 1 && <path className="ce-line s1 est" d={path(est)} />}
          {actual.length > 0 && <path className="ce-line s1" d={path(actual)} />}
          {hover && <line className="ce-cross" x1={x(hover.i)} x2={x(hover.i)} y1={PAD.t} y2={H - PAD.b} />}
        </svg>
        {hover && h && <Tip x={hover.x} y={20} width={hover.w}><b>Day {hover.i}</b><div>{actual.includes(h) ? 'Spent' : 'Estimate'}: {money(h.cost)}</div><div className="muted">{Math.round((h.cost / budget) * 100)}% of budget</div></Tip>}
      </div>
    </ChartFrame>
  )
}

/** Cost per unit by month: one line, a point per month labelled at the ends. */
export function UnitCostChart({ title, rows, unit, money, summary }: { title: string; rows: { period: string; label: string; cost: number; units: number; perUnit: number }[]; unit: string; money: (n: number) => string; summary: React.ReactNode }) {
  const { hover, setHover } = useHover()
  const max = Math.max(...rows.map((r) => r.perUnit), 0.0001) * 1.15
  const x = (i: number) => PAD.l + (rows.length === 1 ? 0.5 : i / (rows.length - 1)) * (W - PAD.l - PAD.r)
  const y = (v: number) => PAD.t + (1 - v / max) * (H - PAD.t - PAD.b)
  /** Per-unit amounts: money to the penny, or three significant figures below 10p (per request, per GB). */
  const fine = (n: number) => (n >= 0.1 || n === 0 ? money(n) : n.toPrecision(3))
  const exact = fine
  const ticks = [0, 0.5, 1].map((t) => max * t)
  const table = (
    <table className="ce-table">
      <thead><tr><th scope="col">Month</th><th scope="col" className="num">Cost</th><th scope="col" className="num">{unit}s</th><th scope="col" className="num">Cost per {unit}</th></tr></thead>
      <tbody>{rows.map((r) => <tr key={r.period}><th scope="row">{r.label}</th><td className="num">{money(r.cost)}</td><td className="num">{r.units.toLocaleString('en-GB')}</td><td className="num">{exact(r.perUnit)}</td></tr>)}</tbody>
    </table>
  )
  const h = hover ? rows[hover.i] : undefined
  return (
    <ChartFrame title={title} summary={summary} table={table}>
      <div className="ce-plot">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${title}. Use View as table for the figures.`}
          onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); const px = ((e.clientX - r.left) / r.width) * W; const i = rows.length === 1 ? 0 : Math.round(((px - PAD.l) / (W - PAD.l - PAD.r)) * (rows.length - 1)); setHover(i >= 0 && i < rows.length ? { i, x: e.clientX - r.left, w: r.width } : null) }}
          onPointerLeave={() => setHover(null)}>
          {ticks.map((t) => <g key={t}><line className="ce-grid" x1={PAD.l} x2={W - PAD.r} y1={y(t)} y2={y(t)} /><text className="ce-axis" x={PAD.l - 8} y={y(t) + 4} textAnchor="end">{exact(t)}</text></g>)}
          {rows.map((r, i) => <text key={r.period} className="ce-axis" x={x(i)} y={H - 8} textAnchor="middle">{r.label.split(' ')[0]!.slice(0, 3)}</text>)}
          {rows.length > 1 && <path className="ce-line s1" d={rows.map((r, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(r.perUnit).toFixed(1)}`).join('')} />}
          {rows.map((r, i) => <circle key={r.period} className="ce-point" cx={x(i)} cy={y(r.perUnit)} r={4.5} />)}
          {rows.length > 0 && <text className="ce-wf-value" x={x(rows.length - 1)} y={y(rows.at(-1)!.perUnit) - 10} textAnchor="end">{fine(rows.at(-1)!.perUnit)}</text>}
          {hover && <line className="ce-cross" x1={x(hover.i)} x2={x(hover.i)} y1={PAD.t} y2={H - PAD.b} />}
        </svg>
        {hover && h && <Tip x={hover.x} y={20} width={hover.w}><b>{h.label}</b><div>{exact(h.perUnit)} per {unit}</div><div className="muted">{money(h.cost)} ÷ {h.units.toLocaleString('en-GB')}</div></Tip>}
      </div>
    </ChartFrame>
  )
}

/** Commitments as bars from first seen to end date; today marked; ending within 90 days highlighted with a label. */
export function CommitmentTimeline({ items, today, money, summary }: { items: Commitment[]; today: string; money: (n: number) => string; summary: React.ReactNode }) {
  const { hover, setHover } = useHover()
  const rowH = 30
  const H2 = Math.max(80, items.length * rowH + 40)
  const t = (d: string) => Date.parse(`${d}T00:00:00Z`)
  const starts = items.map((c) => t(c.firstSeen))
  const ends = items.map((c) => (c.ends ? t(c.ends) : t(today) + 90 * 86_400_000))
  const min = Math.min(t(today), ...starts)
  const max = Math.max(t(today) + 30 * 86_400_000, ...ends)
  const L = 200
  const x = (ms: number) => L + ((ms - min) / Math.max(1, max - min)) * (W - L - PAD.r)
  const months: number[] = []
  for (let d = new Date(min); +d <= max; d = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1))) months.push(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1))
  const step = Math.ceil(months.length / 8)
  const table = (
    <table className="ce-table">
      <thead><tr><th scope="col">Commitment</th><th scope="col">Type</th><th scope="col">Ends</th><th scope="col" className="num">Days left</th><th scope="col" className="num">Used this month</th><th scope="col" className="num">Unused</th></tr></thead>
      <tbody>{items.map((c) => <tr key={c.id}><th scope="row">{c.name}</th><td>{c.type}</td><td>{c.ends ?? 'Not known'}</td><td className="num">{c.ends ? daysUntil(c.ends, today) : '–'}</td><td className="num">{money(c.used)}</td><td className="num">{money(c.unused)}</td></tr>)}</tbody>
    </table>
  )
  const h = hover ? items[hover.i] : undefined
  return (
    <ChartFrame title="Commitments and their end dates" summary={summary} table={table}>
      <div className="ce-plot">
        <svg viewBox={`0 0 ${W} ${H2}`} role="img" aria-label="Commitments timeline. Use View as table for the dates." onPointerLeave={() => setHover(null)}>
          {months.filter((_, i) => i % step === 0).map((m) => <g key={m}><line className="ce-grid" x1={x(m)} x2={x(m)} y1={10} y2={H2 - 24} /><text className="ce-axis" x={x(m)} y={H2 - 8} textAnchor="middle">{new Date(m).toLocaleDateString('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' })}</text></g>)}
          {items.map((c, i) => {
            const soon = c.ends ? daysUntil(c.ends, today) <= 90 : false
            const y0 = 14 + i * rowH
            return (
              <g key={c.id} onPointerMove={(e) => { const r = (e.currentTarget.ownerSVGElement as SVGSVGElement).getBoundingClientRect(); setHover({ i, x: e.clientX - r.left, w: r.width }) }}>
                <text className="ce-ct-label" x={L - 8} y={y0 + 12} textAnchor="end">{c.name.length > 28 ? `${c.name.slice(0, 27)}…` : c.name}</text>
                <rect className={`ce-ct-bar${c.ends ? (soon ? ' soon' : '') : ' unknown'}`} x={x(starts[i]!)} y={y0} width={Math.max(4, x(ends[i]!) - x(starts[i]!))} height={18} rx={4} />
                {c.ends && <text className="ce-ct-label" x={Math.min(x(ends[i]!) + 6, W - 4)} y={y0 + 13} textAnchor={x(ends[i]!) > W - 120 ? 'end' : 'start'} dx={x(ends[i]!) > W - 120 ? -12 : 0}>{soon ? '⚠ ' : ''}{c.ends}</text>}
              </g>
            )
          })}
          <line className="ce-today" x1={x(t(today))} x2={x(t(today))} y1={6} y2={H2 - 24} />
          <text className="ce-axis" x={x(t(today))} y={8} textAnchor="middle">Today</text>
        </svg>
        {hover && h && <Tip x={hover.x} y={14 + hover.i * rowH} width={hover.w}><b>{h.name}</b><div>{h.type}{h.provider ? `, ${h.provider}` : ''}</div><div>{h.ends ? `Ends ${h.ends} (${daysUntil(h.ends, today)} days)` : 'End date not in the bill'}</div>{h.utilisation != null && <div className="muted">{Math.round(h.utilisation * 100)}% used this month</div>}</Tip>}
      </div>
      <p className="ce-legend" aria-hidden="true"><span><i className="ce-key direct" />Active</span><span><i className="ce-key dot" />Ends within 90 days</span><span><i className="ce-key unmapped" style={{ background: 'none', border: '1px dashed var(--neutral)' }} />End date not known</span></p>
    </ChartFrame>
  )
}
