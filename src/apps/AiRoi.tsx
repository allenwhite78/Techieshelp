'use client'
import { useState } from 'react'
import Link from '../components/Link'
import { Field, OutputBox, SourceLinks, ToolBar, useUrlState, type ToolProps } from './kit'
import { ADOPT_GRID, DEFAULTS, LAST_CHECKED, PRESETS, SOURCES, checks, csv, fmtMoney, grid, hourly, summary, tornado, type Inputs, type Month } from './AiRoi.logic'

const TOOL = 'ai-roi-calculator'

function Chart({ ms, c }: { ms: Month[]; c: string }) {
  const W = 640, H = 220, L = 70, R = 12, T = 12, B = 28
  const vals = ms.map((m) => m.cum)
  const min = Math.min(0, ...vals), max = Math.max(0, ...vals)
  const x = (i: number) => L + (i * (W - L - R)) / Math.max(1, ms.length - 1)
  const y = (v: number) => T + ((max - v) * (H - T - B)) / Math.max(1, max - min)
  const step = ms.length > 24 ? 6 : 3
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="bc-chart" role="img" aria-label="Cumulative net value by month">
      {[min, (min + max) / 2, max].map((t, i) => <g key={i}><line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke="currentColor" opacity={0.12} /><text x={L - 6} y={y(t) + 4} textAnchor="end" fontSize="11" fill="currentColor" opacity={0.7}>{fmtMoney(t, c)}</text></g>)}
      <line x1={L} x2={W - R} y1={y(0)} y2={y(0)} stroke="currentColor" opacity={0.5} />
      {ms.map((m, i) => (m.m % step === 0 ? <text key={i} x={x(i)} y={H - 8} textAnchor="middle" fontSize="11" fill="currentColor" opacity={0.7}>M{m.m}</text> : null))}
      <polyline fill="none" stroke="var(--lime)" strokeWidth={2.5} points={vals.map((v, i) => `${x(i)},${y(v)}`).join(' ')} />
    </svg>
  )
}

