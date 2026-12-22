'use client'
import { useState } from 'react'
import Link from '../components/Link'
import { Field, OutputBox, Segmented, ToolBar, type ToolProps } from './kit'
import { useLocalDraft } from './kit/local'
import { EMPTY, SAMPLE, SWITCH_MIN, analyse, checks, csv, gbp, hrs, markdown, months, summary, type Plan, type Task } from './Toil.logic'

const TOOL = 'toil-roi-calculator'

function Payback({ p }: { p: Plan }) {
  const s = summary(p)
  const H = 160, W = 680, L = 50, B = 24, N = 24
  const rate = p.rate
  const pts = Array.from({ length: N + 1 }, (_, m) => s.saved * rate * m - s.build * rate)
  const min = Math.min(0, ...pts), max = Math.max(1, ...pts)
  const x = (m: number) => L + ((W - L - 30) * m) / N
  const y = (v: number) => 10 + ((H - B - 10) * (max - v)) / (max - min || 1)
  return (
    <svg className="bc-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Cumulative net saving over 24 months; pays back in ${months(s.payback)}`}>
      <line x1={L} x2={W - 30} y1={y(0)} y2={y(0)} stroke="currentColor" opacity={0.3} />
      <polyline fill="none" stroke="#3fa86b" strokeWidth={2.5} points={pts.map((v, m) => `${x(m)},${y(v)}`).join(' ')} />
      {[0, 6, 12, 18, 24].map((m) => <text key={m} x={x(m)} y={H - 6} fontSize="11" textAnchor="middle" fill="currentColor" opacity={0.7}>{m === 0 ? 'Now' : `${m} mo`}</text>)}
      <text x={L - 6} y={y(max) + 4} fontSize="11" textAnchor="end" fill="currentColor" opacity={0.7}>{gbp(max)}</text>
      <text x={L - 6} y={y(min) + 4} fontSize="11" textAnchor="end" fill="currentColor" opacity={0.7}>{gbp(min)}</text>
      {s.payback !== null && s.payback <= N && <g><line x1={x(s.payback)} x2={x(s.payback)} y1={10} y2={H - B} stroke="#d9a441" strokeDasharray="4 3" /><text x={x(s.payback) + 4} y={20} fontSize="11" fill="#d9a441">pays back</text></g>}
    </svg>
  )
}

