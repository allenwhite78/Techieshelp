'use client'
import { Field, OutputBox, Segmented, ToolBar, type ToolProps } from './kit'
import { raciTone } from './kit/export/image'
import { useLocalDraft } from './kit/local'
import { useState } from 'react'
import { CODES, CODE_HELP, TEMPLATES, addRole, addTask, check, nextCode, removeRole, toCsv, toMarkdown, type Code, type Matrix } from './Raci.logic'

const TOOL = 'raci-matrix-builder'
const SAMPLE = TEMPLATES.change.matrix

export default function Raci(_: ToolProps) {
  // Names of people and teams stay in this browser only.
  const [m, setM, clear] = useLocalDraft<Matrix>('raci', SAMPLE)
  const [format, setFormat] = useState<'md' | 'csv'>('md')
  const issues = check(m)
  const setCell = (ti: number, ri: number, c: Code) => setM((x) => ({ ...x, tasks: x.tasks.map((t, j) => (j === ti ? { ...t, cells: t.cells.map((v, k) => (k === ri ? c : v)) } : t)) }))
  const taskIssue = (ti: number) => issues.some((i) => i.task === ti && i.level === 'error')

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => setM(SAMPLE)} onClear={() => { clear(); setM({ title: '', roles: ['Role 1', 'Role 2'], tasks: [{ name: 'Task 1', cells: ['', ''] }] }) }} />
      <div className="field">
        <span className="field-label">Start from a template</span>
        <div className="pill-row">{Object.entries(TEMPLATES).map(([k, t]) => <button key={k} type="button" className="pill" onClick={() => setM(structuredClone(t.matrix))}>{t.label}</button>)}</div>
      </div>
      <Field label="Title">{(id) => <input id={id} value={m.title} onChange={(e) => setM((x) => ({ ...x, title: e.target.value }))} style={{ maxWidth: 420 }} />}</Field>

      <div className="table-wrap">
        <table className="result compact raci">
          <thead>
            <tr>
              <th>Task</th>
              {m.roles.map((r, ri) => (
                <th key={ri}>
                  <input aria-label={`Role ${ri + 1}`} value={r} onChange={(e) => setM((x) => ({ ...x, roles: x.roles.map((v, k) => (k === ri ? e.target.value : v)) }))} />
                  <button type="button" className="btn ghost sm" aria-label={`Remove ${r}`} onClick={() => setM((x) => removeRole(x, ri))}>✕</button>
                </th>
              ))}
              <th><button type="button" className="btn ghost sm" onClick={() => setM((x) => addRole(x, `Role ${x.roles.length + 1}`))}>+ Role</button></th>
            </tr>
          </thead>
          <tbody>
            {m.tasks.map((t, ti) => (
              <tr key={ti} className={taskIssue(ti) ? 'bad' : ''}>
                <td><input aria-label={`Task ${ti + 1}`} value={t.name} onChange={(e) => setM((x) => ({ ...x, tasks: x.tasks.map((v, k) => (k === ti ? { ...v, name: e.target.value } : v)) }))} /></td>
                {m.roles.map((r, ri) => {
                  const c = t.cells[ri] ?? ''
                  return (
                    <td key={ri} className="raci-cell">
                      <button type="button" className={`raci-code raci-${c.replace('/', '')}`} aria-label={`${t.name}, ${r}: ${c || 'none'}. Click to change`} title={c ? CODE_HELP[c] : 'Click to set'} onClick={() => setCell(ti, ri, nextCode(c))}>{c || '·'}</button>
                    </td>
                  )
                })}
                <td><button type="button" className="btn ghost sm" aria-label={`Remove ${t.name}`} onClick={() => setM((x) => ({ ...x, tasks: x.tasks.filter((_, k) => k !== ti) }))}>✕</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="pill-row"><button type="button" className="btn ghost sm" onClick={() => setM((x) => addTask(x, `Task ${x.tasks.length + 1}`))}>+ Task</button></div>
      <p className="muted" style={{ fontSize: 14 }}>Click a cell to cycle through {CODES.filter(Boolean).join(', ')}. {Object.entries(CODE_HELP).map(([k, v]) => `${k}: ${v.split(':')[1].trim()}`).join(' · ')}</p>

      {issues.length > 0 ? (
        <div className={`callout ${issues.some((i) => i.level === 'error') ? 'warning' : 'tip'}`}>
          <strong>{issues.filter((i) => i.level === 'error').length} problem(s), {issues.filter((i) => i.level === 'warn').length} suggestion(s)</strong>
          <ul style={{ margin: '6px 0 0', paddingLeft: 20 }}>{issues.map((i) => <li key={i.msg}>{i.msg}</li>)}</ul>
        </div>
      ) : <div className="callout tip"><strong>Looks good</strong>Every task has one Accountable owner and someone Responsible.</div>}

      <Segmented label="Export" value={format} onChange={setFormat} options={[{ value: 'md', label: 'Markdown (Confluence, wikis, Teams)' }, { value: 'csv', label: 'CSV (Excel)' }]} />
      <OutputBox tool={TOOL} label={format === 'md' ? 'Markdown' : 'CSV'} value={format === 'md' ? toMarkdown(m) : toCsv(m)} filename={format === 'md' ? 'raci.md' : 'raci.csv'} mime={format === 'csv' ? 'text/csv' : 'text/markdown'} minRows={8} exports={{ slides: true, image: { markdown: toMarkdown(m), tone: raciTone } }} />
      <p className="note">Use roles rather than named people where you can, so the matrix survives staff changes. Your matrix is saved in this browser only.</p>
    </div>
  )
}
