'use client'
/**
 * Redact (handoff §2.2–2.3), DS2: choose what to look for, review every match in place and in a grouped list, draw
 * boxes by hand on pages and images, and choose labels and the text output style. Nothing changes in the file until
 * Apply, which arrives with true removal and automatic checking in DS3.
 */
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from '@/components/Link'
import { track } from '@/lib/track'
import { detect, findRe, groupByType, replaceSpans, setOne, setSameValue, setType, type Candidate, type FindQuery } from '../detect'
import { VIEW_KIND } from '../intake'
import { boxFrom, carryDecisions, clampBox, itemsBand, labelFor, parseLines, summary, type LabelMode, type ManualBox, type RedactLists, type RedactSettings } from '../redact'
import { CATEGORIES, checkPattern, RULES, type CustomPattern } from '../rules'
import type { TrayFile } from '../types'
import { describeLocation, pdfRects, unitPage, unitsFor, type Rect, type TextUnit } from '../units'
import { logCsv, logPdf, type LogRow } from '../apply'
import { BUILT_IN, policyFileName, policyJson, readPolicy, toPolicy, type Policy } from '../policy'
import { applyRedaction, download, type ApplyResult } from './apply'
import { inspectDocx } from '../office/docx'
import { redactedStep } from '../bundle'
import { measureText, openPdf, pdfUnits, type PageGeometry, type PdfDoc } from './pdfjs'
import { PdfPage, useImageUrl } from './Viewer'

