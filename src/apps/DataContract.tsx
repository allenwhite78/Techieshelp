'use client'
import { useEffect, useState } from 'react'
import Link from '../components/Link'
import { Field, OutputBox, Segmented, ToolBar, type ToolProps, SourceLinks } from './kit'
import { useLocalDraft } from './kit/local'
import { CLASSES, EMPTY, LAST_CHECKED, ODCS_VERSIONS, SAMPLE, SOURCES, TYPES, checks, dbt, guessPii, importColumns, markdown, sqlChecks, yaml, type Column, type OdcsVersion, type Rule, type Spec } from './DataContract.logic'

const TOOL = 'data-contract-generator'
type Out = 'yaml' | 'md' | 'sql' | 'dbt'
const RULES: { v: Rule['kind']; label: string; ph: string; col: boolean }[] = [
  { v: 'rowcount', label: 'Minimum rows a day', ph: '1000', col: false },
  { v: 'nulls', label: 'Maximum nulls', ph: '0', col: true },
  { v: 'unique', label: 'Unique', ph: '', col: true },
  { v: 'allowed', label: 'Allowed values', ph: 'from the column, or a, b, c', col: true },
  { v: 'range', label: 'Range', ph: '0..100000', col: true },
  { v: 'fresh', label: 'Freshness (hours)', ph: '24', col: true },
  { v: 'sql', label: 'Custom SQL (must return 0)', ph: 'SELECT COUNT(*) FROM …', col: false },
]

