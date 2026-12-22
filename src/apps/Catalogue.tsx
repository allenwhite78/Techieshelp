'use client'
import { useState } from 'react'
import Link from '../components/Link'
import { Check, Field, OutputBox, Segmented, ToolBar, type ToolProps } from './kit'
import { useLocalDraft } from './kit/local'
import { APPROVALS, EMPTY, FIELD_TYPES, SAMPLE, checks, costText, jsonSchema, lines, markdown, serviceNow, type Approval, type Entry, type FieldType, type FormField } from './Catalogue.logic'

const TOOL = 'service-catalogue-entry'

function Preview({ e }: { e: Entry }) {
  const fs = e.fields.filter((f) => f.label.trim())
  return (
    <div className="cat-preview" aria-label="Form preview">
      <div className="cat-card">
        <strong>{e.name || 'Service name'}</strong>
        <p>{e.summary || 'One-sentence summary'}</p>
        <span className="muted">{e.fulfilDays} working day{e.fulfilDays === 1 ? '' : 's'} · {costText(e)}</span>
      </div>
      <form className="cat-form" onSubmit={(ev) => ev.preventDefault()}>
        {fs.map((f, i) => {
          const id = `cat-prev-${i}`
          const label = <label htmlFor={id}>{f.label}{f.required ? ' *' : ''}</label>
          return (
            <div key={i} className="cat-field">
              {f.type === 'checkbox' ? <label htmlFor={id}><input id={id} type="checkbox" disabled /> {f.label}</label> : label}
              {f.type === 'textarea' && <textarea id={id} rows={2} disabled />}
              {f.type === 'select' && <select id={id} disabled><option>Choose…</option>{f.options.split('|').map((o) => o.trim()).filter(Boolean).map((o) => <option key={o}>{o}</option>)}</select>}
              {(f.type === 'text' || f.type === 'number' || f.type === 'user' || f.type === 'date') && <input id={id} type={f.type === 'date' ? 'date' : f.type === 'number' ? 'number' : 'text'} placeholder={f.type === 'user' ? 'Search people…' : ''} disabled />}
              {f.help && <small>{f.help}</small>}
            </div>
          )
        })}
        {!fs.length && <p className="muted">Add form fields to preview the request form.</p>}
        <button type="button" className="btn sm" disabled>Submit request</button>
      </form>
    </div>
  )
}

