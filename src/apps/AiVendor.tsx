'use client'
import { useState } from 'react'
import Link from 'next/link'
import { Check, Field, OutputBox, Segmented, ToolBar, type ToolProps } from './kit'
import { useLocalDraft } from './kit/local'
import { DEFAULTS, KINDS, SAMPLE, TIER_TEXT, assess, report, tier, toCsv, toMarkdown, type Profile, type Score } from './AiVendor.logic'

const TOOL = 'ai-vendor-questionnaire'
type St = { p: Profile; scores: Record<string, Score>; notes: Record<string, string> }
const OPTS: { v: Score; label: string }[] = [{ v: 'good', label: 'Good' }, { v: 'partial', label: 'Partial' }, { v: 'poor', label: 'Poor' }]

export default function AiVendor(_: ToolProps) {
  // Supplier assessments are confidential, so they're kept in this browser only.
  const [st, setSt, clear] = useLocalDraft<St>(TOOL, { p: DEFAULTS, scores: {}, notes: {} })
  const [out, setOut] = useState<'md' | 'csv' | 'report'>('md')
  const p = st.p
  const setP = (q: Partial<Profile>) => setSt({ ...st, p: { ...p, ...q } })
  const t = tier(p)
  const a = assess(p, st.scores)
  let area = ''
  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => setSt({ p: SAMPLE, scores: { train: 'good', retain: 'partial', region: 'good', models: 'partial', certs: 'good', injection: 'poor', incident: 'good' }, notes: { injection: 'Relies on model training only; no approval step for email actions' } })} onClear={clear} />
      <div className="tool-grid">
        <Field label="Supplier">{(id) => <input id={id} value={p.vendor} onChange={(e) => setP({ vendor: e.target.value })} />}</Field>
        <Field label="Product">{(id) => <input id={id} value={p.product} onChange={(e) => setP({ product: e.target.value })} />}</Field>
        <Field label="What is it?">{(id) => <select id={id} value={p.kind} onChange={(e) => setP({ kind: e.target.value as Profile['kind'] })}>{KINDS.map((k) => <option key={k.key} value={k.key}>{k.label}</option>)}</select>}</Field>
        <Field label="Most sensitive data it will see">{(id) => <select id={id} value={p.data} onChange={(e) => setP({ data: e.target.value as Profile['data'] })}><option value="none">No company data</option><option value="internal">Internal</option><option value="confidential">Confidential business data</option><option value="personal">Personal data</option><option value="special">Special category personal data</option></select>}</Field>
        <Field label="Where does its output go?">{(id) => <select id={id} value={p.output} onChange={(e) => setP({ output: e.target.value as Profile['output'] })}><option value="internal">Internal use, reviewed by staff</option><option value="customer">To customers or the public</option><option value="decisions">Into decisions about people</option></select>}</Field>
      </div>
      <Check label="It can take actions in our systems (send email, update records, run workflows)" checked={p.actions} onChange={(v) => setP({ actions: v })} />
      <Check label="Used with people in the EU" checked={p.euUsers} onChange={(v) => setP({ euUsers: v })} />

      <div className="stat-row">
        <div className="stat"><span className="stat-label">Review level</span><span className="stat-value mono">{t.tier} of 3</span></div>
        <div className="stat"><span className="stat-label">Questions</span><span className="stat-value mono">{a.qs.length}</span></div>
        <div className="stat"><span className="stat-label">Answered</span><span className="stat-value mono">{a.answered}</span></div>
        <div className="stat"><span className="stat-label">Verdict</span><span className={`stat-value${a.critical.length ? ' bad' : ''}`} style={{ fontSize: 16 }}>{a.verdict}</span></div>
      </div>
      <p className="muted" style={{ fontSize: 14 }}>{TIER_TEXT[t.tier]}{t.why.length ? ` Because it ${t.why.join(', ')}.` : ''}</p>

      <h3>Questions</h3>
      <p className="muted" style={{ fontSize: 14 }}>Send these to the supplier, then grade each reply against “good looks like”.</p>
      <div className="av-list">
        {a.qs.map((q, i) => {
          const head = q.area !== area ? (area = q.area) : null
          return (
            <div key={q.id}>
              {head && <h4 className="av-area">{head}</h4>}
              <div className={`av-q ${st.scores[q.id] || ''}`}>
                <div className="av-text"><b>{i + 1}. {q.q}</b>
                  <details><summary className="muted">What good looks like · red flags · {q.ref}</summary><p><span style={{ color: 'var(--lime)' }}>Good:</span> {q.good}</p><p><span style={{ color: 'var(--rose)' }}>Red flags:</span> {q.red}</p></details>
                  <input aria-label="Notes on the answer" placeholder="Notes on their answer" value={st.notes[q.id] ?? ''} onChange={(e) => setSt({ ...st, notes: { ...st.notes, [q.id]: e.target.value } })} />
                </div>
                <div className="ps-opts" role="radiogroup" aria-label={`Grade question ${i + 1}`}>
                  {OPTS.map((o) => <button key={o.v} type="button" role="radio" aria-checked={st.scores[q.id] === o.v} className={`ps-opt ${o.v === 'good' ? 'yes' : o.v === 'poor' ? 'no' : 'partly'}${st.scores[q.id] === o.v ? ' on' : ''}`} onClick={() => setSt({ ...st, scores: { ...st.scores, [q.id]: st.scores[q.id] === o.v ? '' : o.v } })}>{o.label}</button>)}
                </div>
              </div>
            </div>
          )
        })}
      </div>

      <Segmented label="Output" value={out} onChange={setOut} options={[{ value: 'md', label: 'Questionnaire to send' }, { value: 'csv', label: 'Spreadsheet (CSV)' }, { value: 'report', label: 'Assessment report' }]} />
      {out === 'md' && <OutputBox tool={TOOL} label="Questionnaire (Markdown)" value={toMarkdown(p)} filename="ai-supplier-questionnaire.md" mime="text/markdown" minRows={14} wrap />}
      {out === 'csv' && <OutputBox tool={TOOL} label="Questionnaire (CSV)" value={toCsv(p)} filename="ai-supplier-questionnaire.csv" mime="text/csv" minRows={8} />}
      {out === 'report' && <OutputBox tool={TOOL} label="Assessment (Markdown)" value={report(p, st.scores, st.notes)} filename="ai-supplier-assessment.md" mime="text/markdown" minRows={12} wrap />}
      <p className="note">Use alongside your standard supplier security questionnaire; these questions cover what is different about AI. Saved in this browser only. For general supplier questions, see the <Link href="/apps/vendor-security-questionnaire">vendor security questionnaire</Link>; to test an AI feature yourself, the <Link href="/apps/prompt-injection-tests">prompt injection test pack</Link>.</p>
    </div>
  )
}
