'use client'
/**
 * Images and screenshots (handoff §8): annotate a screenshot (step numbers, arrows, callouts, solid redaction boxes,
 * crop), tidy many pictures at once (resize, convert, compress, strip metadata), and turn screenshots into a
 * step-by-step Word document or PDF. Everything is redrawn on a canvas in this tab; nothing is uploaded.
 */
import JSZip from 'jszip'
import { useEffect, useMemo, useRef, useState } from 'react'
import { track } from '@/lib/track'
import { stripImageMetadata } from '../clean'
import { howtoDocx, howtoPdf, type HowtoImage } from '../howto'
import { MARK_COLORS, MARK_LABEL, unsupportedChars, type Mark, type MarkColor, type MarkKind } from '../marks'
import { outputName } from '../project'
import type { TrayFile } from '../types'
import { baseName, type PageSizeName } from '../workbench'
import { download } from './apply'
import MarkLayer, { DRAG_KINDS, keepOn, useMetrics, type Metrics } from './MarkLayer'
import { Colours, leaving, MarksPanel, PlaceHelp } from './MarkParts'
import { canvasOf, drawPicture, encode, openImage, targetSize, UNITS, type Format } from './picture'
import { useImageUrl } from './Viewer'
import './sign.css'

type Tab = 'annotate' | 'tidy' | 'howto'
const TABS: [Tab, string][] = [['annotate', 'Annotate'], ['tidy', 'Tidy many'], ['howto', 'Make a guide']]
const TOOLS: { kind: MarkKind; hint: string }[] = [
  { kind: 'step', hint: 'Click where the number goes' }, { kind: 'arrow', hint: 'Drag from the tail to the point' }, { kind: 'box', hint: 'Drag a box' }, { kind: 'highlight', hint: 'Drag over what matters' },
  { kind: 'callout', hint: 'Click where the callout starts' }, { kind: 'text', hint: 'Click where the text starts' }, { kind: 'redact', hint: 'Drag over what to hide' }, { kind: 'crop', hint: 'Drag round what to keep' },
]
const FORMATS: Record<Format, { label: string; ext: string }> = { png: { label: 'PNG', ext: '.png' }, jpeg: { label: 'JPEG', ext: '.jpg' }, webp: { label: 'WebP', ext: '.webp' } }
const isImage = (f: TrayFile): f is TrayFile & { type: Format } => f.type === 'png' || f.type === 'jpeg' || f.type === 'webp'
const sizeOf = (n: number) => (n < 1048576 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1048576).toFixed(1)} MB`)
const count = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`

/** Step numbers follow the order the steps were added; at most one crop. */
function settle(ms: Mark[]): Mark[] {
  const lastCrop = ms.filter((m) => m.kind === 'crop').at(-1)?.id
  let n = 0
  return ms.filter((m) => m.kind !== 'crop' || m.id === lastCrop).map((m) => (m.kind === 'step' ? { ...m, n: ++n } : m))
}

