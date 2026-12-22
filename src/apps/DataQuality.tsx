'use client'
import { useState } from 'react'
import Link from '../components/Link'
import { Field, OutputBox, Segmented, SourceLinks, ToolBar, useDebounced, type ToolProps } from './kit'
import { useLocalDraft } from './kit/local'
import { DIALECTS, HELP, LAST_CHECKED, SAMPLE_DATA, SAMPLE_RULES, SOURCES, advice, dbt, gx, parse, run, soda, sqlScript, suggest, type Dialect } from './DataQuality.logic'

const TOOL = 'data-quality-rules'
type Draft = { model: string; rules: string; dialect: Dialect }
const EMPTY: Draft = { model: '', rules: '', dialect: 'postgres' }

export default function DataQuality(_: ToolProps) {
  // Table and column names describe your estate, so the rules stay in this browser only.
  const [d, setD, clear] = useLocalDraft<Draft>(TOOL, EMPTY)
  // Sample rows can be real data: page state only, never saved.
  const [sample, setSample] = useState('')
  const [out, setOut] = useState<'dbt' | 'gx' | 'soda' | 'sql'>('dbt')
  const set = (p: Partial<Draft>) => setD({ ...d, ...p })
  const rulesText = useDebounced(d.rules, 200)
  const sampleText = useDebounced(sample, 300)
  const p = parse(rulesText)
  const tested = sampleText.trim() ? run(sampleText, p.rules) : null
  const tips = advice(p, d.dialect, tested?.columns ?? [])
  const model = d.model || 'my_table'
  const output = out === 'dbt' ? dbt(model, p.rules) : out === 'gx' ? gx(model, p.rules, d.dialect) : out === 'soda' ? soda(model, p.rules) : sqlScript(model, p.rules, d.dialect)
  const fails = tested?.results.filter((r) => r.status === 'fail') ?? []

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => { setD({ model: 'orders', rules: SAMPLE_RULES, dialect: 'postgres' }); setSample(SAMPLE_DATA) }} onClear={() => { clear(); setSample('') }} />
      <div className="tool-grid">
        <div>
          <Field label="Table or model name">{(id) => <input id={id} className="mono" value={d.model} placeholder="orders" onChange={(e) => set({ model: e.target.value })} />}</Field>
          <Field label="Rules" hint="One line per column: column: check, check. Add [warn] at the end to report without failing.">
            {(id) => <textarea id={id} className="mono" rows={11} spellCheck={false} value={d.rules} placeholder={'order_id: not_null, unique\nstatus: accepted(new|paid|shipped)\n@table: min_rows(1)'} onChange={(e) => set({ rules: e.target.value })} />}
          </Field>
          {p.errors.length > 0 && <ul className="itb-checks">{p.errors.map((e, i) => <li key={i} className="warn">{e}</li>)}</ul>}
          <details className="mb-small">
            <summary>Checks you can use</summary>
            <div className="table-wrap"><table className="result compact"><tbody>{HELP.map(([k, v]) => <tr key={k}><td className="mono">{k}</td><td>{v}</td></tr>)}</tbody></table></div>
          </details>
        </div>
        <div>
          <Field label="Sample data (optional)" hint="Paste CSV or JSON rows to suggest rules and test them. Stays on this page and is never saved.">
            {(id) => <textarea id={id} className="mono" rows={11} spellCheck={false} value={sample} placeholder="order_id,status,amount&#10;1001,paid,49.99" onChange={(e) => setSample(e.target.value)} />}
          </Field>
          <button type="button" className="btn ghost sm" disabled={!sample.trim()} onClick={() => set({ rules: (d.rules.trim() ? `${d.rules.trimEnd()}\n\n# Suggested from the sample\n` : '') + suggest(sample) })}>Suggest rules from the sample</button>
          <p className="note">Suggestions are a starting point: a small sample can’t tell a key from a coincidence, so read them before you use them.</p>
        </div>
      </div>

      {tested && (
        <>
          <h3>Results on the sample</h3>
          <div className="stat-row">
            <div className="stat"><span>Rows</span><strong>{tested.rows}</strong></div>
            <div className="stat"><span>Checks passed</span><strong>{tested.results.filter((r) => r.status === 'pass').length}</strong></div>
            <div className="stat"><span>Checks failed</span><strong className={fails.length ? 'bad' : ''}>{fails.length}</strong></div>
            <div className="stat"><span>Not testable here</span><strong>{tested.results.filter((r) => r.status === 'skip').length}</strong></div>
          </div>
          {tested.errors.length > 0 && <ul className="itb-checks">{tested.errors.map((e, i) => <li key={i} className="warn">{e}</li>)}</ul>}
          <div className="table-wrap"><table className="result compact">
            <thead><tr><th>Column</th><th>Check</th><th>Result</th><th>Failing rows</th><th>Examples or note</th></tr></thead>
            <tbody>{tested.results.map((r, i) => (
              <tr key={i} className={r.status === 'fail' ? 'on' : ''}>
                <td className="mono">{r.column}</td>
                <td>{r.check}{r.severity === 'warn' ? ' (warn)' : ''}</td>
                <td className={r.status === 'fail' ? 'bad' : ''}>{r.status === 'pass' ? 'Pass' : r.status === 'fail' ? (r.severity === 'warn' ? 'Warn' : 'Fail') : 'Skipped'}</td>
                <td>{r.status === 'skip' ? '' : r.failures}</td>
                <td>{[r.examples.length ? r.examples.join(', ') : '', r.note ?? ''].filter(Boolean).join('. ')}</td>
              </tr>
            ))}</tbody>
          </table></div>
        </>
      )}

      <h3>Checks</h3>
      <ul className="itb-checks">{tips.map((t, i) => <li key={i} className={t.level}>{t.text}</li>)}</ul>

      <div className="field"><span className="field-label">Output</span>
        <Segmented label="Output" value={out} onChange={(v) => setOut(v as typeof out)} options={[{ value: 'dbt', label: 'dbt' }, { value: 'gx', label: 'Great Expectations' }, { value: 'soda', label: 'Soda v3' }, { value: 'sql', label: 'SQL' }]} />
      </div>
      {(out === 'sql' || out === 'gx') && (
        <div className="field"><span className="field-label">SQL dialect</span>
          <Segmented label="SQL dialect" value={d.dialect} onChange={(v) => set({ dialect: v as Dialect })} options={(Object.keys(DIALECTS) as Dialect[]).map((k) => ({ value: k, label: DIALECTS[k] }))} />
        </div>
      )}
      <OutputBox tool={TOOL} label={out === 'dbt' ? 'schema.yml' : out === 'gx' ? 'Python' : out === 'soda' ? 'checks.yml' : 'SQL'} value={output} filename={out === 'dbt' ? `${model}.yml` : out === 'gx' ? `${model}_quality.py` : out === 'soda' ? `checks_${model}.yml` : `${model}_checks.sql`} mime={out === 'gx' ? 'text/x-python' : out === 'sql' ? 'application/sql' : 'text/yaml'} minRows={12} />
      <p className="note">Range, regex and length tests in dbt use the dbt_utils and dbt_expectations packages; the generated file lists them. Freshness and row-count tests sit at model level. Syntax checked against dbt 1.10.5 and later, GX 1.x and SodaCL (Soda v3) in {LAST_CHECKED}. Runs in your browser.<SourceLinks sources={SOURCES} /></p>
      <p className="note">Related: put these rules into a <Link href="/apps/data-contract-generator">data contract</Link>, or plan the <Link href="/apps/data-retention-planner">retention and deletion</Link> for the same table.</p>
    </div>
  )
}
