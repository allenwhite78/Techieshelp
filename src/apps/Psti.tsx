'use client'
import { useState } from 'react'
import { Check, Field, OutputBox, Segmented, ToolBar, type ToolProps, SourceLinks } from './kit'
import { useLocalDraft } from './kit/local'
import { EMPTY, ETSI, LAST_CHECKED, SOURCES, PRODUCT_TYPES, PSTI, SAMPLE, disclosure, gapReport, scope, securityTxt, statement, summary, supportWording, warnings, type Group, type Spec, type Status } from './Psti.logic'

const TOOL = 'psti-readiness'
const OPTS: { v: Status; label: string }[] = [{ v: 'yes', label: 'Done' }, { v: 'partly', label: 'Partly' }, { v: 'no', label: 'No' }, { v: 'na', label: 'N/A' }]
type Out = 'gaps' | 'statement' | 'disclosure' | 'securitytxt' | 'support'

function Groups({ groups, s, set, open }: { groups: Group[]; s: Spec; set: (id: string, v: Status) => void; open: boolean }) {
  const scores = summary(s)
  const all = [...scores.legal, ...scores.etsi]
  return (
    <div className="ps-groups">
      {groups.map((g) => {
        const sc = all.find((x) => x.group.id === g.id)!
        const colour = sc.pct >= 1 ? 'var(--lime)' : sc.pct >= 0.5 ? 'var(--amber)' : 'var(--rose)'
        return (
          <details key={g.id} className="ps-group" open={open} style={{ '--pc': colour } as React.CSSProperties}>
            <summary><b>{g.title}</b><span className="muted mono ps-ref">{g.ref}</span><span className="mono ps-score">{sc.done}/{sc.total}</span></summary>
            {g.items.map((i) => (
              <div key={i.id} className="ps-item">
                <div><span>{i.text}</span>{i.hint && <small className="muted">{i.hint}</small>}</div>
                <div className="ps-opts" role="radiogroup" aria-label={i.text}>
                  {OPTS.map((o) => <button key={o.v} type="button" role="radio" aria-checked={s.answers[i.id] === o.v} className={`ps-opt ${o.v}${s.answers[i.id] === o.v ? ' on' : ''}`} onClick={() => set(i.id, s.answers[i.id] === o.v ? '' : o.v)}>{o.label}</button>)}
                </div>
              </div>
            ))}
          </details>
        )
      })}
    </div>
  )
}