export default function AiRoi({ query }: ToolProps) {
  const [s, set, reset] = useUrlState(DEFAULTS, query)
  const [salary, setSalary] = useState({ pay: 45000, on: 25, hrs: 1650 })
  const r = summary(s)
  const g = grid(s)
  const t = tornado(s)
  const maxSwing = Math.max(1, ...t.map((x) => Math.max(Math.abs(x.lo), Math.abs(x.hi))))
  const warn = checks(s)
  const preset = PRESETS.find((p) => p.key === s.preset)
  const c = s.currency
  const num = (k: keyof Inputs, label: string, hint?: React.ReactNode, step: number | string = 'any', max?: number) => (
    <Field label={label} hint={hint}>{(id) => <input id={id} className="mono" type="number" min={0} max={max} step={step} value={s[k] as number} onChange={(e) => set({ [k]: Math.max(0, Math.min(max ?? Infinity, Number(e.target.value) || 0)) } as Partial<Inputs>)} />}</Field>
  )
  const year = Math.min(12, r.ms.length)
  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => reset(DEFAULTS)} share />
      <h3>Licences</h3>
      <div className="tool-grid">
        <Field label="Product" hint={preset ? `${preset.note} Last checked ${LAST_CHECKED}.` : 'Enter your own price'}>{(id) => <select id={id} value={s.preset} onChange={(e) => { const p = PRESETS.find((x) => x.key === e.target.value); set(p ? { preset: p.key, price: p.price } : { preset: 'custom' }) }}>{PRESETS.map((p) => <option key={p.key} value={p.key}>{p.label} ({p.currency}{p.price})</option>)}<option value="custom">Other / custom</option></select>}</Field>
        <Field label="Currency">{(id) => <select id={id} value={c} onChange={(e) => set({ currency: e.target.value })}><option>£</option><option>$</option><option>€</option></select>}</Field>
        {num('price', `Price per user per month (${c})`)}
        {num('users', 'Licensed users', undefined, 1)}
      </div>
      <h3>Use and time saved</h3>
      <div className="tool-grid">
        {num('adoption', 'Active users (%)', 'Share of licensed users using it weekly, once settled', 1, 100)}
        {num('ramp', 'Months to reach that', 'Adoption grows evenly over this period', 1)}
        {num('hours', 'Hours saved a week per active user', 'Use pilot measurements where you can')}
        {num('realise', 'Time turned into value (%)', 'Freed time that goes into useful work', 1, 100)}
        {num('rate', `Loaded hourly cost (${c})`, 'Salary plus employer costs, per working hour')}
        {num('weeks', 'Working weeks a year', 'After holidays and absence', 1)}
      </div>
      <details className="mb-small">
        <summary>Work out the hourly cost from a salary</summary>
        <div className="tool-grid">
          <Field label={`Average salary (${c})`}>{(id) => <input id={id} className="mono" type="number" min={0} value={salary.pay} onChange={(e) => setSalary({ ...salary, pay: Number(e.target.value) || 0 })} />}</Field>
          <Field label="Employer on-costs (%)" hint="Employer NI, pension and benefits; 20–30% is typical in the UK">{(id) => <input id={id} className="mono" type="number" min={0} value={salary.on} onChange={(e) => setSalary({ ...salary, on: Number(e.target.value) || 0 })} />}</Field>
          <Field label="Working hours a year">{(id) => <input id={id} className="mono" type="number" min={1} value={salary.hrs} onChange={(e) => setSalary({ ...salary, hrs: Number(e.target.value) || 0 })} />}</Field>
          <div className="field"><span className="field-label">Hourly cost</span><button type="button" className="btn sm" onClick={() => set({ rate: Math.round(hourly(salary.pay, salary.on, salary.hrs) * 100) / 100 })}>Use {c}{hourly(salary.pay, salary.on, salary.hrs).toFixed(2)}</button></div>
        </div>
      </details>
      <h3>Other costs</h3>
      <div className="tool-grid">
        {num('oneOff', `One-off costs (${c})`, 'Training, pilot, data access clean-up, change management', 500)}
        {num('ongoing', `Running costs per year (${c})`, 'Admin time, governance, champions, extra usage billing', 500)}
        {num('horizon', 'Months to model', undefined, 1, 120)}
      </div>

      <div className="stat-row">
        <div className="stat"><span className="stat-label">Net value over {s.horizon} months</span><span className={`stat-value mono${r.net < 0 ? ' bad' : ''}`}>{fmtMoney(r.net, c)}</span></div>
        <div className="stat"><span className="stat-label">Return on cost</span><span className={`stat-value mono${r.roi < 0 ? ' bad' : ''}`}>{(r.roi * 100).toFixed(0)}%</span></div>
        <div className="stat"><span className="stat-label">Payback</span><span className="stat-value mono">{r.payback === null ? 'Not reached' : `Month ${r.payback}`}</span></div>
        <div className="stat"><span className="stat-label">Break-even saving</span><span className="stat-value mono">{Number.isFinite(r.breakEvenHours) ? `${(r.breakEvenHours * 60).toFixed(0)} min/week` : '–'}</span></div>
      </div>
      <p className="muted" style={{ fontSize: 14 }}>
        Once settled, it costs {fmtMoney(r.yearCost, c)} a year and returns about {fmtMoney(r.yearValue, c)}. Each active user has to save about {Number.isFinite(r.breakEvenMinsPerDay) ? `${r.breakEvenMinsPerDay.toFixed(0)} minutes a working day` : '–'} to cover the cost; you’re assuming {(s.hours * 60 / 5).toFixed(0)}.
        The real cost per active user is {fmtMoney(r.costPerActive, c)} a month, because licences for inactive users still have to be paid for.
      </p>
      {warn.length > 0 && <ul className="itb-checks">{warn.map((w, i) => <li key={i} className={w.level}>{w.text}</li>)}</ul>}

      <h3>Cumulative net value</h3>
      <Chart ms={r.ms} c={c} />

      <h3>What if? Net value over {s.horizon} months</h3>
      <div className="table-wrap"><table className="result compact">
        <thead><tr><th>Hours saved a week</th>{ADOPT_GRID.map((a) => <th key={a}>{a}% active</th>)}</tr></thead>
        <tbody>{g.map((row) => (
          <tr key={row.h} className={row.h === s.hours ? 'on' : undefined}>
            <td><button type="button" className="linkish" onClick={() => set({ hours: row.h })}>{row.h}</button></td>
            {row.cells.map((cell) => <td key={cell.a} className="mono" style={{ color: cell.net < 0 ? 'var(--rose)' : 'var(--lime)' }}>{fmtMoney(cell.net, c)}</td>)}
          </tr>
        ))}</tbody>
      </table></div>

      <h3>What matters most</h3>
      <p className="muted" style={{ fontSize: 14 }}>Change in net value if each input is 25% lower (left) or higher (right). Hours saved, adoption, value share and hourly cost multiply together, so each moves the answer by the same amount. Measure the top items in a pilot before buying at scale.</p>
      <div className="roi-tornado">
        {t.map((x) => (
          <div key={x.k} className="roi-row">
            <span>{x.label}</span>
            <div className="roi-bar">
              {[x.lo, x.hi].map((v, i) => <i key={i} style={{ left: v < 0 ? `${50 - (Math.abs(v) / maxSwing) * 50}%` : '50%', width: `${(Math.abs(v) / maxSwing) * 50}%`, background: v < 0 ? 'var(--rose)' : 'var(--lime)' }} title={fmtMoney(v, c)} />)}
            </div>
            <span className="mono">{fmtMoney(x.lo, c)} / {fmtMoney(x.hi, c)}</span>
          </div>
        ))}
      </div>

      <h3>Month by month</h3>
      <div className="table-wrap"><table className="result compact">
        <thead><tr><th>Month</th><th>Active</th><th>Cost</th><th>Value</th><th>Cumulative</th></tr></thead>
        <tbody>{r.ms.slice(0, year).map((m) => <tr key={m.m}><td>{m.m}</td><td className="mono">{(m.adoption * 100).toFixed(0)}%</td><td className="mono">{fmtMoney(m.cost, c)}</td><td className="mono">{fmtMoney(m.value, c)}</td><td className="mono" style={{ color: m.cum < 0 ? 'var(--rose)' : undefined }}>{fmtMoney(m.cum, c)}</td></tr>)}</tbody>
      </table></div>
      <OutputBox tool={TOOL} label="All months (CSV)" value={csv(s)} filename="ai-roi.csv" mime="text/csv" minRows={4} />

      <p className="note">Value = active users × hours saved × working weeks × share turned into value × loaded hourly cost. It counts productive time, not cash: unless freed time is used for work that earns or saves money, the finance team will treat it as a soft benefit. Licence prices are list examples, last checked {LAST_CHECKED}; check your agreement. For a full option comparison with NPV, use the <Link href="/apps/business-case-builder">business case builder</Link>.<SourceLinks sources={SOURCES} /></p>
    </div>
  )
}
