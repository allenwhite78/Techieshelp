'use client'
/** Daily spend for every loaded day, a week per column (Monday at the top); one blue ramp; unusual days ringed. */
import { useState } from 'react'
import type { Day } from '../../analysis'
import { calendarGrid } from '../../insights'
import ChartFrame, { Tip } from './ChartFrame'

const C = 14
const GAP = 3
const L = 30
const T = 18
const STEPS = 6

export default function HeatCalendar({ days, unusual, money, onDay }: { days: Day[]; unusual: Set<string>; money: (n: number) => string; onDay: (d: string) => void }) {
  const [hover, setHover] = useState<{ day: string; cost: number | null; x: number; y: number } | null>(null)
  const g = calendarGrid(days)
  // Shade from the cheapest day to the dearest, so ordinary variation is visible; no spend stays empty.
  const pos = days.map((d) => d.cost).filter((c) => c > 0)
  const max = Math.max(0.01, ...pos)
  const min = pos.length ? Math.min(...pos) : 0
  const step = (v: number | null) => (v == null || v <= 0 ? 0 : Math.min(STEPS, 1 + Math.floor(((v - min) / Math.max(0.01, max - min)) * STEPS * 0.999)))
  const W = L + g.weeks * (C + GAP)
  const H = T + 7 * (C + GAP)
  const busiest = [...days].sort((a, b) => b.cost - a.cost).slice(0, 5)
  const summary = <p>{days.length ? `${days.length} days, from ${money(min)} to ${money(max)} a day. Busiest: ${busiest.map((d) => `${d.day} (${money(d.cost)})`).join(', ')}.` : 'No dated spend.'}{unusual.size ? ` ${unusual.size} unusual day${unusual.size === 1 ? '' : 's'} ringed.` : ''} Choose a day to see its line items.</p>
  const table = (
    <table className="ce-table">
      <thead><tr><th scope="col">Day</th><th scope="col" className="num">Cost</th><th scope="col">Note</th></tr></thead>
      <tbody>{[...days].reverse().map((d) => <tr key={d.day}><th scope="row"><button type="button" className="linkish" onClick={() => onDay(d.day)}>{d.day}</button></th><td className="num">{money(d.cost)}</td><td>{unusual.has(d.day) ? 'Unusual' : ''}</td></tr>)}</tbody>
    </table>
  )
  return (
    <ChartFrame title="Daily spend calendar" summary={summary} table={table}>
      <div className="ce-plot ce-cal-scroll">
        <svg viewBox={`0 0 ${W} ${H}`} style={{ ['--cal-min' as string]: `${W}px`, ['--cal-max' as string]: `${W * 1.5}px` }} role="img" aria-label="Calendar of daily spend">
          {['Mon', '', 'Wed', '', 'Fri', '', 'Sun'].map((d, i) => d && <text key={i} className="ce-axis" x={0} y={T + i * (C + GAP) + C - 3}>{d}</text>)}
          {g.months.map((m) => <text key={`${m.label}${m.week}`} className="ce-axis" x={L + m.week * (C + GAP)} y={11}>{m.label}</text>)}
          {g.cells.map((c) => (
            <rect key={c.day} className={`ce-heat h${step(c.cost)}${unusual.has(c.day) ? ' unusual' : ''}`} x={L + c.week * (C + GAP)} y={T + c.weekday * (C + GAP)} width={C} height={C} rx={3}
              onClick={() => c.cost != null && onDay(c.day)} onPointerEnter={() => setHover({ day: c.day, cost: c.cost, x: L + c.week * (C + GAP), y: T + c.weekday * (C + GAP) })} onPointerLeave={() => setHover(null)} />
          ))}
        </svg>
        {hover && <Tip x={hover.x} y={hover.y + 20} width={W}><b>{hover.day}</b><div>{hover.cost == null ? 'No data' : money(hover.cost)}{unusual.has(hover.day) ? ' · unusual' : ''}</div></Tip>}
      </div>
      <div className="ce-legend" aria-hidden="true"><span>Less</span>{Array.from({ length: STEPS + 1 }, (_, i) => <i key={i} className={`ce-key sq h${i}`} />)}<span>More</span><span><i className="ce-key sq ring" />Unusual</span></div>
    </ChartFrame>
  )
}
