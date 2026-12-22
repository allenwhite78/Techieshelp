'use client'
import { useState } from 'react'
import Link from '../components/Link'
import { Field, OutputBox, Segmented, ToolBar, type ToolProps } from './kit'
import { useLocalDraft } from './kit/local'
import { CATEGORIES, CAT_HELP, EMPTY, SAMPLE, checks, csv, fishbone, markdown, type Action, type ActionType, type Cat, type Sheet } from './Rca.logic'

const TOOL = 'root-cause-worksheet'
const SCREEN = { line: '#7d8899', text: 'currentColor', root: '#e5534b', head: '#2f6fb3', headText: '#ffffff', muted: '#7d8899' }

export default function Rca(_: ToolProps) {
  // Incident details are internal, so the worksheet stays in this browser.
  const [s, setS, clear] = useLocalDraft<Sheet>(TOOL, EMPTY)
  const [out, setOut] = useState<'md' | 'svg' | 'csv'>('md')
  const set = (x: Partial<Sheet>) => setS({ ...s, ...x })
  const setWhy = (i: number, v: string) => set({ whys: s.whys.map((w, k) => (k === i ? v : w)) })
  const setAction = (i: number, x: Partial<Action>) => set({ actions: s.actions.map((a, k) => (k === i ? { ...a, ...x } : a)) })
  const tips = checks(s)
  const value = out === 'md' ? markdown(s) : out === 'svg' ? fishbone(s) : csv(s)

  return (
    <div className="tool bc-tool">
      <ToolBar tool={TOOL} onSample={() => setS(SAMPLE)} onClear={clear} />
      <div className="tool-grid">
        <Field label="Problem title">{(id) => <input id={id} value={s.title} placeholder="Customer portal outage after certificate expiry" onChange={(e) => set({ title: e.target.value })} />}</Field>
        <div className="tool-grid">
          <Field label="Reference">{(id) => <input id={id} className="mono" value={s.ref} placeholder="PRB0004521" onChange={(e) => set({ ref: e.target.value })} />}</Field>
          <Field label="Detected">{(id) => <input id={id} type="date" value={s.detected} onChange={(e) => set({ detected: e.target.value })} />}</Field>
        </div>
      </div>
      <Field label="Problem statement" hint="What happened, where, when and how much. No causes or fixes yet.">{(id) => <textarea id={id} rows={2} value={s.statement} onChange={(e) => set({ statement: e.target.value })} />}</Field>
      <Field label="Impact">{(id) => <textarea id={id} rows={2} value={s.impact} onChange={(e) => set({ impact: e.target.value })} />}</Field>

      <h3>5 Whys</h3>
      <ol className="rca-whys">
        {s.whys.map((w, i) => (
          <li key={i}>
            <label className="field-label" htmlFor={`why-${i}`}>{i === 0 ? 'Why did it happen?' : `Why? (because of answer ${i})`}</label>
            <input id={`why-${i}`} value={w} onChange={(e) => setWhy(i, e.target.value)} />
          </li>
        ))}
      </ol>
      <div className="btn-row">
        <button type="button" className="btn ghost sm" onClick={() => set({ whys: [...s.whys, ''] })}>+ Ask why again</button>
        {s.whys.length > 1 && <button type="button" className="btn ghost sm" onClick={() => set({ whys: s.whys.slice(0, -1) })}>Remove last</button>}
      </div>

      <h3>Fishbone</h3>
      <p className="note">One factor per line. Start a line with <span className="mono">!</span> for a confirmed root cause, or <span className="mono">?</span> for one not yet verified.</p>
      <div className="tool-grid rca-cats">
        {CATEGORIES.map((c: Cat) => (
          <Field key={c} label={c} hint={CAT_HELP[c]}>{(id) => <textarea id={id} rows={3} value={s.causes[c]} onChange={(e) => set({ causes: { ...s.causes, [c]: e.target.value } })} />}</Field>
        ))}
      </div>
      <div className="rca-fish" role="img" aria-label="Fishbone diagram of contributing factors" dangerouslySetInnerHTML={{ __html: fishbone(s, SCREEN) }} />

      <Field label="Root cause" hint="The cause your actions will address, in a sentence or two.">{(id) => <textarea id={id} rows={2} value={s.rootCause} onChange={(e) => set({ rootCause: e.target.value })} />}</Field>

      <h3>Actions</h3>
      <div className="table-wrap"><table className="result compact rt-edit">
        <thead><tr><th>Action</th><th>Type</th><th>Owner</th><th>Due</th><th><span className="sr-only">Actions</span></th></tr></thead>
        <tbody>{s.actions.map((a, i) => (
          <tr key={i}>
            <td><input aria-label="Action" value={a.what} onChange={(e) => setAction(i, { what: e.target.value })} /></td>
            <td><select aria-label="Type" value={a.type} onChange={(e) => setAction(i, { type: e.target.value as ActionType })}><option value="correct">Corrective</option><option value="prevent">Preventive</option><option value="detect">Detective</option></select></td>
            <td><input aria-label="Owner" value={a.owner} onChange={(e) => setAction(i, { owner: e.target.value })} /></td>
            <td><input aria-label="Due" type="date" value={a.due} onChange={(e) => setAction(i, { due: e.target.value })} /></td>
            <td><button type="button" className="btn ghost sm" aria-label="Remove action" onClick={() => set({ actions: s.actions.filter((_, k) => k !== i) })}>✕</button></td>
          </tr>
        ))}</tbody>
      </table></div>
      <button type="button" className="btn ghost sm" onClick={() => set({ actions: [...s.actions, { what: '', type: 'prevent', owner: '', due: '' }] })}>+ Add an action</button>

      <h3>Checks</h3>
      <ul className="itb-checks">{tips.map((t, i) => <li key={i} className={t.level}>{t.text}</li>)}</ul>

      <div className="field"><span className="field-label">Output</span>
        <Segmented label="Output" value={out} onChange={(v) => setOut(v as typeof out)} options={[{ value: 'md', label: 'Problem record' }, { value: 'svg', label: 'Fishbone SVG' }, { value: 'csv', label: 'Actions CSV' }]} />
      </div>
      <OutputBox tool={TOOL} label={out === 'md' ? 'Markdown' : out === 'svg' ? 'SVG' : 'CSV'} value={value} filename={out === 'md' ? 'problem-record.md' : out === 'svg' ? 'fishbone.svg' : 'actions.csv'} mime={out === 'md' ? 'text/markdown' : out === 'svg' ? 'image/svg+xml' : 'text/csv'} minRows={10} />
      <p className="note">Runs in your browser; the worksheet is kept only on this device.</p>
      <p className="note">Related: write the <Link href="/apps/postmortem-generator">postmortem</Link>, publish a fix as a <Link href="/apps/kb-article-builder">knowledge article</Link>, or tell people what happened with the <Link href="/apps/incident-comms-builder">incident comms builder</Link>.</p>
    </div>
  )
}
