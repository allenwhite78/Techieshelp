'use client'
import { Field, ToolBar, useUrlState, type ToolProps, SourceLinks } from './kit'
import { DEFAULTS, LAST_CHECKED, SOURCES, PRICES, advice, bytes, compare, money, type Inputs } from './FileFormat.logic'

const TOOL = 'file-format-comparer'

export default function FileFormat({ query }: ToolProps) {
  const [s, set, reset] = useUrlState(DEFAULTS, query)
  const rows = compare(s)
  const tips = advice(s, rows)
  const max = Math.max(...rows.map((r) => r.bytes))
  const best = [...rows].sort((a, b) => a.monthly - b.monthly)[0]
  const num = (k: keyof Inputs, label: string, hint?: string) => (
    <Field label={label} hint={hint}>{(id) => <input id={id} className="mono" type="number" min={0} step="any" value={s[k] as number} onChange={(e) => set({ [k]: Math.max(0, Number(e.target.value) || 0) } as Partial<Inputs>)} />}</Field>
  )
  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => reset(DEFAULTS)} share />
      <h3>The data</h3>
      <div className="tool-grid">
        {num('rows', 'Rows')}
        {num('ints', 'Integer columns')}
        {num('floats', 'Decimal / float columns')}
        {num('strings', 'Text columns')}
        {num('timestamps', 'Date / timestamp columns')}
        {num('bools', 'Boolean columns')}
      </div>
      <div className="tool-grid">
        {num('strLen', 'Average text length (characters)')}
        {num('distinctPct', 'Distinct text values %', 'Low for status codes and countries (dictionary-friendly); high for IDs and free text')}
        {num('nullPct', 'Empty values %')}
        {num('keyLen', 'Average field name length', 'JSON repeats every field name on every row')}
      </div>
      <h3>The queries</h3>
      <div className="tool-grid">
        {num('colsRead', 'Columns a typical query reads')}
        {num('partitionPct', 'Data each query must scan %', '100 = no partition pruning')}
        {num('queries', 'Queries per month')}
        <Field label="Price per TB scanned ($)" hint={PRICES.map((p) => `${p.label}: ${p.note}`).join(' · ')}>{(id) => <input id={id} className="mono" type="number" min={0} step="any" value={s.pricePerTb} onChange={(e) => set({ pricePerTb: Math.max(0, Number(e.target.value) || 0) })} />}</Field>
      </div>

      <div className="callout tip">
        <strong>Cheapest to query</strong>
        {best.label}: about {bytes(best.bytes)} on disk ({best.vsCsv.toFixed(1)}× smaller than CSV) and {bytes(best.scannedPerQuery)} scanned per query, so {money(best.monthly)} a month for {s.queries.toLocaleString('en-GB')} queries.
      </div>
      <div className="table-wrap"><table className="result ff-table">
        <thead><tr><th>Format</th><th>Size</th><th><span className="sr-only">Size compared</span></th><th>vs CSV</th><th>Scanned per query</th><th>Per month</th><th>Splittable</th></tr></thead>
        <tbody>{rows.map((r) => (
          <tr key={r.label} className={r === best ? 'on' : undefined}>
            <td>{r.label}{r.columnar && <small className="muted"> columnar</small>}</td>
            <td className="mono">{bytes(r.bytes)}</td>
            <td style={{ width: '22%' }}><span className="ff-bar" style={{ width: `${(r.bytes / max) * 100}%`, background: r.columnar ? 'var(--lime)' : r.format === 'avro' ? 'var(--cyan)' : 'var(--amber)' }} /></td>
            <td className="mono">{r.vsCsv.toFixed(1)}×</td>
            <td className="mono">{bytes(r.scannedPerQuery)}</td>
            <td className="mono">{money(r.monthly)}</td>
            <td>{r.splittable ? '✓' : <span className="bad">✗</span>}</td>
          </tr>))}</tbody>
      </table></div>
      <ul className="vram-warn">{tips.map((t, i) => <li key={i}>{t}</li>)}</ul>

      <h3>Which format for what</h3>
      <div className="table-wrap"><table className="result">
        <thead><tr><th>Format</th><th>Best for</th><th>Watch out for</th></tr></thead>
        <tbody>
          <tr><td>CSV</td><td>Exchanging data with people and spreadsheets</td><td>No types or schema, quoting problems, every query reads everything</td></tr>
          <tr><td>JSON lines</td><td>Logs, APIs and nested, changing data</td><td>Field names repeated on every row; slow to scan</td></tr>
          <tr><td>Avro</td><td>Streaming (Kafka), messages and write-heavy pipelines</td><td>Row-based, so analytics still read whole rows</td></tr>
          <tr><td>Parquet</td><td>Analytics on data lakes (Athena, Spark, BigQuery, Snowflake, DuckDB)</td><td>Slow to update in place; use Iceberg or Delta tables for changes</td></tr>
          <tr><td>ORC</td><td>Hive and Trino workloads</td><td>Less widely supported than Parquet outside the Hadoop world</td></tr>
        </tbody>
      </table></div>
      <p className="note">Sizes are estimates from typical encodings (dictionary and run-length encoding for columnar formats, variable-length integers for Avro) and typical compression ratios; real data varies by ±50%. Convert a sample and measure before deciding. Example prices last checked {LAST_CHECKED}.<SourceLinks sources={SOURCES} /></p>
    </div>
  )
}