export default function Psti(_: ToolProps) {
  // Product plans and compliance gaps are confidential, so they're kept in this browser only.
  const [s, setS, clear] = useLocalDraft<Spec>(TOOL, EMPTY)
  const [out, setOut] = useState<Out>('gaps')
  const set = (p: Partial<Spec>) => setS({ ...s, ...p })
  const answer = (id: string, v: Status) => setS({ ...s, answers: { ...s.answers, [id]: v } })
  const sc = scope(s)
  const sum = summary(s)
  const warn = warnings(s)
  const legalDone = sum.legal.reduce((a, g) => a + g.done, 0)
  const legalTotal = sum.legal.reduce((a, g) => a + g.total, 0)
  const etsiPct = sum.etsi.reduce((a, g) => a + g.pct * g.total, 0) / Math.max(1, sum.etsi.reduce((a, g) => a + g.total, 0))
  const text = (k: keyof Spec, label: string, hint?: string, ph?: string) => <Field label={label} hint={hint}>{(id) => <input id={id} value={s[k] as string} placeholder={ph} onChange={(e) => set({ [k]: e.target.value } as Partial<Spec>)} />}</Field>
  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => setS(SAMPLE)} onClear={clear} />
      <h3>The product</h3>
      <div className="tool-grid">
        <Field label="What kind of product?">{(id) => <select id={id} value={s.type} onChange={(e) => set({ type: e.target.value })}>{PRODUCT_TYPES.map((t) => <option key={t.key} value={t.key}>{t.label}</option>)}</select>}</Field>
        <Field label="Your role">{(id) => <select id={id} value={s.role} onChange={(e) => set({ role: e.target.value as Spec['role'] })}><option value="manufacturer">Manufacturer (or selling under your own brand)</option><option value="importer">Importer into the UK</option><option value="distributor">Distributor or retailer</option></select>}</Field>
      </div>
      <p className={sc.inScope ? 'ps-scope in' : 'ps-scope out'}>{sc.inScope ? 'In scope. ' : 'Probably out of scope. '}{sc.why}</p>
      {sc.inScope && (
        <>
          <div className="tool-grid">
            {text('brand', 'Brand')}{text('product', 'Product')}{text('model', 'Model')}{text('batch', 'Batch or serial range')}
            {text('manufacturer', 'Manufacturer')}{text('address', 'Manufacturer address')}{text('rep', 'Authorised representative (if any)')}
            {text('contact', 'Security contact', 'A monitored mailbox or web form', 'security@example.com')}
            <Field label="Acknowledge reports within (working days)">{(id) => <input id={id} className="mono" type="number" min={1} value={s.ackDays} onChange={(e) => set({ ackDays: Math.max(1, Number(e.target.value) || 1) })} />}</Field>
            <Field label="Status updates at least every (days)">{(id) => <input id={id} className="mono" type="number" min={1} value={s.updateDays} onChange={(e) => set({ updateDays: Math.max(1, Number(e.target.value) || 1) })} />}</Field>
            <Field label="Security updates until at least" hint="The defined support period: a date buyers can understand">{(id) => <input id={id} type="date" value={s.supportEnd} onChange={(e) => set({ supportEnd: e.target.value })} />}</Field>
            <Field label="Compliance route">{(id) => <select id={id} value={s.std} onChange={(e) => set({ std: e.target.value as Spec['std'] })}><option value="etsi">Deemed compliance via ETSI EN 303 645</option><option value="iso29147">ETSI EN 303 645 plus ISO/IEC 29147 for reporting</option><option value="none">Directly against Schedule 1</option></select>}</Field>
            {s.std !== 'none' && text('stdVer', 'ETSI EN 303 645 version and date', 'Check the version you assessed against')}
            {text('signatory', 'Signatory name')}{text('role2', 'Signatory job title')}{text('place', 'Place of issue')}
          </div>
          <Check label="We also sell in the EU" checked={s.euToo} onChange={(v) => set({ euToo: v })} />

          <div className="stat-row">
            <div className="stat"><span className="stat-label">PSTI requirements met</span><span className={`stat-value mono${sum.ready ? '' : ' bad'}`}>{legalDone}/{legalTotal}</span></div>
            <div className="stat"><span className="stat-label">Legal gaps</span><span className={`stat-value mono${sum.legalGaps.length ? ' bad' : ''}`}>{sum.legalGaps.length}</span></div>
            <div className="stat"><span className="stat-label">Wider ETSI provisions</span><span className="stat-value mono">{Math.round(etsiPct * 100)}%</span></div>
            <div className="stat"><span className="stat-label">Ready for UK sale?</span><span className={`stat-value mono${sum.ready ? '' : ' bad'}`}>{sum.ready ? 'Yes' : 'Not yet'}</span></div>
          </div>
          {warn.length > 0 && <ul className="vram-warn">{warn.map((w, i) => <li key={i}>{w}</li>)}</ul>}

          <h3>The law: PSTI requirements</h3>
          <Groups groups={PSTI} s={s} set={answer} open />
          <h3>Good practice: wider ETSI EN 303 645 provisions</h3>
          <p className="muted" style={{ fontSize: 14 }}>Not required by PSTI today, but expected by retailers, by the EU rules, and as evidence you take security seriously.</p>
          <Groups groups={ETSI} s={s} set={answer} open={false} />

          <Segmented label="Output" value={out} onChange={setOut} options={[{ value: 'gaps', label: 'Gap list' }, { value: 'statement', label: 'Statement of compliance' }, { value: 'disclosure', label: 'Reporting page' }, { value: 'securitytxt', label: 'security.txt' }, { value: 'support', label: 'Support wording' }]} />
          {out === 'gaps' && <OutputBox tool={TOOL} label="Gap list (Markdown)" value={gapReport(s)} filename="psti-gaps.md" mime="text/markdown" minRows={12} wrap />}
          {out === 'statement' && <OutputBox tool={TOOL} label="Statement of compliance (Markdown)" value={statement(s)} filename="statement-of-compliance.md" mime="text/markdown" minRows={16} wrap />}
          {out === 'disclosure' && <OutputBox tool={TOOL} label="Vulnerability reporting page (Markdown)" value={disclosure(s)} filename="report-a-security-issue.md" mime="text/markdown" minRows={14} wrap />}
          {out === 'securitytxt' && <OutputBox tool={TOOL} label="/.well-known/security.txt (RFC 9116)" value={securityTxt(s)} filename="security.txt" minRows={5} />}
          {out === 'support' && <OutputBox tool={TOOL} label="Wording for product pages and packaging" value={supportWording(s)} filename="support-period.txt" minRows={2} wrap />}
        </>
      )}
      <p className="note">Based on the PSTI Act 2022 and the 2023 Security Requirements Regulations as amended in 2025 (deemed compliance also accepts Japan’s JC-STAR STAR-1 label and Singapore’s Cybersecurity Labelling Scheme). The regulator is the Office for Product Safety and Standards (OPSS). This checklist isn’t legal advice; last checked {LAST_CHECKED}.<SourceLinks sources={SOURCES} /> Saved in this browser only.</p>
    </div>
  )
}
