'use client'
import { Check, Field, OutputBox, ToolBar, type ToolProps } from './kit'
import { useLocalDraft } from './kit/local'
import { BLANK_DETAILS, DEFAULT_ANSWERS, QUESTIONS, SAMPLE, assess, checks, summary, type Answers, type Details } from './ChangeRisk.logic'

const TOOL = 'change-risk-assessment'
const COL = { Low: 'var(--lime)', Medium: 'var(--amber)', High: 'var(--rose)', 'Very high': 'var(--rose)' }

export default function ChangeRisk(_: ToolProps) {
  // Change details describe your systems and plans, so they're kept in this browser only.
  const [st, setSt, clear] = useLocalDraft(TOOL, { a: DEFAULT_ANSWERS, d: BLANK_DETAILS })
  const a = { ...DEFAULT_ANSWERS, ...st.a }, d = { ...BLANK_DETAILS, ...st.d }
  const setA = (p: Partial<Answers>) => setSt({ a: { ...a, ...p }, d })
  const setD = (p: Partial<Details>) => setSt({ a, d: { ...d, ...p } })
  const r = assess(a)
  const warn = checks(d, r)
  const txt = (k: keyof Details, label: string, rows = 3, hint?: string) => <Field label={label} hint={hint}>{(id) => <textarea id={id} rows={rows} value={d[k]} onChange={(e) => setD({ [k]: e.target.value })} />}</Field>
  return (
    <div className="tool bc-tool">
      <ToolBar tool={TOOL} onSample={() => setSt(SAMPLE)} onClear={clear} />
      <div className="tool-grid">
        {QUESTIONS.map((q) => (
          <Field key={q.key} label={q.label} hint={q.axis === 'impact' ? 'Impact' : 'Likelihood'}>
            {(id) => <select id={id} value={a[q.key] as number} onChange={(e) => setA({ [q.key]: Number(e.target.value) } as Partial<Answers>)}>{q.options.map((o, i) => <option key={i} value={i}>{o.label}</option>)}</select>}
          </Field>
        ))}
      </div>
      <div className="tool-grid">
        <Check label="Changes security controls or compliance scope" checked={a.security} onChange={(security) => setA({ security })} />
        <Check label="Depends on a supplier or third party" checked={a.supplier} onChange={(supplier) => setA({ supplier })} />
        <Check label="We can check it worked (tests, monitoring)" checked={a.monitoring} onChange={(monitoring) => setA({ monitoring })} />
        <Check label="Pre-approved standard change template exists" checked={a.preApproved} onChange={(preApproved) => setA({ preApproved })} />
        <Check label="Emergency: restoring service or fixing an active threat" checked={a.emergency} onChange={(emergency) => setA({ emergency })} />
      </div>

      <div className="cr-result">
        <div className="cr-grid" role="img" aria-label={`Risk ${r.level}: impact ${r.impact} of 4, likelihood ${r.likelihood} of 4`}>
          {[4, 3, 2, 1].map((li) => [1, 2, 3, 4].map((im) => {
            const sc = im * li
            const lv = sc >= 12 ? 'Very high' : sc >= 8 ? 'High' : sc >= 4 ? 'Medium' : 'Low'
            return <span key={`${li}${im}`} className={im === r.impact && li === r.likelihood ? 'hit' : undefined} style={{ '--pc': COL[lv] } as React.CSSProperties}>{sc}</span>
          }))}
          <small className="cr-y">Likelihood →</small><small className="cr-x">Impact →</small>
        </div>
        <div className="callout" style={{ '--c': COL[r.level], flex: 1 } as React.CSSProperties}>
          <strong>{r.level} risk · {r.type} change</strong>
          Impact {r.impact}/4 × likelihood {r.likelihood}/4 = {r.score}. {r.leadDays ? `Submit at least ${r.leadDays} days ahead.` : ''}
          <p style={{ margin: '6px 0 0' }}><b>Approval:</b> {r.approvals.join(', ')}.</p>
          {r.reasons.length > 0 && <p style={{ margin: '6px 0 0' }}><b>Driven by:</b> {r.reasons.join('; ')}.</p>}
        </div>
      </div>
      {r.mitigations.length > 0 && <div className="callout warning"><strong>Reduce the risk</strong><ul>{r.mitigations.map((m, i) => <li key={i}>{m}</li>)}</ul></div>}

      <h3>Change details</h3>
      <div className="tool-grid">
        <Field label="Title">{(id) => <input id={id} value={d.title} onChange={(e) => setD({ title: e.target.value })} />}</Field>
        <Field label="Implementer">{(id) => <input id={id} value={d.implementer} onChange={(e) => setD({ implementer: e.target.value })} />}</Field>
        <Field label="Window starts">{(id) => <input id={id} type="datetime-local" value={d.start} onChange={(e) => setD({ start: e.target.value })} />}</Field>
        <Field label="Window ends">{(id) => <input id={id} type="datetime-local" value={d.end} onChange={(e) => setD({ end: e.target.value })} />}</Field>
      </div>
      <div className="tool-grid">{txt('description', 'What is changing?')}{txt('reason', 'Why?')}</div>
      <div className="tool-grid">{txt('plan', 'Implementation steps', 5)}{txt('backoutPlan', 'Backout plan', 5, 'How to undo it, how long it takes, and when you’ll decide to')}</div>
      <div className="tool-grid">{txt('verification', 'How will you know it worked?')}{txt('comms', 'Communications')}</div>
      {warn.length > 0 && <ul className="vram-warn">{warn.map((w, i) => <li key={i}>{w}</li>)}</ul>}
      <OutputBox tool={TOOL} label="CAB summary (Markdown)" value={summary(d, a, r)} filename={`change-${(d.title || 'request').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50)}.md`} mime="text/markdown" minRows={12} />
      <p className="note">Follows ITIL change enablement: standard changes are pre-approved and low risk, normal changes are assessed and approved by the right authority, and emergency changes go to an emergency CAB with a review afterwards. Adjust approval routes to your own policy. Saved in this browser only.</p>
    </div>
  )
}