export default function Toil(_: ToolProps) {
  const [p, setP, clear] = useLocalDraft<Plan>(TOOL, EMPTY)
  const [out, setOut] = useState<'md' | 'csv'>('md')
  const set = (x: Partial<Plan>) => setP({ ...p, ...x })
  const setT = (i: number, x: Partial<Task>) => set({ tasks: p.tasks.map((t, k) => (k === i ? { ...t, ...x } : t)) })
  const rows = analyse(p)
  const s = summary(p)
  const tips = checks(p)
  const n = (v: number, on: (x: number) => void, label: string, max?: number) => <input aria-label={label} className="mono" type="number" min={0} max={max} step="any" value={v} onChange={(e) => on(Math.max(0, Math.min(max ?? Infinity, Number(e.target.value) || 0)))} />

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => setP(SAMPLE)} onClear={clear} />
      <div className="tool-grid">
        <Field label="Cost of an hour (£)" hint="Salary plus on-costs, roughly 1.3× salary ÷ 1,650 hours.">{(id) => <input id={id} className="mono" type="number" min={0} value={p.rate} onChange={(e) => set({ rate: Math.max(0, Number(e.target.value) || 0) })} />}</Field>
        <Field label="People in the team">{(id) => <input id={id} className="mono" type="number" min={1} value={p.teamSize} onChange={(e) => set({ teamSize: Math.max(1, Number(e.target.value) || 1) })} />}</Field>
        <Field label="Hours a week each">{(id) => <input id={id} className="mono" type="number" min={1} value={p.hoursPerWeek} onChange={(e) => set({ hoursPerWeek: Math.max(1, Number(e.target.value) || 1) })} />}</Field>
      </div>

      <h3>Manual tasks</h3>
      <div className="table-wrap"><table className="result compact rt-edit">
        <thead><tr><th>Task</th><th>Times a month</th><th>Minutes each</th><th>Error %</th><th>Minutes to fix an error</th><th>Interrupts?</th><th>Build (hours)</th><th>Automated %</th><th>Upkeep (h/month)</th><th><span className="sr-only">Actions</span></th></tr></thead>
        <tbody>{p.tasks.map((t, i) => (
          <tr key={i}>
            <td><input aria-label="Task" value={t.name} onChange={(e) => setT(i, { name: e.target.value })} /></td>
            <td>{n(t.perMonth, (v) => setT(i, { perMonth: v }), 'Times a month')}</td>
            <td>{n(t.minutes, (v) => setT(i, { minutes: v }), 'Minutes each')}</td>
            <td>{n(t.errorPct, (v) => setT(i, { errorPct: v }), 'Error percent', 100)}</td>
            <td>{n(t.fixMinutes, (v) => setT(i, { fixMinutes: v }), 'Minutes to fix')}</td>
            <td><input type="checkbox" aria-label="Interrupts other work" checked={t.interrupt} onChange={(e) => setT(i, { interrupt: e.target.checked })} /></td>
            <td>{n(t.buildHours, (v) => setT(i, { buildHours: v }), 'Build hours')}</td>
            <td>{n(t.coverage, (v) => setT(i, { coverage: v }), 'Automated percent', 100)}</td>
            <td>{n(t.upkeepHours, (v) => setT(i, { upkeepHours: v }), 'Upkeep hours')}</td>
            <td><button type="button" className="btn ghost sm" aria-label={`Remove ${t.name}`} onClick={() => set({ tasks: p.tasks.filter((_, k) => k !== i) })}>✕</button></td>
          </tr>
        ))}</tbody>
      </table></div>
      <button type="button" className="btn ghost sm" onClick={() => set({ tasks: [...p.tasks, { name: `Task ${p.tasks.length + 1}`, perMonth: 10, minutes: 15, errorPct: 0, fixMinutes: 0, buildHours: 8, upkeepHours: 0.5, coverage: 90, interrupt: false }] })}>+ Add a task</button>
      <p className="note">Interrupting tasks get {SWITCH_MIN} extra minutes a run for getting back into other work. Use 0.33 for quarterly tasks.</p>

      {rows.length > 0 && (
        <>
          <div className="stat-row">
            <div className="stat"><span>Toil now</span><strong className={s.toilPct > 0.5 ? 'bad' : ''}>{hrs(s.toil)} h/month ({Math.round(s.toilPct * 100)}%)</strong></div>
            <div className="stat"><span>After automation</span><strong>{hrs(s.after)} h/month ({Math.round(s.afterPct * 100)}%)</strong></div>
            <div className="stat"><span>Saved a year</span><strong>{gbp(s.savedYear)}</strong></div>
            <div className="stat"><span>Pays back in</span><strong>{months(s.payback)}</strong></div>
          </div>
          <Payback p={p} />
          <h3>Priorities</h3>
          <div className="table-wrap"><table className="result compact">
            <thead><tr><th>#</th><th>Task</th><th>Hours a month now</th><th>Saved a month</th><th>Build</th><th>Payback</th><th>Net year 1</th><th>Net 3 years</th></tr></thead>
            <tbody>{rows.map((r, i) => (
              <tr key={r.name + i} className={r.paybackMonths !== null && r.paybackMonths <= 6 ? 'on' : ''}>
                <td>{i + 1}</td><td>{r.name}</td><td>{hrs(r.hoursNow)}</td><td>{hrs(r.savedHours)} h · {gbp(r.savedMonthly)}</td><td>{r.buildHours} h</td>
                <td className={r.paybackMonths === null || r.paybackMonths > 36 ? 'bad' : ''}>{months(r.paybackMonths)}</td>
                <td className={r.net1 < 0 ? 'bad' : ''}>{gbp(r.net1)}</td><td>{gbp(r.net3)}</td>
              </tr>
            ))}</tbody>
          </table></div>
          <p className="note">Ranked by hours saved in a year per hour of build effort. Highlighted rows pay back within 6 months.</p>
        </>
      )}

      <h3>Checks</h3>
      <ul className="itb-checks">{tips.map((a, i) => <li key={i} className={a.level}>{a.text}</li>)}</ul>

      <div className="field"><span className="field-label">Output</span>
        <Segmented label="Output" value={out} onChange={(v) => setOut(v as typeof out)} options={[{ value: 'md', label: 'Business case' }, { value: 'csv', label: 'CSV' }]} />
      </div>
      <OutputBox tool={TOOL} label={out === 'md' ? 'Markdown' : 'CSV'} value={out === 'md' ? markdown(p) : csv(p)} filename={out === 'md' ? 'automation-business-case.md' : 'toil.csv'} mime={out === 'md' ? 'text/markdown' : 'text/csv'} minRows={10} />
      <p className="note">Runs in your browser; your task list is kept only on this device.</p>
      <p className="note">Related: weigh up AI tools with the <Link href="/apps/ai-roi-calculator">AI ROI calculator</Link>, and find out-of-hours toil with the <Link href="/apps/oncall-rota-planner">on-call rota planner</Link>.</p>
    </div>
  )
}