export default function Images({ file, tray, pageSize, onSelectFile, onOutput, onClose }: {
  file: TrayFile
  tray: TrayFile[]
  pageSize: PageSizeName
  onSelectFile: (id: string) => void
  onOutput: (f: File[], steps: string[]) => void
  onClose: () => void
}) {
  const metrics = useMetrics()
  const shots = useMemo(() => tray.filter(isImage), [tray])
  const [tab, setTab] = useState<Tab>('annotate')
  /** Each picture's marks, so moving between screenshots keeps them. */
  const [byFile, setByFile] = useState<Record<string, Mark[]>>({})
  const [saved, setSaved] = useState(false)
  const setMarks = (id: string, f: (m: Mark[]) => Mark[]) => { setSaved(false); setByFile((b) => ({ ...b, [id]: settle(f(b[id] ?? [])) })) }
  const drawn = Object.values(byFile).reduce((n, m) => n + m.length, 0)
  const [written, setWritten] = useState(false)
  const close = () => { if (saved || leaving(drawn + (written ? 1 : 0))) onClose() }
  return (
    <section className="dr" aria-labelledby="di-h">
      <div className="dr-head">
        <h2 id="di-h">Images and screenshots</h2>
        <span className="sd-spacer" />
        <button type="button" className="btn ghost sm" onClick={close}>Back to the studio</button>
      </div>
      <div className="dr-tabs" role="tablist" aria-label="What to do">
        {TABS.map(([t, l]) => <button key={t} type="button" role="tab" id={`di-tab-${t}`} aria-controls="di-panel" aria-selected={tab === t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>{l}</button>)}
      </div>
      <div id="di-panel" role="tabpanel" aria-labelledby={`di-tab-${tab}`}>
        {!metrics ? <p className="dv-note" role="status">Getting ready…</p>
          : tab === 'annotate' ? <>
            {shots.length > 1 && <ol className="di-strip" aria-label="Your pictures">{shots.map((s) => <li key={s.id}><button type="button" className={s.id === file.id ? 'on' : ''} aria-current={s.id === file.id ? 'true' : undefined} onClick={() => onSelectFile(s.id)}><Thumb file={s} /><span className="sr-only">{s.name}</span>{(byFile[s.id]?.length ?? 0) > 0 && <span className="di-count"><span className="sr-only">, </span>{count(byFile[s.id].length, 'mark')}</span>}</button></li>)}</ol>}
            <Annotate key={file.id} file={file} marks={byFile[file.id] ?? []} setMarks={(f) => setMarks(file.id, f)} metrics={metrics} onOutput={onOutput} onSaved={() => setSaved(true)} />
          </>
          : tab === 'tidy' ? <Tidy shots={shots} onOutput={onOutput} /> : null}
        {/* Stays in place while hidden, so going back to a screenshot keeps the captions. */}
        {metrics && <div hidden={tab !== 'howto'}><Guide shots={shots} byFile={byFile} metrics={metrics} pageSize={pageSize} onOutput={onOutput} onEdit={() => { setSaved(false); setWritten(true) }} onSaved={() => setSaved(true)} /></div>}
      </div>
    </section>
  )
}

function Thumb({ file }: { file: TrayFile }) {
  const url = useImageUrl(file)
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={url} alt="" className="di-thumb" />
}

/* ---------- annotate ---------- */

function Annotate({ file, marks, setMarks, metrics, onOutput, onSaved }: { file: TrayFile; marks: Mark[]; setMarks: (f: (m: Mark[]) => Mark[]) => void; metrics: Metrics; onOutput: (f: File[], steps: string[]) => void; onSaved: () => void }) {
  const url = useImageUrl(file)
  const [size, setSize] = useState<{ w: number; h: number } | null>(null)
  const [kind, setKind] = useState<MarkKind | null>('step')
  const [color, setColor] = useState<MarkColor>('red')
  const [selected, setSelected] = useState<string | null>(null)
  const [format, setFormat] = useState<Format>(file.type === 'jpeg' ? 'jpeg' : file.type === 'webp' ? 'webp' : 'png')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [note, setNote] = useState('')
  // The picture's size as shown (a photo can carry a rotation), not as stored in its header.
  useEffect(() => {
    let on = true
    openImage(file.bytes, file.type).then((b) => { if (on) setSize({ w: b.width, h: b.height }); b.close() }, () => { if (on) setError('This picture couldn’t be opened. It may be damaged.') })
    return () => { on = false }
  }, [file.bytes, file.type])
  const vh = size ? (size.h / size.w) * UNITS : UNITS
  // Tall phone screenshots are shown narrower, so their marks need to be larger to read the same.
  const big = size && size.h > size.w * 1.3 ? 1.6 : 1
  const place = (_p: number, x = 0.42, y = 0.42) => {
    if (!kind) return
    const id = crypto.randomUUID()
    const base = { id, page: 1, x, y, color }
    const step = 44 * big
    const made = (kind === 'step' ? { ...base, x: x - step / UNITS / 2, y: y - step / vh / 2, w: step / UNITS, h: step / vh, kind, n: 0 }
      : kind === 'text' || kind === 'callout' ? { ...base, w: 0, h: 0, kind, text: kind === 'text' ? 'Text' : 'Click here', size: Math.round(20 * big) }
      : { ...base, x: 0.3, y: 0.4, w: 0.3, h: kind === 'arrow' ? 0.12 : 0.15, kind }) as Mark
    setMarks((ms) => [...ms, keepOn(made)])
    setSelected(id)
    setNote(`${MARK_LABEL[kind]} added.`)
    // Step numbers usually come several at a time; anything else is one per press.
    if (kind !== 'step') setKind(null)
  }
  const make = async (then: (bytes: Uint8Array, name: string) => void) => {
    setBusy(true); setError('')
    try {
      const bmp = await openImage(file.bytes, file.type)
      const c = drawPicture(bmp, marks, metrics, format === 'jpeg' ? { background: '#fff' } : {})
      bmp.close()
      then(await encode(c, format, 0.92), outputName(file.name, 'annotated', FORMATS[format].ext))
      onSaved()
    } catch (e) { setError(e instanceof Error ? e.message : 'The picture couldn’t be made.') }
    setBusy(false)
  }
  const hides = marks.some((m) => m.kind === 'redact')
  return (
    <div className="dr-grid">
      <div className="ds-card dr-controls">
        <div className="dm-tools" role="group" aria-label="Add to the picture">
          {TOOLS.map((t) => <button key={t.kind} type="button" className={`btn ghost sm${kind === t.kind ? ' on' : ''}`} aria-pressed={kind === t.kind} onClick={() => setKind(kind === t.kind ? null : t.kind)}>{MARK_LABEL[t.kind]}</button>)}
        </div>
        {kind !== 'redact' && kind !== 'crop' && <Colours value={color} onChange={setColor} options={Object.keys(MARK_COLORS) as MarkColor[]} />}
        {kind ? <PlaceHelp hint={TOOLS.find((t) => t.kind === kind)!.hint} pages={1} target={1} setTarget={() => {}} onPlace={() => place(1)} /> : <p className="muted small">Choose what to add. Marks already there can be dragged, resized from their corner, or moved with the arrow keys.</p>}
        <p className="muted small">Paste another screenshot at any time (Ctrl+V or ⌘V) to add it to your pictures.</p>
      </div>
      <div className="dr-doc">
        <p className="sr-only" role="status">{note}</p>
        {size && <div className="dm-page di-canvas" style={{ aspectRatio: `${size.w} / ${size.h}`, backgroundImage: `url("${url}")`, maxWidth: size.h > size.w * 1.3 ? 460 : undefined }} role="group" aria-label={`${file.name}, with your marks`}>
          <MarkLayer page={1} vw={UNITS} vh={vh} marks={marks} setMarks={setMarks} tool={kind ? { kind, color } : null} selected={selected} onSelect={setSelected} onPlace={place} metrics={metrics} wash />
        </div>}
      </div>
      <div className="ds-card dr-review">
        <MarksPanel marks={marks} setMarks={setMarks} selected={selected} onSelect={setSelected} />
        <div className="dr-apply">
          <label className="ds-field">Save as <select value={format} onChange={(e) => setFormat(e.target.value as Format)}>{(Object.keys(FORMATS) as Format[]).map((f) => <option key={f} value={f}>{FORMATS[f].label}</option>)}</select></label>
          {error && <p className="dr-error" role="alert">{error}</p>}
          <div className="dr-done-actions">
            <button type="button" className="btn primary" disabled={busy || !size || !marks.length} onClick={() => void make((b, n) => { download(n, b, `image/${format}`); track('docstudio_output_downloaded', { module: 'images' }) })}>{busy ? 'Drawing…' : 'Download the picture'}</button>
            <button type="button" className="btn ghost" disabled={busy || !size || !marks.length} onClick={() => void make((b, n) => { onOutput([new File([b.slice()], n, { type: `image/${format}` })], [...file.steps, 'Annotated']); setNote('Added to your files.') })}>Add to your files</button>
          </div>
          <p className="muted small">{hides ? 'What’s under a redaction box is painted over in the new picture and can’t be recovered from it. Your original still shows it, so share the new one.' : 'The new picture carries no location or camera details. Your original isn’t changed.'}</p>
        </div>
      </div>
    </div>
  )
}

/* ---------- tidy many ---------- */

type Tidied = { id: string; name: string; type: Format; bytes: Uint8Array; before: number; from: string; to: string; how: 'redrawn' | 'cleaned' }
type Resize = 'none' | 'percent' | 'longest'

function Tidy({ shots, onOutput }: { shots: (TrayFile & { type: Format })[]; onOutput: (f: File[], steps: string[]) => void }) {
  const [off, setOff] = useState<Set<string>>(new Set())
  const [resize, setResize] = useState<Resize>('longest')
  const [value, setValue] = useState(1600)
  const [format, setFormat] = useState<Format | 'same'>('same')
  const [quality, setQuality] = useState(85)
  const [busy, setBusy] = useState('')
  const [out, setOut] = useState<Tidied[] | null>(null)
  const [failed, setFailed] = useState<string[]>([])
  const [sent, setSent] = useState(false)
  const chosen = shots.filter((s) => !off.has(s.id))
  const change = <T,>(set: (v: T) => void) => (v: T) => { set(v); setOut(null) }
  const lossy = format === 'jpeg' || format === 'webp' || (format === 'same' && chosen.some((s) => s.type !== 'png'))
  const run = async () => {
    const done: Tidied[] = [], bad: string[] = []
    setOut(null); setSent(false)
    const taken = new Set<string>()
    for (const [i, s] of chosen.entries()) {
      setBusy(`${i + 1} of ${chosen.length}`)
      try {
        const f = format === 'same' ? s.type : format
        const bmp = await openImage(s.bytes, s.type)
        const from = `${bmp.width} × ${bmp.height}`
        const t = targetSize(bmp.width, bmp.height, resize === 'none' ? { kind: 'none' } : { kind: resize, value })
        const same = f === s.type && t.w === bmp.width && t.h === bmp.height
        // Nothing to resize or convert: take the metadata out without touching the picture, when that's possible.
        const clean = same && (f === 'png' || quality >= 100) ? stripImageMetadata(s.bytes) : null
        let bytes: Uint8Array
        if (clean) bytes = clean
        else {
          const { c, g } = canvasOf(t.w, t.h)
          if (f === 'jpeg') { g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height) }
          g.imageSmoothingQuality = 'high'
          g.drawImage(bmp, 0, 0, c.width, c.height)
          bytes = await encode(c, f, quality / 100)
        }
        bmp.close()
        const stem = outputName(s.name, 'tidied', '')
        let name = `${stem}${FORMATS[f].ext}`
        for (let k = 2; taken.has(name); k++) name = `${stem}-${k}${FORMATS[f].ext}`
        taken.add(name)
        done.push({ id: s.id, name, type: f, bytes, before: s.bytes.length, from, to: `${t.w} × ${t.h}`, how: clean ? 'cleaned' : 'redrawn' })
      } catch (e) { bad.push(`${s.name}: ${e instanceof Error ? e.message : 'couldn’t be read.'}`) }
    }
    setBusy(''); setOut(done); setFailed(bad)
  }
  const saveAll = async () => {
    track('docstudio_output_downloaded', { module: 'images' })
    if (out!.length === 1) { download(out![0].name, out![0].bytes, `image/${out![0].type}`); return }
    const z = new JSZip()
    for (const o of out!) z.file(o.name, o.bytes)
    download('tidied-pictures.zip', await z.generateAsync({ type: 'uint8array' }), 'application/zip')
  }
  const total = (k: (o: Tidied) => number) => out!.reduce((n, o) => n + k(o), 0)
  return (
    <div className="ds-card dr-result">
      <fieldset className="dw-fields"><legend>Pictures</legend>
        {shots.map((s) => <label key={s.id} className="dr-inline"><input type="checkbox" checked={!off.has(s.id)} onChange={(e) => { setOut(null); setOff((o) => { const n = new Set(o); if (e.target.checked) n.delete(s.id); else n.add(s.id); return n }) }} /> {s.name} <span className="muted small">{sizeOf(s.size)}</span></label>)}
      </fieldset>
      <div className="dw-row">
        <label className="ds-field">Size <select value={resize} onChange={(e) => { const v = e.target.value as Resize; change(setResize)(v); setValue(v === 'percent' ? 50 : 1600) }}><option value="none">Keep the size</option><option value="longest">Longest side, in pixels</option><option value="percent">Percentage</option></select></label>
        {resize !== 'none' && <label className="ds-field">{resize === 'percent' ? 'Percent' : 'Pixels'} <input type="number" min={resize === 'percent' ? 1 : 16} max={resize === 'percent' ? 100 : 10000} value={value} onChange={(e) => change(setValue)(Number(e.target.value))} /></label>}
        <label className="ds-field">Format <select value={format} onChange={(e) => change(setFormat)(e.target.value as Format | 'same')}><option value="same">Same as each picture</option>{(Object.keys(FORMATS) as Format[]).map((f) => <option key={f} value={f}>{FORMATS[f].label}</option>)}</select></label>
        {lossy && <label className="ds-field">Quality ({quality}) <input type="range" min={40} max={100} step={5} value={quality} onChange={(e) => change(setQuality)(Number(e.target.value))} /></label>}
      </div>
      <p className="muted small">Pictures are never made larger. Location, camera and other hidden details are always removed.</p>
      <p><button type="button" className="btn primary" disabled={!!busy || !chosen.length || !(value > 0)} onClick={() => void run()}>{busy ? `Working: ${busy}` : `Tidy ${count(chosen.length, 'picture')}`}</button></p>
      {failed.length > 0 && <div className="dr-blocked" role="alert"><p>{failed.length === 1 ? 'One picture wasn’t done:' : `${failed.length} pictures weren’t done:`}</p><ul>{failed.map((f) => <li key={f}>{f}</li>)}</ul></div>}
      {out && out.length > 0 && <div className="dr-done" role="status">
        <h3>{total((o) => o.bytes.length) < total((o) => o.before) ? `${sizeOf(total((o) => o.before))} down to ${sizeOf(total((o) => o.bytes.length))}` : `${count(out.length, 'picture')} done`}</h3>
        <div className="dv-table-wrap" tabIndex={0} role="region" aria-label="Before and after">
          <table className="dv-table"><thead><tr><th scope="col">New file</th><th scope="col">Before</th><th scope="col">After</th></tr></thead>
            <tbody>{out.map((o) => <tr key={o.id}><td>{o.name}{o.bytes.length > o.before && <span className="muted small"> (larger than the original; try JPEG or WebP)</span>}</td><td>{o.from}, {sizeOf(o.before)}</td><td>{o.to}, {sizeOf(o.bytes.length)}</td></tr>)}</tbody></table>
        </div>
        <div className="dr-done-actions">
          <button type="button" className="btn primary" onClick={() => void saveAll()}>{out.length === 1 ? 'Download it' : 'Download all as a zip'}</button>
          <button type="button" className="btn ghost" disabled={sent} onClick={() => { onOutput(out.map((o) => new File([o.bytes.slice()], o.name, { type: `image/${o.type}` })), ['Tidied']); setSent(true) }}>{sent ? 'Added to your files' : 'Add to your files'}</button>
        </div>
      </div>}
    </div>
  )
}

