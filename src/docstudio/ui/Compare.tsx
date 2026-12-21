'use client'
/**
 * Compare versions (handoff §6): two versions of a Word file, PDF or text, compared word by word, in the
 * browser. Side by side with synchronised scrolling, or one inline redline; a summary and a change list with
 * jump-to; changed numbers and dates picked out; exports as Word with tracked changes, a marked-up PDF or an HTML
 * report. Nothing is uploaded.
 */
import { useMemo, useRef, useState } from 'react'
import { track } from '@/lib/track'
import { COMPARE_DEFAULTS, COMPARE_MAX_WORDS, compareDocs, pdfParagraphs, summaryLine, type Change, type CompareDoc, type CompareOptions, type Comparison, type ViewPara } from '../compare'
import { COMPARE_TYPES, docxCompareDoc, textCompareDoc } from '../compare-input'
import type { TrayFile } from '../types'
import CompareExports from './CompareExports'
import { openPdf, pdfLines } from './pdfjs'

const TYPES = new Set<string>(COMPARE_TYPES)
export const COMPARE_FILE_TYPES = TYPES

async function readDoc(f: TrayFile): Promise<CompareDoc> {
  if (f.type === 'docx') return docxCompareDoc(f.name, f.bytes)
  if (f.type === 'pdf') {
    const { doc, close } = await openPdf(f.bytes)
    try {
      const r = pdfParagraphs(await pdfLines(doc))
      const notes = ['Text compared; layout, fonts and pictures aren’t.']
      if (r.droppedPageNumbers) notes.push(`${r.droppedPageNumbers} page-number line${r.droppedPageNumbers === 1 ? '' : 's'} left out.`)
      if (!r.paragraphs.length) notes.push('No text found: a scanned PDF can’t be compared (Document Studio doesn’t use OCR).')
      return { name: f.name, paragraphs: r.paragraphs, notes }
    } finally {
      void close()
    }
  }
  return textCompareDoc(f.name, f.bytes)
}

const KIND_LABEL: Record<Change['kind'], string> = { insertion: 'Inserted', deletion: 'Deleted', replacement: 'Changed', number: 'Number changed', date: 'Date changed', moved: 'Moved' }
type Filter = 'all' | 'numbers' | 'moved'
const clip = (s: string, n = 90) => (s.length > n ? `${s.slice(0, n - 1)}…` : s)

/** One paragraph's segments, with change ids so the change list can jump to them. */
function Para({ p, numbers }: { p: ViewPara; numbers: Set<number> }) {
  const cls = `dcmp-p${p.deleted ? ' whole-del' : ''}${p.inserted ? ' whole-ins' : ''}`
  return (
    <p className={cls} data-side={p.side} data-para={p.para}>
      {p.segs.map((s, i) => s.kind === 'same' ? <span key={i}>{s.text}</span>
        : s.kind === 'ins' ? <ins key={i} data-change={s.change} className={numbers.has(s.change!) ? 'num' : undefined}>{s.text}</ins>
          : <del key={i} data-change={s.change} className={numbers.has(s.change!) ? 'num' : undefined}>{s.text}</del>)}
    </p>
  )
}

type Props = { file: TrayFile; tray: TrayFile[]; onAdd: (files: File[]) => void; onClose: () => void }

