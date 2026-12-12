'use client'
import { useMemo, useState } from 'react'
import Link from '../components/Link'
import { Field, ToolBar, useDebounced, useUrlState, type ToolProps, SourceLinks } from './kit'
import { DEFAULTS, FAMILIES, LAST_CHECKED, SAMPLE, WINDOWS, advice, budget, fits, fmt, money, pieces, stats, type Inputs, type Segment, SOURCES } from './TokenCounter.logic'

const TOOL = 'token-counter'
const COLOURS = ['var(--violet)', 'var(--amber)', 'var(--cyan)', 'var(--lime)', 'var(--rose)']
const SHADES = ['rgba(167,139,250,.28)', 'rgba(251,191,36,.25)', 'rgba(34,211,238,.25)', 'rgba(163,230,53,.25)', 'rgba(251,113,133,.25)']
const VIEW_LIMIT = 4000

export default function TokenCounter({ query }: ToolProps) {
  const [s, set, reset] = useUrlState(DEFAULTS, query)
  // Pasted text stays in page memory only: not in the URL, not saved.
  const [segs, setSegs] = useState<Segment[]>([{ name: 'Prompt', text: '' }])
  const [view, setView] = useState(0)
  const deb = useDebounced(segs, 200)
  const b = useMemo(() => budget(deb, s), [deb, s])
  const tips = advice(b, s)
  const fam = FAMILIES.find((f) => f.key === s.family)!
  const win = WINDOWS.find((w) => w.k === s.window)
  const shown = deb[view] ?? deb[0]
  const split = useMemo(() => (shown ? pieces(shown.text.slice(0, VIEW_LIMIT)) : []), [shown])
  const num = (k: keyof Inputs, label: string, hint?: React.ReactNode, step: number | string = 'any') => (
    <Field label={label} hint={hint}>{(id) => <input id={id} className="mono" type="number" min={0} step={step} value={s[k] as number} onChange={(e) => set({ [k]: Math.max(0, Number(e.target.value) || 0) } as Partial<Inputs>)} />}</Field>
  )
  const update = (i: number, p: Partial<Segment>) => setSegs(segs.map((g, k) => (k === i ? { ...g, ...p } : g)))
  const barTotal = Math.max(s.window, b.used)

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => { setSegs(SAMPLE); setView(1); reset(DEFAULTS) }} onClear={() => { setSegs([{ name: 'Prompt', text: '' }]); setView(0) }} share />
      <div className="tool-grid">
        <Field label="Model family" hint="Tokenizers differ, so the same text gives different counts">{(id) => <select id={id} value={s.family} onChange={(e) => set({ family: e.target.value as Inputs['family'] })}>{FAMILIES.map((f) => <option key={f.key} value={f.key}>{f.label}</option>)}</select>}</Field>
        <Field label="Context window" hint={win ? `e.g. ${win.eg}` : 'Custom size'}>{(id) => <select id={id} value={win ? s.window : 'custom'} onChange={(e) => set({ window: e.target.value === 'custom' ? s.window + 1 : Number(e.target.value) })}>{WINDOWS.map((w) => <option key={w.k} value={w.k}>{w.label} tokens</option>)}<option value="custom">Custom…</option></select>}</Field>
        {!win && num('window', 'Window size (tokens)', undefined, 1000)}
        {num('output', 'Reserve for the answer (tokens)', 'Output and reasoning tokens share the window', 500)}
        {num('overhead', 'Other input (tokens)', 'Tool definitions, images, earlier chat turns', 100)}
      </div>

      <div className="tc-segs">
        {segs.map((g, i) => {
          const st = stats(deb[i]?.text ?? '')
          return (
            <div key={i} className="tc-seg" style={{ '--sc': COLOURS[i % COLOURS.length] } as React.CSSProperties}>
              <div className="tc-seg-head">
                <input aria-label="Part name" value={g.name} onChange={(e) => update(i, { name: e.target.value })} />
                <span className="mono tc-count">≈ {fmt(Math.round(st.tokens * fam.factor))} tokens</span>
                <span className="muted mono tc-meta">{st.words.toLocaleString('en-GB')} words · {st.chars.toLocaleString('en-GB')} chars</span>
                <button type="button" className="btn ghost sm" onClick={() => setView(i)} aria-pressed={view === i}>Show split</button>
                {segs.length > 1 && <button type="button" className="btn ghost sm" aria-label={`Remove ${g.name}`} onClick={() => { setSegs(segs.filter((_, k) => k !== i)); setView(0) }}>✕</button>}
              </div>
              <textarea aria-label={g.name} rows={i === 0 && segs.length === 1 ? 8 : 4} value={g.text} onChange={(e) => update(i, { text: e.target.value })} placeholder="Paste text here. It stays on this page and isn’t saved." spellCheck={false} />
            </div>
          )
        })}
        <button type="button" className="btn ghost sm" onClick={() => setSegs([...segs, { name: `Document ${segs.length}`, text: '' }])}>+ Add a part</button>
      </div>

      <div className="stat-row">
        <div className="stat"><span className="stat-label">Input tokens (estimate)</span><span className="stat-value mono">{fmt(b.input)}</span></div>
        <div className="stat"><span className="stat-label">Likely range</span><span className="stat-value mono">{fmt(b.low)}–{fmt(b.high)}</span></div>
        <div className="stat"><span className="stat-label">Window used</span><span className={`stat-value mono${b.used > s.window ? ' bad' : ''}`}>{(b.pct * 100).toFixed(b.pct < 0.1 ? 1 : 0)}%</span></div>
        <div className="stat"><span className="stat-label">Left over</span><span className="stat-value mono">{b.free >= 0 ? fmt(b.free) : `−${fmt(-b.free)}`}</span></div>
      </div>

      <div className="vram-bar" role="img" aria-label={`Context window: ${Math.round(b.pct * 100)}% used`}>
        {b.parts.map((p, i) => <span key={i} style={{ width: `${(p.tokens / barTotal) * 100}%`, background: COLOURS[i % COLOURS.length] }} title={`${p.name}: ${fmt(p.tokens)}`} />)}
        {s.overhead > 0 && <span style={{ width: `${(s.overhead / barTotal) * 100}%`, background: 'var(--muted)' }} title={`Other input: ${fmt(s.overhead)}`} />}
        <span style={{ width: `${(s.output / barTotal) * 100}%`, background: 'repeating-linear-gradient(45deg, var(--muted) 0 2px, transparent 2px 7px)' }} title={`Answer reserve: ${fmt(s.output)}`} />
      </div>
      <p className="vram-legend">
        {b.parts.map((p, i) => <span key={i} style={{ display: 'contents' }}><span style={{ background: COLOURS[i % COLOURS.length] }} />{p.name} {fmt(p.tokens)} </span>)}
        {s.overhead > 0 && <span style={{ display: 'contents' }}><span style={{ background: 'var(--muted)' }} />Other {fmt(s.overhead)} </span>}
        <span style={{ display: 'contents' }}><span style={{ background: 'repeating-linear-gradient(45deg, var(--muted) 0 2px, transparent 2px 5px)' }} />Answer reserve {fmt(s.output)}</span>
      </p>
      <p className="muted" style={{ fontSize: 14 }}>About {b.words.toLocaleString('en-GB')} words, or {b.pages < 1 ? 'under a page' : `${b.pages.toFixed(b.pages < 10 ? 1 : 0)} pages`} of text at 500 words a page.</p>
      {tips.length > 0 && <ul className="vram-warn">{tips.map((t, i) => <li key={i}>{t}</li>)}</ul>}

      <h3>Which windows does it fit?</h3>
      <div className="table-wrap"><table className="result compact">
        <thead><tr><th>Window</th><th>Typical of</th><th>Used</th><th>Fits?</th></tr></thead>
        <tbody>{fits(b.used).map((w) => (
          <tr key={w.k} className={w.k === s.window ? 'on' : undefined}>
            <td><button type="button" className="linkish" onClick={() => set({ window: w.k })}>{w.label}</button></td>
            <td className="muted">{w.eg}</td>
            <td className="mono">{(w.pct * 100).toFixed(w.pct < 0.1 ? 1 : 0)}%</td>
            <td>{w.ok ? (w.pct > 0.75 ? <span style={{ color: 'var(--amber)' }}>Tight</span> : 'Yes') : <span className="bad">No</span>}</td>
          </tr>
        ))}</tbody>
      </table></div>

      <h3>What it costs</h3>
      <div className="tool-grid">
        {num('inPrice', 'Input price ($ per 1M tokens)', 'Example rate; use your model’s price')}
        {num('outPrice', 'Output price ($ per 1M tokens)')}
        {num('calls', 'Number of calls', 'e.g. a day’s or a month’s traffic', 1)}
      </div>
      <div className="stat-row">
        <div className="stat"><span className="stat-label">Per call</span><span className="stat-value mono">{money(b.perCall)}</span></div>
        <div className="stat"><span className="stat-label">For {s.calls.toLocaleString('en-GB')} calls</span><span className="stat-value mono">{money(b.perBatch)}</span></div>
      </div>
      <p className="muted" style={{ fontSize: 14 }}>Assumes the full answer reserve is used. Prompt caching cuts the cost of a repeated prefix (system prompt and documents) on most providers.</p>

      {shown && shown.text && (
        <>
          <h3>Approximate split: {shown.name}</h3>
          <p className="muted" style={{ fontSize: 14 }}>How a tokenizer is likely to cut this text. Shaded blocks are pieces; a number shows pieces estimated at more than one token. Long, rare or capitalised words, numbers and symbols cost more.</p>
          <div className="tc-split mono" aria-label="Approximate token split">
            {split.map((p, i) => (
              <span key={i} style={{ background: p.kind === 'space' ? undefined : SHADES[i % SHADES.length] }} title={`${p.tokens} token${p.tokens === 1 ? '' : 's'}`}>{p.text}{p.tokens > 1 && <sub>{p.tokens}</sub>}</span>
            ))}
            {shown.text.length > VIEW_LIMIT && <span className="muted"> … first {VIEW_LIMIT.toLocaleString('en-GB')} characters shown</span>}
          </div>
        </>
      )}

      <p className="note">This is an estimate (roughly ±15% for English prose and code) made without downloading a tokenizer; nothing you paste leaves the page. For an exact {fam.label} count, use {fam.exact}. Window sizes are typical examples, last checked {LAST_CHECKED}.<SourceLinks sources={SOURCES} /> To plan memory for running a model yourself, see the <Link href="/apps/llm-vram-calculator">LLM VRAM calculator</Link>; to plan retrieval, the <Link href="/apps/rag-planner">RAG sizing and cost planner</Link>.</p>
    </div>
  )
}
