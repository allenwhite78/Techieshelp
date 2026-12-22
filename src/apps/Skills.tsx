'use client'
import { useState } from 'react'
import Link from '../components/Link'
import { Field, OutputBox, Segmented, ToolBar, type ToolProps } from './kit'
import { useLocalDraft } from './kit/local'
import { EMPTY, LEVELS, LEVEL_HELP, SAMPLE, cell, checks, csv, importMatrix, markdown, personRows, skillRows, training, type Matrix } from './Skills.logic'

const TOOL = 'skills-matrix'

export default function Skills(_: ToolProps) {
  // Names and ratings of colleagues are personal: kept in this browser only.
  const [m, setM, clear] = useLocalDraft<Matrix>(TOOL, EMPTY)
  const [out, setOut] = useState<'md' | 'csv'>('md')
  const [paste, setPaste] = useState('')
  const [importErr, setImportErr] = useState<string[]>([])
  const set = (x: Partial<Matrix>) => setM({ ...m, ...x })
  const bump = (s: number, p: number) => set({ grid: m.skills.map((_, i) => m.people.map((__, j) => (i === s && j === p ? (cell(m, i, j) + 1) % 5 : cell(m, i, j)))) })
  const addPerson = () => set({ people: [...m.people, `Person ${m.people.length + 1}`], grid: m.skills.map((_, i) => [...m.people.map((__, j) => cell(m, i, j)), 0]) })
  const addSkill = () => set({ skills: [...m.skills, { name: `Skill ${m.skills.length + 1}`, area: '', critical: false }], grid: [...m.skills.map((_, i) => m.people.map((__, j) => cell(m, i, j))), m.people.map(() => 0)] })
  const delPerson = (p: number) => set({ people: m.people.filter((_, j) => j !== p), grid: m.skills.map((_, i) => m.people.map((__, j) => cell(m, i, j)).filter((_, j) => j !== p)) })
  const delSkill = (s: number) => set({ skills: m.skills.filter((_, i) => i !== s), grid: m.skills.map((_, i) => m.people.map((__, j) => cell(m, i, j))).filter((_, i) => i !== s) })
  const rows = skillRows(m)
  const people = personRows(m)
  const train = training(m)
  const tips = checks(m)

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => setM(SAMPLE)} onClear={clear} />
      <div className="tool-grid">
        <Field label="Team">{(id) => <input id={id} value={m.team} onChange={(e) => set({ team: e.target.value })} />}</Field>
        <Field label="People needed per skill" hint="How many should be able to work alone on each skill.">{(id) => <input id={id} className="mono" type="number" min={1} max={10} value={m.target} onChange={(e) => set({ target: Math.min(10, Math.max(1, Number(e.target.value) || 1)) })} />}</Field>
      </div>

      <details className="mb-small">
        <summary>Paste an existing matrix</summary>
        <Field label="From a spreadsheet" hint="Header row: Skill, (Area), (Critical), then names. One row per skill; levels 0–4 or words like Expert. A * after a skill marks it critical.">
          {(id) => <textarea id={id} rows={5} className="mono" value={paste} onChange={(e) => setPaste(e.target.value)} placeholder={'Skill,Area,Asha,Ben\nTerraform *,Cloud,3,1'} />}
        </Field>
        <button type="button" className="btn ghost sm" disabled={!paste.trim()} onClick={() => { const r = importMatrix(paste); setImportErr(r.errors); if (r.m) setM({ ...r.m, team: m.team, target: m.target }) }}>Import</button>
        {importErr.length > 0 && <ul className="itb-checks">{importErr.map((e, i) => <li key={i} className="warn">{e}</li>)}</ul>}
      </details>

      <p className="note">Select a cell to step through levels: {LEVELS.map((l, i) => <span key={l} className={`sk-chip l${i}`} title={LEVEL_HELP[i]}>{i} {l}</span>)}</p>
      <div className="table-wrap"><table className="result compact sk-grid">
        <thead><tr><th>Skill</th><th>Critical</th>{m.people.map((n, p) => (
          <th key={p}><input aria-label="Person name" value={n} onChange={(e) => set({ people: m.people.map((x, j) => (j === p ? e.target.value : x)) })} /><button type="button" className="linkish" aria-label={`Remove ${n}`} onClick={() => delPerson(p)}>✕</button></th>
        ))}<th>Can work alone</th><th><span className="sr-only">Actions</span></th></tr></thead>
        <tbody>{m.skills.map((s, i) => {
          const r = rows[i]
          return (
            <tr key={i}>
              <td><input aria-label="Skill" value={s.name} onChange={(e) => set({ skills: m.skills.map((x, k) => (k === i ? { ...x, name: e.target.value } : x)) })} /></td>
              <td><input type="checkbox" aria-label="Critical" checked={s.critical} onChange={(e) => set({ skills: m.skills.map((x, k) => (k === i ? { ...x, critical: e.target.checked } : x)) })} /></td>
              {m.people.map((n, p) => { const v = cell(m, i, p); return <td key={p}><button type="button" className={`sk-cell l${v}`} aria-label={`${n}, ${s.name}: ${LEVELS[v]}`} title={LEVEL_HELP[v]} onClick={() => bump(i, p)}>{v}</button></td> })}
              <td className={r.capable < m.target ? (s.critical ? 'bad' : '') : ''}>{r.capable}{r.spof ? ` (only ${r.spof})` : ''}</td>
              <td><button type="button" className="btn ghost sm" aria-label={`Remove ${s.name}`} onClick={() => delSkill(i)}>✕</button></td>
            </tr>
          )
        })}</tbody>
      </table></div>
      <div className="btn-row">
        <button type="button" className="btn ghost sm" onClick={addPerson}>+ Add a person</button>
        <button type="button" className="btn ghost sm" onClick={addSkill}>+ Add a skill</button>
      </div>

      {m.people.length > 0 && m.skills.length > 0 && (
        <>
          <h3>People</h3>
          <div className="table-wrap"><table className="result compact">
            <thead><tr><th>Person</th><th>Works alone on</th><th>Expert in</th><th>Only cover for</th></tr></thead>
            <tbody>{people.map((p) => <tr key={p.index} className={p.soleCover.length >= 2 ? 'on' : ''}><td>{p.name}</td><td>{p.capable} of {m.skills.length}</td><td>{p.expertIn.join(', ') || '–'}</td><td className={p.soleCover.length ? 'bad' : ''}>{p.soleCover.join(', ') || '–'}</td></tr>)}</tbody>
          </table></div>
          {train.length > 0 && (
            <>
              <h3>Training priorities</h3>
              <ol className="sk-train">{train.map((t) => <li key={t.skill}><strong>{t.skill}</strong>{t.critical ? ' (critical)' : ''}: train {t.who.map((w) => `${w.name} (now ${LEVELS[w.from].toLowerCase()})`).join(' and ') || 'or hire someone'}{t.mentor ? `, paired with ${t.mentor}` : ', with external training (nobody in the team can teach it)'}.</li>)}</ol>
            </>
          )}
        </>
      )}

      <h3>Checks</h3>
      <ul className="itb-checks">{tips.map((a, i) => <li key={i} className={a.level}>{a.text}</li>)}</ul>

      <div className="field"><span className="field-label">Output</span>
        <Segmented label="Output" value={out} onChange={(v) => setOut(v as typeof out)} options={[{ value: 'md', label: 'Markdown report' }, { value: 'csv', label: 'CSV (opens in Excel)' }]} />
      </div>
      <OutputBox tool={TOOL} label={out === 'md' ? 'Markdown' : 'CSV'} value={out === 'md' ? markdown(m) : csv(m)} filename={out === 'md' ? 'skills-matrix.md' : 'skills-matrix.csv'} mime={out === 'md' ? 'text/markdown' : 'text/csv'} minRows={10} />
      <p className="note">Rate skills with people, not about them: self-assessment plus a conversation is fairer and more accurate. Runs in your browser; names and ratings stay on this device.</p>
      <p className="note">Related: plan each person’s next certification with the <Link href="/apps/cert-path-planner">certification path planner</Link>, and fill gaps with the <Link href="/apps/interview-question-bank">interview question bank</Link>.</p>
    </div>
  )
}
