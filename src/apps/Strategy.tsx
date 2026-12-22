'use client'
import { useState } from 'react'
import Link from '../components/Link'
import { Field, OutputBox, Segmented, ToolBar, type ToolProps } from './kit'
import { useLocalDraft } from './kit/local'
import { EMPTY, SAMPLE, checks, gbp, load, markdown, onePage, qIndex, qLabel, quarters, type Initiative, type Objective, type Risk, type Strategy as S } from './Strategy.logic'

const TOOL = 'it-strategy-on-a-page'
const COLORS = ['#6b8cc7', '#3fa86b', '#d9a441', '#b26bc7', '#e5534b']

export default function Strategy(_: ToolProps) {
  // Strategy drafts are internal: kept in this browser only.
  const [s, setS, clear] = useLocalDraft<S>(TOOL, EMPTY)
  const [out, setOut] = useState<'html' | 'md'>('html')
  const set = (x: Partial<S>) => setS({ ...s, ...x })
  const setO = (i: number, x: Partial<Objective>) => set({ objectives: s.objectives.map((o, k) => (k === i ? { ...o, ...x } : o)) })
  const setI = (i: number, x: Partial<Initiative>) => set({ initiatives: s.initiatives.map((o, k) => (k === i ? { ...o, ...x } : o)) })
  const setR = (i: number, x: Partial<Risk>) => set({ risks: s.risks.map((o, k) => (k === i ? { ...o, ...x } : o)) })
  const area = (k: 'drivers' | 'principles' | 'stop', label: string, hint: string) => <Field label={label} hint={hint}>{(id) => <textarea id={id} rows={4} value={s[k]} onChange={(e) => set({ [k]: e.target.value })} />}</Field>
  const qs = quarters(s)
  const ld = load(s)
  const tips = checks(s)

  return (
    <div className="tool bc-tool">
      <ToolBar tool={TOOL} onSample={() => setS(SAMPLE)} onClear={clear} />
      <div className="tool-grid">
        <Field label="Organisation">{(id) => <input id={id} value={s.org} onChange={(e) => set({ org: e.target.value })} />}</Field>
        <Field label="Period">{(id) => <input id={id} value={s.period} placeholder="2027 to 2029" onChange={(e) => set({ period: e.target.value })} />}</Field>
      </div>
      <Field label="Vision" hint="One sentence: what technology will make possible for the organisation.">{(id) => <textarea id={id} rows={2} value={s.vision} onChange={(e) => set({ vision: e.target.value })} />}</Field>
      <div className="tool-grid">
        {area('drivers', 'What the organisation needs', 'Business goals the strategy serves, one per line.')}
        {area('principles', 'Principles', 'Rules that guide decisions, one per line.')}
        {area('stop', 'We will stop', 'What you’ll stop doing to make room, one per line.')}
      </div>

      <h3>Objectives</h3>
      <div className="table-wrap"><table className="result compact rt-edit">
        <thead><tr><th>Objective</th><th>Measure</th><th>Target</th><th>By (e.g. 2028 Q2)</th><th><span className="sr-only">Actions</span></th></tr></thead>
        <tbody>{s.objectives.map((o, i) => (
          <tr key={i}>
            <td><span className="st-dot" style={{ background: COLORS[i % 5] }} /><input aria-label="Objective" value={o.name} onChange={(e) => setO(i, { name: e.target.value })} /></td>
            <td><input aria-label="Measure" value={o.measure} onChange={(e) => setO(i, { measure: e.target.value })} /></td>
            <td><input aria-label="Target" value={o.target} onChange={(e) => setO(i, { target: e.target.value })} /></td>
            <td><input aria-label="By" value={o.by} onChange={(e) => setO(i, { by: e.target.value })} /></td>
            <td><button type="button" className="btn ghost sm" aria-label="Remove objective" onClick={() => set({ objectives: s.objectives.filter((_, k) => k !== i), initiatives: s.initiatives.map((x) => ({ ...x, objective: x.objective > i ? x.objective - 1 : x.objective === i ? -1 : x.objective })) })}>✕</button></td>
          </tr>
        ))}</tbody>
      </table></div>
      <button type="button" className="btn ghost sm" onClick={() => set({ objectives: [...s.objectives, { name: '', measure: '', target: '', by: '' }] })}>+ Add an objective</button>

      <h3>Initiatives</h3>
      <div className="table-wrap"><table className="result compact rt-edit">
        <thead><tr><th>Initiative</th><th>Delivers</th><th>Start</th><th>End</th><th>Owner</th><th>Cost (£)</th><th><span className="sr-only">Actions</span></th></tr></thead>
        <tbody>{s.initiatives.map((x, i) => (
          <tr key={i}>
            <td><input aria-label="Initiative" value={x.name} onChange={(e) => setI(i, { name: e.target.value })} /></td>
            <td><select aria-label="Objective" value={x.objective} onChange={(e) => setI(i, { objective: Number(e.target.value) })}><option value={-1}>None</option>{s.objectives.map((o, k) => <option key={k} value={k}>{o.name || `Objective ${k + 1}`}</option>)}</select></td>
            <td><input aria-label="Start quarter" value={x.start} placeholder="2027 Q1" onChange={(e) => setI(i, { start: e.target.value })} /></td>
            <td><input aria-label="End quarter" value={x.end} placeholder="2027 Q4" onChange={(e) => setI(i, { end: e.target.value })} /></td>
            <td><input aria-label="Owner" value={x.owner} onChange={(e) => setI(i, { owner: e.target.value })} /></td>
            <td><input aria-label="Cost" className="mono" type="number" min={0} value={x.cost} onChange={(e) => setI(i, { cost: Math.max(0, Number(e.target.value) || 0) })} /></td>
            <td><button type="button" className="btn ghost sm" aria-label="Remove initiative" onClick={() => set({ initiatives: s.initiatives.filter((_, k) => k !== i) })}>✕</button></td>
          </tr>
        ))}</tbody>
      </table></div>
      <button type="button" className="btn ghost sm" onClick={() => set({ initiatives: [...s.initiatives, { name: '', objective: s.objectives.length ? 0 : -1, start: '', end: '', owner: '', cost: 0 }] })}>+ Add an initiative</button>

      {qs.length > 0 && (
        <>
          <h3>Roadmap</h3>
          <div className="table-wrap"><table className="st-road">
            <thead><tr><th><span className="sr-only">Initiative</span></th>{qs.map((q) => <th key={q}>{qLabel(q)}</th>)}</tr></thead>
            <tbody>
              {s.initiatives.map((x, i) => { const a = qIndex(x.start), b = qIndex(x.end); return (
                <tr key={i}><td>{x.name}</td>{qs.map((q) => <td key={q}>{a !== null && b !== null && q >= a && q <= b ? <span className="st-bar" style={{ background: x.objective >= 0 ? COLORS[x.objective % 5] : 'var(--muted)' }} /> : null}</td>)}</tr>
              ) })}
              <tr className="st-load"><td>Running at once</td>{ld.map((l) => <td key={l.q} className={l.count > 4 ? 'bad' : ''}>{l.count}</td>)}</tr>
            </tbody>
          </table></div>
          <p className="note">Total investment {gbp(s.initiatives.reduce((a, b) => a + b.cost, 0))}. Colours match the objectives.</p>
        </>
      )}

      <h3>Risks</h3>
      <div className="table-wrap"><table className="result compact rt-edit">
        <thead><tr><th>Risk</th><th>Impact</th><th>Likelihood</th><th>Mitigation</th><th><span className="sr-only">Actions</span></th></tr></thead>
        <tbody>{s.risks.map((r, i) => (
          <tr key={i}>
            <td><input aria-label="Risk" value={r.risk} onChange={(e) => setR(i, { risk: e.target.value })} /></td>
            <td><select aria-label="Impact" value={r.impact} onChange={(e) => setR(i, { impact: Number(e.target.value) as 1 | 2 | 3 })}><option value={1}>Low</option><option value={2}>Medium</option><option value={3}>High</option></select></td>
            <td><select aria-label="Likelihood" value={r.likelihood} onChange={(e) => setR(i, { likelihood: Number(e.target.value) as 1 | 2 | 3 })}><option value={1}>Low</option><option value={2}>Medium</option><option value={3}>High</option></select></td>
            <td><input aria-label="Mitigation" value={r.mitigation} onChange={(e) => setR(i, { mitigation: e.target.value })} /></td>
            <td><button type="button" className="btn ghost sm" aria-label="Remove risk" onClick={() => set({ risks: s.risks.filter((_, k) => k !== i) })}>✕</button></td>
          </tr>
        ))}</tbody>
      </table></div>
      <button type="button" className="btn ghost sm" onClick={() => set({ risks: [...s.risks, { risk: '', impact: 2, likelihood: 2, mitigation: '' }] })}>+ Add a risk</button>

      <h3>Checks</h3>
      <ul className="itb-checks">{tips.map((a, i) => <li key={i} className={a.level}>{a.text}</li>)}</ul>

      <div className="field"><span className="field-label">Output</span>
        <Segmented label="Output" value={out} onChange={(v) => setOut(v as typeof out)} options={[{ value: 'html', label: 'One page (print to PDF)' }, { value: 'md', label: 'Markdown' }]} />
      </div>
      <OutputBox tool={TOOL} label={out === 'html' ? 'HTML page (A4 landscape)' : 'Markdown'} value={out === 'html' ? onePage(s) : markdown(s)} filename={out === 'html' ? 'it-strategy-on-a-page.html' : 'it-strategy.md'} mime={out === 'html' ? 'text/html' : 'text/markdown'} minRows={10} exports={{ slides: true, image: { markdown: markdown(s) } }} />
      <p className="note">Download the page, open it in a browser and print or save as PDF. Runs in your browser; drafts stay on this device.</p>
      <p className="note">Related: cost the plan with the <Link href="/apps/it-budget-planner">IT budget planner</Link>, see the skills you’ll need with the <Link href="/apps/skills-matrix">skills matrix</Link>, and track supplier commitments with the <Link href="/apps/contract-renewal-calendar">contract renewal calendar</Link>.</p>
    </div>
  )
}
