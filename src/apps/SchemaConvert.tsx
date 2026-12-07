'use client'
import { useMemo, useState } from 'react'
import { Check, Field, OutputBox, Segmented, ToolBar, useDebounced, type ToolProps } from './kit'
import { DIALECTS, SAMPLE, avro, ddl, glue, infer, jsonSchema, primaryKey, pydantic, sqlType, typescript, type Dialect, type Field as F, type Kind } from './SchemaConvert.logic'

const TOOL = 'schema-converter'
type Out = 'sql' | 'avro' | 'glue' | 'jsonschema' | 'pydantic' | 'ts'
const KINDS: Kind[] = ['string', 'integer', 'bigint', 'decimal', 'float', 'boolean', 'date', 'timestamp', 'uuid', 'object', 'array']
const KIND_LABEL: Record<Kind, string> = { null: 'Always empty', boolean: 'Boolean', integer: 'Integer', bigint: 'Big integer', decimal: 'Decimal', float: 'Float', string: 'Text', date: 'Date', timestamp: 'Timestamp', uuid: 'UUID', object: 'Object', array: 'Array' }

export default function SchemaConvert(_: ToolProps) {
  // Sample data can be real records, so it stays in this page only.
  const [text, setText] = useState('')
  const [table, setTable] = useState('orders')
  const [snake, setSnake] = useState(true)
  const [slack, setSlack] = useState(25)
  const [dialect, setDialect] = useState<Dialect>('postgres')
  const [out, setOut] = useState<Out>('sql')
  const [over, setOver] = useState<Record<string, { kind?: Kind; nullable?: boolean }>>({})
  const d = useDebounced(text, 250)
  const base = useMemo(() => infer(d), [d])
  const inf = useMemo(() => ({ ...base, fields: base.fields.map((f): F => ({ ...f, ...(over[f.name]?.kind ? { kind: over[f.name].kind! } : {}), ...(over[f.name]?.nullable !== undefined ? { nullable: over[f.name].nullable! } : {}) })) }), [base, over])
  const o = { table: table || 'records', snake, varcharSlack: slack }
  const pk = primaryKey(inf.fields)
  const value = !inf.fields.length ? '' : out === 'sql' ? ddl(inf, dialect, o) : out === 'avro' ? avro(inf, o) : out === 'glue' ? glue(inf, o) : out === 'jsonschema' ? jsonSchema(inf, o) : out === 'pydantic' ? pydantic(inf, o) : typescript(inf, o)
  const file: Record<Out, string> = { sql: `${table || 'table'}.sql`, avro: `${table || 'record'}.avsc`, glue: `${table || 'table'}-glue.sql`, jsonschema: `${table || 'record'}.schema.json`, pydantic: `${table || 'models'}.py`, ts: `${table || 'types'}.ts` }
  const warnings: string[] = []
  for (const f of inf.fields) {
    if (f.mixed) warnings.push(`“${f.name}” mixes ${f.mixed.map((k) => KIND_LABEL[k].toLowerCase()).join(' and ')} values, so it’s typed as text.`)
    if (f.kind === 'null') warnings.push(`“${f.name}” is empty in every record; it’s typed as text. Add a sample with a value, or choose a type.`)
    if (f.kind === 'float' && /price|amount|total|cost|balance/i.test(f.name)) warnings.push(`“${f.name}” looks like money. Choose Decimal so totals don’t pick up floating-point rounding.`)
    if (f.kind === 'integer' && /^0\d/.test(f.samples[0] ?? '')) warnings.push(`“${f.name}” has leading zeros; keep it as text.`)
  }
  if (inf.records === 1) warnings.push('Only one record: every field looks required and nothing can be unique. Paste a few more for better types.')

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => { setText(SAMPLE); setTable('orders'); setOver({}) }} onClear={() => { setText(''); setOver({}) }} />
      <Field label="Sample data" hint="A JSON array, newline-delimited JSON, or CSV (comma, semicolon or tab). A few hundred rows is plenty. Stays in this page.">
        {(id) => <textarea id={id} className="mono" rows={10} value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} placeholder={'[{ "id": 1, "name": "Contoso", "created": "2026-12-01T09:00:00Z" }]\n\nor\n\nid,name,created\n1,Contoso,2026-12-01'} />}
      </Field>
      {base.errors.length > 0 && <div className="err-card" role="alert"><ul>{base.errors.map((e, i) => <li key={i}>{e}</li>)}</ul></div>}

      {inf.fields.length > 0 && <>
        <div className="tool-grid">
          <Field label="Table or type name">{(id) => <input id={id} value={table} onChange={(e) => setTable(e.target.value)} spellCheck={false} />}</Field>
          <Field label="Text length headroom %" hint="Added to the longest value seen when sizing varchar">{(id) => <input id={id} type="number" className="mono" min={0} max={400} value={slack} onChange={(e) => setSlack(Math.max(0, Number(e.target.value) || 0))} />}</Field>
          <div className="field"><Check label="snake_case column names" checked={snake} onChange={setSnake} hint="orderId → order_id" /></div>
        </div>

        <p className="muted" style={{ fontSize: 14 }}>{inf.records} record{inf.records === 1 ? '' : 's'} ({base.format.toUpperCase()}), {inf.fields.length} fields{pk ? `. Primary key: ${pk.name}` : ''}. Change a type or nullability if the sample doesn’t tell the whole story.</p>
        <div className="table-wrap"><table className="result sc-table">
          <thead><tr><th>Field</th><th>Type</th><th>Nullable</th><th>Unique</th><th>Max length</th><th>{DIALECTS[dialect]}</th><th>Examples</th></tr></thead>
          <tbody>{inf.fields.map((f) => (
            <tr key={f.name}>
              <td className="mono">{f.name}{f.optional && <small className="muted"> (sometimes missing)</small>}</td>
              <td><select aria-label={`Type of ${f.name}`} value={f.kind === 'null' ? 'string' : f.kind} onChange={(e) => setOver((p) => ({ ...p, [f.name]: { ...p[f.name], kind: e.target.value as Kind } }))}>{KINDS.map((k) => <option key={k} value={k}>{KIND_LABEL[k]}</option>)}</select>{over[f.name]?.kind && <small className="muted"> (changed)</small>}</td>
              <td><input type="checkbox" aria-label={`${f.name} nullable`} checked={f.nullable} onChange={(e) => setOver((p) => ({ ...p, [f.name]: { ...p[f.name], nullable: e.target.checked } }))} /></td>
              <td>{f.unique ? '✓' : ''}</td>
              <td className="mono">{f.maxLen || ''}</td>
              <td className="mono">{sqlType(f, dialect, o)}</td>
              <td className="mono muted">{f.samples.join(', ')}</td>
            </tr>))}</tbody>
        </table></div>
        {warnings.length > 0 && <ul className="vram-warn">{warnings.map((w, i) => <li key={i}>{w}</li>)}</ul>}

        <h3>Output</h3>
        <Segmented label="Format" value={out} onChange={setOut} options={[{ value: 'sql', label: 'SQL DDL' }, { value: 'avro', label: 'Avro' }, { value: 'glue', label: 'Parquet / Glue' }, { value: 'jsonschema', label: 'JSON Schema' }, { value: 'pydantic', label: 'Pydantic' }, { value: 'ts', label: 'TypeScript' }]} />
        {out === 'sql' && <Segmented label="Database" value={dialect} onChange={setDialect} options={(Object.keys(DIALECTS) as Dialect[]).map((k) => ({ value: k, label: DIALECTS[k] }))} />}
        <OutputBox tool={TOOL} label={file[out]} value={value} filename={file[out]} minRows={12} />
      </>}
      <p className="note">Types are inferred from the values you paste: numbers that fit in 32 bits become integers, ISO dates and timestamps are recognised, and nested objects become structs, records or JSON columns depending on the target. Check the result against the full dataset before loading production data.</p>
    </div>
  )
}
