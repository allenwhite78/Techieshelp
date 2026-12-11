'use client'
import Link from '../components/Link'
import { Field, OutputBox, Segmented, ToolBar, useUrlState, type ToolProps } from './kit'
import { DEFAULTS, advice, ddl, fmtGb, layout, plan, type Format, type Inputs } from './Partition.logic'

const TOOL = 'partitioning-planner'

export default function Partition({ query }: ToolProps) {
  const [s, set, reset] = useUrlState(DEFAULTS, query)
  const p = plan(s)
  const tips = advice(s)
  const num = (k: keyof Inputs, label: string, hint?: React.ReactNode, step: number | string = 'any', max?: number) => (
    <Field label={label} hint={hint}>{(id) => <input id={id} className="mono" type="number" min={0} max={max} step={step} value={s[k] as number} onChange={(e) => set({ [k]: Math.max(0, Math.min(max ?? Infinity, Number(e.target.value) || 0)) } as Partial<Inputs>)} />}</Field>
  )
  const text = (k: keyof Inputs, label: string, hint?: string) => <Field label={label} hint={hint}>{(id) => <input id={id} className="mono" value={s[k] as string} onChange={(e) => set({ [k]: e.target.value } as Partial<Inputs>)} />}</Field>
  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => reset(DEFAULTS)} share />
      <div className="field"><span className="field-label">Table format</span><Segmented label="Table format" value={s.format} onChange={(v: Format) => set({ format: v })} options={[{ value: 'hive', label: 'Plain Parquet (Hive-style)' }, { value: 'iceberg', label: 'Apache Iceberg' }, { value: 'delta', label: 'Delta Lake' }]} /></div>
      <div className="tool-grid">
        {text('table', 'Table')}{text('bucket', 'Storage location')}{text('tsCol', 'Timestamp column')}
        {num('gbPerDay', 'New data a day (GB, compressed)', 'As stored in Parquet')}
        {num('retentionDays', 'Data kept (days)', `${(s.retentionDays / 365).toFixed(1)} years: ${fmtGb(p.totalGb)} in total`, 1)}
        {num('ingestPerDay', 'Loads a day', '24 = hourly, 288 = every 5 minutes', 1)}
      </div>
      <h3>How it’s queried</h3>
      <div className="tool-grid">
        {num('dateFilterPct', 'Queries that filter by date (%)', undefined, 5, 100)}
        {num('queryDays', 'Days a typical query reads', 'e.g. last 7 days', 1)}
        {text('key2', 'Other common filter column', 'e.g. region, tenant, customer_id')}
        {num('key2Card', `Distinct values of ${s.key2 || 'that column'}`, undefined, 1)}
        {num('key2FilterPct', `Queries that filter by ${s.key2 || 'it'} (%)`, undefined, 5, 100)}
      </div>

      <div className="stat-row">
        <div className="stat"><span className="stat-label">Partition by</span><span className="stat-value mono">{p.grain === 'none' ? 'no date' : p.grain}{p.key2 === 'partition' ? ` + ${s.key2}` : ''}</span></div>
        <div className="stat"><span className="stat-label">Size per partition</span><span className="stat-value mono">{fmtGb(p.key2 === 'partition' ? p.perPartGb / s.key2Card : p.perPartGb)}</span></div>
        <div className="stat"><span className="stat-label">Partitions</span><span className="stat-value mono">{p.partitionsTotal.toLocaleString('en-GB')}</span></div>
        <div className="stat"><span className="stat-label">Average query reads</span><span className="stat-value mono">{(p.typical * 100).toFixed(p.typical < 0.1 ? 1 : 0)}%</span><span className="muted mono" style={{ fontSize: 12 }}>{fmtGb(p.typical * p.totalGb)} of {fmtGb(p.totalGb)}{s.dateFilterPct < 100 ? `, incl. the ${100 - s.dateFilterPct}% that scan everything` : ''}</span></div>
      </div>
      <ul className="itb-checks">
        {p.key2Why && <li className={p.key2 === 'partition' ? 'ok' : 'info'}>{p.key2Why}</li>}
        <li className="info">Target file size {p.targetMb} MB, about {p.filesPerPart} file{p.filesPerPart === 1 ? '' : 's'} per partition once compacted.</li>
        {tips.map((t, i) => <li key={i} className={/Compact|don’t partition|wouldn’t prune|must filter/.test(t) ? 'warn' : 'info'}>{t}</li>)}
      </ul>

      <h3>Layout</h3>
      <pre className="pi-payload mono">{layout(s)}</pre>
      <OutputBox tool={TOOL} label="DDL" value={ddl(s)} filename={`${s.table || 'table'}.sql`} minRows={14} />
      <p className="note">Rules of thumb: partitions of at least a few hundred MB, files of 128 MB–1 GB, and no more partitions than queries can use; over-partitioning is the most common cause of slow, expensive lake queries. Iceberg and Delta track partitions in metadata, so they avoid the listing costs of Hive-style folders. Price the queries with the <Link href="/apps/query-cost-estimator">query scan cost estimator</Link>, and compare formats with the <Link href="/apps/file-format-comparer">file format comparer</Link>.</p>
    </div>
  )
}
