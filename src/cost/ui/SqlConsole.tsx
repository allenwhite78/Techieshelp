'use client'
/**
 * The SQL console (Cost Explorer C4): DuckDB SQL over the normalised `costs` table, read-only, with a query library,
 * queries saved in the project, and results as a table or CSV. Runs in this tab like everything else.
 */
import { useState } from 'react'
import type { SqlEngine } from '@/engines/sql/engine'
import { track } from '@/lib/track'
import { cryptoId, type CostProject } from '../project'
import { QUERY_LIBRARY, checkReadOnly, csvName, toCsv, type SavedQuery } from '../tools'

const SHOW = 200
const MAX = 100_000

export function download(name: string, text: string, type = 'text/csv;charset=utf-8') {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export default function SqlConsole({ engine, project, onProject }: { engine: SqlEngine; project: CostProject; onProject: (p: CostProject) => void }) {
  const saved = project.queries ?? []
  const [sql, setSql] = useState(QUERY_LIBRARY[0]!.sql)
  const [rows, setRows] = useState<Record<string, unknown>[] | null>(null)
  const [cols, setCols] = useState<string[]>([])
  const [error, setError] = useState('')
  const [ms, setMs] = useState(0)
  const [busy, setBusy] = useState(false)
  const [name, setName] = useState('')

  const run = async () => {
    const problem = checkReadOnly(sql)
    if (problem) { setError(problem); setRows(null); return }
    setBusy(true); setError('')
    const t = performance.now()
    try {
      const r = (await engine.query<Record<string, unknown>>(`SELECT * FROM (${sql.trim().replace(/;\s*$/, '')}) LIMIT ${MAX + 1}`).catch(async (e) => {
        // DESCRIBE, SUMMARIZE and PIVOT can't be wrapped in a sub-query; run those as they are.
        if (/^\s*(describe|summarize|pivot|unpivot|show|explain)\b/i.test(sql)) return engine.query<Record<string, unknown>>(sql)
        throw e
      }))
      setRows(r); setCols(r[0] ? Object.keys(r[0]) : [])
      setMs(Math.round(performance.now() - t))
      track('cost_sql_run')
    } catch (e) {
      setRows(null)
      setError((e as Error).message.replace(/^.*?Error: /, '').slice(0, 400))
    } finally { setBusy(false) }
  }
  const save = () => {
    const n = name.trim() || `Query ${saved.length + 1}`
    const q: SavedQuery = { id: cryptoId(), name: n, sql }
    onProject({ ...project, queries: [...saved, q] }); setName('')
  }

  return (
    <>
      <section className="ce-card" aria-labelledby="ce-sql-h">
        <div className="ce-card-head">
          <h2 id="ce-sql-h">SQL console</h2>
          <div className="ce-controls">
            <label>Start from <select value="" onChange={(e) => { const q = [...QUERY_LIBRARY, ...saved].find((x) => x.id === e.target.value); if (q) setSql(q.sql) }}>
              <option value="">Choose a query…</option>
              <optgroup label="Library">{QUERY_LIBRARY.map((q) => <option key={q.id} value={q.id}>{q.name}</option>)}</optgroup>
              {saved.length > 0 && <optgroup label="Saved in this project">{saved.map((q) => <option key={q.id} value={q.id}>{q.name}</option>)}</optgroup>}
            </select></label>
          </div>
        </div>
        <p className="muted small">Read-only DuckDB SQL over one table, <code>costs</code>, with FOCUS column names (try <em>What columns are there?</em>). It runs in this tab; nothing is sent anywhere. Ctrl+Enter runs the query.</p>
        <textarea className="ce-sql" aria-label="SQL query" spellCheck={false} rows={8} value={sql} onChange={(e) => setSql(e.target.value)}
          onKeyDown={(e) => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); void run() } }} />
        <div className="ce-controls">
          <button type="button" className="btn sm" disabled={busy} onClick={() => void run()}>{busy ? 'Running…' : 'Run'}</button>
          <label>Save as <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="My query" /></label>
          <button type="button" className="btn ghost sm" onClick={save}>Save query</button>
          {rows && rows.length > 0 && <button type="button" className="btn ghost sm" onClick={() => { download(csvName(project.name, 'query'), toCsv(rows.slice(0, MAX), cols)); track('cost_report_exported', { type: 'csv' }) }}>Download CSV</button>}
        </div>
        {error && <p className="ce-problem" role="alert">⚠ {error}</p>}
        {saved.length > 0 && (
          <ul className="ce-notes" aria-label="Saved queries">
            {saved.map((q) => <li key={q.id}><button type="button" className="linkish" onClick={() => setSql(q.sql)}>{q.name}</button><button type="button" className="linkish" onClick={() => onProject({ ...project, queries: saved.filter((x) => x.id !== q.id) })} aria-label={`Delete saved query ${q.name}`}>Delete</button></li>)}
          </ul>
        )}
      </section>
      {rows && (
        <section className="ce-card" aria-labelledby="ce-sql-r">
          <h2 id="ce-sql-r">Result</h2>
          <p className="muted small" role="status">{rows.length > MAX ? `More than ${MAX.toLocaleString('en-GB')} rows; ` : `${rows.length.toLocaleString('en-GB')} row${rows.length === 1 ? '' : 's'}, `}{ms} ms.{rows.length > SHOW ? ` Showing the first ${SHOW}; the CSV has them all.` : ''}</p>
          {rows.length > 0 && (
            <div className="ce-table-wrap" tabIndex={0} role="region" aria-label="Query result">
              <table className="ce-table">
                <thead><tr>{cols.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
                <tbody>{rows.slice(0, SHOW).map((r, i) => <tr key={i}>{cols.map((c) => <td key={c} className={typeof r[c] === 'number' ? 'num' : undefined}>{r[c] === null || r[c] === undefined ? '' : String(r[c])}</td>)}</tr>)}</tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </>
  )
}
