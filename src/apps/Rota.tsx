'use client'
import { useState } from 'react'
import Link from '../components/Link'
import { Check, Field, OutputBox, Segmented, ToolBar, type ToolProps } from './kit'
import { useLocalDraft } from './kit/local'
import { EMPTY, SAMPLE, build, checks, csv, ics, kindOf, markdown, type Person, type Plan } from './Rota.logic'

const TOOL = 'oncall-rota-planner'
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export default function Rota(_: ToolProps) {
  // Names and leave dates are personal, so they stay in this browser.
  const [p, setP, clear] = useLocalDraft<Plan>(TOOL, EMPTY)
  const [out, setOut] = useState<'ics' | 'md' | 'csv'>('ics')
  const set = (x: Partial<Plan>) => setP({ ...p, ...x })
  const setPerson = (i: number, x: Partial<Person>) => set({ people: p.people.map((q, k) => (k === i ? { ...q, ...x } : q)) })
  const { shifts, stats } = build(p)
  const tips = checks(p)
  const startDow = p.start ? DOW[new Date(`${p.start}T00:00:00Z`).getUTCDay()] : ''
  const money = (n: number) => `£${n.toLocaleString('en-GB')}`
  const totalCost = stats.reduce((s, x) => s + x.cost, 0)
  const value = out === 'ics' ? ics(p) : out === 'md' ? markdown(p) : csv(p)

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => setP(SAMPLE)} onClear={clear} />
      <div className="tool-grid">
        <Field label="Team">{(id) => <input id={id} value={p.team} placeholder="Platform" onChange={(e) => set({ team: e.target.value })} />}</Field>
        <Field label="First day" hint={startDow ? `A ${startDow}. Most rotas hand over on a weekday morning.` : 'Usually a Monday.'}>{(id) => <input id={id} type="date" value={p.start} onChange={(e) => set({ start: e.target.value })} />}</Field>
        <Field label="Weeks to plan">{(id) => <input id={id} className="mono" type="number" min={1} max={104} value={p.weeks} onChange={(e) => set({ weeks: Math.min(104, Math.max(1, Number(e.target.value) || 1)) })} />}</Field>
        <Field label="Rotation length (days)">{(id) => <input id={id} className="mono" type="number" min={1} max={28} value={p.days} onChange={(e) => set({ days: Math.min(28, Math.max(1, Number(e.target.value) || 1)) })} />}</Field>
        <Field label="Handover time">{(id) => <input id={id} type="time" value={p.handover} onChange={(e) => set({ handover: e.target.value || '09:00' })} />}</Field>
        <div><Check label="Secondary (backup) on call" hint="Last week’s primary is preferred as secondary." checked={p.secondary} onChange={(v) => set({ secondary: v })} /></div>
      </div>

      <h3>People</h3>
      <div className="table-wrap"><table className="result compact rt-edit">
        <thead><tr><th>Name</th><th>Away (dates or ranges)</th><th><span className="sr-only">Actions</span></th></tr></thead>
        <tbody>{p.people.map((x, i) => (
          <tr key={i}>
            <td><input aria-label="Name" value={x.name} onChange={(e) => setPerson(i, { name: e.target.value })} /></td>
            <td><input aria-label="Away" className="mono" value={x.away} placeholder="2027-02-15..2027-02-19, 2027-03-01" onChange={(e) => setPerson(i, { away: e.target.value })} /></td>
            <td><button type="button" className="btn ghost sm" aria-label={`Remove ${x.name}`} onClick={() => set({ people: p.people.filter((_, k) => k !== i) })}>✕</button></td>
          </tr>
        ))}</tbody>
      </table></div>
      <button type="button" className="btn ghost sm" onClick={() => set({ people: [...p.people, { name: `Person ${p.people.length + 1}`, away: '' }] })}>+ Add a person</button>

      <details className="mb-small">
        <summary>On-call allowance (optional)</summary>
        <div className="tool-grid">
          <Field label="Weekday (£ a day)">{(id) => <input id={id} className="mono" type="number" min={0} value={p.rateWeekday} onChange={(e) => set({ rateWeekday: Math.max(0, Number(e.target.value) || 0) })} />}</Field>
          <Field label="Weekend day (£)">{(id) => <input id={id} className="mono" type="number" min={0} value={p.rateWeekend} onChange={(e) => set({ rateWeekend: Math.max(0, Number(e.target.value) || 0) })} />}</Field>
          <Field label="Bank holiday (£)">{(id) => <input id={id} className="mono" type="number" min={0} value={p.rateBank} onChange={(e) => set({ rateBank: Math.max(0, Number(e.target.value) || 0) })} />}</Field>
        </div>
      </details>

      {shifts.length > 0 && (
        <>
          <h3>Rota</h3>
          <div className="table-wrap"><table className="result compact">
            <thead><tr><th>From</th><th>To</th><th>Primary</th>{p.secondary && <th>Secondary</th>}<th>Days</th></tr></thead>
            <tbody>{shifts.map((s, i) => (
              <tr key={i} className={!s.primary || (p.secondary && !s.secondary) ? 'on' : ''}>
                <td>{s.from}</td><td>{s.to}</td>
                <td className={s.primary ? '' : 'bad'}>{s.primary ?? 'Uncovered'}</td>
                {p.secondary && <td className={s.secondary ? '' : 'bad'}>{s.secondary ?? 'Uncovered'}</td>}
                <td><span className="rota-days">{s.dates.map((d) => { const k = kindOf(new Date(`${d}T00:00:00Z`)); return <span key={d} className={`rota-d ${k}`} title={`${d}${k === 'bank' ? ' (bank holiday)' : ''}`} /> })}</span></td>
              </tr>
            ))}</tbody>
          </table></div>
          <p className="note"><span className="rota-d weekday" /> weekday <span className="rota-d weekend" /> weekend <span className="rota-d bank" /> bank holiday (England and Wales). Weekends count 1.5 and bank holidays 2 when balancing load.</p>

          <h3>Fairness</h3>
          <div className="table-wrap"><table className="result compact">
            <thead><tr><th>Person</th><th>Primary</th><th>Secondary</th><th>Weekend days</th><th>Bank holidays</th><th>Weighted load</th>{totalCost > 0 && <th>Allowance</th>}</tr></thead>
            <tbody>{stats.map((s) => (
              <tr key={s.name}><td>{s.name}</td><td>{s.primary}</td><td>{s.secondary}</td><td>{s.weekend}</td><td>{s.bank}</td><td>{s.load}</td>{totalCost > 0 && <td>{money(s.cost)}</td>}</tr>
            ))}</tbody>
          </table></div>
          {totalCost > 0 && <p className="note">Primary allowance for the period: {money(totalCost)}. Secondary cover is often paid at a lower rate; add it if yours is.</p>}
        </>
      )}

      <h3>Checks</h3>
      <ul className="itb-checks">{tips.map((t, i) => <li key={i} className={t.level}>{t.text}</li>)}</ul>

      <div className="field"><span className="field-label">Output</span>
        <Segmented label="Output" value={out} onChange={(v) => setOut(v as typeof out)} options={[{ value: 'ics', label: 'Calendar (ICS)' }, { value: 'md', label: 'Markdown' }, { value: 'csv', label: 'CSV' }]} />
      </div>
      <OutputBox tool={TOOL} label={out === 'ics' ? 'iCalendar' : out === 'md' ? 'Markdown' : 'CSV'} value={value} filename={out === 'ics' ? 'oncall-rota.ics' : out === 'md' ? 'oncall-rota.md' : 'oncall-rota.csv'} mime={out === 'ics' ? 'text/calendar' : out === 'md' ? 'text/markdown' : 'text/csv'} minRows={10} />
      <p className="note">Import the ICS into Outlook or Google Calendar, or subscribe a shared calendar to it. Bank holidays are for England and Wales, 2026 and 2027. Runs in your browser; names and leave are kept only on this device.</p>
      <p className="note">Related: set response targets with the <Link href="/apps/incident-priority-matrix">incident priority matrix</Link> and agree what on-call covers in an <Link href="/apps/sla-ola-builder">SLA and OLAs</Link>.</p>
    </div>
  )
}
