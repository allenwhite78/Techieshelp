'use client'
import { useState } from 'react'
import { Check, Field, OutputBox, Segmented, ToolBar, type ToolProps } from './kit'
import { useLocalDraft } from './kit/local'
import { ATTRS, VAGUE, build, initial, markdown, toCsv, type State } from './Nfr.logic'

const TOOL = 'nfr-builder'

export default function Nfr(_: ToolProps) {
  const [s, setS, clear] = useLocalDraft<State>('nfr-builder', initial())
  const [fmt, setFmt] = useState<'md' | 'csv'>('md')
  const [check, setCheck] = useState('')
  const rows = build(s)
  const setVal = (id: string, key: string, v: string) => setS((x) => ({ ...x, sel: { ...x.sel, [id]: { ...x.sel[id], values: { ...x.sel[id].values, [key]: v } } } }))
  const toggle = (id: string, on: boolean) => setS((x) => ({ ...x, sel: { ...x.sel, [id]: { ...x.sel[id], on } } }))
  const vague = check.split('\n').map((l, k) => ({ l: l.trim(), k })).filter((x) => x.l && VAGUE.test(x.l))

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => setS(initial())} onClear={() => { clear(); setS(initial([])) }} />
      <Field label="System name">{(id) => <input id={id} value={s.system} onChange={(e) => setS({ ...s, system: e.target.value })} />}</Field>
      <div className="check-grid">
        {ATTRS.map((a) => <Check key={a.id} label={a.name} checked={!!s.sel[a.id]?.on} onChange={(v) => toggle(a.id, v)} />)}
      </div>
      {ATTRS.filter((a) => s.sel[a.id]?.on).map((a) => (
        <fieldset key={a.id} className="field">
          <legend className="field-label">{a.name}</legend>
          <div className="tool-grid">
            {a.fields.map((f) => (
              <Field key={f.key} label={f.label} hint={f.hint}>{(id) => <input id={id} value={s.sel[a.id].values[f.key] ?? f.def} onChange={(e) => setVal(a.id, f.key, e.target.value)} />}</Field>
            ))}
          </div>
        </fieldset>
      ))}
      {rows.length > 0 && (
        <div className="table-wrap" aria-live="polite">
          <table className="result compact">
            <thead><tr><th>ID</th><th>Requirement</th><th>Measured by</th><th>Accepted when</th></tr></thead>
            <tbody>{rows.map((r) => <tr key={r.id}><td className="mono">{r.id}</td><td>{r.req}</td><td>{r.measure}</td><td>{r.test}</td></tr>)}</tbody>
          </table>
        </div>
      )}
      <Segmented label="Export format" value={fmt} onChange={setFmt} options={[{ value: 'md', label: 'Markdown' }, { value: 'csv', label: 'CSV (Excel, Jira import)' }]} />
      <OutputBox tool={TOOL} label={fmt === 'md' ? 'Markdown' : 'CSV'} value={rows.length ? (fmt === 'md' ? markdown(s) : toCsv(s)) : ''} placeholder="Tick at least one quality attribute" filename={fmt === 'md' ? 'nfrs.md' : 'nfrs.csv'} mime={fmt === 'csv' ? 'text/csv' : 'text/markdown'} minRows={8} />

      <h3 className="tool-section-title">Check existing requirements for vague wording</h3>
      <Field label="Paste requirements, one per line" hint="Flags words like fast, scalable, user-friendly and robust that can’t be tested">
        {(id) => <textarea id={id} rows={4} value={check} onChange={(e) => setCheck(e.target.value)} />}
      </Field>
      {check.trim() && (
        <ul className="findings" aria-live="polite">
          {vague.length === 0 ? <li className="ok">No vague words found.</li> : vague.map((x) => <li key={x.k} className="warn">Line {x.k + 1}: “{x.l.match(VAGUE)![0]}” needs a number, such as a percentage, time or count, and how it will be measured.</li>)}
        </ul>
      )}
      <p className="note">Targets are starting points to agree with the business; a higher availability or lower RTO costs more. Saved in this browser only.</p>
    </div>
  )
}