export default function Catalogue(_: ToolProps) {
  const [e, setE, clear] = useLocalDraft<Entry>(TOOL, EMPTY)
  const [out, setOut] = useState<'md' | 'json' | 'sn'>('md')
  const set = (x: Partial<Entry>) => setE({ ...e, ...x })
  const setF = (i: number, x: Partial<FormField>) => set({ fields: e.fields.map((f, k) => (k === i ? { ...f, ...x } : f)) })
  const move = (i: number, d: number) => { const f = [...e.fields]; const j = i + d; if (j < 0 || j >= f.length) return; [f[i], f[j]] = [f[j], f[i]]; set({ fields: f }) }
  const area = (k: keyof Entry, label: string, hint = '', rows = 3) => <Field label={label} hint={hint}>{(id) => <textarea id={id} rows={rows} value={String(e[k])} onChange={(ev) => set({ [k]: ev.target.value } as Partial<Entry>)} />}</Field>
  const tips = checks(e)
  const value = out === 'md' ? markdown(e) : out === 'json' ? jsonSchema(e) : serviceNow(e)
  const toggle = (a: Approval, on: boolean) => set({ approvals: on ? [...e.approvals.filter((x) => x !== a), a] : e.approvals.filter((x) => x !== a) })

  return (
    <div className="tool bc-tool">
      <ToolBar tool={TOOL} onSample={() => setE(SAMPLE)} onClear={clear} />
      <div className="tool-grid">
        <div>
          <Field label="Name" hint="What people want to do, starting with a verb.">{(id) => <input id={id} value={e.name} placeholder="Request a new laptop" onChange={(ev) => set({ name: ev.target.value })} />}</Field>
          <Field label="Category">{(id) => <input id={id} value={e.category} placeholder="Hardware" onChange={(ev) => set({ category: ev.target.value })} />}</Field>
          {area('summary', 'Summary', 'One sentence for tiles and search results.', 2)}
          {area('description', 'Description', 'What they get, in plain English.', 3)}
          {area('who', 'Who can ask', '', 2)}
          {area('included', 'What’s included', 'One per line.', 4)}
          {area('excluded', 'Not included', 'One per line.', 3)}
        </div>
        <div>
          <div className="field"><span className="field-label">Approvals (in order ticked)</span>
            {(Object.keys(APPROVALS) as Approval[]).filter((a) => a !== 'none').map((a) => <Check key={a} label={APPROVALS[a]} checked={e.approvals.includes(a)} onChange={(v) => toggle(a, v)} />)}
          </div>
          <Field label="Working days to fulfil">{(id) => <input id={id} className="mono" type="number" min={0} value={e.fulfilDays} onChange={(ev) => set({ fulfilDays: Math.max(0, Number(ev.target.value) || 0) })} />}</Field>
          <div className="tool-grid">
            <Field label="One-off cost (£)">{(id) => <input id={id} className="mono" type="number" min={0} value={e.costOneOff} onChange={(ev) => set({ costOneOff: Math.max(0, Number(ev.target.value) || 0) })} />}</Field>
            <Field label="Monthly cost (£)">{(id) => <input id={id} className="mono" type="number" min={0} value={e.costMonthly} onChange={(ev) => set({ costMonthly: Math.max(0, Number(ev.target.value) || 0) })} />}</Field>
          </div>
          <Check label="Charged to the requester’s cost centre" checked={e.chargeback} onChange={(v) => set({ chargeback: v })} />
          <Field label="Support hours">{(id) => <input id={id} value={e.supportHours} onChange={(ev) => set({ supportHours: ev.target.value })} />}</Field>
          <Field label="Service owner">{(id) => <input id={id} value={e.owner} onChange={(ev) => set({ owner: ev.target.value })} />}</Field>
          <Field label="Fulfilled by">{(id) => <input id={id} value={e.fulfiller} placeholder="Desktop Support" onChange={(ev) => set({ fulfiller: ev.target.value })} />}</Field>
          {area('keywords', 'Keywords', 'Synonyms people search with, separated by commas.', 2)}
        </div>
      </div>

      <h3>Request form</h3>
      <div className="table-wrap"><table className="result compact rt-edit">
        <thead><tr><th>Question</th><th>Type</th><th>Required</th><th>Options (a|b|c)</th><th>Help text</th><th><span className="sr-only">Actions</span></th></tr></thead>
        <tbody>{e.fields.map((f, i) => (
          <tr key={i}>
            <td><input aria-label="Question" value={f.label} onChange={(ev) => setF(i, { label: ev.target.value })} /></td>
            <td><select aria-label="Type" value={f.type} onChange={(ev) => setF(i, { type: ev.target.value as FieldType })}>{FIELD_TYPES.map((t) => <option key={t} value={t}>{t === 'user' ? 'person lookup' : t}</option>)}</select></td>
            <td><input type="checkbox" aria-label="Required" checked={f.required} onChange={(ev) => setF(i, { required: ev.target.checked })} /></td>
            <td><input aria-label="Options" className="mono" value={f.options} disabled={f.type !== 'select'} onChange={(ev) => setF(i, { options: ev.target.value })} /></td>
            <td><input aria-label="Help text" value={f.help} onChange={(ev) => setF(i, { help: ev.target.value })} /></td>
            <td className="nowrap">
              <button type="button" className="btn ghost sm" aria-label="Move up" onClick={() => move(i, -1)}>↑</button>
              <button type="button" className="btn ghost sm" aria-label="Move down" onClick={() => move(i, 1)}>↓</button>
              <button type="button" className="btn ghost sm" aria-label={`Remove ${f.label}`} onClick={() => set({ fields: e.fields.filter((_, k) => k !== i) })}>✕</button>
            </td>
          </tr>
        ))}</tbody>
      </table></div>
      <button type="button" className="btn ghost sm" onClick={() => set({ fields: [...e.fields, { label: '', type: 'text', required: false, options: '', help: '' }] })}>+ Add a question</button>

      <h3>Preview</h3>
      <Preview e={e} />
      {lines(e.included).length > 0 && <p className="note">The portal page lists {lines(e.included).length} included item{lines(e.included).length === 1 ? '' : 's'} and {lines(e.excluded).length} exclusion{lines(e.excluded).length === 1 ? '' : 's'}; see the Markdown output.</p>}

      <h3>Checks</h3>
      <ul className="itb-checks">{tips.map((t, i) => <li key={i} className={t.level}>{t.text}</li>)}</ul>

      <div className="field"><span className="field-label">Output</span>
        <Segmented label="Output" value={out} onChange={(v) => setOut(v as typeof out)} options={[{ value: 'md', label: 'Catalogue page' }, { value: 'json', label: 'Form as JSON Schema' }, { value: 'sn', label: 'ServiceNow variables' }]} />
      </div>
      <OutputBox tool={TOOL} label={out === 'md' ? 'Markdown' : out === 'json' ? 'JSON Schema' : 'Variable list'} value={value} filename={out === 'md' ? 'catalogue-entry.md' : out === 'json' ? 'request-form.schema.json' : 'servicenow-variables.txt'} mime={out === 'md' ? 'text/markdown' : out === 'json' ? 'application/json' : 'text/plain'} minRows={12} />
      <p className="note">JSON Schema works with form builders such as react-jsonschema-form and with Power Automate. Runs in your browser; drafts are kept only on this device.</p>
      <p className="note">Related: agree the targets behind it with the <Link href="/apps/sla-ola-builder">SLA and OLA builder</Link>, and write the self-help article with the <Link href="/apps/kb-article-builder">knowledge article builder</Link>.</p>
    </div>
  )
}
