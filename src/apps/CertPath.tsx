'use client'
import { useState } from 'react'
import Link from '../components/Link'
import { Field, OutputBox, Segmented, SourceLinks, ToolBar, type ToolProps } from './kit'
import { useLocalDraft } from './kit/local'
import { BY_ID, CERTS, LAST_CHECKED, ROLES, SOURCES } from './CertPath.data'
import { DEFAULTS, checks, csv, ics, markdown, plan, renewals, retired, usd, type Input } from './CertPath.logic'

const TOOL = 'cert-path-planner'
const SAMPLE: Input = { role: 'seceng', extra: ['tf'], skip: [], held: [{ id: 'az900', earned: '2023-03-14' }, { id: 'secplus', earned: '2024-09-02' }, { id: 'az104', earned: '2026-02-20' }], hoursPerWeek: 6, start: '2027-01-04', buffer: 1 }
const VENDORS = [...new Set(CERTS.map((c) => c.vendor))]

export default function CertPath(_: ToolProps) {
  // Certifications held are personal, so the plan stays in this browser.
  const [i, setI, clear] = useLocalDraft<Input>(TOOL, DEFAULTS)
  const [out, setOut] = useState<'md' | 'ics' | 'csv'>('md')
  const [addHeld, setAddHeld] = useState('')
  const [addExtra, setAddExtra] = useState('')
  const set = (x: Partial<Input>) => setI({ ...i, ...x })
  const p = plan(i)
  const r = renewals(i)
  const tips = checks(i)
  const todayIso = new Date().toISOString().slice(0, 10)
  const role = ROLES.find((x) => x.id === i.role) ?? ROLES[0]
  const certOptions = (exclude: string[]) => VENDORS.map((v) => <optgroup key={v} label={v}>{CERTS.filter((c) => c.vendor === v && !exclude.includes(c.id)).map((c) => <option key={c.id} value={c.id}>{c.code}{c.code !== c.name ? ` ${c.name}` : ''}{c.retires ? ` (${retired(c, todayIso) ? 'retired' : 'retiring'})` : ''}</option>)}</optgroup>)
  const value = out === 'md' ? markdown(i) : out === 'ics' ? ics(i) : csv(i)

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => setI(SAMPLE)} onClear={clear} />
      <div className="tool-grid">
        <Field label="Role you’re aiming for">{(id) => <select id={id} value={i.role} onChange={(e) => set({ role: e.target.value, skip: [] })}>{ROLES.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>}</Field>
        <Field label="Study hours a week">{(id) => <input id={id} className="mono" type="number" min={1} max={40} value={i.hoursPerWeek} onChange={(e) => set({ hoursPerWeek: Math.min(40, Math.max(1, Number(e.target.value) || 1)) })} />}</Field>
        <Field label="Start" hint="Blank means today.">{(id) => <input id={id} type="date" value={i.start} onChange={(e) => set({ start: e.target.value })} />}</Field>
        <Field label="Break between exams (weeks)">{(id) => <input id={id} className="mono" type="number" min={0} max={12} value={i.buffer} onChange={(e) => set({ buffer: Math.min(12, Math.max(0, Number(e.target.value) || 0)) })} />}</Field>
      </div>
      <p className="note">{role.why}</p>

      <h3>Certifications you hold</h3>
      {i.held.length > 0 && (
        <div className="table-wrap"><table className="result compact rt-edit">
          <thead><tr><th>Certification</th><th>Earned or last renewed</th><th>Renewal</th><th><span className="sr-only">Actions</span></th></tr></thead>
          <tbody>{i.held.map((h, k) => (
            <tr key={h.id}>
              <td>{BY_ID[h.id]?.code} {BY_ID[h.id]?.name}</td>
              <td><input aria-label="Earned" type="date" value={h.earned} onChange={(e) => set({ held: i.held.map((x, j) => (j === k ? { ...x, earned: e.target.value } : x)) })} /></td>
              <td>{BY_ID[h.id] && retired(BY_ID[h.id], todayIso) ? 'Retired: can’t be renewed' : BY_ID[h.id]?.renewal.years ? `Every ${BY_ID[h.id].renewal.years === 1 ? 'year' : `${BY_ID[h.id].renewal.years} years`}` : 'Doesn’t expire'}</td>
              <td><button type="button" className="btn ghost sm" aria-label="Remove" onClick={() => set({ held: i.held.filter((_, j) => j !== k) })}>✕</button></td>
            </tr>
          ))}</tbody>
        </table></div>
      )}
      <div className="btn-row">
        <select aria-label="Add a certification you hold" value={addHeld} onChange={(e) => setAddHeld(e.target.value)}><option value="">Choose a certification…</option>{certOptions(i.held.map((h) => h.id))}</select>
        <button type="button" className="btn ghost sm" disabled={!addHeld} onClick={() => { set({ held: [...i.held, { id: addHeld, earned: new Date().toISOString().slice(0, 10) }] }); setAddHeld('') }}>+ I hold this</button>
      </div>

      <h3>Your plan</h3>
      {p.steps.length > 0 ? (
        <>
          <div className="stat-row">
            <div className="stat"><span>Certifications</span><strong>{p.steps.length}</strong></div>
            <div className="stat"><span>Study hours</span><strong>{p.hours}</strong></div>
            <div className="stat"><span>Finished by</span><strong>{p.end}</strong></div>
            <div className="stat"><span>Exam fees (approx.)</span><strong>{usd(p.fees)}</strong></div>
          </div>
          <ol className="cp-steps">
            {p.steps.map((s) => (
              <li key={s.cert.id} className={`cp-step lvl${s.cert.level}`}>
                <div className="cp-head"><strong>{s.cert.code}</strong> <span>{s.cert.name}</span> <span className="muted">{s.cert.vendor}</span>
                  {role.path.includes(s.cert.id) && <button type="button" className="linkish cp-skip" onClick={() => set({ skip: [...i.skip, s.cert.id] })}>Skip</button>}
                  {i.extra.includes(s.cert.id) && <button type="button" className="linkish cp-skip" onClick={() => set({ extra: i.extra.filter((x) => x !== s.cert.id) })}>Remove</button>}
                </div>
                <div className="cp-meta">Study {s.from} → exam by <strong>{s.exam}</strong> · ~{s.cert.hours} hours over {s.weeks} week{s.weeks === 1 ? '' : 's'} · ~{usd(s.cert.fee)} · {s.cert.renewal.years ? `renew every ${s.cert.renewal.years === 1 ? 'year' : `${s.cert.renewal.years} years`}` : 'no renewal'}</div>
                {s.cert.note && <div className="cp-note">{s.cert.note}</div>}
              </li>
            ))}
          </ol>
        </>
      ) : <p className="note">Nothing left on this path.</p>}
      <div className="btn-row">
        <select aria-label="Add another certification to the plan" value={addExtra} onChange={(e) => setAddExtra(e.target.value)}><option value="">Add another certification…</option>{certOptions([...i.held.map((h) => h.id), ...p.steps.map((s) => s.cert.id), ...CERTS.filter((c) => retired(c, todayIso)).map((c) => c.id)])}</select>
        <button type="button" className="btn ghost sm" disabled={!addExtra} onClick={() => { set({ extra: [...i.extra, addExtra], skip: i.skip.filter((x) => x !== addExtra) }); setAddExtra('') }}>+ Add to plan</button>
        {i.skip.length > 0 && <button type="button" className="btn ghost sm" onClick={() => set({ skip: [] })}>Restore skipped ({i.skip.length})</button>}
      </div>

      {r.length > 0 && (
        <>
          <h3>Renewals coming up</h3>
          <div className="table-wrap"><table className="result compact">
            <thead><tr><th>Due</th><th>Certification</th><th>How</th></tr></thead>
            <tbody>{r.slice(0, 12).map((x, k) => <tr key={k}><td>{x.due}</td><td>{x.code}{x.source === 'plan' ? ' (planned)' : ''}</td><td>{x.how}</td></tr>)}</tbody>
          </table></div>
        </>
      )}

      <h3>Checks</h3>
      <ul className="itb-checks">{tips.map((a, k) => <li key={k} className={a.level}>{a.text}</li>)}</ul>

      <div className="field"><span className="field-label">Output</span>
        <Segmented label="Output" value={out} onChange={(v) => setOut(v as typeof out)} options={[{ value: 'md', label: 'Plan (Markdown)' }, { value: 'ics', label: 'Calendar (exams and renewals)' }, { value: 'csv', label: 'CSV' }]} />
      </div>
      <OutputBox tool={TOOL} label={out === 'md' ? 'Markdown' : out === 'ics' ? 'iCalendar' : 'CSV'} value={value} filename={out === 'md' ? 'certification-plan.md' : out === 'ics' ? 'certification-plan.ics' : 'certification-plan.csv'} mime={out === 'md' ? 'text/markdown' : out === 'ics' ? 'text/calendar' : 'text/csv'} minRows={10} />
      <p className="note">Exam codes and renewal rules checked {LAST_CHECKED}; vendors retire and replace exams often, so confirm before booking. Fees are approximate US list prices and differ in the UK and with vouchers. Study hours are typical, not vendor figures. Runs in your browser; kept only on this device.<SourceLinks sources={SOURCES} /></p>
      <p className="note">Related: map your team’s skills with the <Link href="/apps/skills-matrix">skills matrix</Link>, and prepare for the interview with the <Link href="/apps/interview-question-bank">interview question bank</Link>.</p>
    </div>
  )
}
