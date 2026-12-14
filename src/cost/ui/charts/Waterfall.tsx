'use client'
/** "What changed": last month → the biggest movers → everything else → this month. Rises red, falls blue (diverging pair); totals neutral. */
import { useState } from 'react'
import type { WaterfallStep } from '../../insights'
import ChartFrame from './ChartFrame'

const W = 760
const ROW = 30
const PAD = { l: 190, r: 110, t: 8 }

export default function Waterfall({ steps, summary, money, dimensionPicker }: { steps: WaterfallStep[]; summary: string[]; money: (n: number) => string; dimensionPicker: React.ReactNode }) {
  const [hover, setHover] = useState<number | null>(null)
  const lo = Math.min(0, ...steps.map((s) => Math.min(s.from, s.to)))
  const hi = Math.max(1, ...steps.map((s) => Math.max(s.from, s.to)))
  const x = (v: number) => PAD.l + ((v - lo) / (hi - lo)) * (W - PAD.l - PAD.r)
  const H = PAD.t * 2 + steps.length * ROW
  const sign = (s: WaterfallStep) => (s.kind === 'start' || s.kind === 'end' ? money(s.value) : `${s.value >= 0 ? '+' : '−'}${money(Math.abs(s.value))}`)
  const table = (
    <table className="ce-table">
      <thead><tr><th scope="col">Step</th><th scope="col" className="num">Change</th><th scope="col" className="num">Running total</th></tr></thead>
      <tbody>{steps.map((s, i) => <tr key={i}><th scope="row">{s.label}</th><td className="num">{sign(s)}</td><td className="num">{money(s.to)}</td></tr>)}</tbody>
    </table>
  )
  return (
    <ChartFrame title="What changed since last month" summary={<div className="ce-story">{summary.map((p) => <p key={p}>{p}</p>)}</div>} table={table} actions={dimensionPicker}>
      <div className="ce-plot">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Waterfall from last month’s total to this month’s">
          {steps.map((s, i) => {
            const y0 = PAD.t + i * ROW
            const a = x(Math.min(s.from, s.to)); const b = x(Math.max(s.from, s.to))
            const cls = s.kind === 'start' || s.kind === 'end' ? 'total' : s.kind === 'other' ? 'other' : s.kind
            return (
              <g key={i} onPointerEnter={() => setHover(i)} onPointerLeave={() => setHover(null)} className={hover === i ? 'hl' : ''}>
                <rect className="ce-hit" x={0} y={y0} width={W} height={ROW} />
                <text className="ce-wf-label" x={PAD.l - 10} y={y0 + ROW / 2 + 4} textAnchor="end">{s.label.length > 26 ? `${s.label.slice(0, 25)}…` : s.label}</text>
                <rect className={`ce-wf ${cls}`} x={a} y={y0 + 5} width={Math.max(2, b - a)} height={ROW - 10} rx={3} />
                {i < steps.length - 1 && <line className="ce-wf-link" x1={x(s.to)} x2={x(s.to)} y1={y0 + ROW - 5} y2={y0 + ROW + 5} />}
                <text className="ce-wf-value" x={b + 6} y={y0 + ROW / 2 + 4}>{sign(s)}</text>
              </g>
            )
          })}
        </svg>
      </div>
    </ChartFrame>
  )
}
