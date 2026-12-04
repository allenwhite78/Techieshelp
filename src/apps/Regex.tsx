'use client'
import { useEffect, useRef, useState } from 'react'
import { Field, ToolBar, useDebounced, useUrlState, type ToolProps } from './kit'
import { FLAG_HELP, LIBRARY, cleanFlags, explain, type Match } from './Regex.logic'

const TOOL = 'regex-tester'
const MAX_TEXT = 200_000
const TIMEOUT_MS = 1500

// Matching runs in a throw-away Web Worker so a runaway pattern can't freeze the page.
const WORKER_SRC = `self.onmessage = (e) => {
  const { pattern, flags, text, max } = e.data
  try {
    const re = new RegExp(pattern, flags.includes('g') ? flags : flags + 'g')
    const matches = []
    let m
    while ((m = re.exec(text)) && matches.length < max) {
      matches.push({ index: m.index, text: m[0], groups: m.slice(1), named: m.groups ? Object.assign({}, m.groups) : undefined })
      if (m[0] === '') re.lastIndex++
    }
    self.postMessage({ ok: true, matches, capped: matches.length >= max })
  } catch (err) { self.postMessage({ ok: false, error: String(err && err.message || err) }) }
}`

type Result = { ok: true; matches: Match[]; capped: boolean } | { ok: false; error: string } | null

export default function Regex({ query }: ToolProps) {
  const [s, set] = useUrlState({ p: LIBRARY[0].pattern, f: 'g' }, query)
  // Test text often contains real logs, so it stays out of the share link.
  const [text, setText] = useState(LIBRARY[0].sample)
  const pattern = useDebounced(s.p, 200)
  const flags = cleanFlags(s.f)
  const body = useDebounced(text, 200)
  const [res, setRes] = useState<Result>(null)
  const urlRef = useRef<string | null>(null)

  useEffect(() => {
    if (!pattern) { setRes(null); return }
    urlRef.current ??= URL.createObjectURL(new Blob([WORKER_SRC], { type: 'text/javascript' }))
    const w = new Worker(urlRef.current)
    const timer = setTimeout(() => { w.terminate(); setRes({ ok: false, error: `Stopped after ${TIMEOUT_MS / 1000} s: the pattern is too slow on this text (catastrophic backtracking?)` }) }, TIMEOUT_MS)
    w.onmessage = (e) => { clearTimeout(timer); setRes(e.data); w.terminate() }
    w.postMessage({ pattern, flags, text: body.slice(0, MAX_TEXT), max: 1000 })
    return () => { clearTimeout(timer); w.terminate() }
  }, [pattern, flags, body])
  useEffect(() => () => { if (urlRef.current) URL.revokeObjectURL(urlRef.current) }, [])

  const matches = res?.ok ? res.matches : []
  const notes = explain(s.p)

  // Highlight matches in the text
  const parts: React.ReactNode[] = []
  let pos = 0
  matches.forEach((m, i) => {
    if (m.index > pos) parts.push(body.slice(pos, m.index))
    parts.push(<mark key={i} className={`rx ${i % 2 ? 'alt' : ''}`}>{m.text || '∅'}</mark>)
    pos = m.index + m.text.length
  })
  parts.push(body.slice(pos))

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onClear={() => { set({ p: '', f: 'g' }); setText('') }} share />
      <div className="field">
        <span className="field-label">Pattern library</span>
        <div className="pill-row">{LIBRARY.map((p) => <button key={p.name} type="button" className={`pill ${s.p === p.pattern ? 'on' : ''}`} onClick={() => { set({ p: p.pattern, f: p.flags }); setText(p.sample) }}>{p.name}</button>)}</div>
      </div>
      <div className="tool-grid" style={{ gridTemplateColumns: '1fr 140px' }}>
        <Field label="Regular expression (JavaScript flavour)" error={res && !res.ok ? res.error : null}>
          {(id) => <input id={id} className="mono" value={s.p} onChange={(e) => set({ p: e.target.value })} spellCheck={false} autoComplete="off" />}
        </Field>
        <Field label="Flags" hint={flags.split('').map((c) => FLAG_HELP[c]).join('; ')}>{(id) => <input id={id} className="mono" value={s.f} onChange={(e) => set({ f: e.target.value })} maxLength={6} />}</Field>
      </div>
      <Field label="Test text" hint="Paste log lines. Stays in your browser and isn’t added to the share link.">{(id) => <textarea id={id} className="mono" rows={6} value={text} onChange={(e) => setText(e.target.value.slice(0, MAX_TEXT))} spellCheck={false} />}</Field>

      <div className="callout tip" aria-live="polite">
        <strong>{res?.ok ? `${matches.length}${res.capped ? '+' : ''} match${matches.length === 1 ? '' : 'es'}` : 'No result'}</strong>
        {LIBRARY.find((p) => p.pattern === s.p)?.note}
      </div>
      {body && <pre className="rx-out" aria-label="Text with matches highlighted">{parts}</pre>}

      {matches.some((m) => m.groups.length) && (
        <div className="table-wrap" style={{ marginTop: 12 }}>
          <table className="result">
            <thead><tr><th>#</th><th>Match</th>{matches[0].groups.map((_, i) => <th key={i}>Group {i + 1}</th>)}{matches[0].named && Object.keys(matches[0].named).map((k) => <th key={k}>&lt;{k}&gt;</th>)}</tr></thead>
            <tbody>{matches.slice(0, 200).map((m, i) => <tr key={i}><td className="mono">{i + 1}</td><td className="mono">{m.text}</td>{m.groups.map((g, j) => <td key={j} className="mono">{g ?? '—'}</td>)}{m.named && Object.values(m.named).map((g, j) => <td key={`n${j}`} className="mono">{g ?? '—'}</td>)}</tr>)}</tbody>
          </table>
        </div>
      )}
      {notes.length > 0 && (
        <details className="matrix" open>
          <summary>What this pattern does</summary>
          <ul style={{ margin: '6px 0', paddingLeft: 20 }}>{notes.map((n) => <li key={n} className="mono" style={{ fontSize: 13.5 }}>{n}</li>)}</ul>
        </details>
      )}
      <p className="note">Uses your browser’s JavaScript regex engine. Most syntax is shared with PCRE, .NET and Python, but look-behind, named-group syntax and flags can differ, so test in the target language too.</p>
    </div>
  )
}
