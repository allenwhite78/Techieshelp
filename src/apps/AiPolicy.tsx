'use client'
import { useState } from 'react'
import Link from '../components/Link'
import { Check, Field, OutputBox, Segmented, SourceLinks, ToolBar, type ToolProps } from './kit'
import { useLocalDraft } from './kit/local'
import { CLASSES, DISCLOSE, EMPTY, LAST_CHECKED, PRESETS, PROHIBITED, REVIEW, SAMPLE, SOURCES, checks, iso, policy, register, summary, type Cls, type Spec, type Tool } from './AiPolicy.logic'

const TOOL = 'ai-acceptable-use-policy'
type Out = 'policy' | 'summary' | 'register' | 'iso'

export default function AiPolicy(_: ToolProps) {
  // Policy drafts name your organisation and tools, so they're kept in this browser only.
  const [s, setS, clear] = useLocalDraft<Spec>(TOOL, EMPTY)
  const [out, setOut] = useState<Out>('policy')
  const set = (p: Partial<Spec>) => setS({ ...s, ...p })
  const toggle = (k: 'review' | 'disclose' | 'prohibited', v: string, on: boolean) => set({ [k]: on ? [...s[k], v] : s[k].filter((x) => x !== v) })
  const setTool = (i: number, p: Partial<Tool>) => set({ tools: s.tools.map((t, k) => (k === i ? { ...t, ...p } : t)) })
  const c = checks(s)
  const text = (k: keyof Spec, label: string, hint?: string, ph?: string) => <Field label={label} hint={hint}>{(id) => <input id={id} value={s[k] as string} placeholder={ph} onChange={(e) => set({ [k]: e.target.value } as Partial<Spec>)} />}</Field>
  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => setS(SAMPLE)} onClear={clear}>
        <select aria-label="Start from a preset" value="" onChange={(e) => { const p = PRESETS.find((x) => x.key === e.target.value); if (p) set(p.patch) }}><option value="">Apply a stance…</option>{PRESETS.map((p) => <option key={p.key} value={p.key}>{p.label}</option>)}</select>
      </ToolBar>
      <div className="tool-grid">
        {text('org', 'Organisation', undefined, 'Contoso Ltd')}
        {text('owner', 'Policy owner', 'A role, not a person', 'Head of IT')}
        <Field label="Effective date">{(id) => <input id={id} type="date" value={s.effective} onChange={(e) => set({ effective: e.target.value })} />}</Field>
        <Field label="Review every (months)">{(id) => <input id={id} className="mono" type="number" min={1} value={s.reviewMonths} onChange={(e) => set({ reviewMonths: Math.max(1, Number(e.target.value) || 12) })} />}</Field>
        {text('contact', 'Questions and incidents go to', 'A shared mailbox or service desk queue', 'security@example.com')}
      </div>

      <h3>Tools</h3>
      <p className="muted" style={{ fontSize: 14 }}>List the tools people actually use, including the ones you want to stop. “Highest data” is the most sensitive classification that may go into the tool.</p>
      <div className="table-wrap"><table className="result compact aup-tools">
        <thead><tr><th>Tool</th><th>Status</th><th>Highest data</th><th>Personal data</th><th>Notes</th><th><span className="sr-only">Actions</span></th></tr></thead>
        <tbody>
          {s.tools.map((t, i) => (
            <tr key={i}>
              <td><input aria-label="Tool name" value={t.name} onChange={(e) => setTool(i, { name: e.target.value })} /></td>
              <td><select aria-label="Status" value={t.status} onChange={(e) => setTool(i, { status: e.target.value as Tool['status'], ...(e.target.value === 'prohibited' ? { maxData: 'none' as Cls, personal: false } : {}) })}><option value="approved">Approved</option><option value="limited">Limited</option><option value="prohibited">Not allowed</option></select></td>
              <td><select aria-label="Highest data" value={t.maxData} disabled={t.status === 'prohibited'} onChange={(e) => setTool(i, { maxData: e.target.value as Cls })}>{CLASSES.map((cl) => <option key={cl.key} value={cl.key}>{cl.label.replace(/ \(.*\)/, '')}</option>)}</select></td>
              <td><input type="checkbox" aria-label="Personal data allowed" checked={t.personal} disabled={t.status === 'prohibited'} onChange={(e) => setTool(i, { personal: e.target.checked })} /></td>
              <td><input aria-label="Notes" value={t.notes} onChange={(e) => setTool(i, { notes: e.target.value })} /></td>
              <td><button type="button" className="btn ghost sm" aria-label={`Remove ${t.name}`} onClick={() => set({ tools: s.tools.filter((_, k) => k !== i) })}>✕</button></td>
            </tr>
          ))}
        </tbody>
      </table></div>
      <button type="button" className="btn ghost sm" onClick={() => set({ tools: [...s.tools, { name: '', status: 'approved', maxData: 'internal', personal: false, notes: '' }] })}>+ Add a tool</button>

      <div className="aup-cols">
        <fieldset><legend>A person must review output used for</legend>{REVIEW.map((r) => <Check key={r.key} label={r.label} checked={s.review.includes(r.key)} onChange={(v) => toggle('review', r.key, v)} />)}</fieldset>
        <fieldset><legend>Tell people when AI is used for</legend>{DISCLOSE.map((r) => <Check key={r.key} label={r.label} checked={s.disclose.includes(r.key)} onChange={(v) => toggle('disclose', r.key, v)} />)}</fieldset>
        <fieldset><legend>Not allowed</legend>{PROHIBITED.map((r) => <Check key={r.key} label={r.label} checked={s.prohibited.includes(r.key)} onChange={(v) => toggle('prohibited', r.key, v)} />)}</fieldset>
      </div>
      <div className="field"><span className="field-label">AI agents that take actions on systems</span><Segmented label="AI agents that take actions" value={s.agents} onChange={(v) => set({ agents: v })} options={[{ value: 'none', label: 'Not allowed' }, { value: 'approved', label: 'IT-approved only' }, { value: 'review', label: 'Allowed, with controls' }]} /></div>
      <div className="field"><span className="field-label">Training</span><Segmented label="Training" value={s.training} onChange={(v) => set({ training: v })} options={[{ value: 'none', label: 'None' }, { value: 'once', label: 'Before first use' }, { value: 'annual', label: 'Before first use and yearly' }]} /></div>
      <div className="tool-grid bc-tool">
        <Field label="Exceptions process" hint="Who approves, how, and for how long">{(id) => <textarea id={id} rows={3} value={s.exceptions} onChange={(e) => set({ exceptions: e.target.value })} />}</Field>
        <Field label="Additional rules" hint="Anything specific to your sector (optional)">{(id) => <textarea id={id} rows={3} value={s.extra} onChange={(e) => set({ extra: e.target.value })} />}</Field>
      </div>

      <h3>Checks</h3>
      <ul className="itb-checks">{c.map((x, i) => <li key={i} className={x.level}>{x.text}</li>)}</ul>

      <Segmented label="Output" value={out} onChange={setOut} options={[{ value: 'policy', label: 'Full policy' }, { value: 'summary', label: 'Staff one-pager' }, { value: 'register', label: 'Tool register' }, { value: 'iso', label: 'ISO 42001 map' }]} />
      {out === 'policy' && <OutputBox tool={TOOL} label="Policy (Markdown)" value={policy(s)} filename="ai-acceptable-use-policy.md" mime="text/markdown" minRows={20} wrap />}
      {out === 'summary' && <OutputBox tool={TOOL} label="One-page summary (Markdown)" value={summary(s)} filename="ai-use-summary.md" mime="text/markdown" minRows={14} wrap />}
      {out === 'register' && <OutputBox tool={TOOL} label="Tool register (CSV)" value={register(s)} filename="ai-tool-register.csv" mime="text/csv" minRows={6} />}
      {out === 'iso' && (
        <div className="table-wrap"><table className="result compact">
          <thead><tr><th>Annex A</th><th>Theme</th><th>Covered by</th><th>Status</th></tr></thead>
          <tbody>{iso(s).map((r) => <tr key={r.a}><td className="mono">{r.a}</td><td>{r.theme}</td><td>{r.how}</td><td>{r.ok ? 'Covered' : <span style={{ color: 'var(--amber)' }}>Gap</span>}</td></tr>)}</tbody>
        </table></div>
      )}
      <p className="note">A starting point, not legal advice: have HR and legal review it against your contracts and other policies. The ISO/IEC 42001 map shows which Annex A control themes the policy supports; a certifiable AI management system needs much more (risk assessment, impact assessment, objectives, audits). Last checked {LAST_CHECKED}. Saved in this browser only. To strip sensitive details before pasting into a chatbot, use the <Link href="/apps/ai-paste-redactor">Safe-to-Paste Redactor</Link>.<SourceLinks sources={SOURCES} /></p>
    </div>
  )
}