/* ---------- a step-by-step guide ---------- */

function Guide({ shots, byFile, metrics, pageSize, onOutput, onEdit, onSaved }: { shots: (TrayFile & { type: Format })[]; byFile: Record<string, Mark[]>; metrics: Metrics; pageSize: PageSizeName; onOutput: (f: File[], steps: string[]) => void; onEdit: () => void; onSaved: () => void }) {
  const [title, setTitle] = useState('')
  const [intro, setIntro] = useState('')
  /** The order chosen so far; pictures added since go at the end unless they've been left out. */
  const [chosen, setChosen] = useState<string[]>([])
  const [out, setOut] = useState<string[]>([])
  const [captions, setCaptions] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [note, setNote] = useState('')
  const [odd, setOdd] = useState<string[]>([])
  const list = useRef<HTMLOListElement>(null)
  const place = (id: string) => { const i = chosen.indexOf(id); return i < 0 ? chosen.length : i }
  const steps = shots.filter((s) => !out.includes(s.id)).sort((a, b) => place(a.id) - place(b.id))
  const left = shots.filter((s) => out.includes(s.id))
  const words = [title, intro, ...steps.map((s) => captions[s.id] ?? '')].join('')
  useEffect(() => { let on = true; void unsupportedChars(words).then((c) => { if (on) setOdd(c) }); return () => { on = false } }, [words])
  const shift = (i: number, by: number) => {
    const ids = steps.map((s) => s.id)
    const [id] = ids.splice(i, 1)
    ids.splice(i + by, 0, id)
    setChosen(ids)
    onEdit()
    setNote(`Moved to step ${i + by + 1}.`)
    requestAnimationFrame(() => list.current?.querySelector<HTMLElement>(`[data-step="${id}"] button[data-dir="${by}"]:not(:disabled), [data-step="${id}"] button[data-dir]:not(:disabled)`)?.focus())
  }
  const make = async (as: 'docx' | 'pdf', then: (f: File) => void) => {
    setError('')
    try {
      const made: { caption: string; image: HowtoImage }[] = []
      for (const [i, s] of steps.entries()) {
        setBusy(`picture ${i + 1} of ${steps.length}`)
        const bmp = await openImage(s.bytes, s.type)
        const kind = s.type === 'jpeg' ? 'jpeg' : 'png'
        const c = drawPicture(bmp, byFile[s.id] ?? [], metrics, { maxWidth: 2000, ...(kind === 'jpeg' ? { background: '#fff' } : {}) })
        bmp.close()
        made.push({ caption: captions[s.id] ?? '', image: { kind, bytes: await encode(c, kind, 0.9), width: c.width, height: c.height } })
      }
      const h = { title, intro, steps: made, pageSize }
      const bytes = as === 'docx' ? await howtoDocx(h) : await howtoPdf(h)
      const name = `${title.trim().replace(/[^\p{L}\p{N} _-]+/gu, '').trim().slice(0, 80) || 'how-to-guide'}.${as}`
      then(new File([bytes.slice()], name, { type: as === 'pdf' ? 'application/pdf' : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }))
      onSaved()
    } catch (e) { setError(e instanceof Error ? e.message : 'The guide couldn’t be made.') }
    setBusy('')
  }
  const save = (f: File) => { void f.arrayBuffer().then((b) => download(f.name, new Uint8Array(b), f.type)); track('docstudio_output_downloaded', { module: 'images' }) }
  return (
    <div className="ds-card dr-result">
      <label className="ds-field">Title <input value={title} maxLength={150} placeholder="How to reset your password" onChange={(e) => { setTitle(e.target.value); onEdit() }} /></label>
      <label className="ds-field">Introduction (optional) <textarea rows={2} value={intro} onChange={(e) => { setIntro(e.target.value); onEdit() }} /></label>
      <p className="muted small">One step per picture, with the marks and crop you’ve added. The caption is also the picture’s description for people using a screen reader.</p>
      <p className="sr-only" role="status">{note}</p>
      <ol className="di-steps" ref={list}>
        {steps.map((s, i) => (
          <li key={s.id} data-step={s.id}>
            <Thumb file={s} />
            <div>
              <label className="ds-field"><span>Step {i + 1} <span className="muted small">{baseName(s.name)}{byFile[s.id]?.length ? `, ${count(byFile[s.id].length, 'mark')}` : ''}</span></span>
                <textarea rows={2} value={captions[s.id] ?? ''} placeholder="What to do in this step" onChange={(e) => { const v = e.target.value; setCaptions((c) => ({ ...c, [s.id]: v })); onEdit() }} /></label>
              <p className="dr-actions small">
                <button type="button" className="linkish" data-dir="-1" disabled={i === 0} aria-label={`Move step ${i + 1} up`} onClick={() => shift(i, -1)}>Up</button>
                <button type="button" className="linkish" data-dir="1" disabled={i === steps.length - 1} aria-label={`Move step ${i + 1} down`} onClick={() => shift(i, 1)}>Down</button>
                <button type="button" className="linkish" aria-label={`Leave out step ${i + 1}`} onClick={() => { setOut((o) => [...o, s.id]); setNote(`${s.name} left out.`) }}>Leave out</button>
              </p>
            </div>
          </li>
        ))}
      </ol>
      {left.length > 0 && <p className="dr-actions small">Not in the guide: {left.map((s) => <button key={s.id} type="button" className="btn ghost sm" onClick={() => { setOut((o) => o.filter((x) => x !== s.id)); setNote(`${s.name} added.`) }}>Add {s.name}</button>)}</p>}
      {odd.length > 0 && <p className="dr-warn small" role="note">In the PDF, these characters become “?”, because its standard font doesn’t have them: {odd.slice(0, 8).join(' ')}. Word keeps them.</p>}
      {error && <p className="dr-error" role="alert">{error}</p>}
      <div className="dr-done-actions">
        <button type="button" className="btn primary" disabled={!!busy || !steps.length} onClick={() => void make('docx', save)}>{busy ? `Working: ${busy}` : 'Download as Word'}</button>
        <button type="button" className="btn ghost" disabled={!!busy || !steps.length} onClick={() => void make('pdf', save)}>Download as PDF</button>
        <button type="button" className="btn ghost" disabled={!!busy || !steps.length} onClick={() => void make('pdf', (f) => { onOutput([f], ['Guide']); setNote('The PDF was added to your files.') })}>Add the PDF to your files</button>
      </div>
      <p className="muted small">Page size: {pageSize === 'A4' ? 'A4' : 'US Letter'} (change it in the studio’s settings).</p>
    </div>
  )
}
