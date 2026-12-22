'use client'
import { useState } from 'react'
import Link from '../components/Link'
import { Check, Field, Segmented, SourceLinks, ToolBar, type ToolProps } from './kit'
import { useLocalDraft } from './kit/local'
import { DEFAULT_PRICES, EMPTY, ENGINES, FORMATS, LAST_CHECKED, SAMPLE, SOURCES, allApplied, bytes, cost, money, savings, type EngineKey, type FormatKey, type Query, type Table, type Workload } from './QueryCost.logic'

const TOOL = 'query-cost-estimator'

export default function QueryCost(_: ToolProps) {
  // Table names and workloads describe your estate, so they're kept in this browser only.
  const [w, setW, clear] = useLocalDraft<Workload>(TOOL, EMPTY)
  const [engine, setEngine] = useState<EngineKey>('athena')
  const set = (p: Partial<Workload>) => setW({ ...w, ...p })
  const setT = (i: number, p: Partial<Table>) => set({ tables: w.tables.map((t, k) => (k === i ? { ...t, ...p } : t)) })
  const setQ = (i: number, p: Partial<Query>) => set({ queries: w.queries.map((q, k) => (k === i ? { ...q, ...p } : q)) })
  const c = cost(w)
  const sv = savings(w, engine)
  const best = cost(allApplied(w, engine)).totals[engine]
  const n = (v: number, on: (x: number) => void, label: string, step: number | string = 'any') => <input aria-label={label} className="mono" type="number" min={0} step={step} value={v} onChange={(e) => on(Math.max(0, Number(e.target.value) || 0))} />
  const sorted = [...c.rows].sort((a, b) => b.monthly[engine] - a.monthly[engine])
  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => setW(SAMPLE)} onClear={clear} />
      <h3>Tables</h3>
      <div className="table-wrap"><table className="result compact qc-edit">
        <thead><tr><th>Table</th><th>Size as stored (GB)</th><th>Format</th><th>Columns</th><th>Partitioned by date</th><th>Days of data</th><th><span className="sr-only">Actions</span></th></tr></thead>
        <tbody>{w.tables.map((t, i) => (
          <tr key={i}>
            <td><input aria-label="Table name" className="mono" value={t.name} onChange={(e) => setT(i, { name: e.target.value })} /></td>
            <td>{n(t.gb, (v) => setT(i, { gb: v }), 'Size in GB')}</td>
            <td><select aria-label="Format" value={t.format} onChange={(e) => setT(i, { format: e.target.value as FormatKey })}>{FORMATS.map((f) => <option key={f.key} value={f.key}>{f.label}</option>)}</select></td>
            <td>{n(t.columns, (v) => setT(i, { columns: Math.max(1, v) }), 'Columns', 1)}</td>
            <td><input type="checkbox" aria-label="Partitioned by date" checked={t.partitioned} onChange={(e) => setT(i, { partitioned: e.target.checked })} /></td>
            <td>{n(t.days, (v) => setT(i, { days: Math.max(1, v) }), 'Days of data', 1)}</td>
            <td><button type="button" className="btn ghost sm" aria-label={`Remove ${t.name}`} onClick={() => set({ tables: w.tables.filter((_, k) => k !== i), queries: w.queries.filter((q) => q.table !== i).map((q) => (q.table > i ? { ...q, table: q.table - 1 } : q)) })}>✕</button></td>
          </tr>
        ))}</tbody>
      </table></div>
      <button type="button" className="btn ghost sm" onClick={() => set({ tables: [...w.tables, { name: `table_${w.tables.length + 1}`, gb: 100, format: 'parquet', columns: 20, partitioned: false, days: 365 }] })}>+ Add a table</button>

      <h3>Queries that run regularly</h3>
      <div className="table-wrap"><table className="result compact qc-edit">
        <thead><tr><th>Query</th><th>Table</th><th>Columns read</th><th>SELECT *</th><th>Days of data read</th><th>Runs a day</th><th><span className="sr-only">Actions</span></th></tr></thead>
        <tbody>{w.queries.map((q, i) => (
          <tr key={i}>
            <td><input aria-label="Query name" value={q.name} onChange={(e) => setQ(i, { name: e.target.value })} /></td>
            <td><select aria-label="Table" value={q.table} onChange={(e) => setQ(i, { table: Number(e.target.value) })}>{w.tables.map((t, k) => <option key={k} value={k}>{t.name}</option>)}</select></td>
            <td>{n(q.cols, (v) => setQ(i, { cols: Math.max(1, v) }), 'Columns read', 1)}</td>
            <td><input type="checkbox" aria-label="SELECT *" checked={q.star} onChange={(e) => setQ(i, { star: e.target.checked })} /></td>
            <td>{n(q.days, (v) => setQ(i, { days: Math.max(1, v) }), 'Days read', 1)}</td>
            <td>{n(q.perDay, (v) => setQ(i, { perDay: v }), 'Runs a day')}</td>
            <td><button type="button" className="btn ghost sm" aria-label={`Remove ${q.name}`} onClick={() => set({ queries: w.queries.filter((_, k) => k !== i) })}>✕</button></td>
          </tr>
        ))}</tbody>
      </table></div>
      <button type="button" className="btn ghost sm" disabled={!w.tables.length} onClick={() => set({ queries: [...w.queries, { name: `Query ${w.queries.length + 1}`, table: 0, cols: 5, star: false, days: 1, perDay: 1 }] })}>+ Add a query</button>

      <details className="mb-small">
        <summary>Prices (example list rates, last checked {LAST_CHECKED})</summary>
        <div className="tool-grid">
          {ENGINES.map((e) => <Field key={e.key} label={`${e.label} ($ per ${e.unit})`} hint={e.note}>{(id) => <input id={id} className="mono" type="number" min={0} step="any" value={w.prices[e.key]} onChange={(ev) => set({ prices: { ...w.prices, [e.key]: Math.max(0, Number(ev.target.value) || 0) } })} />}</Field>)}
        </div>
        <Check label="Apply BigQuery’s free first TiB a month" checked={w.free} onChange={(v) => set({ free: v })} />
        <button type="button" className="btn ghost sm" onClick={() => set({ prices: DEFAULT_PRICES })}>Reset prices</button>
        <p className="note">US list prices.<SourceLinks sources={SOURCES} /></p>
      </details>

      <div className="stat-row">
        {ENGINES.map((e) => <div key={e.key} className="stat"><span className="stat-label">{e.label} a month</span><span className="stat-value mono">{money(c.totals[e.key])}</span><span className="muted mono" style={{ fontSize: 12 }}>{bytes(c.bytes[e.key])} scanned</span></div>)}
      </div>

      {c.rows.length > 0 && (
        <>
          <h3>Cost by query</h3>
          <div className="table-wrap"><table className="result compact">
            <thead><tr><th>Query</th><th>Scanned per run</th>{ENGINES.map((e) => <th key={e.key}>{e.label.replace('Amazon ', '').replace(' on-demand', '')}</th>)}</tr></thead>
            <tbody>{sorted.map((r, i) => (
              <tr key={i}><td>{r.q.name}<br /><span className="muted mono" style={{ fontSize: 12 }}>{r.t.name} · {r.q.perDay}×/day</span></td><td className="mono">{bytes(r.bytesMonth[engine] / (r.q.perDay * 30.44 || 1))}</td>{ENGINES.map((e) => <td key={e.key} className="mono">{money(r.monthly[e.key])}</td>)}</tr>
            ))}</tbody>
          </table></div>

          <h3>How to cut it</h3>
          <div className="field"><span className="field-label">Savings measured on</span>
            <Segmented label="Engine" value={engine} onChange={setEngine} options={ENGINES.map((e) => ({ value: e.key, label: e.label }))} />
          </div>
          {sv.length ? (
            <div className="qc-savings">
              {sv.map((x, i) => (
                <div key={i} className="qc-saving">
                  <div><b>{x.title}</b><p className="muted">{x.detail}</p></div>
                  <div className="mono qc-amt">{money(x.before)} → {money(x.after)}<br /><span style={{ color: 'var(--lime)' }}>−{Math.round((1 - x.after / Math.max(1e-9, x.before)) * 100)}%</span></div>
                  <button type="button" className="btn ghost sm" onClick={() => setW(x.apply(w))}>Apply</button>
                </div>
              ))}
              <p className="mono">All together: {money(c.totals[engine])} → {money(best)} a month on {ENGINES.find((e) => e.key === engine)!.label}.</p>
            </div>
          ) : <p className="muted">No obvious savings: the tables are columnar and partitioned and the queries read what they need.</p>}
        </>
      )}
      <p className="note">Athena and Redshift Spectrum charge for bytes read from S3 as stored, so compression, columnar formats and partition pruning cut the bill directly. BigQuery on-demand charges for the uncompressed (logical) size of the columns read from native tables, so file format doesn’t matter there but columns and partitions do. Size ratios between formats are typical estimates. Storage, requests and capacity (slot or DPU) pricing aren’t included. Saved in this browser only. For the format comparison itself see the <Link href="/apps/file-format-comparer">file format comparer</Link>.</p>
    </div>
  )
}
