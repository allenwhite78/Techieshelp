'use client'
import { useState } from 'react'
import Link from '../components/Link'
import { Check, Field, OutputBox, Segmented, ToolBar, type ToolProps, SourceLinks } from './kit'
import { useLocalDraft } from './kit/local'
import { CAT, CATEGORIES, DIALECTS, EMPTY, LAST_CHECKED, SAMPLE, SOURCES, azureLifecycle, blankDataset, checks, csv, human, markdown, s3Lifecycle, schedule, sql, type Action, type Dataset, type Dialect, type Plan } from './Retention.logic'

const TOOL = 'data-retention-planner'
const AREAS = [...new Set(CATEGORIES.map((c) => c.area))]
const ACTIONS: Action[] = ['delete', 'anonymise', 'archive', 'review']

export default function Retention(_: ToolProps) {
  // Table names, buckets and storage accounts describe your estate: kept in this browser only.
  const [p, setP, clear] = useLocalDraft<Plan>(TOOL, EMPTY)
  const [out, setOut] = useState<'md' | 'csv' | 'sql' | 's3' | 'azure'>('md')
  const set = (x: Partial<Plan>) => setP({ ...p, ...x })
  const setD = (i: number, x: Partial<Dataset>) => set({ datasets: p.datasets.map((d, k) => (k === i ? { ...d, ...x } : d)) })
  const rows = schedule(p)
  const tips = checks(p)
  const s3 = s3Lifecycle(p)
  const az = azureLifecycle(p)
  const value = out === 'md' ? markdown(p) : out === 'csv' ? csv(p) : out === 'sql' ? sql(p)
    : out === 's3' ? (s3.length ? s3.map((x) => `// aws s3api put-bucket-lifecycle-configuration --bucket ${x.bucket} --lifecycle-configuration file://lifecycle-${x.bucket}.json\n${x.json}`).join('\n\n') : '// No s3:// locations in the plan.')
    : (az.length ? az.map((x) => `// az storage account management-policy create --account-name ${x.account} --resource-group <rg> --policy @policy-${x.account}.json\n${x.json}`).join('\n\n') : '// No Azure Blob locations in the plan.')

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => setP(SAMPLE)} onClear={clear} />
      <div className="tool-grid">
        <Field label="Organisation">{(id) => <input id={id} value={p.org} placeholder="Contoso Ltd" onChange={(e) => set({ org: e.target.value })} />}</Field>
        <Field label="Schedule owner">{(id) => <input id={id} value={p.owner} placeholder="Data Protection Lead" onChange={(e) => set({ owner: e.target.value })} />}</Field>
        <Field label="Grace period (days)" hint="Extra time before deletion to catch late corrections.">{(id) => <input id={id} className="mono" type="number" min={0} value={p.graceDays} onChange={(e) => set({ graceDays: Math.max(0, Number(e.target.value) || 0) })} />}</Field>
        <div><Check label="We operate in Scotland" hint="Scottish limitation periods are usually 5 years, not 6." checked={p.scotland} onChange={(v) => set({ scotland: v })} /></div>
      </div>

      <h3>Datasets</h3>
      <div className="table-wrap"><table className="result compact rt-edit">
        <thead><tr><th>Dataset</th><th>Record type</th><th>Location</th><th>Date column</th><th>Keep (months)</th><th>Then</th><th>Personal columns</th><th>Reason if different</th><th><span className="sr-only">Actions</span></th></tr></thead>
        <tbody>{p.datasets.map((d, i) => {
          const cat = CAT[d.category] ?? CAT.custom
          return (
            <tr key={i}>
              <td><input aria-label="Dataset name" value={d.name} onChange={(e) => setD(i, { name: e.target.value })} /></td>
              <td><select aria-label="Record type" value={d.category} onChange={(e) => setD(i, { category: e.target.value, action: CAT[e.target.value].action })}>
                {AREAS.map((a) => <optgroup key={a} label={a}>{CATEGORIES.filter((c) => c.area === a).map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</optgroup>)}
              </select></td>
              <td><input aria-label="Location" className="mono" value={d.location} placeholder="schema.table or s3://…" onChange={(e) => setD(i, { location: e.target.value })} /></td>
              <td><input aria-label="Date column" className="mono" value={d.dateColumn} placeholder={cat.trigger === 'event' ? 'left_on' : 'created_at'} onChange={(e) => setD(i, { dateColumn: e.target.value })} /></td>
              <td><input aria-label="Months to keep" className="mono" type="number" min={0} value={d.months || ''} placeholder={String(cat.months)} onChange={(e) => setD(i, { months: Math.max(0, Math.round(Number(e.target.value) || 0)) })} /></td>
              <td><select aria-label="Then" value={d.action} onChange={(e) => setD(i, { action: e.target.value as Action })}>{ACTIONS.map((a) => <option key={a} value={a}>{a[0].toUpperCase() + a.slice(1)}</option>)}</select></td>
              <td><input aria-label="Personal columns" className="mono" value={d.personalColumns} disabled={d.action !== 'anonymise'} placeholder={d.action === 'anonymise' ? 'name, email' : ''} onChange={(e) => setD(i, { personalColumns: e.target.value })} /></td>
              <td><input aria-label="Reason" value={d.reason} onChange={(e) => setD(i, { reason: e.target.value })} /></td>
              <td><button type="button" className="btn ghost sm" aria-label={`Remove ${d.name}`} onClick={() => set({ datasets: p.datasets.filter((_, k) => k !== i) })}>✕</button></td>
            </tr>
          )
        })}</tbody>
      </table></div>
      <button type="button" className="btn ghost sm" onClick={() => set({ datasets: [...p.datasets, blankDataset()] })}>+ Add a dataset</button>
      <p className="note">Leave Keep blank to use the period for that record type. Locations like <span className="mono">schema.table</span> get SQL; <span className="mono">s3://bucket/prefix/</span> and Azure blob URLs get lifecycle rules.</p>

      {rows.length > 0 && (
        <>
          <h3>Schedule</h3>
          <div className="table-wrap"><table className="result compact">
            <thead><tr><th>Dataset</th><th>Keep for</th><th>Starting</th><th>Then</th><th>Basis</th><th>Source</th></tr></thead>
            <tbody>{rows.map((r, i) => (
              <tr key={i} className={r.minMonths !== null && r.months < r.minMonths ? 'on' : ''}>
                <td>{r.dataset.name}</td>
                <td className={r.minMonths !== null && r.months < r.minMonths ? 'bad' : ''}>{human(r.months)}</td>
                <td>{r.trigger}</td>
                <td>{r.action}</td>
                <td>{r.basis === 'statutory' ? 'Law' : r.basis === 'guidance' ? 'Regulator guidance' : 'Common practice'}</td>
                <td>{r.source}{r.cat.note ? `. ${r.cat.note}` : ''}</td>
              </tr>
            ))}</tbody>
          </table></div>
        </>
      )}

      <h3>Checks</h3>
      <ul className="itb-checks">{tips.map((t, i) => <li key={i} className={t.level}>{t.text}</li>)}</ul>

      <div className="field"><span className="field-label">Output</span>
        <Segmented label="Output" value={out} onChange={(v) => setOut(v as typeof out)} options={[{ value: 'md', label: 'Schedule' }, { value: 'csv', label: 'CSV' }, { value: 'sql', label: 'SQL jobs' }, { value: 's3', label: 'S3 lifecycle' }, { value: 'azure', label: 'Azure lifecycle' }]} />
      </div>
      {out === 'sql' && (
        <div className="field"><span className="field-label">SQL dialect</span>
          <Segmented label="SQL dialect" value={p.dialect} onChange={(v) => set({ dialect: v as Dialect })} options={(Object.keys(DIALECTS) as Dialect[]).map((k) => ({ value: k, label: DIALECTS[k] }))} />
        </div>
      )}
      <OutputBox tool={TOOL} label={{ md: 'Markdown', csv: 'CSV', sql: 'SQL', s3: 'S3 lifecycle configuration', azure: 'Azure Storage lifecycle policy' }[out]} value={value} filename={{ md: 'retention-schedule.md', csv: 'retention-schedule.csv', sql: 'retention-jobs.sql', s3: 'lifecycle.json', azure: 'policy.json' }[out]} mime={{ md: 'text/markdown', csv: 'text/csv', sql: 'application/sql', s3: 'application/json', azure: 'application/json' }[out]} minRows={12} />
      <p className="note">Periods are UK statutory minimums or common practice, last checked {LAST_CHECKED}. They’re a starting point, not legal advice: your sector, contracts or a regulator may need longer. A lifecycle file holding several buckets or accounts lists each one with its command; save each JSON separately. Runs in your browser.<SourceLinks sources={SOURCES} /></p>
      <p className="note">Related: describe each dataset in a <Link href="/apps/data-contract-generator">data contract</Link> or a <Link href="/apps/data-product-canvas">data product canvas</Link>.</p>
    </div>
  )
}
