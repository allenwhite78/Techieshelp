'use client'
import { useMemo, useState } from 'react'
import { Field, OutputBox, Segmented, ToolBar, useDebounced, useUrlState, type ToolProps } from './kit'
import { DIALECT_LABEL, SAMPLES, describeSql, explain, format, lint, minify, statements, type Dialect } from './SqlFormat.logic'

const TOOL = 'sql-formatter'
const TONE = { risk: 'var(--rose)', warn: 'var(--amber)', info: 'var(--muted)' }
// Only the formatting options go in the URL; the query itself stays in the page.
const DEFAULTS = { dialect: 'tsql', keywordCase: 'upper', indent: 2, leadingCommas: false, mode: 'format' }

/** Minimal Markdown-ish rendering for **bold** and `code` in explanations. */
function Rich({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g)
  return <>{parts.map((p, i) => (p.startsWith('**') ? <strong key={i}>{p.slice(2, -2)}</strong> : p.startsWith('`') ? <code key={i}>{p.slice(1, -1)}</code> : p))}</>
}

export default function SqlFormat({ query }: ToolProps) {
  const [s, set] = useUrlState(DEFAULTS, query)
  const [sql, setSql] = useState('')
  const dialect = (['tsql', 'postgres', 'mysql'].includes(s.dialect) ? s.dialect : 'tsql') as Dialect
  const dsql = useDebounced(sql, 200)
  const opts = { dialect, keywordCase: s.keywordCase as 'upper' | 'lower' | 'keep', indent: s.indent, leadingCommas: s.leadingCommas }
  const formatted = useMemo(() => (dsql.trim() ? (s.mode === 'minify' ? minify(dsql, dialect) : format(dsql, opts)) : ''), [dsql, s.mode, dialect, opts.keywordCase, opts.indent, opts.leadingCommas]) // eslint-disable-line react-hooks/exhaustive-deps
  const sts = useMemo(() => (dsql.trim() ? statements(dsql, dialect) : []), [dsql, dialect])
  const findings = useMemo(() => (dsql.trim() ? lint(dsql, dialect) : []), [dsql, dialect])

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => setSql(SAMPLES[dialect])} onClear={() => setSql('')} share />
      <Segmented label="Dialect" value={dialect} onChange={(v) => set({ dialect: v })} options={(Object.keys(DIALECT_LABEL) as Dialect[]).map((d) => ({ value: d, label: DIALECT_LABEL[d] }))} />
      <Field label="SQL" hint="Stays in this page: nothing is sent anywhere">
        {(id) => <textarea id={id} className="mono" rows={10} value={sql} spellCheck={false} onChange={(e) => setSql(e.target.value)} placeholder="select * from orders where …" />}
      </Field>
      <div className="tool-grid">
        <Field label="Output">{(id) => <select id={id} value={s.mode} onChange={(e) => set({ mode: e.target.value })}><option value="format">Formatted</option><option value="minify">One line (comments removed)</option></select>}</Field>
        {s.mode === 'format' && <>
          <Field label="Keywords">{(id) => <select id={id} value={s.keywordCase} onChange={(e) => set({ keywordCase: e.target.value })}><option value="upper">UPPER CASE</option><option value="lower">lower case</option><option value="keep">As typed</option></select>}</Field>
          <Field label="Indent">{(id) => <select id={id} value={s.indent} onChange={(e) => set({ indent: Number(e.target.value) })}><option value={2}>2 spaces</option><option value={4}>4 spaces</option></select>}</Field>
          <Field label="Commas">{(id) => <select id={id} value={s.leadingCommas ? 'lead' : 'trail'} onChange={(e) => set({ leadingCommas: e.target.value === 'lead' })}><option value="trail">At the end of the line</option><option value="lead">At the start of the line</option></select>}</Field>
        </>}
      </div>

      {formatted && <OutputBox tool={TOOL} label="SQL" value={formatted} filename="query.sql" minRows={10} />}

      {findings.length > 0 && (
        <>
          <h3>Checks</h3>
          <div className="ref-list">
            {findings.map((f, i) => (
              <div key={i} className="ca-card">
                <span className="kind" style={{ color: TONE[f.level] }}>{f.level === 'risk' ? 'Danger' : f.level === 'warn' ? 'Check' : 'Tip'}</span> <strong>{f.title}</strong> <small className="muted">line {f.line}</small>
                <div>{f.why}</div>
                <div className="muted">{f.fix}</div>
              </div>
            ))}
          </div>
        </>
      )}
      {dsql.trim() && findings.length === 0 && <div className="callout tip"><strong>No problems found</strong>None of the checks matched. They’re pattern-based, so also look at the execution plan.</div>}

      {sts.length > 0 && <>
        <h3>What it does</h3>
        {sts.map((st, i) => {
          const lines = describeSql(explain(st))
          return (
            <div key={i} className="ca-card" style={{ marginBottom: 8 }}>
              {sts.length > 1 && <strong>Statement {i + 1} <small className="muted">line {st.line}</small></strong>}
              {lines.length ? <ul style={{ margin: '4px 0 0', paddingLeft: 20 }}>{lines.map((l, j) => <li key={j}><Rich text={l} /></li>)}</ul> : <p className="muted" style={{ margin: 0 }}>No explanation for this kind of statement yet.</p>}
            </div>
          )
        })}
      </>}

      <p className="note">
        Formatting, explanations and checks all run in your browser, with no SQL parser library or server. The checks are pattern-based, so they can’t know your indexes or data types: confirm performance with the execution plan (EXPLAIN, or SET STATISTICS IO in SQL Server).
        Only the formatting options are kept in a shared link, never the query.
      </p>
    </div>
  )
}
