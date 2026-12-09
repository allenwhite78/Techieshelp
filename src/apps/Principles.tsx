'use client'
import { Field, OutputBox, ToolBar, type ToolProps } from './kit'
import { useLocalDraft } from './kit/local'
import { LIBRARY, checkList, markdown, toChosen, type Chosen } from './Principles.data'

const TOOL = 'architecture-principles'
type Draft = { org: string; list: Chosen[] }
const SAMPLE: Draft = { org: 'Contoso', list: ['b2', 'd2', 'a1', 'a3', 't2', 't3', 's1', 's2'].map((id) => toChosen(LIBRARY.find((p) => p.id === id)!)) }
const DOMAINS = [...new Set(LIBRARY.map((p) => p.domain))]

export default function Principles(_: ToolProps) {
  const [d, setD, clear] = useLocalDraft<Draft>('architecture-principles', SAMPLE)
  const has = (id: string) => d.list.some((p) => p.id === id)
  const toggle = (id: string) => setD({ ...d, list: has(id) ? d.list.filter((p) => p.id !== id) : [...d.list, toChosen(LIBRARY.find((p) => p.id === id)!)] })
  const set = (k: number, p: Partial<Chosen>) => setD({ ...d, list: d.list.map((x, j) => (j === k ? { ...x, ...p } : x)) })
  const move = (k: number, by: number) => { const l = [...d.list]; const [x] = l.splice(k, 1); l.splice(k + by, 0, x); setD({ ...d, list: l }) }
  const warnings = checkList(d.list)

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => setD(SAMPLE)} onClear={() => { clear(); setD({ org: '', list: [] }) }} />
      <Field label="Organisation">{(id) => <input id={id} value={d.org} onChange={(e) => setD({ ...d, org: e.target.value })} />}</Field>
      {DOMAINS.map((dom) => (
        <div key={dom} className="field">
          <span className="field-label">{dom}</span>
          <div className="pill-row">{LIBRARY.filter((p) => p.domain === dom).map((p) => <button key={p.id} type="button" className={`pill ${has(p.id) ? 'on' : ''}`} aria-pressed={has(p.id)} onClick={() => toggle(p.id)}>{has(p.id) ? '✓ ' : '+ '}{p.name}</button>)}</div>
        </div>
      ))}
      <div className="tool-actions"><button type="button" className="btn ghost sm" onClick={() => setD({ ...d, list: [...d.list, { id: `c${Date.now()}`, name: 'New principle', statement: '', rationale: '', implications: '' }] })}>+ Write your own</button></div>

      {d.list.map((p, k) => (
        <details key={p.id} className="ca-section">
          <summary>P{k + 1}. {p.name}</summary>
          <div className="tool-grid">
            <Field label="Name">{(id) => <input id={id} value={p.name} onChange={(e) => set(k, { name: e.target.value })} />}</Field>
            <Field label="Statement">{(id) => <textarea id={id} rows={2} value={p.statement} onChange={(e) => set(k, { statement: e.target.value })} />}</Field>
            <Field label="Rationale">{(id) => <textarea id={id} rows={2} value={p.rationale} onChange={(e) => set(k, { rationale: e.target.value })} />}</Field>
            <Field label="Implications" hint="One per line">{(id) => <textarea id={id} rows={3} value={p.implications} onChange={(e) => set(k, { implications: e.target.value })} />}</Field>
          </div>
          <div className="tool-actions">
            <button type="button" className="btn ghost sm" disabled={k === 0} onClick={() => move(k, -1)}>↑ Up</button>
            <button type="button" className="btn ghost sm" disabled={k === d.list.length - 1} onClick={() => move(k, 1)}>↓ Down</button>
            <button type="button" className="btn ghost sm" onClick={() => setD({ ...d, list: d.list.filter((_, j) => j !== k) })}>Remove</button>
          </div>
        </details>
      ))}
      {warnings.length > 0 && <ul className="findings">{warnings.map((w) => <li key={w} className="warn">{w}</li>)}</ul>}
      <OutputBox tool={TOOL} label="Principles (Markdown for a wiki, Confluence or a design authority pack)" value={d.list.length ? markdown(d.org, d.list) : ''} placeholder="Pick some principles above" filename="architecture-principles.md" mime="text/markdown" minRows={12} exports={{ slides: true }} />
      <p className="note">Good principles are few, specific to your organisation and change how decisions are made; each one should be able to rule an option out. Saved in this browser only.</p>
    </div>
  )
}