export default function Compare({ file, tray, onAdd, onClose }: Props) {
  const usable = useMemo(() => tray.filter((f) => TYPES.has(f.type)), [tray])
  const [aId, setAId] = useState(file.id)
  const [bId, setBId] = useState(() => usable.find((f) => f.id !== file.id)?.id ?? '')
  const [opts, setOpts] = useState<CompareOptions>(COMPARE_DEFAULTS)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<Comparison | null>(null)
  const [view, setView] = useState<'side' | 'redline'>('side')
  const [filter, setFilter] = useState<Filter>('all')
  const [at, setAt] = useState(-1)
  const left = useRef<HTMLDivElement>(null), right = useRef<HTMLDivElement>(null), redline = useRef<HTMLDivElement>(null)
  const syncing = useRef(false)
  const input = useRef<HTMLInputElement>(null)

  // The revised version: the reader's choice, or else the first other file (so a newly added file is picked up).
  const fallbackB = usable.find((f) => f.id !== aId)?.id ?? ''
  const chosenB = bId && usable.some((f) => f.id === bId) && bId !== aId ? bId : fallbackB

  const run = async () => {
    const a = usable.find((f) => f.id === aId), b = usable.find((f) => f.id === chosenB)
    if (!a || !b) return
    setBusy(true); setError(''); setResult(null); setAt(-1)
    try {
      const [da, db] = await Promise.all([readDoc(a), readDoc(b)])
      const words = (d: CompareDoc) => d.paragraphs.reduce((n, p) => n + p.split(/\s+/).length, 0)
      if (words(da) > COMPARE_MAX_WORDS || words(db) > COMPARE_MAX_WORDS) throw new Error(`One of these documents has more than ${COMPARE_MAX_WORDS.toLocaleString('en-GB')} words. Compare it a section at a time.`)
      // Let the "Comparing…" state paint before the diff runs.
      await new Promise((r) => setTimeout(r, 20))
      setResult(compareDocs(da, db, opts))
      track('docstudio_file_loaded', { module: 'compare', file_type: `${a.type}-${b.type}` })
    } catch (e) {
      setError(e instanceof Error ? e.message : 'These files couldn’t be compared.')
    }
    setBusy(false)
  }

  const numbers = useMemo(() => new Set((result?.changes ?? []).filter((c) => c.kind === 'number' || c.kind === 'date').map((c) => c.id)), [result])
  const shown = useMemo(() => (result?.changes ?? []).filter((c) => filter === 'all' || (filter === 'numbers' ? numbers.has(c.id) : c.kind === 'moved')), [result, filter, numbers])

  /** Scrolls the views to a change and marks it. */
  const jump = (i: number) => {
    const c = shown[i]
    if (!c) return
    setAt(i)
    for (const box of [left.current, right.current, redline.current]) {
      if (!box) continue
      box.querySelectorAll('.at').forEach((el) => el.classList.remove('at'))
      const el = box.querySelector<HTMLElement>(`[data-change="${c.id}"]`)
      if (!el) continue
      el.classList.add('at')
      syncing.current = true
      box.scrollTop = el.offsetTop - box.offsetTop - box.clientHeight / 3
      requestAnimationFrame(() => { syncing.current = false })
    }
  }

  /** Side by side: scrolling the original lines the revised up with the same paragraph. */
  const onLeftScroll = () => {
    if (syncing.current || !result || !left.current || !right.current) return
    const box = left.current, top = box.scrollTop + box.offsetTop
    const first = [...box.querySelectorAll<HTMLElement>('p[data-para]')].find((p) => p.offsetTop + p.offsetHeight > top)
    if (!first) return
    const target = right.current.querySelector<HTMLElement>(`p[data-para="${result.align[Number(first.dataset.para)] ?? 0}"]`)
    if (!target) return
    syncing.current = true
    right.current.scrollTop = target.offsetTop - right.current.offsetTop - (first.offsetTop - top)
    requestAnimationFrame(() => { syncing.current = false })
  }

  const a = usable.find((f) => f.id === aId), b = usable.find((f) => f.id === chosenB)
  const s = result?.summary
  return (
    <section className="dr dcmp" aria-labelledby="dcmp-h">
      <div className="dr-head">
        <h2 id="dcmp-h">Compare versions</h2>
        <span className="sd-spacer" />
        <button type="button" className="btn ghost sm" onClick={onClose}>Back to the studio</button>
      </div>

      <div className="ds-card dcmp-setup">
        <div className="dcmp-pick">
          <label className="ds-field">Original
            <select value={aId} onChange={(e) => { setAId(e.target.value); setResult(null) }}>
              {usable.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
            </select>
          </label>
          <button type="button" className="btn ghost sm dcmp-swap" aria-label="Swap the original and revised versions" disabled={!chosenB} onClick={() => { setAId(chosenB); setBId(aId); setResult(null) }}>⇄</button>
          <label className="ds-field">Revised
            <select value={chosenB} onChange={(e) => { setBId(e.target.value); setResult(null) }}>
              {!chosenB && <option value="">Add the other version…</option>}
              {usable.filter((f) => f.id !== aId).map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
            </select>
          </label>
          <button type="button" className="btn ghost sm" onClick={() => input.current?.click()}>Add a file</button>
          <input ref={input} type="file" hidden multiple accept=".docx,.pdf,.txt,.md,.markdown,text/plain" onChange={(e) => { onAdd([...(e.target.files ?? [])]); e.target.value = '' }} />
        </div>
        <div className="dcmp-opts">
          <label><input type="checkbox" checked={opts.ignoreNumbering} onChange={(e) => { setOpts({ ...opts, ignoreNumbering: e.target.checked }); setResult(null) }} /> Ignore typed list numbering (“1.”, “(a)”)</label>
          <label><input type="checkbox" checked={opts.ignoreCase} onChange={(e) => { setOpts({ ...opts, ignoreCase: e.target.checked }); setResult(null) }} /> Ignore capital letters</label>
          <span className="muted small">Spacing, line breaks and page layout are always ignored.</span>
        </div>
        <div className="dr-done-actions">
          <button type="button" className="btn primary" disabled={busy || !a || !b} onClick={() => void run()}>{busy ? 'Comparing…' : 'Compare'}</button>
          {!b && <span className="muted small">Add a second version (Word, PDF or text) to compare with.</span>}
        </div>
        {error && <p role="alert">{error}</p>}
      </div>

      {result && s && (
        <div className="dcmp-result">
          <div className="ds-card dcmp-summary" aria-live="polite">
            <p className="dcmp-line"><b>{summaryLine(s)}</b>{!result.changes.length && '.'}</p>
            <p className="muted small">{s.wordsA.toLocaleString('en-GB')} words in the original, {s.wordsB.toLocaleString('en-GB')} in the revised version; {s.same.toLocaleString('en-GB')} unchanged.</p>
            {(result.a.notes?.length || result.b.notes?.length) ? (
              <ul className="ds-notes">{[...new Set([...(result.a.notes ?? []), ...(result.b.notes ?? [])])].map((n) => <li key={n}>{n}</li>)}</ul>
            ) : null}
            <CompareExports result={result} onAdd={onAdd} />
          </div>

          {result.changes.length > 0 && (
            <div className="dcmp-body">
              <aside className="ds-card dcmp-changes" aria-labelledby="dcmp-list-h">
                <h3 id="dcmp-list-h">Changes</h3>
                <div className="dcmp-filter" role="group" aria-label="Show">
                  {([['all', `All (${result.changes.length})`], ['numbers', `Numbers and dates (${s.numbers + s.dates})`], ['moved', `Moved (${result.changes.filter((c) => c.kind === 'moved').length})`]] as const).map(([k, label]) => (
                    <button key={k} type="button" className={`btn sm ${filter === k ? 'primary' : 'ghost'}`} aria-pressed={filter === k} onClick={() => { setFilter(k); setAt(-1) }}>{label}</button>
                  ))}
                </div>
                <div className="dcmp-nav">
                  <button type="button" className="btn ghost sm" disabled={!shown.length} onClick={() => jump(at <= 0 ? shown.length - 1 : at - 1)}>← Previous</button>
                  <span className="muted small">{at >= 0 ? `${at + 1} of ${shown.length}` : `${shown.length} shown`}</span>
                  <button type="button" className="btn ghost sm" disabled={!shown.length} onClick={() => jump(at >= shown.length - 1 ? 0 : at + 1)}>Next →</button>
                </div>
                <ol className="dcmp-list">
                  {shown.map((c, i) => (
                    <li key={c.id}>
                      <button type="button" className={`dcmp-item${i === at ? ' on' : ''}`} onClick={() => jump(i)}>
                        <span className={`dcmp-kind k-${c.kind}`}>{c.kind === 'moved' ? (c.before ? 'Moved from here' : 'Moved to here') : KIND_LABEL[c.kind]}</span>
                        {c.before && <del>{clip(c.before)}</del>}
                        {c.before && c.after && <span aria-hidden="true"> → </span>}
                        {c.after && <ins>{clip(c.after)}</ins>}
                      </button>
                    </li>
                  ))}
                </ol>
              </aside>

              <div className="ds-card dcmp-views">
                <div className="dcmp-tabs" role="tablist" aria-label="View">
                  <button type="button" role="tab" aria-selected={view === 'side'} className={`btn sm ${view === 'side' ? 'primary' : 'ghost'}`} onClick={() => setView('side')}>Side by side</button>
                  <button type="button" role="tab" aria-selected={view === 'redline'} className={`btn sm ${view === 'redline' ? 'primary' : 'ghost'}`} onClick={() => setView('redline')}>Redline</button>
                  <span className="muted small dcmp-key"><ins>inserted</ins> <del>deleted</del> <ins className="num">number or date</ins></span>
                </div>
                {view === 'side' ? (
                  <div className="dcmp-side">
                    <div>
                      <h4 className="dcmp-col-h">Original: {result.a.name}</h4>
                      <div className="dcmp-doc" ref={left} onScroll={onLeftScroll} tabIndex={0} aria-label={`Original: ${result.a.name}`}>{result.left.map((p) => <Para key={p.para} p={p} numbers={numbers} />)}</div>
                    </div>
                    <div>
                      <h4 className="dcmp-col-h">Revised: {result.b.name}</h4>
                      <div className="dcmp-doc" ref={right} tabIndex={0} aria-label={`Revised: ${result.b.name}`}>{result.right.map((p) => <Para key={p.para} p={p} numbers={numbers} />)}</div>
                    </div>
                  </div>
                ) : (
                  <div className="dcmp-doc dcmp-redline" ref={redline} tabIndex={0} aria-label="Redline">{result.redline.map((p, i) => <Para key={i} p={p} numbers={numbers} />)}</div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  )
}
