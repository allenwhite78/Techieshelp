'use client'
/**
 * The cockpit's main chart: daily cost this month, last month behind it (aligned by day of month), the forecast
 * band to month end, and unusual days marked (click one to open it). 2px lines, a crosshair with a tooltip.
 */
import { useMemo, useRef, useState } from 'react'
import type { Day } from '../../analysis'
import type { Anomaly, Forecast } from '../../insights'
import type { Annotation } from '../../business'
import ChartFrame, { Tip } from './ChartFrame'

type Props = {
  current: Day[]
  previous: Day[]
  forecast: Forecast
  anomalies: Anomaly[]
  /** The reader's notes this month, drawn as dotted markers. */
  notes?: Annotation[]
  currentLabel: string
  previousLabel?: string
  money: (n: number) => string
  onDay: (day: string) => void
}

const W = 760
const H = 260
const PAD = { l: 64, r: 16, t: 14, b: 28 }

export default function TrendChart({ current, previous, forecast, anomalies, notes = [], currentLabel, previousLabel, money, onDay }: Props) {
  const [hover, setHover] = useState<number | null>(null)
  const [width, setWidth] = useState(W)
  const box = useRef<SVGSVGElement>(null)
  const dom = (d: string) => Number(d.slice(8, 10))
  const days = useMemo(() => {
    const last = current.at(-1)?.day ?? forecast.projected.at(-1)?.day
    return last ? Number((forecast.projected.at(-1)?.day ?? last).slice(8, 10)) : 31
  }, [current, forecast])
  const max = Math.max(1, ...current.map((d) => d.cost), ...previous.map((d) => d.cost), ...forecast.projected.map((d) => d.high)) * 1.08
  const x = (n: number) => PAD.l + ((n - 1) / Math.max(1, days - 1)) * (W - PAD.l - PAD.r)
  const y = (v: number) => PAD.t + (1 - v / max) * (H - PAD.t - PAD.b)
  const path = (pts: Day[]) => pts.map((p, i) => `${i ? 'L' : 'M'}${x(dom(p.day)).toFixed(1)},${y(p.cost).toFixed(1)}`).join('')
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => max * t)
  const anomalyByDay = new Map<string, Anomaly[]>()
  for (const a of anomalies) anomalyByDay.set(a.day, [...(anomalyByDay.get(a.day) ?? []), a])
  const lastObs = current.at(-1)
  const band = forecast.projected.length && lastObs
    ? `M${x(dom(lastObs.day))},${y(lastObs.cost)}` + forecast.projected.map((p) => `L${x(dom(p.day))},${y(p.high)}`).join('') + [...forecast.projected].reverse().map((p) => `L${x(dom(p.day))},${y(p.low)}`).join('') + 'Z'
    : ''
  const fLine = forecast.projected.length && lastObs ? path([lastObs, ...forecast.projected]) : ''

  function move(e: React.PointerEvent<SVGSVGElement>) {
    const r = box.current!.getBoundingClientRect()
    setWidth(r.width)
    const px = ((e.clientX - r.left) / r.width) * W
    const n = Math.round(1 + ((px - PAD.l) / (W - PAD.l - PAD.r)) * (days - 1))
    setHover(n >= 1 && n <= days ? n : null)
  }
  const at = (list: Day[], n: number) => list.find((d) => dom(d.day) === n)
  const hc = hover ? at(current, hover) : undefined
  const hp = hover ? at(previous, hover) : undefined
  const hf = hover ? forecast.projected.find((d) => dom(d.day) === hover) : undefined
  const ha = hc ? anomalyByDay.get(hc.day) : undefined

  const summary = (
    <p>
      {forecast.complete ? `${currentLabel} cost ${money(forecast.total)}.` : `${currentLabel} so far: ${money(forecast.observed)}. Estimated month end: ${money(forecast.total)} (likely between ${money(forecast.low)} and ${money(forecast.high)}).`}
      {anomalies.length > 0 && ` ${anomalies.length} unusual day${anomalies.length === 1 ? '' : 's'} marked.`}
    </p>
  )
  const table = (
    <table className="ce-table">
      <thead><tr><th scope="col">Day</th><th scope="col" className="num">{currentLabel}</th>{previousLabel && <th scope="col" className="num">{previousLabel}</th>}<th scope="col">Note</th></tr></thead>
      <tbody>
        {Array.from({ length: days }, (_, i) => i + 1).map((n) => {
          const c = at(current, n); const p = at(previous, n); const f = forecast.projected.find((d) => dom(d.day) === n)
          return <tr key={n}><th scope="row">{n}</th><td className="num">{c ? money(c.cost) : f ? `${money(f.cost)} (estimate)` : '–'}</td>{previousLabel && <td className="num">{p ? money(p.cost) : '–'}</td>}<td>{[c && anomalyByDay.has(c.day) ? 'Unusual' : '', ...notes.filter((x) => dom(x.day) === n).map((x) => x.text)].filter(Boolean).join('; ')}</td></tr>
        })}
      </tbody>
    </table>
  )

  return (
    <ChartFrame title={`Daily cost, ${currentLabel}${previousLabel ? ` and ${previousLabel}` : ''}`} summary={summary} table={table}>
      <div className="ce-legend" aria-hidden="true">
        <span><i className="ce-key line s1" />{currentLabel}</span>
        {previousLabel && <span><i className="ce-key line prev" />{previousLabel}</span>}
        {!forecast.complete && <span><i className="ce-key band" />Estimate to month end</span>}
        {anomalies.length > 0 && <span><i className="ce-key dot" />Unusual day</span>}
        {notes.length > 0 && <span><i className="ce-key note" />Your note</span>}
      </div>
      <div className="ce-plot">
        <svg ref={box} viewBox={`0 0 ${W} ${H}`} role="group" aria-label={`Daily cost chart for ${currentLabel}. Unusual days are buttons; the table view lists every day.`} onPointerMove={move} onPointerLeave={() => setHover(null)}>
          {ticks.map((t) => <g key={t}><line className="ce-grid" x1={PAD.l} x2={W - PAD.r} y1={y(t)} y2={y(t)} /><text className="ce-axis" x={PAD.l - 8} y={y(t) + 4} textAnchor="end">{money(t).replace(/\.\d\d$/, '')}</text></g>)}
          {[1, 8, 15, 22, days].map((n) => <text key={n} className="ce-axis" x={x(n)} y={H - 8} textAnchor="middle">{n}</text>)}
          {band && <path className="ce-band" d={band} />}
          {previous.length > 0 && <path className="ce-line prev" d={path(previous)} />}
          {fLine && <path className="ce-line s1 est" d={fLine} />}
          {current.length > 0 && <path className="ce-line s1" d={path(current)} />}
          {notes.map((n) => (
            <g key={n.id}>
              <line className="ce-note-mark" x1={x(dom(n.day))} x2={x(dom(n.day))} y1={PAD.t} y2={H - PAD.b} />
              <text className="ce-axis" x={x(dom(n.day))} y={PAD.t - 2} textAnchor="middle" aria-hidden="true">📌</text>
            </g>
          ))}
          {hover && <line className="ce-cross" x1={x(hover)} x2={x(hover)} y1={PAD.t} y2={H - PAD.b} />}
          {current.filter((d) => anomalyByDay.has(d.day)).map((d) => (
            <g key={d.day} className="ce-anomaly" role="button" tabIndex={0} aria-label={`Unusual day ${d.day}, ${money(d.cost)}. Open`} onClick={() => onDay(d.day)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onDay(d.day) } }}>
              <circle cx={x(dom(d.day))} cy={y(d.cost)} r={12} className="ce-hit" />
              <circle cx={x(dom(d.day))} cy={y(d.cost)} r={5} />
            </g>
          ))}
        </svg>
        {hover && (hc || hp || hf) && (
          <Tip x={(x(hover) / W) * width} y={20} width={width}>
            <b>Day {hover}</b>
            {hc && <div>{currentLabel}: {money(hc.cost)}</div>}
            {hf && !hc && <div>Estimate: {money(hf.cost)}</div>}
            {hp && previousLabel && <div className="muted">{previousLabel}: {money(hp.cost)}</div>}
            {ha && ha.map((a) => <div key={a.service} className="ce-tip-warn">⚠ {a.service}: {money(a.cost)}, usually about {money(a.expected)}</div>)}
            {notes.filter((n) => dom(n.day) === hover).map((n) => <div key={n.id}>📌 {n.text}</div>)}
          </Tip>
        )}
      </div>
    </ChartFrame>
  )
}