export default function DataContract(_: ToolProps) {
  // Contracts describe internal systems, so they're kept in this browser only.
  const [s, setS, clear] = useLocalDraft<Spec>(TOOL, EMPTY)
  // Set after hydration so the server and browser render the same text.
  const [created, setCreated] = useState('')
  useEffect(() => { setCreated(new Date().toISOString().replace(/\.\d+Z$/, 'Z')) }, [])
  const [out, setOut] = useState<Out>('yaml')
  const [std, setStd] = useState<OdcsVersion>('v3.2.0')
  const [imp, setImp] = useState('')
  const [impMsg, setImpMsg] = useState('')
  const set = (p: Partial<Spec>) => setS({ ...s, ...p })
  const setCol = (i: number, p: Partial<Column>) => set({ columns: s.columns.map((c, k) => (k === i ? { ...c, ...p } : c)) })
  const setRule = (i: number, p: Partial<Rule>) => set({ rules: s.rules.map((r, k) => (k === i ? { ...r, ...p } : r)) })
  const c = checks(s)
  const text = (k: keyof Spec, label: string, hint?: string, ph?: string) => <Field label={label} hint={hint}>{(id) => <input id={id} value={s[k] as string} placeholder={ph} onChange={(e) => set({ [k]: e.target.value } as Partial<Spec>)} />}</Field>
  const area = (k: keyof Spec, label: string, hint?: string) => <Field label={label} hint={hint}>{(id) => <textarea id={id} rows={2} value={s[k] as string} onChange={(e) => set({ [k]: e.target.value } as Partial<Spec>)} />}</Field>
  const doImport = () => {
    const r = importColumns(imp)
    if (r.error) { setImpMsg(r.error); return }
    set({ columns: r.columns })
    setImpMsg(`Imported ${r.columns.length} columns. Check the types, keys and classifications.`)
  }
  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => setS(SAMPLE)} onClear={clear} />
      <h3>The dataset</h3>
      <div className="tool-grid">
        {text('name', 'Name', undefined, 'Store orders')}
        {text('id', 'Contract ID', 'Lower case with hyphens; left blank, it comes from the name')}
        {text('version', 'Version', 'Semantic: major.minor.patch')}
        <Field label="Status">{(id) => <select id={id} value={s.status} onChange={(e) => set({ status: e.target.value as Spec['status'] })}><option value="draft">Draft</option><option value="active">Active</option><option value="deprecated">Deprecated</option></select>}</Field>
        {text('domain', 'Domain')}{text('product', 'Data product')}
      </div>
      <div className="tool-grid bc-tool">
        {area('purpose', 'Purpose', 'What it holds and what it’s for')}{area('usage', 'How to use it', 'Joins, units, time zones')}{area('limitations', 'Limitations', 'Known gaps and quirks')}
      </div>
      <h3>Ownership and service levels</h3>
      <div className="tool-grid">
        {text('owner', 'Owner team')}{text('ownerEmail', 'Owner contact', undefined, 'team@example.com')}{text('steward', 'Data steward')}{text('support', 'Support channel', undefined, 'Teams: #data')}
        <Field label="Platform">{(id) => <select id={id} value={s.server} onChange={(e) => set({ server: e.target.value as Spec['server'] })}><option value="postgres">PostgreSQL</option><option value="sqlserver">SQL Server / Azure SQL</option><option value="snowflake">Snowflake</option><option value="bigquery">BigQuery</option><option value="databricks">Databricks</option><option value="redshift">Redshift</option><option value="s3">Files in S3 / ADLS</option></select>}</Field>
        {text('location', s.server === 's3' ? 'Location' : s.server === 'bigquery' ? 'Project.dataset' : 'Database.schema')}
        {text('table', s.server === 's3' ? 'Folder or file name' : 'Table name')}
        <Field label="Freshness (hours)" hint="Maximum age of the newest data">{(id) => <input id={id} className="mono" type="number" min={0} value={s.freshnessHours} onChange={(e) => set({ freshnessHours: Math.max(0, Number(e.target.value) || 0) })} />}</Field>
        {text('schedule', 'Update schedule', undefined, 'Daily by 07:00')}
        <Field label="Retention (days)" hint={s.retentionDays ? `${(s.retentionDays / 365).toFixed(1)} years` : '0 for not stated'}>{(id) => <input id={id} className="mono" type="number" min={0} value={s.retentionDays} onChange={(e) => set({ retentionDays: Math.max(0, Number(e.target.value) || 0) })} />}</Field>
        {text('availability', 'Availability (%)')}
      </div>

      <h3>Columns</h3>
      <details className="mb-small">
        <summary>Import from sample data or a CREATE TABLE statement</summary>
        <Field label="Paste JSON, CSV or SQL DDL" hint="Columns, types, keys and likely personal data are detected; the text isn’t saved">{(id) => <textarea id={id} rows={5} className="mono" value={imp} onChange={(e) => setImp(e.target.value)} spellCheck={false} />}</Field>
        <button type="button" className="btn sm" onClick={doImport}>Replace columns</button> {impMsg && <span className="muted" style={{ fontSize: 14 }}>{impMsg}</span>}
      </details>
      <div className="table-wrap"><table className="result compact dc-cols">
        <thead><tr><th>Column</th><th>Type</th><th title="Required">Req</th><th title="Primary key">PK</th><th>Unique</th><th>Classification</th><th title="Personal data">PII</th><th>Description</th><th>Allowed values</th><th><span className="sr-only">Actions</span></th></tr></thead>
        <tbody>{s.columns.map((col, i) => (
          <tr key={i}>
            <td><input aria-label="Column name" className="mono" value={col.name} onChange={(e) => setCol(i, { name: e.target.value, ...(guessPii(e.target.value) && !col.pii ? { pii: true, classification: 'confidential' as const } : {}) })} /></td>
            <td><select aria-label="Type" value={col.type} onChange={(e) => setCol(i, { type: e.target.value as Column['type'] })}>{TYPES.map((t) => <option key={t}>{t}</option>)}</select></td>
            <td><input type="checkbox" aria-label="Required" checked={col.required} onChange={(e) => setCol(i, { required: e.target.checked })} /></td>
            <td><input type="checkbox" aria-label="Primary key" checked={col.pk} onChange={(e) => setCol(i, { pk: e.target.checked, ...(e.target.checked ? { required: true, unique: true } : {}) })} /></td>
            <td><input type="checkbox" aria-label="Unique" checked={col.unique} onChange={(e) => setCol(i, { unique: e.target.checked })} /></td>
            <td><select aria-label="Classification" value={col.classification} onChange={(e) => setCol(i, { classification: e.target.value as Column['classification'] })}>{CLASSES.map((t) => <option key={t}>{t}</option>)}</select></td>
            <td><input type="checkbox" aria-label="Personal data" checked={col.pii} onChange={(e) => setCol(i, { pii: e.target.checked })} /></td>
            <td><input aria-label="Description" value={col.description} onChange={(e) => setCol(i, { description: e.target.value })} /></td>
            <td><input aria-label="Allowed values" value={col.allowed} placeholder="a, b, c" onChange={(e) => setCol(i, { allowed: e.target.value })} /></td>
            <td><button type="button" className="btn ghost sm" aria-label={`Remove ${col.name}`} onClick={() => set({ columns: s.columns.filter((_, k) => k !== i) })}>✕</button></td>
          </tr>
        ))}</tbody>
      </table></div>
      <button type="button" className="btn ghost sm" onClick={() => set({ columns: [...s.columns, { name: '', type: 'string', required: false, unique: false, pk: false, classification: 'internal', pii: false, description: '', example: '', allowed: '' }] })}>+ Add a column</button>

      <h3>Quality rules</h3>
      <div className="dc-rules">
        {s.rules.map((r, i) => {
          const def = RULES.find((x) => x.v === r.kind)!
          return (
            <div key={i} className="dc-rule">
              <select aria-label="Rule" value={r.kind} onChange={(e) => setRule(i, { kind: e.target.value as Rule['kind'] })}>{RULES.map((x) => <option key={x.v} value={x.v}>{x.label}</option>)}</select>
              {def.col ? <select aria-label="Column" value={r.column} onChange={(e) => setRule(i, { column: e.target.value })}><option value="">Column…</option>{s.columns.map((c2) => <option key={c2.name}>{c2.name}</option>)}</select> : <span />}
              {r.kind !== 'unique' ? <input aria-label="Value" className="mono" value={r.value} placeholder={def.ph} onChange={(e) => setRule(i, { value: e.target.value })} /> : <span />}
              <select aria-label="Severity" value={r.severity} onChange={(e) => setRule(i, { severity: e.target.value as Rule['severity'] })}><option value="error">Error</option><option value="warning">Warning</option></select>
              <button type="button" className="btn ghost sm" aria-label="Remove rule" onClick={() => set({ rules: s.rules.filter((_, k) => k !== i) })}>✕</button>
            </div>
          )
        })}
        <button type="button" className="btn ghost sm" onClick={() => set({ rules: [...s.rules, { kind: 'nulls', column: '', value: '0', severity: 'error', description: '' }] })}>+ Add a rule</button>
      </div>
      <Field label="Known consumers" hint="One per line: reports, models, teams">{(id) => <textarea id={id} rows={3} value={s.consumers} onChange={(e) => set({ consumers: e.target.value })} />}</Field>

      <h3>Checks</h3>
      <ul className="itb-checks">{c.map((x, i) => <li key={i} className={x.level}>{x.text}</li>)}</ul>
      <Segmented label="Output" value={out} onChange={setOut} options={[{ value: 'yaml', label: 'ODCS YAML' }, { value: 'md', label: 'Readable (Markdown)' }, { value: 'sql', label: 'SQL checks' }, { value: 'dbt', label: 'dbt schema.yml' }]} />
      {out === 'yaml' && <Field label="Version of the standard" hint="v3.2.0 is current. Choose v3.0.2 if the tool that reads your contract doesn’t support it yet.">{(id) => <select id={id} value={std} onChange={(e) => setStd(e.target.value as OdcsVersion)}>{ODCS_VERSIONS.map((v) => <option key={v}>{v}</option>)}</select>}</Field>}
      {out === 'yaml' && <OutputBox tool={TOOL} label="datacontract.odcs.yaml" value={yaml(s, created, std)} filename={`${(s.id || s.name || 'dataset').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.odcs.yaml`} mime="text/yaml" minRows={20} />}
      {out === 'md' && <OutputBox tool={TOOL} label="Contract (Markdown)" value={markdown(s)} filename="data-contract.md" mime="text/markdown" minRows={18} wrap />}
      {out === 'sql' && <OutputBox tool={TOOL} label="Quality checks (SQL)" value={sqlChecks(s)} filename="quality-checks.sql" minRows={14} />}
      {out === 'dbt' && <OutputBox tool={TOOL} label="schema.yml (dbt)" value={dbt(s)} filename="schema.yml" mime="text/yaml" minRows={16} />}
      <p className="note">The YAML follows the Open Data Contract Standard (ODCS): validate it with the ODCS JSON Schema or the Data Contract CLI before publishing. Physical types are typical for the platform; adjust lengths and precision to match your tables. Last checked {LAST_CHECKED}. Saved in this browser only. To infer types from sample data in other formats, use the <Link href="/apps/schema-converter">Schema Converter</Link>.<SourceLinks sources={SOURCES} /></p>
    </div>
  )
}
