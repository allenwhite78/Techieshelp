'use client'
import { useMemo, useState } from 'react'
import { Check, OutputBox, Segmented, ToolBar, useDebounced, type ToolProps } from './kit'
import { diffLines, parseStructured, structuralDiff, unified } from './Diff.logic'

const TOOL = 'config-diff'
const A = `server:\n  port: 8080\n  tls: false\ndatabase:\n  host: db01.corp.local\n  pool: 10\nfeatures:\n  - search\n  - export\n`
const B = `server:\n  port: 8443\n  tls: true\ndatabase:\n  host: db02.corp.local\n  pool: 10\n  timeout: 30\nfeatures:\n  - search\n  - export\n  - audit\n`
const show = (v: unknown) => (typeof v === 'string' ? v : JSON.stringify(v))

export default function Diff(_: ToolProps) {
  // Configs can hold secrets: nothing is stored or added to a link.
  const [left, setLeft] = useState(A)
  const [right, setRight] = useState(B)
  const [mode, setMode] = useState<'lines' | 'structure'>('lines')
  const [o, setO] = useState({ ignoreWhitespace: true, ignoreCase: false, sortLines: false, ignoreBlank: true })
  const l = useDebounced(left, 200), r = useDebounced(right, 200)
  const res = useMemo(() => {
    try {
      if (mode === 'lines') return { ops: diffLines(l, r, o) }
      const a = parseStructured(l), b = parseStructured(r)
      if (!a.ok) return { error: `Left: ${a.error}` }
      if (!b.ok) return { error: `Right: ${b.error}` }
      return { changes: structuralDiff(a.value, b.value) }
    } catch (e) { return { error: (e as Error).message } }
  }, [l, r, o, mode])
  const added = res.ops?.filter((x) => x.type === 'add').length ?? 0, removed = res.ops?.filter((x) => x.type === 'del').length ?? 0

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => { setLeft(A); setRight(B) }} onClear={() => { setLeft(''); setRight('') }}>
        <button type="button" className="btn ghost sm" onClick={() => { setLeft(right); setRight(left) }}>⇄ Swap</button>
      </ToolBar>
      <div className="tool-cols">
        <label className="field"><span className="field-label">Before</span><textarea className="mono" rows={10} value={left} onChange={(e) => setLeft(e.target.value)} spellCheck={false} /></label>
        <label className="field"><span className="field-label">After</span><textarea className="mono" rows={10} value={right} onChange={(e) => setRight(e.target.value)} spellCheck={false} /></label>
      </div>
      <Segmented label="Compare" value={mode} onChange={setMode} options={[{ value: 'lines', label: 'Line by line' }, { value: 'structure', label: 'JSON / YAML structure' }]} />
      {mode === 'lines' && (
        <div className="pill-row" style={{ marginTop: 10 }}>
          <Check label="Ignore whitespace" checked={o.ignoreWhitespace} onChange={(v) => setO({ ...o, ignoreWhitespace: v })} />
          <Check label="Ignore case" checked={o.ignoreCase} onChange={(v) => setO({ ...o, ignoreCase: v })} />
          <Check label="Ignore blank lines" checked={o.ignoreBlank} onChange={(v) => setO({ ...o, ignoreBlank: v })} />
          <Check label="Sort lines first" checked={o.sortLines} onChange={(v) => setO({ ...o, sortLines: v })} hint="For lists where order doesn’t matter (firewall objects, hosts files)" />
        </div>
      )}
      {res.error && <p className="callout warning">{res.error}</p>}
      {res.ops && (
        <>
          <div className="callout tip" aria-live="polite"><strong>{added || removed ? `${added} added, ${removed} removed` : 'No differences'}</strong>{added || removed ? 'Changed lines show as a removal and an addition.' : 'The two inputs match with these options.'}</div>
          {(added > 0 || removed > 0) && <pre className="rx-out diff-out">{res.ops.map((x, i) => <div key={i} className={x.type}><span className="ln">{x.type === 'add' ? '' : x.a}</span><span className="ln">{x.type === 'del' ? '' : x.b}</span>{x.type === 'add' ? '+ ' : x.type === 'del' ? '- ' : '  '}{x.text}</div>)}</pre>}
          <OutputBox tool={TOOL} label="Unified diff (patch)" value={unified(res.ops, 3, 'before', 'after')} filename="changes.diff" minRows={4} />
        </>
      )}
      {res.changes && (
        <>
          <div className="callout tip"><strong>{res.changes.length ? `${res.changes.length} change${res.changes.length === 1 ? '' : 's'}` : 'Same data'}</strong>{res.changes.length ? 'Key order and formatting are ignored; only values are compared.' : 'Both inputs contain the same data, even if formatted differently.'}</div>
          {res.changes.length > 0 && <div className="table-wrap"><table className="result">
            <thead><tr><th>Path</th><th>Change</th><th>Before</th><th>After</th></tr></thead>
            <tbody>{res.changes.map((c) => <tr key={c.path}><td className="mono">{c.path}</td><td className={c.kind === 'removed' ? 'bad-text' : ''}>{c.kind}</td><td className="mono" style={{ whiteSpace: 'normal' }}>{c.kind === 'added' ? '' : show(c.from)}</td><td className="mono" style={{ whiteSpace: 'normal' }}>{c.kind === 'removed' ? '' : show(c.to)}</td></tr>)}</tbody>
          </table></div>}
        </>
      )}
      <p className="note">Compared in your browser; nothing is uploaded or saved. Remove passwords and keys before sharing a diff.</p>
    </div>
  )
}
