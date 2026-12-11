'use client'
import { useState } from 'react'
import Link from '../components/Link'
import { Field, OutputBox, Segmented, ToolBar, type ToolProps } from './kit'
import { useLocalDraft } from './kit/local'
import { ROLES, type Kind, type Level } from './Interview.data'
import { DEFAULTS, MINUTES, bank, checks, pack, scoresheet, screen, suggest, timing, type Pack } from './Interview.logic'

const TOOL = 'interview-question-bank'
const KIND_LABEL: Record<Kind, string> = { technical: 'Technical', scenario: 'Scenario', behavioural: 'Behavioural' }

export default function Interview(_: ToolProps) {
  // Candidate and interviewer names stay in this browser.
  const [p, setP, clear] = useLocalDraft<Pack>(TOOL, DEFAULTS)
  const [out, setOut] = useState<'pack' | 'csv'>('pack')
  const [filter, setFilter] = useState<'all' | Kind>('all')
  const [open, setOpen] = useState<string>('')
  const set = (x: Partial<Pack>) => setP({ ...p, ...x })
  const qs = bank(p.role, p.level).filter((q) => filter === 'all' || q.kind === filter)
  const t = timing(p)
  const tips = checks(p)
  const toggle = (id: string) => set({ picked: p.picked.includes(id) ? p.picked.filter((x) => x !== id) : [...p.picked, id] })

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => setP({ ...DEFAULTS, role: 'cloud', level: 'mid', picked: suggest('cloud', 'mid', 60), candidate: 'Candidate A', interviewers: 'Priya, Tom' })} onClear={clear} />
      <div className="tool-grid">
        <Field label="Role">{(id) => <select id={id} value={p.role} onChange={(e) => set({ role: e.target.value, picked: [] })}>{Object.entries(ROLES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>}</Field>
        <div className="field"><span className="field-label">Level</span>
          <Segmented label="Level" value={p.level} onChange={(v) => set({ level: v as Level, picked: [] })} options={[{ value: 'junior', label: 'Junior' }, { value: 'mid', label: 'Mid' }, { value: 'senior', label: 'Senior' }]} />
        </div>
        <Field label="Interview length (minutes)">{(id) => <input id={id} className="mono" type="number" min={20} max={180} step={5} value={p.minutes} onChange={(e) => set({ minutes: Math.min(180, Math.max(20, Number(e.target.value) || 60)) })} />}</Field>
        <Field label="Interviewers" hint="Separated by commas.">{(id) => <input id={id} value={p.interviewers} onChange={(e) => set({ interviewers: e.target.value })} />}</Field>
        <Field label="Candidate (optional)">{(id) => <input id={id} value={p.candidate} onChange={(e) => set({ candidate: e.target.value })} />}</Field>
      </div>
      <div className="btn-row">
        <button type="button" className="btn sm" onClick={() => set({ picked: suggest(p.role, p.level, p.minutes) })}>Suggest a balanced set</button>
        {p.picked.length > 0 && <button type="button" className="btn ghost sm" onClick={() => set({ picked: [] })}>Clear selection</button>}
      </div>

      <div className="stat-row">
        <div className="stat"><span>Questions</span><strong>{t.count}</strong></div>
        <div className="stat"><span>Time needed</span><strong className={t.total > p.minutes ? 'bad' : ''}>{t.total} of {p.minutes} min</strong></div>
        <div className="stat"><span>Mix</span><strong>{t.mix.technical} / {t.mix.scenario} / {t.mix.behavioural}</strong></div>
      </div>
      <p className="note">Mix is technical / scenario / behavioural. Timing allows 10 minutes for introductions and the candidate’s questions.</p>

      <h3>Questions</h3>
      <div className="field"><span className="field-label">Show</span>
        <Segmented label="Show" value={filter} onChange={(v) => setFilter(v as typeof filter)} options={[{ value: 'all', label: 'All' }, { value: 'technical', label: 'Technical' }, { value: 'scenario', label: 'Scenario' }, { value: 'behavioural', label: 'Behavioural' }]} />
      </div>
      <ul className="iq-list">
        {qs.map((q) => (
          <li key={q.id} className={p.picked.includes(q.id) ? 'on' : ''}>
            <label className="iq-head">
              <input type="checkbox" checked={p.picked.includes(q.id)} onChange={() => toggle(q.id)} />
              <span>{q.q}</span>
              <span className={`iq-tag ${q.kind}`}>{KIND_LABEL[q.kind]} · {q.level} · {MINUTES[q.kind]} min</span>
            </label>
            <button type="button" className="linkish iq-more" aria-expanded={open === q.id} onClick={() => setOpen(open === q.id ? '' : q.id)}>{open === q.id ? 'Hide' : 'What a good answer covers'}</button>
            {open === q.id && (
              <div className="iq-good">
                <ul>{q.good.map((g) => <li key={g}>{g}</li>)}</ul>
                {q.flags?.length ? <p><strong>Watch for:</strong> {q.flags.join('; ')}</p> : null}
              </div>
            )}
          </li>
        ))}
      </ul>

      <h3>Your own questions</h3>
      {p.custom.map((c, i) => {
        const hits = screen(c.q)
        return (
          <div key={i} className="iq-custom">
            <Field label={`Question ${i + 1}`} hint={hits.length ? `Avoid: touches on ${hits.join(', ')}` : undefined}>{(id) => <input id={id} value={c.q} onChange={(e) => set({ custom: p.custom.map((x, k) => (k === i ? { ...x, q: e.target.value } : x)) })} />}</Field>
            <Field label="A good answer covers" hint="Points separated by semicolons.">{(id) => <input id={id} value={c.good} onChange={(e) => set({ custom: p.custom.map((x, k) => (k === i ? { ...x, good: e.target.value } : x)) })} />}</Field>
            <div className="btn-row">
              <select aria-label="Type" value={c.kind} onChange={(e) => set({ custom: p.custom.map((x, k) => (k === i ? { ...x, kind: e.target.value as Kind } : x)) })}>{Object.entries(KIND_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
              <button type="button" className="btn ghost sm" onClick={() => set({ custom: p.custom.filter((_, k) => k !== i) })}>Remove</button>
            </div>
          </div>
        )
      })}
      <button type="button" className="btn ghost sm" onClick={() => set({ custom: [...p.custom, { q: '', good: '', kind: 'technical' }] })}>+ Add your own question</button>

      <h3>Checks</h3>
      <ul className="itb-checks">{tips.map((a, i) => <li key={i} className={a.level}>{a.text}</li>)}</ul>

      <div className="field"><span className="field-label">Output</span>
        <Segmented label="Output" value={out} onChange={(v) => setOut(v as typeof out)} options={[{ value: 'pack', label: 'Interview pack' }, { value: 'csv', label: 'Score sheet (CSV)' }]} />
      </div>
      <OutputBox tool={TOOL} label={out === 'pack' ? 'Markdown' : 'CSV with totals'} value={out === 'pack' ? pack(p) : scoresheet(p)} filename={out === 'pack' ? 'interview-pack.md' : 'interview-scores.csv'} mime={out === 'pack' ? 'text/markdown' : 'text/csv'} minRows={12} />
      <p className="note">Your own questions are checked for topics UK employers shouldn’t ask about under the Equality Act 2010, such as age, family plans, religion and health. That check is a prompt, not legal advice. Runs in your browser.</p>
      <p className="note">Related: find the gaps you’re hiring for with the <Link href="/apps/skills-matrix">skills matrix</Link>, and plan the new starter’s learning with the <Link href="/apps/cert-path-planner">certification path planner</Link>.</p>
    </div>
  )
}
