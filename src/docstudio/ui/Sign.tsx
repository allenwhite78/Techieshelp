'use client'
/**
 * Fill, annotate and sign (handoff §7): fill a PDF's own form fields, add text, highlights, lines, boxes, arrows and
 * stamps, and place a picture of a signature. Nothing is uploaded, and the signature is never saved.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { track } from '@/lib/track'
import { answerSet, fillAndMark, missingRequired, readAnswerSet, readForm, type Answer, type Answers, type AnswerSet, type FillResult, type FormField, type FormInfo } from '../forms'
import { cssColor, MARK_COLORS, MARK_LABEL, unsupportedChars, type Mark, type MarkColor, type MarkKind } from '../marks'
import { outputName } from '../project'
import type { TrayFile } from '../types'
import { download } from './apply'
import MarkLayer, { DRAG_KINDS, keepOn, useMetrics, type NewMark } from './MarkLayer'
import { openPdf, type PdfDoc } from './pdfjs'
import SignaturePad, { type Signature } from './SignaturePad'
import { PdfPage } from './Viewer'
import './sign.css'

type Tab = 'fill' | 'annotate' | 'sign'
const TOOLS: { kind: MarkKind; hint: string }[] = [
  { kind: 'text', hint: 'Click where the text starts' }, { kind: 'highlight', hint: 'Drag across the words' }, { kind: 'underline', hint: 'Drag across the words' },
  { kind: 'strike', hint: 'Drag across the words' }, { kind: 'box', hint: 'Drag a box' }, { kind: 'arrow', hint: 'Drag from the tail to the point' }, { kind: 'stamp', hint: 'Click where the stamp goes' },
]
const STAMPS = ['APPROVED', 'RECEIVED', 'DRAFT', 'CONFIDENTIAL', 'PAID', 'COPY']
const today = () => new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
const INKS: MarkColor[] = ['black', 'blue']
const count = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`

export default function Sign({ file, sets, keeps, onSaveSet, onDeleteSet, onOutput, onClose }: {
  file: TrayFile
  /** Saved answers in this project. */
  sets: AnswerSet[]
  /** Whether the project keeps content in this browser (answers are content). */
  keeps: boolean
  onSaveSet: (s: AnswerSet) => void
  onDeleteSet: (name: string) => void
  onOutput: (f: File, steps: string[]) => void
  onClose: () => void
}) {
  const metrics = useMetrics()
  const [doc, setDoc] = useState<PdfDoc | null>(null)
  const [sizes, setSizes] = useState<{ w: number; h: number }[]>([])
  const [form, setForm] = useState<FormInfo | null>(null)
  const [error, setError] = useState('')
  const [tab, setTab] = useState<Tab>('annotate')
  const [answers, setAnswers] = useState<Answers>({})
  const [marks, setMarksRaw] = useState<Mark[]>([])
  const [selected, setSelected] = useState<string | null>(null)
  const [kind, setKind] = useState<MarkKind | null>(null)
  const [color, setColor] = useState<MarkColor>('red')
  const [stamp, setStamp] = useState({ text: 'APPROVED', date: true })
  const [ink, setInk] = useState<MarkColor>('blue')
  const [signature, setSignature] = useState<Signature | null>(null)
  /** What the next press on the page places, on the Sign tab. */
  const [placing, setPlacing] = useState<'signature' | 'date' | null>(null)
  const [target, setTarget] = useState(1)
  const [flatten, setFlatten] = useState(true)
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<(FillResult & { name: string; step: string }) | null>(null)
  const [sent, setSent] = useState(false)
  const [note, setNote] = useState('')
  const [odd, setOdd] = useState<string[]>([])
  const headRef = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    let on = true
    let close: (() => Promise<void>) | null = null
    void (async () => {
      try {
        const [info, pdf] = await Promise.all([readForm(file.bytes), openPdf(file.bytes)])
        close = pdf.close
        if (!on) { void close(); return }
        const s: { w: number; h: number }[] = []
        for (let i = 1; i <= pdf.doc.numPages; i++) { const v = (await pdf.doc.getPage(i)).getViewport({ scale: 1 }); s.push({ w: v.width, h: v.height }) }
        if (!on) return
        setForm(info); setSizes(s); setDoc(pdf.doc)
        if (info.fields.length) setTab('fill')
      } catch { if (on) setError('This PDF couldn’t be opened. It may be damaged; try printing it to a new PDF first.') }
    })()
    return () => { on = false; void close?.() }
  }, [file.bytes])

  // Say which characters the PDF's font can't draw before the reader exports, not after.
  const typed = marks.map((m) => ('text' in m ? m.text + ('sub' in m && m.sub ? m.sub : '') : '')).join('')
  useEffect(() => { let on = true; void unsupportedChars(typed).then((c) => { if (on) setOdd(c) }); return () => { on = false } }, [typed])

  const setMarks = (f: (m: Mark[]) => Mark[]) => setMarksRaw(f)
  const fields = useMemo(() => form?.fields ?? [], [form])
  const valueOf = (f: FormField): Answer => answers[f.name] ?? f.value
  const answer = (f: FormField, v: Answer) => setAnswers((a) => ({ ...a, [f.name]: v }))
  const tool: NewMark | null = tab === 'annotate' && kind ? { kind, color } : tab === 'sign' && placing === 'date' ? { kind: 'text', color: ink } : tab === 'sign' && placing && signature ? { kind: signature.kind, color: ink } : null
  const current = marks.find((m) => m.id === selected) ?? null
  const edit = (p: Partial<Mark>) => setMarks((ms) => ms.map((m) => (m.id === selected ? ({ ...m, ...p } as Mark) : m)))

  /** Put a mark on a page with its top left at (x, y); without a place, in the middle of the page. */
  const place = (page: number, x?: number, y?: number) => {
    const s = sizes[page - 1]
    if (!tool || !s) return
    const id = crypto.randomUUID()
    const c = { x: x ?? 0.35, y: y ?? 0.45 }
    const made: Mark[] = []
    if (tab === 'sign' && placing === 'date') made.push({ id, page, x: c.x, y: c.y - 11 / s.h, w: 0, h: 0, color: ink, kind: 'text', text: today(), size: 11 })
    else if (tool.kind === 'text') made.push({ id, page, ...c, w: 0, h: 0, color, kind: 'text', text: 'Text', size: 12 })
    else if (tool.kind === 'stamp') made.push({ id, page, ...c, w: 170 / s.w, h: (stamp.date ? 54 : 40) / s.h, color, kind: 'stamp', text: stamp.text, ...(stamp.date ? { sub: today() } : {}) })
    else if (tab === 'sign' && signature) {
      // A signature sits on the line that was clicked: its bottom edge goes there, about 5 cm wide.
      const w = Math.min(150, s.w * 0.4), h = Math.min(w * signature.ratio, 90)
      const box = { w: (h / signature.ratio) / s.w, h: h / s.h }
      const at = { x: c.x, y: Math.max(0, c.y - box.h) }
      made.push(signature.kind === 'ink' ? { id, page, ...at, ...box, color: ink, kind: 'ink', strokes: signature.strokes, pen: signature.pen } : { id, page, ...at, ...box, color: ink, kind: 'image', image: signature.image })
    } else made.push({ id, page, ...c, w: tool.kind === 'box' ? 0.25 : 0.3, h: tool.kind === 'box' ? 0.1 : tool.kind === 'arrow' ? 0.06 : 0.02, color, kind: tool.kind } as Mark)
    setMarks((ms) => [...ms, ...made.map(keepOn)])
    setSelected(id)
    setNote(placing === 'date' && tab === 'sign' ? `Date added to page ${page}.` : `${MARK_LABEL[tool.kind]} added to page ${page}.`)
    // One text box, stamp or signature per press: pressing again to select it shouldn't add another.
    if (tab === 'annotate') setKind(null)
    else setPlacing(null)
    requestAnimationFrame(() => document.querySelector<HTMLElement>(`[data-mark="${id}"]`)?.scrollIntoView({ block: 'nearest' }))
  }

  const changed = Object.keys(answers).length
  const missing = missingRequired(fields, answers)
  const run = async () => {
    setBusy(true); setError(''); setSent(false)
    try {
      const r = await fillAndMark(file.bytes, { answers, marks, flatten })
      const signed = marks.some((m) => m.kind === 'ink' || m.kind === 'image')
      const step = signed ? 'signed' : r.filled ? 'filled' : 'annotated'
      setResult({ ...r, step, name: outputName(file.name, step, '.pdf') })
      headRef.current?.focus()
    } catch (e) { setError(e instanceof Error ? e.message : 'The PDF couldn’t be written.') }
    setBusy(false)
  }

  const loadSet = (raw: unknown) => {
    const r = readAnswerSet(raw, fields)
    if (!r) { setNote('That isn’t a file of saved answers.'); return }
    setAnswers((a) => ({ ...a, ...r.answers }))
    setNote(`${count(r.used, 'answer')} filled in.${r.left ? ` ${count(r.left, 'answer')} didn’t fit a field here.` : ''}${r.sameForm ? '' : ' These answers were saved from a different form, so check each one.'}`)
  }
  const saveSet = () => {
    const name = window.prompt('Name this set of answers', file.name.replace(/\.pdf$/i, ''))?.trim().slice(0, 80)
    if (name) { onSaveSet(answerSet(name, fields, answers)); setNote(`Saved “${name}” in this project.`) }
  }

  if (error && !doc) return <section className="dr"><div className="dr-head"><h2>Fill, annotate and sign: {file.name}</h2><span className="sd-spacer" /><button type="button" className="btn ghost sm" onClick={onClose}>Back to the studio</button></div><p role="alert">{error}</p></section>

  return (
    <section className="dr" aria-labelledby="dm-h">
      <div className="dr-head">
        <h2 id="dm-h" ref={headRef} tabIndex={-1}>Fill, annotate and sign: {file.name}</h2>
        <span className="sd-spacer" />
        <button type="button" className="btn ghost sm" onClick={onClose}>Back to the studio</button>
      </div>

      {result ? (
        <div className="ds-card dr-result dr-done" aria-live="polite">
          <h3>Your PDF is ready</h3>
          <ul className="dc-info">
            {result.filled > 0 && <li>{count(result.filled, 'form field')} filled in.</li>}
            {result.marks > 0 && <li>{count(result.marks, 'mark')} added to the pages.</li>}
            {fields.length > 0 && <li>{result.flattened ? 'The form is flattened: the answers are part of the page and can’t be edited as fields.' : 'The form can still be edited in a PDF reader.'}</li>}
          </ul>
          {result.step === 'signed' && <p className="dr-warn" role="note">This is a picture of a signature, not a certified electronic signature. It doesn’t prove who signed or that the file hasn’t changed since. Check whether the person receiving it accepts that.</p>}
          <div className="dr-done-actions">
            <button type="button" className="btn primary" onClick={() => { download(result.name, result.bytes, 'application/pdf'); track('docstudio_output_downloaded', { module: 'sign' }) }}>Download {result.name}</button>
            <button type="button" className="btn ghost" disabled={sent} onClick={() => { onOutput(new File([result.bytes.slice()], result.name, { type: 'application/pdf' }), [...file.steps, result.step === 'signed' ? 'Signed' : result.step === 'filled' ? 'Filled' : 'Annotated']); setSent(true) }}>{sent ? 'Added to your files' : 'Add to your files for the next step'}</button>
          </div>
          <p><button type="button" className="linkish" onClick={() => setResult(null)}>Back to editing</button></p>
        </div>
      ) : (
        <div className="dr-grid">
          <div className="ds-card dr-controls">
            <div className="dr-tabs" role="tablist" aria-label="What to do">
              {([['fill', 'Fill'], ['annotate', 'Annotate'], ['sign', 'Sign']] as const).map(([t, label]) => <button key={t} type="button" role="tab" id={`dm-tab-${t}`} aria-controls="dm-panel" aria-selected={tab === t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>{label}</button>)}
            </div>
            <div id="dm-panel" role="tabpanel" aria-labelledby={`dm-tab-${tab}`} className="dr-panel">
              {tab === 'fill' && (!form ? <p role="status">Looking for form fields…</p> : <>
                {form.notes.map((n) => <p key={n} className="dr-warn small" role="note">{n}</p>)}
                {!fields.length ? <p>This PDF has no form fields. Use <b>Annotate › Text</b> to type on top of it.</p> : <>
                  <p className="small">{count(fields.length, 'field')}. Fill them in here or on the page.</p>
                  <div className="dm-fields">{fields.map((f, i) => <FieldInput key={f.name} f={f} id={`dm-f-${i}`} value={valueOf(f)} onChange={(v) => answer(f, v)} />)}</div>
                  <details className="dr-output">
                    <summary>Saved answers</summary>
                    <p className="muted small">Save what you typed and use it again on the same form.</p>
                    <p className="dr-actions">
                      <button type="button" className="btn ghost sm" onClick={() => download(outputName(file.name, 'answers', '.json'), JSON.stringify(answerSet(file.name, fields, answers), null, 2), 'application/json')}>Download answers</button>
                      <label className="btn ghost sm dr-file">Load answers<input type="file" accept="application/json,.json" onChange={(e) => { const x = e.target.files?.[0]; e.target.value = ''; if (x) void x.text().then((t) => { try { loadSet(JSON.parse(t)) } catch { loadSet(null) } }) }} /></label>
                      {keeps && <button type="button" className="btn ghost sm" onClick={saveSet}>Save in this project</button>}
                    </p>
                    {keeps ? sets.length > 0 && <ul className="dr-policies">{sets.map((s) => <li key={s.name} className="dr-chip"><span>{s.name}</span><button type="button" className="linkish small" onClick={() => loadSet(s)}>Use</button><button type="button" className="linkish small" aria-label={`Delete the answers “${s.name}”`} onClick={() => onDeleteSet(s.name)}>Delete</button></li>)}</ul>
                      : <p className="muted small">To keep answers in the project, turn on “Store data in this browser” in the studio’s settings.</p>}
                  </details>
                </>}
              </>)}
              {tab === 'annotate' && <>
                <div className="dm-tools" role="group" aria-label="Add to the page">
                  {TOOLS.map((t) => <button key={t.kind} type="button" className={`btn ghost sm${kind === t.kind ? ' on' : ''}`} aria-pressed={kind === t.kind} onClick={() => setKind(kind === t.kind ? null : t.kind)}>{MARK_LABEL[t.kind]}</button>)}
                </div>
                <Colours value={color} onChange={setColor} options={Object.keys(MARK_COLORS) as MarkColor[]} />
                {kind === 'stamp' && <>
                  <label className="ds-field">Stamp <input list="dm-stamps" value={stamp.text} maxLength={30} onChange={(e) => setStamp({ ...stamp, text: e.target.value })} /></label>
                  <datalist id="dm-stamps">{STAMPS.map((s) => <option key={s} value={s} />)}</datalist>
                  <label className="dr-inline"><input type="checkbox" checked={stamp.date} onChange={(e) => setStamp({ ...stamp, date: e.target.checked })} /> With today’s date</label>
                </>}
                {kind ? <PlaceHelp hint={TOOLS.find((t) => t.kind === kind)!.hint} pages={sizes.length} target={target} setTarget={setTarget} onPlace={() => place(target)} /> : <p className="muted small">Choose what to add. Marks already on the page can be dragged, resized from their corner, or moved with the arrow keys.</p>}
              </>}
              {tab === 'sign' && <>
                <p className="dr-warn small" role="note">This places a <b>picture of a signature</b>. It isn’t a certified electronic signature and doesn’t prove who signed.</p>
                <Colours value={ink} onChange={setInk} options={INKS} label="Ink" />
                {signature ? <>
                  <div className="dm-tools" role="group" aria-label="Place on the page">
                    {(['signature', 'date'] as const).map((k) => <button key={k} type="button" className={`btn ghost sm${placing === k ? ' on' : ''}`} aria-pressed={placing === k} onClick={() => setPlacing(placing === k ? null : k)}>{k === 'signature' ? 'Your signature' : 'Today’s date'}</button>)}
                  </div>
                  {placing ? <PlaceHelp hint={placing === 'signature' ? 'Click the line to sign on' : 'Click the line for the date'} pages={sizes.length} target={target} setTarget={setTarget} onPlace={() => place(target)} />
                    : <p className="muted small">Choose what to place next, or drag what’s already there.</p>}
                  <p><button type="button" className="linkish small" onClick={() => { setSignature(null); setPlacing(null) }}>Make a different one</button></p>
                </> : <SignaturePad color={ink} onUse={(s) => { setSignature(s); setPlacing('signature') }} />}
                <p className="muted small">Your signature stays in this tab. It’s never uploaded, and it isn’t saved with the project.</p>
              </>}
            </div>
          </div>

          <div className="dr-doc">
            {note && <p className="ds-status dm-note" role="status">{note} <button type="button" className="linkish" onClick={() => setNote('')}>Dismiss</button></p>}
            {!doc || !metrics ? <p className="dv-note" role="status">Opening the PDF…</p> : (
              <ol className="dv-pages dm-pages" aria-label={`${sizes.length} pages`}>
                {sizes.map((s, i) => (
                  <PdfPage key={i} doc={doc} n={i + 1} ratio={s.h / s.w} className="dm-page">
                    <PageFields fields={fields} page={i + 1} vh={s.h} valueOf={valueOf} onAnswer={answer} />
                    <MarkLayer page={i + 1} vw={s.w} vh={s.h} marks={marks} setMarks={setMarks} tool={tool} selected={selected} onSelect={(id) => { setSelected(id); if (id && tool && DRAG_KINDS.has(tool.kind)) setTarget(i + 1) }} onPlace={place} metrics={metrics} />
                  </PdfPage>
                ))}
              </ol>
            )}
          </div>

          <div className="ds-card dr-review">
            <h3>Marks</h3>
            {!marks.length && <p className="muted small">Nothing added yet.</p>}
            {marks.length > 0 && <ul className="dm-list">{marks.map((m) => (
              <li key={m.id} className={m.id === selected ? 'on' : undefined}>
                <button type="button" className="linkish small" aria-pressed={m.id === selected} onClick={() => { setSelected(m.id); document.querySelector(`[data-mark="${m.id}"]`)?.scrollIntoView({ block: 'center' }) }}>{MARK_LABEL[m.kind]}{'text' in m && m.text ? `: ${m.text.slice(0, 24)}` : ''}</button>
                <span className="muted small">page {m.page}</span>
                <button type="button" className="linkish small" aria-label={`Delete the ${MARK_LABEL[m.kind].toLowerCase()} on page ${m.page}`} onClick={() => { setMarks((ms) => ms.filter((x) => x.id !== m.id)); if (selected === m.id) setSelected(null) }}>Delete</button>
              </li>
            ))}</ul>}
            {current && <div className="dm-edit">
              <h4>{MARK_LABEL[current.kind]}</h4>
              {current.kind === 'text' && <>
                <label className="ds-field">Text <textarea rows={3} value={current.text} onChange={(e) => edit({ text: e.target.value })} /></label>
                <label className="ds-field">Size in points <input type="number" min={6} max={96} value={Math.round(current.size)} onChange={(e) => { const n = Number(e.target.value); if (n >= 6 && n <= 96) edit({ size: n }) }} /></label>
              </>}
              {current.kind === 'stamp' && <>
                <label className="ds-field">Text <input value={current.text} maxLength={30} onChange={(e) => edit({ text: e.target.value })} /></label>
                <label className="ds-field">Second line <input value={current.sub ?? ''} maxLength={40} onChange={(e) => edit({ sub: e.target.value || undefined })} /></label>
              </>}
              {current.kind !== 'image' && <Colours value={current.color} onChange={(c) => edit({ color: c })} options={current.kind === 'ink' ? INKS : Object.keys(MARK_COLORS) as MarkColor[]} name="dm-edit-colour" />}
              {sizes.length > 1 && <label className="ds-field">Page <input type="number" min={1} max={sizes.length} value={current.page} onChange={(e) => { const n = Number(e.target.value); if (Number.isInteger(n) && n >= 1 && n <= sizes.length) edit({ page: n }) }} /></label>}
            </div>}

            <div className="dr-apply">
              {fields.length > 0 && <label className="dr-inline"><input type="checkbox" checked={flatten} onChange={(e) => setFlatten(e.target.checked)} /> Flatten the form, so the answers can’t be edited</label>}
              {missing.length > 0 && changed > 0 && <p className="dr-warn small" role="note">Still empty, and the form marks {missing.length === 1 ? 'it' : 'them'} as required: {missing.slice(0, 5).map((f) => f.label).join(', ')}{missing.length > 5 ? ` and ${missing.length - 5} more` : ''}.</p>}
              {odd.length > 0 && <p className="dr-warn small" role="note">These characters will be written as “?”, because the PDF’s standard font doesn’t have them: {odd.slice(0, 8).join(' ')}</p>}
              {error && <p className="dr-error" role="alert">{error}</p>}
              <p><button type="button" className="btn primary" disabled={busy || !doc || (!changed && !marks.length)} onClick={() => void run()}>{busy ? 'Making the PDF…' : 'Make the PDF'}</button></p>
              <p className="muted small">Marks and signatures become part of the page. Your original isn’t changed. This doesn’t remove what’s underneath: to hide something for good, use Redact.</p>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

/* ---------- parts ---------- */

function Colours({ value, onChange, options, label = 'Colour', name = 'dm-colour' }: { value: MarkColor; onChange: (c: MarkColor) => void; options: MarkColor[]; label?: string; name?: string }) {
  return (
    <fieldset className="dm-colours">
      <legend>{label}</legend>
      {options.map((c) => <label key={c} title={MARK_COLORS[c].label} className={value === c ? 'on' : ''}><input type="radio" name={`${name}-${label}`} checked={value === c} onChange={() => onChange(c)} /><span style={{ background: cssColor(c) }} aria-hidden="true" /><span className="sr-only">{MARK_COLORS[c].label}</span></label>)}
    </fieldset>
  )
}

/** How to place the chosen thing by pointer, and a button that does it without one. */
function PlaceHelp({ hint, pages, target, setTarget, onPlace }: { hint: string; pages: number; target: number; setTarget: (n: number) => void; onPlace: () => void }) {
  return (
    <div className="dm-place">
      <p><b>{hint}.</b></p>
      <p className="dr-actions small">Or <button type="button" className="btn ghost sm" onClick={onPlace}>add it to page {target}</button>
        {pages > 1 && <label>Page <input type="number" min={1} max={pages} value={target} onChange={(e) => { const n = Number(e.target.value); if (Number.isInteger(n) && n >= 1 && n <= pages) setTarget(n) }} /></label>} and move it with the arrow keys.</p>
    </div>
  )
}

function FieldInput({ f, id, value, onChange }: { f: FormField; id: string; value: Answer; onChange: (v: Answer) => void }) {
  const label = <>{f.label}{f.required && <span className="muted"> (required)</span>}{f.readOnly && <span className="muted"> (set by the form)</span>}</>
  if (f.kind === 'check') return <label className="dr-inline"><input type="checkbox" checked={value === true} disabled={f.readOnly} onChange={(e) => onChange(e.target.checked)} /> <span>{label}</span></label>
  if (f.kind === 'radio') return (
    <fieldset className="dm-radio"><legend>{label}</legend>
      {f.options!.map((o) => <label key={o} className="dr-inline"><input type="radio" name={id} checked={value === o} disabled={f.readOnly} onChange={() => onChange(o)} /> {o}</label>)}
    </fieldset>
  )
  return (
    <label className="ds-field" htmlFor={id}><span>{label}</span>
      {f.kind === 'text' ? (f.multiline ? <textarea id={id} rows={3} value={String(value)} maxLength={f.maxLength} disabled={f.readOnly} onChange={(e) => onChange(e.target.value)} /> : <input id={id} value={String(value)} maxLength={f.maxLength} disabled={f.readOnly} onChange={(e) => onChange(e.target.value)} />)
        : f.kind === 'list' ? <select id={id} multiple value={value as string[]} disabled={f.readOnly} onChange={(e) => onChange([...e.target.selectedOptions].map((o) => o.value))}>{f.options!.map((o) => <option key={o}>{o}</option>)}</select>
        : f.editable ? <><input id={id} list={`${id}-l`} value={String(value)} disabled={f.readOnly} onChange={(e) => onChange(e.target.value)} /><datalist id={`${id}-l`}>{f.options!.map((o) => <option key={o} value={o} />)}</datalist></>
        : <select id={id} value={String(value)} disabled={f.readOnly} onChange={(e) => onChange(e.target.value)}><option value="">Not chosen</option>{f.options!.map((o) => <option key={o}>{o}</option>)}</select>}
    </label>
  )
}

/** The form's fields where they sit on the page: the same answers as the list, for people who fill in by eye. */
function PageFields({ fields, page, vh, valueOf, onAnswer }: { fields: FormField[]; page: number; vh: number; valueOf: (f: FormField) => Answer; onAnswer: (f: FormField, v: Answer) => void }) {
  return <>{fields.flatMap((f) => f.spots.map((s, i) => {
    if (s.page !== page) return null
    const style = { left: `${s.x * 100}%`, top: `${s.y * 100}%`, width: `${s.w * 100}%`, height: `${s.h * 100}%`, '--fs': f.multiline ? 10 / vh : Math.min(12 / vh, s.h * 0.72) } as React.CSSProperties
    const v = valueOf(f)
    const p = { className: 'dm-field', style, 'aria-label': f.label, disabled: f.readOnly }
    const key = `${f.name}-${i}`
    if (f.kind === 'check') return <input key={key} type="checkbox" {...p} checked={v === true} onChange={(e) => onAnswer(f, e.target.checked)} />
    if (f.kind === 'radio') return <input key={key} type="radio" name={`page-${f.name}`} {...p} aria-label={`${f.label}: ${s.option}`} checked={v === s.option} onChange={() => onAnswer(f, s.option!)} />
    if (f.kind === 'list') return null // chosen in the list at the side: a tiny multi-select on a page is hard to use
    if (f.kind === 'choice' && !f.editable) return <select key={key} {...p} value={String(v)} onChange={(e) => onAnswer(f, e.target.value)}><option value="" />{f.options!.map((o) => <option key={o}>{o}</option>)}</select>
    return f.multiline ? <textarea key={key} {...p} value={String(v)} maxLength={f.maxLength} onChange={(e) => onAnswer(f, e.target.value)} /> : <input key={key} {...p} value={String(v)} maxLength={f.maxLength} onChange={(e) => onAnswer(f, e.target.value)} />
  }))}</>
}