const uid = () => (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`)
const MAX_TEXT = 200_000
const TEXT_TYPES = new Set(['text', 'csv', 'eml', 'json', 'markdown'])

type Match = Candidate & { label?: string }
/** One line in the review list: a match a rule, list or search found, or a box drawn by hand. */
type Item = { id: string; kind: 'match' | 'box'; type: string; category: string; value: string; reason: string; location: string; accepted: boolean; label?: string; page?: number }
type Decisions = Map<string, { accepted: boolean; label?: string }>

export default function Redact({ file, settings, lists, dpi, onSettings, onLists, onOutput, onClose, policies = [], onUsePolicy, onSavePolicy, onDeletePolicy }: {
  file: TrayFile
  settings: RedactSettings
  lists: RedactLists
  dpi: number
  onSettings: (s: Partial<RedactSettings>) => void
  onLists: (l: Partial<RedactLists>) => void
  /** Put an output in the file tray, to send it on to the next module. */
  onOutput: (f: File, steps: string[]) => void
  onClose: () => void
  policies?: Policy[]
  onUsePolicy?: (p: Policy) => void
  onSavePolicy?: (p: Policy) => void
  onDeletePolicy?: (name: string) => void
}) {
  const kind = VIEW_KIND[file.type]
  const isImage = kind === 'image'
  const [units, setUnits] = useState<TextUnit[] | null>(isImage ? [] : null)
  const [pages, setPages] = useState<PageGeometry[]>([])
  const [doc, setDoc] = useState<PdfDoc | null>(null)
  const [error, setError] = useState('')
  const [decisions, setDecisions] = useState<Decisions>(() => new Map())
  const [boxes, setBoxes] = useState<ManualBox[]>([])
  const [drawing, setDrawing] = useState(false)
  const [focused, setFocused] = useState<string | null>(null)
  const [panel, setPanel] = useState<'policy' | 'rules' | 'lists' | 'find'>('rules')
  // Bumped when a policy replaces the lists, so the list boxes show the new text.
  const [listsKey, setListsKey] = useState(0)
  const [preview, setPreview] = useState(false)
  const [stage, setStage] = useState<'review' | 'applying' | 'done'>('review')
  const [progress, setProgress] = useState('')
  const [result, setResult] = useState<ApplyResult | null>(null)
  const isOffice = file.type === 'docx' || file.type === 'xlsx'
  const [keepComments, setKeepComments] = useState(false)
  const [images, setImages] = useState<{ path: string; name: string; size: number; url: string }[]>([])
  const [removeImages, setRemoveImages] = useState<Set<string>>(() => new Set())

  useEffect(() => { track('docstudio_file_loaded', { module: 'redact', type: file.type }) }, [file.type])

  // Read the file's text into units once. PDFs keep the open document for drawing pages.
  useEffect(() => {
    let on = true
    let close: (() => Promise<void>) | null = null
    if (file.type === 'pdf') {
      openPdf(file.bytes).then(async ({ doc: d, close: c }) => {
        close = c
        if (!on) { void c(); return }
        const r = await pdfUnits(d)
        if (!on) return
        setDoc(d); setPages(r.pages); setUnits(r.units)
      }).catch(() => { if (on) setError('This PDF couldn’t be read. It may be damaged.') })
    } else if (!isImage) {
      unitsFor(file.type, file.bytes).then((u) => { if (on) setUnits(u) }).catch(() => { if (on) setError('This file couldn’t be read.') })
    }
    return () => { on = false; void close?.() }
  }, [file.bytes, file.type, isImage])

  // Pictures in a Word file: their text can't be read, so the reader chooses which to keep (handoff §2.4).
  useEffect(() => {
    if (file.type !== 'docx') return
    let on = true
    const urls: string[] = []
    inspectDocx(file.bytes).then((f) => {
      if (!on) return
      setImages(f.images.map((im) => { const url = URL.createObjectURL(new Blob([im.bytes.slice()])); urls.push(url); return { path: im.path, name: im.name, size: im.size, url } }))
    }).catch(() => {})
    return () => { on = false; urls.forEach((u) => URL.revokeObjectURL(u)) }
  }, [file.bytes, file.type])

  const options = useMemo(() => ({
    rules: settings.rules,
    custom: lists.custom,
    always: lists.always.map((t) => ({ ...t, matchCase: lists.alwaysMatchCase, wholeWord: lists.alwaysWholeWord })),
    never: lists.never,
    searches: lists.searches,
  }), [settings.rules, lists])

  const found = useMemo(() => (units ? detect(units, options) : []), [units, options])
  const matches: Match[] = useMemo(() => carryDecisions(found, decisions), [found, decisions])
  const unitById = useMemo(() => new Map((units ?? []).map((u) => [u.id, u])), [units])

  const items: Item[] = useMemo(() => [
    ...matches.map((m): Item => ({ id: m.id, kind: 'match', type: m.type, category: m.category, value: m.value, reason: m.reason, location: unitById.get(m.unitId) ? describeLocation(unitById.get(m.unitId)!, m.start) : '', accepted: m.accepted, label: m.label, page: unitById.get(m.unitId) ? unitPage(unitById.get(m.unitId)!) : undefined })),
    ...boxes.map((b): Item => ({ id: b.id, kind: 'box', type: 'Boxes you drew', category: 'manual', value: isImage ? 'Area of the image' : `Area on page ${b.page}`, reason: 'You drew this box', location: isImage ? 'Image' : `Page ${b.page}`, accepted: b.accepted, label: b.label, page: b.page })),
  ], [matches, boxes, unitById, isImage])

  const groups = useMemo(() => {
    const g = groupByType(matches).map((x) => ({ type: x.type, items: x.items.map((m) => items.find((i) => i.id === m.id)!) }))
    const drawn = items.filter((i) => i.kind === 'box')
    return drawn.length ? [...g, { type: 'Boxes you drew', items: drawn }] : g
  }, [matches, items])

  /* ---------- decisions ---------- */

  const decide = useCallback((next: Match[]) => setDecisions(new Map(next.map((m) => [m.id, { accepted: m.accepted, label: m.label }]))), [])
  const toggle = (it: Item, accepted: boolean) => {
    if (it.kind === 'box') setBoxes((bs) => bs.map((b) => (b.id === it.id ? { ...b, accepted } : b)))
    else decide(setOne(matches, it.id, accepted))
  }
  const sameValue = (it: Item, accepted: boolean) => { if (it.kind === 'match') decide(setSameValue(matches, it.value, accepted)) }
  const wholeType = (type: string, accepted: boolean) => {
    if (type === 'Boxes you drew') setBoxes((bs) => bs.map((b) => ({ ...b, accepted })))
    else decide(setType(matches, type, accepted))
  }
  const setLabel = (it: Item, label: string) => {
    if (it.kind === 'box') setBoxes((bs) => bs.map((b) => (b.id === it.id ? { ...b, label } : b)))
    else decide(matches.map((m) => (m.id === it.id ? { ...m, label } : m)))
  }

  /* ---------- keyboard and focus ---------- */

  const flat = useMemo(() => groups.flatMap((g) => g.items), [groups])
  const focusItem = (id: string) => document.getElementById(`dr-item-${id}`)?.focus()
  const onListKey = (e: React.KeyboardEvent) => {
    const t = e.target as HTMLElement
    if (t.tagName === 'SELECT' || t.tagName === 'TEXTAREA' || (t.tagName === 'INPUT' && (t as HTMLInputElement).type !== 'checkbox')) return
    const i = flat.findIndex((x) => x.id === focused)
    const it = flat[i]
    const k = e.key
    if (k === 'ArrowDown' || k === 'j') { e.preventDefault(); const n = flat[Math.min(flat.length - 1, i + 1)]; if (n) focusItem(n.id) }
    else if (k === 'ArrowUp' || k === 'k') { e.preventDefault(); const n = flat[Math.max(0, i - 1)]; if (n) focusItem(n.id) }
    else if (it && (k === 'a' || k === 'r')) { e.preventDefault(); if (it.kind === 'match') sameValue(it, k === 'a'); else toggle(it, k === 'a') }
    else if (it && (k === 'A' || k === 'R')) { e.preventDefault(); wholeType(it.type, k === 'A') }
  }
  // Bring the focused match into view in the document.
  useEffect(() => {
    if (!focused) return
    const el = document.querySelector(`[data-hl="${CSS.escape(focused)}"]`)
    el?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [focused])

  const byUnit = useMemo(() => {
    const m = new Map<string, Match[]>()
    for (const c of matches) m.set(c.unitId, [...(m.get(c.unitId) ?? []), c])
    return m
  }, [matches])

  const total = items.length
  const isText = TEXT_TYPES.has(file.type)
  const canApply = APPLY_TYPES.has(file.type)
  const toApply = items.filter((i) => i.accepted).length + (isOffice ? removeImages.size : 0)

  const logRows = (): LogRow[] => items.filter((i) => i.accepted).map((i) => ({
    type: i.type, rule: i.kind === 'box' ? 'drawn by hand' : matches.find((m) => m.id === i.id)?.ruleId ?? '', location: i.location,
    label: labelFor(settings.labelMode, settings.codes, i.label), source: i.kind === 'box' ? 'you' : ({ rule: 'rule', list: 'your list', find: 'your search', manual: 'you' } as const)[matches.find((m) => m.id === i.id)?.source ?? 'rule'], value: i.kind === 'box' ? '' : i.value,
  }))

  const apply = async () => {
    if (!units) return
    setStage('applying'); setProgress('Starting…'); setResult(null)
    try {
      const r = await applyRedaction({ file, units, pages, matches, boxes, settings, dpi, office: { removeComments: !keepComments, removeImages: [...removeImages] }, onProgress: (d, t) => setProgress(`Page ${d} of ${t}`) })
      setResult(r)
      track(r.ok ? 'docstudio_redaction_applied' : 'docstudio_verify_failed', r.ok ? { items_band: itemsBand(r.count), file_type: file.type } : { file_type: file.type })
    } catch {
      setResult({ ok: false, name: '', mime: '', survivors: [], leftovers: ['the output couldn’t be made, so nothing was saved'], removed: [], count: 0, summary: '' })
    }
    setStage('done')
  }

  if (stage !== 'review') {
    return (
      <section className="dr" aria-labelledby="dr-h">
        <div className="dr-head">
          <h2 id="dr-h">Redact: {file.name}</h2>
          <span className="sd-spacer" />
          <button type="button" className="btn ghost sm" onClick={onClose}>Back to the studio</button>
        </div>
        <div className="ds-card dr-result" aria-live="polite">
          {stage === 'applying' && <p role="status">Applying and checking… {progress}</p>}
          {stage === 'done' && result && <ApplyPanel file={file} result={result} log={logRows} onOutput={onOutput} onBack={() => { setStage('review'); setResult(null) }} />}
        </div>
      </section>
    )
  }

  return (
    <section className="dr" aria-labelledby="dr-h">
      <div className="dr-head">
        <h2 id="dr-h">Redact: {file.name}</h2>
        <span className="muted small">{summary(items)}</span>
        <span className="sd-spacer" />
        <button type="button" className="btn ghost sm" onClick={onClose}>Back to the studio</button>
      </div>

      <div className="dr-grid">
        {/* ---------- what to look for ---------- */}
        <div className="dr-controls ds-card">
          <div className="dr-tabs" role="tablist" aria-label="What to look for">
            {(['policy', 'rules', 'lists', 'find'] as const).map((p) => (
              <button key={p} type="button" role="tab" id={`dr-tab-${p}`} aria-controls={`dr-panel-${p}`} aria-selected={panel === p} className={panel === p ? 'on' : ''} onClick={() => setPanel(p)}>
                {p === 'policy' ? 'Policies' : p === 'rules' ? 'Rules' : p === 'lists' ? 'Your lists' : 'Find'}
              </button>
            ))}
          </div>
          {panel === 'rules' && <RulesPanel settings={settings} lists={lists} units={units ?? []} onSettings={onSettings} onLists={onLists} />}
          {panel === 'policy' && <PolicyPanel settings={settings} lists={lists} policies={policies} onUse={(p) => { onUsePolicy?.(p); setListsKey((k) => k + 1) }} onSave={(p) => onSavePolicy?.(p)} onDelete={(n) => onDeletePolicy?.(n)} />}
          {panel === 'lists' && <ListsPanel key={listsKey} lists={lists} onLists={onLists} />}
          {panel === 'find' && <FindPanel lists={lists} units={units ?? []} onLists={onLists} />}
        </div>

        {/* ---------- the document ---------- */}
        <div className="dr-doc ds-card" aria-label="Document with matches highlighted" role="region">
          <div className="dr-doc-bar">
            {(file.type === 'pdf' || isImage) && (
              <button type="button" className={`btn sm ${drawing ? 'primary' : 'ghost'}`} aria-pressed={drawing} onClick={() => setDrawing((d) => !d)}>
                {drawing ? 'Drawing boxes: on' : 'Draw boxes'}
              </button>
            )}
            {isText && <label className="dr-inline"><input type="checkbox" checked={preview} onChange={(e) => setPreview(e.target.checked)} /> Preview the output</label>}
            <span className="muted small">{drawing ? 'Drag on the page to draw a box. Drag a box to move it, its corner to resize, or select it and press Delete.' : 'Select a highlight to find it in the list.'}</span>
          </div>
          {error && <p className="dv-note" role="alert">{error}</p>}
          {!error && units === null && <p className="dv-note" role="status">Reading the file…</p>}
          {units && file.type === 'pdf' && doc && (
            <PdfReview doc={doc} pages={pages} units={units} byUnit={byUnit} boxes={boxes} setBoxes={setBoxes} drawing={drawing} focused={focused} onPick={focusItem} />
          )}
          {isImage && <ImageReview file={file} boxes={boxes} setBoxes={setBoxes} drawing={drawing} focused={focused} onPick={focusItem} />}
          {units && file.type === 'docx' && <DocxReview units={units} byUnit={byUnit} focused={focused} onPick={focusItem} />}
          {units && file.type === 'xlsx' && <XlsxReview units={units} byUnit={byUnit} focused={focused} onPick={focusItem} />}
          {units && isText && units[0] && (
            preview
              ? <pre className="dv-text dr-text" tabIndex={0} aria-label="Output preview">{previewText(units[0].text, byUnit.get(units[0].id) ?? [], settings)}</pre>
              : <pre className="dv-text dr-text" tabIndex={0}><Marked text={units[0].text.slice(0, MAX_TEXT)} marks={byUnit.get(units[0].id) ?? []} focused={focused} onPick={focusItem} /></pre>
          )}
          {units && isText && (units[0]?.text.length ?? 0) > MAX_TEXT && <p className="dv-note small">Showing the first {MAX_TEXT.toLocaleString('en-GB')} characters. Matches further on are in the list.</p>}
        </div>

        {/* ---------- review ---------- */}
        <div className="dr-review ds-card">
          <h3>Review</h3>
          <OutputOptions key={listsKey} settings={settings} onSettings={onSettings} isText={isText || isOffice} />
          {isOffice && (
            <details className="dr-output" open={images.length > 0}>
              <summary>{file.type === 'docx' ? 'Comments, tracked changes and pictures' : 'Comments, notes and formulas'}</summary>
              <label className="dr-inline small"><input type="checkbox" checked={!keepComments} onChange={(e) => setKeepComments(!e.target.checked)} /> Remove {file.type === 'docx' ? 'comments' : 'comments and notes'} (otherwise they’re redacted like the rest)</label>
              <p className="muted small">{file.type === 'docx'
                ? 'Tracked changes are accepted and hidden text is removed before redacting: deleted text never reaches the output. Document properties, revision IDs, the template path and embedded objects are removed too.'
                : 'A formula that would carry a redacted value is replaced by its value, and the result says how many. Hidden sheets, rows and columns are searched like the rest. Document properties are removed.'}</p>
              {images.length > 0 && (
                <fieldset className="dr-images">
                  <legend className="small"><b>{images.length === 1 ? 'A picture' : `${images.length} pictures`}</b>: text inside pictures can’t be read or checked. Tick any to remove.</legend>
                  <ul>{images.map((im) => (
                    <li key={im.path}>
                      <label className="dr-inline small">
                        <input type="checkbox" checked={removeImages.has(im.path)} onChange={(e) => setRemoveImages((s) => { const n = new Set(s); if (e.target.checked) n.add(im.path); else n.delete(im.path); return n })} />
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={im.url} alt="" width={48} height={48} /> Remove {im.name}
                      </label>
                    </li>
                  ))}</ul>
                </fieldset>
              )}
            </details>
          )}
          {total === 0 && units && <p className="muted small">Nothing found with these rules. {isImage || file.type === 'pdf' ? 'Draw boxes over anything you want hidden.' : 'Add words to your lists or search for them.'}</p>}
          <div className="dr-list" onKeyDown={onListKey}>
            {groups.map((g) => {
              const on = g.items.filter((i) => i.accepted).length
              return (
                <section key={g.type} className="dr-group" aria-label={`${g.type}: ${g.items.length}`}>
                  <div className="dr-group-head">
                    <h4>{g.type} <span className="muted">({on} of {g.items.length})</span></h4>
                    <button type="button" className="linkish small" onClick={() => wholeType(g.type, true)}>Redact all</button>
                    <button type="button" className="linkish small" onClick={() => wholeType(g.type, false)}>Keep all</button>
                  </div>
                  <ul>
                    {g.items.map((it) => (
                      <li key={it.id} className={`${it.accepted ? 'on' : 'off'}${focused === it.id ? ' focus' : ''}`}>
                        <label className="dr-item">
                          <input id={`dr-item-${it.id}`} type="checkbox" checked={it.accepted} onChange={(e) => toggle(it, e.target.checked)} onFocus={() => setFocused(it.id)} />
                          <span className="dr-value">{it.value}</span>
                        </label>
                        <span className="dr-why">{it.reason}{it.location && ` · ${it.location}`}</span>
                        <span className="dr-actions">
                          {it.kind === 'match' && <>
                            <button type="button" className="linkish small" onClick={() => sameValue(it, true)}>Redact every “{short(it.value)}”</button>
                            <button type="button" className="linkish small" onClick={() => sameValue(it, false)}>Keep every one</button>
                          </>}
                          {it.kind === 'box' && <button type="button" className="linkish small" onClick={() => setBoxes((bs) => bs.filter((b) => b.id !== it.id))}>Delete box</button>}
                          {settings.labelMode === 'codes' && settings.codes.length > 1 && (
                            <label className="dr-inline small">Label
                              <select value={labelFor('codes', settings.codes, it.label)} onChange={(e) => setLabel(it, e.target.value)}>
                                {settings.codes.map((c) => <option key={c}>{c}</option>)}
                              </select>
                            </label>
                          )}
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>
              )
            })}
          </div>
          <details className="dr-keys">
            <summary>Keyboard shortcuts</summary>
            <dl>
              <div><dt>↓ or J, ↑ or K</dt><dd>Next or previous match</dd></div>
              <div><dt>Space</dt><dd>Redact or keep this match</dd></div>
              <div><dt>A or R</dt><dd>Redact or keep every match of this value</dd></div>
              <div><dt>Shift+A or Shift+R</dt><dd>Redact or keep the whole type</dd></div>
            </dl>
          </details>
          <div className="dr-apply">
            <button type="button" className="btn primary" disabled={!canApply || !units || !toApply} aria-describedby="dr-apply-note" onClick={() => void apply()}>Apply and check</button>
            <p id="dr-apply-note" className="muted small">
              {file.type === 'docx' ? 'Redacts the text in place, keeping the formatting, then reads every part of the new file back and searches it for everything you redacted.'
                : file.type === 'xlsx' ? 'Rewrites each redacted cell, sheet name, comment, header and footer, then reads every part of the new file back and searches it for everything you redacted.'
                : file.type === 'pdf' ? `Makes a new PDF: each page becomes an image at ${dpi} dpi with the boxes burnt in, and the text you didn’t redact stays searchable. Then the new file is read back and searched for everything you redacted.`
                : isImage ? 'Makes a new PNG with solid boxes. Camera details and photo location aren’t carried over.'
                : 'Rewrites the text in the style you chose, then searches the result for everything you redacted.'}
              {' '}Your original isn’t changed.
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}

const short = (v: string) => (v.length > 24 ? `${v.slice(0, 22)}…` : v)

function previewText(text: string, marks: Match[], s: RedactSettings): string {
  const spans = marks.filter((m) => m.accepted).map((m) => ({ ...m, label: s.labelMode === 'none' ? undefined : labelFor(s.labelMode, s.codes, m.label) }))
  return replaceSpans(text.slice(0, MAX_TEXT), spans, s.textStyle)
}

/* ---------- text with highlights ---------- */

function Marked({ text, marks, focused, onPick }: { text: string; marks: Match[]; focused: string | null; onPick: (id: string) => void }) {
  const out: React.ReactNode[] = []
  let at = 0
  for (const m of marks) {
    if (m.start < at || m.start >= text.length) continue
    out.push(text.slice(at, m.start))
    out.push(<mark key={m.id} data-hl={m.id} className={`dr-mark${m.accepted ? '' : ' off'}${focused === m.id ? ' focus' : ''}`} title={`${m.type}: ${m.reason}`} onClick={() => onPick(m.id)}>{text.slice(m.start, Math.min(m.end, text.length))}</mark>)
    at = m.end
  }
  out.push(text.slice(at))
  return <>{out}</>
}

const PART_LABEL: Record<string, string> = { body: 'Body', header: 'Headers', footer: 'Footers', footnote: 'Footnotes', endnote: 'Endnotes', comment: 'Comments' }

function DocxReview({ units, byUnit, focused, onPick }: { units: TextUnit[]; byUnit: Map<string, Match[]>; focused: string | null; onPick: (id: string) => void }) {
  const parts = [...new Set(units.map((u) => (u.location.kind === 'paragraph' ? u.location.part : 'body')))]
  return (
    <div className="dv-doc">
      {parts.map((part) => (
        <div key={part} className="dv-doc-part">
          {part !== 'body' && <p className="dv-doc-part-label">{PART_LABEL[part]}</p>}
          {units.filter((u) => u.location.kind === 'paragraph' && u.location.part === part && u.text.trim()).map((u) => (
            <p key={u.id}><Marked text={u.text} marks={byUnit.get(u.id) ?? []} focused={focused} onPick={onPick} /></p>
          ))}
        </div>
      ))}
    </div>
  )
}

function XlsxReview({ units, byUnit, focused, onPick }: { units: TextUnit[]; byUnit: Map<string, Match[]>; focused: string | null; onPick: (id: string) => void }) {
  const hit = units.filter((u) => byUnit.has(u.id))
  if (!hit.length) return <p className="dv-note">No cells match. Every cell and sheet name in every sheet, hidden ones included, was searched.</p>
  return (
    <div>
      <p className="dv-note small">Cells with matches, from every sheet including hidden ones. Cell values are what Excel last saved.</p>
      <table className="dv-table dr-cells">
        <thead><tr><th scope="col">Where</th><th scope="col">Value</th></tr></thead>
        <tbody>
          {hit.map((u) => (
            <tr key={u.id}><th scope="row">{describeLocation(u)}</th><td><Marked text={u.text} marks={byUnit.get(u.id) ?? []} focused={focused} onPick={onPick} /></td></tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/* ---------- pages and images with boxes ---------- */

type BoxProps = { boxes: ManualBox[]; setBoxes: React.Dispatch<React.SetStateAction<ManualBox[]>>; drawing: boolean; focused: string | null; onPick: (id: string) => void }

function PdfReview({ doc, pages, units, byUnit, ...box }: { doc: PdfDoc; pages: PageGeometry[]; units: TextUnit[]; byUnit: Map<string, Match[]> } & BoxProps) {
  const scanned = units.filter((u) => u.location.kind === 'page' && !u.text.trim()).map((u) => Number(u.id.slice(1)))
  const goTo = (n: number) => document.getElementById(`dr-page-${n}`)?.scrollIntoView({ block: 'start', behavior: 'smooth' })
  return (
    <div className="dr-pdf">
      {pages.length > 1 && (
        <nav aria-label="Pages">
          <ol className="dr-thumbs">
            {pages.map((p, i) => {
              const n = i + 1
              const count = units.filter((u) => unitPage(u) === n).reduce((c, u) => c + (byUnit.get(u.id)?.length ?? 0), 0) + box.boxes.filter((b) => b.page === n).length
              return (
                <PdfPage key={n} doc={doc} n={n} ratio={p.height / p.width} className="dr-thumb">
                  <button type="button" className="dr-thumb-btn" onClick={() => goTo(n)} aria-label={`Page ${n}${count ? `, ${count} to review` : ''}`}>
                    {count > 0 && <span className="dr-thumb-count" aria-hidden="true">{count}</span>}
                  </button>
                </PdfPage>
              )
            })}
          </ol>
        </nav>
      )}
      {scanned.length > 0 && <p className="dr-scanned" role="status">{scanned.length === 1 ? `Page ${scanned[0]} has` : `Pages ${scanned.join(', ')} have`} no text: probably scanned. Rules can’t see inside images (there’s no OCR), so draw boxes over anything to hide.</p>}
      <ol className="dv-pages">
        {pages.map((p, i) => {
          const n = i + 1
          const unit = units.find((u) => u.id === `p${n}`)!
          const hl = [
            ...(byUnit.get(`p${n}`) ?? []).flatMap((m) => pdfRects(unit, m.start, m.end, measureText).map((r, k) => ({ m, k, r: p.toView(r) }))),
            // Annotations and form fields: the whole box.
            ...units.filter((u) => u.location.kind === 'annotation' && u.location.page === n).flatMap((u) => (byUnit.get(u.id) ?? []).map((m, k) => ({ m, k, r: (u.location as { rect: Rect }).rect }))),
          ]
          return (
            <PdfPage key={n} id={`dr-page-${n}`} doc={doc} n={n} ratio={p.height / p.width}>
              <BoxLayer page={n} {...box}>
                {hl.map(({ m, k, r }) => (
                  <span key={`${m.id}-${k}`} data-hl={k === 0 ? m.id : undefined} className={`dr-hl${m.accepted ? '' : ' off'}${box.focused === m.id ? ' focus' : ''}`} style={pct(r)} title={`${m.type}: ${m.value}`} onClick={() => box.onPick(m.id)} />
                ))}
              </BoxLayer>
            </PdfPage>
          )
        })}
      </ol>
    </div>
  )
}

function ImageReview({ file, ...box }: { file: TrayFile } & BoxProps) {
  const url = useImageUrl(file)
  const ratio = file.info.width && file.info.height ? file.info.height / file.info.width : 0.75
  return (
    <div>
      <p className="dv-note small">Images have no text to search, and there’s no OCR, by design. Draw a box over anything you want hidden.</p>
      <div className="dr-image" style={{ aspectRatio: `1 / ${ratio}`, backgroundImage: `url("${url}")` }} role="group" aria-label={`${file.name}, with your boxes`}>
        <BoxLayer page={1} {...box} />
      </div>
    </div>
  )
}

const pct = (r: { x: number; y: number; w: number; h: number }) => ({ left: `${r.x * 100}%`, top: `${r.y * 100}%`, width: `${r.w * 100}%`, height: `${r.h * 100}%` })

type Drag = { mode: 'draw' | 'move' | 'resize'; id: string; x0: number; y0: number; start: ManualBox }

/** The layer over a page or image where boxes are drawn, moved, resized and deleted (handoff §2.2 D). */
function BoxLayer({ page, boxes, setBoxes, drawing, focused, onPick, children }: { page: number; children?: React.ReactNode } & BoxProps) {
  const layer = useRef<HTMLDivElement>(null)
  const drag = useRef<Drag | null>(null)
  const at = (e: React.PointerEvent) => {
    const r = layer.current!.getBoundingClientRect()
    return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height }
  }
  const down = (e: React.PointerEvent, mode: Drag['mode'], b?: ManualBox) => {
    if (!layer.current || e.button !== 0) return
    if (mode === 'draw' && (!drawing || e.target !== layer.current)) return
    e.preventDefault(); e.stopPropagation()
    const p = at(e)
    const start = b ?? { id: uid(), page, x: p.x, y: p.y, w: 0, h: 0, accepted: true }
    if (mode === 'draw') setBoxes((bs) => [...bs, start])
    drag.current = { mode, id: start.id, x0: p.x, y0: p.y, start }
    layer.current.setPointerCapture(e.pointerId)
  }
  const move = (e: React.PointerEvent) => {
    const d = drag.current
    if (!d) return
    const p = at(e)
    const next = d.mode === 'draw' ? { ...d.start, ...boxFrom(d.x0, d.y0, p.x, p.y) }
      : d.mode === 'move' ? clampBox({ ...d.start, x: d.start.x + p.x - d.x0, y: d.start.y + p.y - d.y0 })
      : clampBox({ ...d.start, w: d.start.w + p.x - d.x0, h: d.start.h + p.y - d.y0 })
    setBoxes((bs) => bs.map((b) => (b.id === d.id ? next : b)))
  }
  const up = () => {
    const d = drag.current
    drag.current = null
    // A click without a drag doesn't leave a tiny box behind.
    if (d?.mode === 'draw') setBoxes((bs) => bs.filter((b) => b.id !== d.id || (b.w > 0.01 && b.h > 0.01)))
  }
  const key = (e: React.KeyboardEvent, b: ManualBox) => {
    const step = e.shiftKey ? 0.05 : 0.01
    const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0
    const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); setBoxes((bs) => bs.filter((x) => x.id !== b.id)); return }
    if (!dx && !dy) return
    e.preventDefault()
    const next = e.altKey ? clampBox({ ...b, w: b.w + dx, h: b.h + dy }) : clampBox({ ...b, x: b.x + dx, y: b.y + dy })
    setBoxes((bs) => bs.map((x) => (x.id === b.id ? next : x)))
  }
  return (
    <div ref={layer} className={`dr-layer${drawing ? ' drawing' : ''}`} onPointerDown={(e) => down(e, 'draw')} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      {children}
      {boxes.filter((b) => b.page === page).map((b, i) => (
        <Fragment key={b.id}>
          <div
            role="button" tabIndex={0} data-hl={b.id}
            aria-label={`Box ${i + 1} on ${page ? `page ${page}` : 'the image'}${b.accepted ? '' : ', kept'}. Arrow keys move it, Alt with arrows resizes, Delete removes it.`}
            className={`dr-box${b.accepted ? '' : ' off'}${focused === b.id ? ' focus' : ''}`} style={pct(b)}
            onPointerDown={(e) => down(e, 'move', b)} onKeyDown={(e) => key(e, b)} onFocus={() => onPick(b.id)}
          >
            <span className="dr-box-handle" onPointerDown={(e) => down(e, 'resize', b)} aria-hidden="true" />
          </div>
        </Fragment>
      ))}
    </div>
  )
}

/* ---------- panels ---------- */

function OutputOptions({ settings, onSettings, isText }: { settings: RedactSettings; onSettings: (s: Partial<RedactSettings>) => void; isText: boolean }) {
  const [codes, setCodes] = useState(() => settings.codes.join(', '))
  return (
    <details className="dr-output">
      <summary>Labels and output</summary>
      <fieldset>
        <legend>Box labels</legend>
        {(['none', 'redacted', 'codes'] as LabelMode[]).map((m) => (
          <label key={m} className="dr-inline"><input type="radio" name="dr-label" checked={settings.labelMode === m} onChange={() => onSettings({ labelMode: m })} /> {m === 'none' ? 'No label' : m === 'redacted' ? '“Redacted”' : 'Your codes'}</label>
        ))}
        {settings.labelMode === 'codes' && (
          <label className="ds-field small">Codes, separated by commas (such as s.40, s.43)
            <input value={codes} onChange={(e) => { setCodes(e.target.value); const c = [...new Set(e.target.value.split(',').map((x) => x.trim()).filter(Boolean))].slice(0, 20); if (c.length) onSettings({ codes: c }) }} />
          </label>
        )}
      </fieldset>
      {isText && (
        <fieldset>
          <legend>Text output</legend>
          <label className="dr-inline"><input type="radio" name="dr-style" checked={settings.textStyle === 'bar'} onChange={() => onSettings({ textStyle: 'bar' })} /> █████</label>
          <label className="dr-inline"><input type="radio" name="dr-style" checked={settings.textStyle === 'tag'} onChange={() => onSettings({ textStyle: 'tag' })} /> [REDACTED] or your label</label>
          <label className="dr-inline"><input type="radio" name="dr-style" checked={settings.textStyle === 'placeholder'} onChange={() => onSettings({ textStyle: 'placeholder' })} /> [EMAIL-1], [PERSON-2]: the same value gets the same placeholder</label>
        </fieldset>
      )}
    </details>
  )
}

function RulesPanel({ settings, lists, units, onSettings, onLists }: { settings: RedactSettings; lists: RedactLists; units: TextUnit[]; onSettings: (s: Partial<RedactSettings>) => void; onLists: (l: Partial<RedactLists>) => void }) {
  const on = new Set(settings.rules)
  const set = (ids: string[], v: boolean) => { const next = new Set(on); for (const id of ids) { if (v) next.add(id); else next.delete(id) } onSettings({ rules: RULES.map((r) => r.id).filter((id) => next.has(id)) }) }
  return (
    <div id="dr-panel-rules" role="tabpanel" aria-labelledby="dr-tab-rules" className="dr-panel">
      <p className="muted small">Patterns, check digits and nearby words. No AI.</p>
      {CATEGORIES.map((c) => {
        const rules = RULES.filter((r) => r.category === c.id)
        const all = rules.every((r) => on.has(r.id))
        return (
          <fieldset key={c.id} className="dr-cat">
            <legend>
              <label className="dr-inline"><input type="checkbox" checked={all} ref={(el) => { if (el) el.indeterminate = !all && rules.some((r) => on.has(r.id)) }} onChange={(e) => set(rules.map((r) => r.id), e.target.checked)} /> <b>{c.name}</b></label>
            </legend>
            {(c.id === 'secrets' ? [] : rules).map((r) => (
              <label key={r.id} className="dr-rule" title={r.reason}><input type="checkbox" checked={on.has(r.id)} onChange={(e) => set([r.id], e.target.checked)} /> {r.name}</label>
            ))}
            {c.id === 'secrets' && <p className="muted small">{rules.length} patterns from the secrets scanner: cloud keys, tokens, webhooks, private keys and passwords.</p>}
          </fieldset>
        )
      })}
      <CustomPatterns lists={lists} units={units} onLists={onLists} />
    </div>
  )
}

function CustomPatterns({ lists, units, onLists }: { lists: RedactLists; units: TextUnit[]; onLists: (l: Partial<RedactLists>) => void }) {
  const [name, setName] = useState('')
  const [pattern, setPattern] = useState('')
  const [ci, setCi] = useState(true)
  const check = pattern ? checkPattern(pattern, ci ? 'i' : '') : null
  const count = check?.ok ? units.reduce((n, u) => n + [...u.text.matchAll(check.re)].length, 0) : 0
  const add = () => {
    if (!check?.ok) return
    const c: CustomPattern = { id: uid().slice(0, 8), name: name.trim() || pattern, pattern, flags: ci ? 'i' : '' }
    onLists({ custom: [...lists.custom, c] })
    setName(''); setPattern('')
  }
  return (
    <fieldset className="dr-cat">
      <legend><b>Your patterns</b></legend>
      {lists.custom.map((c) => (
        <div key={c.id} className="dr-chip"><code>{c.name}</code> <button type="button" className="linkish small" onClick={() => onLists({ custom: lists.custom.filter((x) => x.id !== c.id) })} aria-label={`Remove pattern ${c.name}`}>Remove</button></div>
      ))}
      <label className="ds-field small">Name<input value={name} onChange={(e) => setName(e.target.value)} placeholder="Employee IDs" /></label>
      <label className="ds-field small">Regular expression<input value={pattern} onChange={(e) => setPattern(e.target.value)} placeholder="EMP-\d{5}" spellCheck={false} /></label>
      <label className="dr-inline small"><input type="checkbox" checked={ci} onChange={(e) => setCi(e.target.checked)} /> Ignore case</label>
      {check && <p className={`small ${check.ok ? 'muted' : 'dr-error'}`} role="status">{check.ok ? `Matches ${count} time${count === 1 ? '' : 's'} in this file.` : check.reason}</p>}
      <button type="button" className="btn ghost sm" disabled={!check?.ok} onClick={add}>Add pattern</button>
    </fieldset>
  )
}

function ListsPanel({ lists, onLists }: { lists: RedactLists; onLists: (l: Partial<RedactLists>) => void }) {
  const [always, setAlways] = useState(() => lists.always.map((t) => t.text).join('\n'))
  const [never, setNever] = useState(() => lists.never.join('\n'))
  return (
    <div id="dr-panel-lists" role="tabpanel" aria-labelledby="dr-tab-lists" className="dr-panel">
      <label className="ds-field">Always redact (one per line)
        <textarea rows={6} value={always} onChange={(e) => { setAlways(e.target.value); onLists({ always: parseLines(e.target.value).map((text) => ({ text })) }) }} placeholder={'Jo Bloggs\nProject Falcon\nNorthwind'} />
      </label>
      <p className="muted small">Also finds possessives and plurals, and other name orders: “Jo Bloggs” also finds “Bloggs, Jo” and “J. Bloggs”.</p>
      <label className="dr-inline small"><input type="checkbox" checked={lists.alwaysMatchCase} onChange={(e) => onLists({ alwaysMatchCase: e.target.checked })} /> Match case</label>
      <label className="dr-inline small"><input type="checkbox" checked={lists.alwaysWholeWord} onChange={(e) => onLists({ alwaysWholeWord: e.target.checked })} /> Whole words only</label>
      <label className="ds-field">Never redact (one per line)
        <textarea rows={4} value={never} onChange={(e) => { setNever(e.target.value); onLists({ never: parseLines(e.target.value) }) }} placeholder={'helpdesk@contoso.com\n0300 123 4567'} />
      </label>
      <p className="muted small">Exact values the rules should leave alone, such as your public switchboard number.</p>
    </div>
  )
}

function FindPanel({ lists, units, onLists }: { lists: RedactLists; units: TextUnit[]; onLists: (l: Partial<RedactLists>) => void }) {
  const [q, setQ] = useState<FindQuery>({ text: '' })
  const re = q.text ? findRe(q) : null
  const count = re ? units.reduce((n, u) => n + [...u.text.matchAll(re)].length, 0) : 0
  const add = () => { if (re) { onLists({ searches: [...lists.searches, q] }); setQ({ text: '' }) } }
  return (
    <div id="dr-panel-find" role="tabpanel" aria-labelledby="dr-tab-find" className="dr-panel">
      <form onSubmit={(e) => { e.preventDefault(); add() }}>
        <label className="ds-field">Find a word, phrase or pattern
          <input value={q.text} onChange={(e) => setQ({ ...q, text: e.target.value })} spellCheck={false} />
        </label>
        <label className="dr-inline small"><input type="checkbox" checked={!!q.matchCase} onChange={(e) => setQ({ ...q, matchCase: e.target.checked })} /> Match case</label>
        <label className="dr-inline small"><input type="checkbox" checked={!!q.wholeWord} onChange={(e) => setQ({ ...q, wholeWord: e.target.checked })} /> Whole words</label>
        <label className="dr-inline small"><input type="checkbox" checked={!!q.regex} onChange={(e) => setQ({ ...q, regex: e.target.checked })} /> Regular expression</label>
        {q.text && <p className={`small ${re ? 'muted' : 'dr-error'}`} role="status">{re ? `${count} match${count === 1 ? '' : 'es'} in this file.` : 'That pattern isn’t valid, or matches empty text.'}</p>}
        <button type="submit" className="btn ghost sm" disabled={!re}>Select all matches</button>
      </form>
      {lists.searches.length > 0 && (
        <ul className="dr-searches">
          {lists.searches.map((s, i) => (
            <li key={i} className="dr-chip"><code>{s.regex ? `/${s.text}/` : `“${s.text}”`}</code> <button type="button" className="linkish small" onClick={() => onLists({ searches: lists.searches.filter((_, k) => k !== i) })} aria-label={`Remove search ${s.text}`}>Remove</button></li>
          ))}
        </ul>
      )}
    </div>
  )
}

const APPLY_TYPES = new Set(['pdf', 'png', 'jpeg', 'webp', 'text', 'csv', 'eml', 'json', 'markdown', 'docx', 'xlsx'])

function ApplyPanel({ file, result: r, log, onOutput, onBack }: { file: TrayFile; result: ApplyResult; log: () => LogRow[]; onOutput: (f: File, steps: string[]) => void; onBack: () => void }) {
  const [sent, setSent] = useState(false)
  const [keyOk, setKeyOk] = useState(false)
  const base = r.name.replace(/\.[^.]+$/, '') || 'redacted'
  if (!r.ok) {
    return (
      <div className="dr-blocked" role="alert">
        <h3>Download blocked: the check found something that should have gone</h3>
        {r.survivors.length > 0 && <>
          <p>These redacted values are still in the output:</p>
          <ul>{r.survivors.map((s, k) => <li key={k}><code>{s.value}</code> in {s.where}</li>)}</ul>
        </>}
        {r.leftovers.length > 0 && <p>Still in the output: {r.leftovers.join(', ')}.</p>}
        <p>Nothing was saved. This is a bug in Document Studio, not something you did: please tell us through the <Link href="/about#about-contact">About page</Link> (describe the file; don’t send it). You can go back and draw a box over the place instead.</p>
        <button type="button" className="btn ghost" onClick={onBack}>Back to review</button>
      </div>
    )
  }
  return (
    <div className="dr-done">
      <h3>Verified</h3>
      <p>{r.summary}</p>
      {r.warnings?.map((w, k) => <p key={k} className="dr-warn" role="note">{w}</p>)}
      <div className="dr-done-actions">
        <button type="button" className="btn primary" onClick={() => { download(r.name, r.bytes!, r.mime); track('docstudio_output_downloaded', { module: 'redact' }) }}>Download {r.name}</button>
        <button type="button" className="btn ghost" onClick={() => download(`${base}-log.csv`, logCsv(file.name, log()), 'text/csv')}>Download the log (CSV)</button>
        <button type="button" className="btn ghost" onClick={() => void logPdf(file.name, log(), r.summary).then((b) => download(`${base}-log.pdf`, b, 'application/pdf'))}>Log as PDF</button>
        <button type="button" className="btn ghost" disabled={sent} onClick={() => { onOutput(new File([r.bytes!.slice()], r.name, { type: r.mime }), [...file.steps, redactedStep(r.count)]); setSent(true) }}>{sent ? 'Added to your files' : 'Add to your files for the next step'}</button>
      </div>
      <p className="muted small">The log lists each redaction’s type, location, label and rule, without the values.</p>
      <details className="dr-key">
        <summary>Key file (with the values)</summary>
        <p className="small">The key file lists every redacted value next to its log entry. It’s as sensitive as your original: keep it with the original, not with what you share. It only exists if you download it.</p>
        <label className="dr-inline small"><input type="checkbox" checked={keyOk} onChange={(e) => setKeyOk(e.target.checked)} /> I understand the key file holds the values I redacted</label>
        <button type="button" className="btn ghost sm" disabled={!keyOk} onClick={() => download(`${base}-key.csv`, logCsv(file.name, log(), true), 'text/csv')}>Download the key file</button>
      </details>
      <p><button type="button" className="linkish" onClick={onBack}>Back to review</button></p>
    </div>
  )
}

function PolicyPanel({ settings, lists, policies, onUse, onSave, onDelete }: { settings: RedactSettings; lists: RedactLists; policies: Policy[]; onUse: (p: Policy) => void; onSave: (p: Policy) => void; onDelete: (name: string) => void }) {
  const [name, setName] = useState('')
  const [note, setNote] = useState('')
  // The policy in use: its name is the export's name unless one is typed.
  const [inUse, setInUse] = useState('')
  const all = [...BUILT_IN.map((p) => ({ p, builtIn: true })), ...policies.map((p) => ({ p, builtIn: false }))]
  const choose = (p: Policy) => { onUse(p); setInUse(p.name); setNote(`Using “${p.name}”. Check the rules and lists before you apply.`) }
  const importFile = async (f: File | undefined) => {
    if (!f) return
    if (f.size > 2_000_000) { setNote('That file is too big to be a policy.'); return }
    const r = readPolicy(await f.text())
    if (!r.ok) { setNote(r.reason); return }
    onSave(r.policy); choose(r.policy)
    if (r.warnings.length) setNote(`Imported “${r.policy.name}”. ${r.warnings.join(' ')}`)
  }
  return (
    <div id="dr-panel-policy" role="tabpanel" aria-labelledby="dr-tab-policy" className="dr-panel">
      <p className="muted small">A policy is a named set of rules, lists, labels and output style. Share one with your team as a file; nothing goes to a server.</p>
      <ul className="dr-policies">
        {all.map(({ p, builtIn }) => (
          <li key={`${builtIn}-${p.name}`} className="dr-chip">
            <span>{p.name}{builtIn && <span className="muted small"> (ready-made)</span>}</span>
            <button type="button" className="linkish small" onClick={() => choose(p)} aria-label={`Use policy ${p.name}`}>Use</button>
            {!builtIn && <button type="button" className="linkish small" onClick={() => onDelete(p.name)} aria-label={`Delete policy ${p.name}`}>Delete</button>}
          </li>
        ))}
      </ul>
      <form onSubmit={(e) => { e.preventDefault(); const p = toPolicy(name, settings, lists); onSave(p); setInUse(p.name); setNote(`Saved “${p.name}” in this browser.`); setName('') }}>
        <label className="ds-field small">Save the current settings as
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="DSAR for HR" maxLength={80} />
        </label>
        <button type="submit" className="btn ghost sm" disabled={!name.trim()}>Save policy</button>
      </form>
      <p className="muted small">Saved policies stay in this browser and include your lists, so anyone using this browser can see them.</p>
      <div className="dr-done-actions">
        <button type="button" className="btn ghost sm" onClick={() => { const p = toPolicy(name || inUse || 'My policy', settings, lists); download(policyFileName(p), policyJson(p), 'application/json'); track('docstudio_policy_exported', {}) }}>Export as a file</button>
        <label className="btn ghost sm dr-file">Import a file<input type="file" accept=".json,application/json" onChange={(e) => { void importFile(e.target.files?.[0]); e.target.value = '' }} /></label>
      </div>
      {note && <p className="small" role="status">{note}</p>}
    </div>
  )
}
