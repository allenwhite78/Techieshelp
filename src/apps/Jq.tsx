'use client'
import { useMemo, useState } from 'react'
import { Check, Field, OutputBox, Segmented, ToolBar, useDebounced, type ToolProps } from './kit'
import { EXAMPLES, SAMPLE_JSON, jq, jsonpath } from './Jq.logic'

const TOOL = 'jq-playground'
const MAX = 2_000_000

export default function Jq(_: ToolProps) {
  // Pasted JSON often contains real resource names, so it stays in component state only.
  const [json, setJson] = useState(SAMPLE_JSON)
  const [q, setQ] = useState(EXAMPLES[1].q)
  const [mode, setMode] = useState<'jq' | 'jsonpath'>('jq')
  const [raw, setRaw] = useState(true)
  const [compact, setCompact] = useState(false)
  const dj = useDebounced(json, 200)
  const dq = useDebounced(q, 150)

  const parsed = useMemo(() => {
    if (dj.length > MAX) return { error: 'That JSON is over 2 MB. Trim it first.' }
    try { return { value: JSON.parse(dj) as unknown } } catch (e) { return { error: `Invalid JSON: ${(e as Error).message}` } }
  }, [dj])
  const result = 'value' in parsed ? (mode === 'jq' ? jq(dq, parsed.value) : jsonpath(dq, parsed.value)) : null
  const text = result && result.ok ? result.outputs.map((o) => (raw && typeof o === 'string' ? o : JSON.stringify(o, null, compact ? 0 : 2))).join('\n') : ''
  const cmd = mode === 'jq' ? `jq ${raw ? '-r ' : ''}${compact ? '-c ' : ''}'${q.replace(/'/g, "'\\''")}' input.json` : ''

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => { setJson(SAMPLE_JSON); setQ(EXAMPLES[1].q); setMode('jq') }} onClear={() => { setJson(''); setQ('.') }} />
      <Segmented label="Query language" value={mode} onChange={setMode} options={[{ value: 'jq', label: 'jq' }, { value: 'jsonpath', label: 'JSONPath' }]} />
      <div className="field" style={{ marginTop: 10 }}>
        <span className="field-label">Examples</span>
        <div className="pill-row">{EXAMPLES.filter((e) => e.mode === mode).map((e) => <button key={e.q} type="button" className={`pill ${q === e.q ? 'on' : ''}`} onClick={() => setQ(e.q)}>{e.label}</button>)}</div>
      </div>
      <Field label={mode === 'jq' ? 'jq filter' : 'JSONPath expression'} error={result && !result.ok ? result.error : null}>
        {(id) => <input id={id} className="mono" value={q} onChange={(e) => setQ(e.target.value)} spellCheck={false} aria-invalid={!!(result && !result.ok)} />}
      </Field>
      <div className="tool-cols">
        <Field label="JSON input" hint="Paste output from az, aws, kubectl -o json or an API. Kept on this page only." error={'error' in parsed ? parsed.error ?? null : null}>
          {(id) => <textarea id={id} className="mono" rows={16} value={json} onChange={(e) => setJson(e.target.value)} spellCheck={false} />}
        </Field>
        <div>
          <OutputBox tool={TOOL} label={result && result.ok ? `Result (${result.outputs.length} output${result.outputs.length === 1 ? '' : 's'})` : 'Result'} value={text} filename="result.json" minRows={16} />
          {mode === 'jq' && (
            <div className="field">
              <Check label="Raw strings (-r)" checked={raw} onChange={setRaw} />
              <Check label="Compact (-c)" checked={compact} onChange={setCompact} />
            </div>
          )}
        </div>
      </div>
      {cmd && <OutputBox tool={TOOL} label="Command line" value={cmd} minRows={1} wrap />}
      <p className="note">Supports the jq features people use most: paths, [], select, map, group_by, sort_by, unique, keys, to_entries, test, split, join, if/elif/else, //, and object and array construction. Variables, reduce, paths(f) and string interpolation need the real jq. JSONPath supports $, .name, [*], [n], [a:b], .., {"['a','b']"} and [?(@.field op value)].</p>
    </div>
  )
}
