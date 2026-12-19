'use client'
/**
 * PDF workbench (handoff §4): organise pages, merge, split, page numbers and headers, watermark, compress, convert
 * and properties. Every result is a new file: it can be downloaded or added to the tray for the next step, and the
 * original is never changed. Nothing is uploaded.
 */
import JSZip from 'jszip'
import { useEffect, useMemo, useRef, useState, type DragEvent } from 'react'
import { track } from '@/lib/track'
import { buildPdf, pageRuns } from '../apply'
import { outputName } from '../project'
import type { TrayFile } from '../types'
import {
  baseName, compressLossless, imagesToPdf, IMAGE_PAGE_DEFAULT, merge, organise, PAGE_SIZES, readOutline, readProperties,
  setProperties, split, stamp, STAMP_DEFAULT, watermark, WATERMARK_DEFAULT,
  type ImageInput, type ImagePageOptions, type MergeInput, type PageChoice, type PageOp, type Properties, type Rotation,
  type SplitMode, type SplitPart, type Spot, type StampLine,
} from '../workbench'
import { download } from './apply'
import { measureText, openPdf, pdfUnits } from './pdfjs'

type Tool = 'organise' | 'merge' | 'split' | 'numbers' | 'watermark' | 'compress' | 'convert' | 'properties'
const TOOLS: { id: Tool; name: string; pdf: boolean }[] = [
  { id: 'organise', name: 'Organise pages', pdf: true },
  { id: 'merge', name: 'Merge', pdf: false },
  { id: 'split', name: 'Split', pdf: true },
  { id: 'numbers', name: 'Page numbers', pdf: true },
  { id: 'watermark', name: 'Watermark', pdf: true },
  { id: 'compress', name: 'Compress', pdf: true },
  { id: 'convert', name: 'Convert', pdf: false },
  { id: 'properties', name: 'Properties', pdf: true },
]
const PDF = 'application/pdf'
const isImage = (f: TrayFile) => f.type === 'png' || f.type === 'jpeg' || f.type === 'webp'
const today = () => new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
const sizeOf = (n: number) => (n < 1048576 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1048576).toFixed(1)} MB`)

/** A picture as pdf-lib can embed it: WebP is redrawn as PNG first (pdf-lib reads PNG and JPEG only). */
async function asImage(f: TrayFile): Promise<ImageInput> {
  if (f.type === 'png' || f.type === 'jpeg') return { name: f.name, kind: f.type, bytes: f.bytes }
  const bmp = await createImageBitmap(new Blob([f.bytes.slice()], { type: `image/${f.type}` }))
  const c = document.createElement('canvas')
  c.width = bmp.width; c.height = bmp.height
  c.getContext('2d')!.drawImage(bmp, 0, 0)
  bmp.close()
  const blob = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/png'))
  if (!blob) throw new Error(`${f.name} couldn’t be converted.`)
  return { name: f.name, kind: 'png', bytes: new Uint8Array(await blob.arrayBuffer()) }
}

async function canvasBytes(c: HTMLCanvasElement, type: string, q?: number): Promise<Uint8Array> {
  const blob = await new Promise<Blob | null>((r) => c.toBlob(r, type, q))
  if (!blob) throw new Error('A page couldn’t be drawn.')
  return new Uint8Array(await blob.arrayBuffer())
}

/** Render each page of a PDF to a small picture for the organiser (data URLs, kept in this tab only). */
function useThumbs(bytes: Uint8Array | null, width = 120) {
  const [thumbs, setThumbs] = useState<string[]>([])
  useEffect(() => {
    if (!bytes) return
    let live = true
    void (async () => {
      const { doc, close } = await openPdf(bytes)
      try {
        const out: string[] = []
        for (let n = 1; n <= doc.numPages && live; n++) {
          const page = await doc.getPage(n)
          const vp0 = page.getViewport({ scale: 1 })
          const vp = page.getViewport({ scale: width / vp0.width })
          const c = document.createElement('canvas')
          c.width = Math.ceil(vp.width); c.height = Math.ceil(vp.height)
          await page.render({ canvas: c, viewport: vp, background: '#ffffff' }).promise
          out.push(c.toDataURL('image/jpeg', 0.7))
          page.cleanup()
          if (n % 8 === 0 || n === doc.numPages) setThumbs([...out])
        }
      } finally { await close() }
    })().catch(() => {})
    return () => { live = false }
  }, [bytes, width])
  return thumbs
}

/** A finished file: download it, or put it in the tray for the next step. */
function Output({ name, bytes, mime, steps, onOutput, note }: { name: string; bytes: Uint8Array; mime: string; steps: string[]; onOutput: (f: File, steps: string[]) => void; note?: string }) {
  const [sent, setSent] = useState(false)
  return (
    <div className="dr-done" role="status">
      <h3>Done: {name}</h3>
      <p className="muted small">{sizeOf(bytes.length)}.{note ? ` ${note}` : ''} Your original isn’t changed.</p>
      <div className="dr-done-actions">
        <button type="button" className="btn primary" onClick={() => { download(name, bytes, mime); track('docstudio_output_downloaded', { module: 'pdf' }) }}>Download {name}</button>
        {mime === PDF && <button type="button" className="btn ghost" disabled={sent} onClick={() => { onOutput(new File([bytes.slice()], name, { type: mime }), steps); setSent(true) }}>{sent ? 'Added to your files' : 'Add to your files for the next step'}</button>}
      </div>
    </div>
  )
}

type Props = { file: TrayFile; tray: TrayFile[]; pageSize: 'A4' | 'Letter'; onOutput: (f: File, steps: string[]) => void; onAdd: (files: File[]) => void; onClose: () => void; initialTool?: Tool }

export default function Workbench({ file, tray, pageSize, onOutput, onAdd, onClose, initialTool }: Props) {
  const pdf = file.type === 'pdf'
  const [tool, setTool] = useState<Tool>(initialTool ?? (pdf ? 'organise' : 'convert'))
  useEffect(() => { track('docstudio_file_loaded', { module: 'pdf', type: file.type }) }, [file.type])
  const tools = TOOLS.filter((t) => pdf || !t.pdf)
  return (
    <section className="dr dw" aria-labelledby="dw-h">
      <div className="dr-head">
        <h2 id="dw-h">PDF workbench: {file.name}</h2>
        <span className="sd-spacer" />
        <button type="button" className="btn ghost sm" onClick={onClose}>Back to the studio</button>
      </div>
      <div className="ds-card">
        <div className="dr-tabs dw-tabs" role="tablist" aria-label="Tools">
          {tools.map((t) => (
            <button key={t.id} type="button" role="tab" id={`dw-tab-${t.id}`} aria-controls="dw-panel" aria-selected={tool === t.id} className={tool === t.id ? 'on' : ''} onClick={() => setTool(t.id)}>{t.name}</button>
          ))}
        </div>
        <div id="dw-panel" role="tabpanel" aria-labelledby={`dw-tab-${tool}`} className="dw-panel">
          {tool === 'organise' && <Organise key={file.id} file={file} onOutput={onOutput} />}
          {tool === 'merge' && <Merge file={file} tray={tray} pageSize={pageSize} onOutput={onOutput} onAdd={onAdd} />}
          {tool === 'split' && <Split key={file.id} file={file} onOutput={onOutput} />}
          {tool === 'numbers' && <Numbers key={file.id} file={file} onOutput={onOutput} />}
          {tool === 'watermark' && <Watermark key={file.id} file={file} tray={tray} onOutput={onOutput} onAdd={onAdd} />}
          {tool === 'compress' && <Compress key={file.id} file={file} onOutput={onOutput} />}
          {tool === 'convert' && <Convert file={file} tray={tray} pageSize={pageSize} onOutput={onOutput} onAdd={onAdd} />}
          {tool === 'properties' && <PropertiesTool key={file.id} file={file} onOutput={onOutput} />}
        </div>
      </div>
    </section>
  )
}

/** Add more files to the tray without leaving the tool. */
function AddFiles({ onAdd, accept, label }: { onAdd: Props['onAdd']; accept: string; label: string }) {
  const input = useRef<HTMLInputElement>(null)
  return <>
    <button type="button" className="btn ghost sm" onClick={() => input.current?.click()}>{label}</button>
    <input ref={input} type="file" accept={accept} multiple hidden onChange={(e) => { const fs = [...(e.target.files ?? [])]; if (fs.length) onAdd(fs); e.target.value = '' }} />
  </>
}

/* ---------------------------------------------------------------- organise */

type Slot = { key: number; op: PageOp; selected: boolean }

function Organise({ file, onOutput }: { file: TrayFile; onOutput: Props['onOutput'] }) {
  const thumbs = useThumbs(file.bytes)
  const n = file.info.pages ?? 0
  const nextKey = useRef(n)
  const [slots, setSlots] = useState<Slot[]>(() => Array.from({ length: n }, (_, i) => ({ key: i, op: { src: 0, page: i, rotate: 0 }, selected: false })))
  const [drag, setDrag] = useState<number | null>(null)
  const [result, setResult] = useState<{ name: string; bytes: Uint8Array; steps: string[] } | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const sel = slots.filter((s) => s.selected)
  const blankSize = useMemo(() => [...PAGE_SIZES.A4] as [number, number], [])

  const change = (f: (s: Slot[]) => Slot[], say: string) => { setSlots(f); setResult(null); setMsg(say) }
  const rotate = (keys: Set<number>, by: number) => change((s) => s.map((x) => (keys.has(x.key) && !('blank' in x.op) ? { ...x, op: { ...x.op, rotate: (((x.op.rotate + by) % 360 + 360) % 360) as Rotation } } : x)), `Turned ${keys.size} page${keys.size === 1 ? '' : 's'}.`)
  const remove = (keys: Set<number>) => change((s) => s.filter((x) => !keys.has(x.key)), `Deleted ${keys.size} page${keys.size === 1 ? '' : 's'}.`)
  const move = (from: number, to: number) => change((s) => { const a = [...s]; const [x] = a.splice(from, 1); a.splice(Math.max(0, Math.min(a.length, to)), 0, x); return a }, `Moved to position ${to + 1}.`)
  const duplicate = (keys: Set<number>) => change((s) => s.flatMap((x) => (keys.has(x.key) ? [x, { ...x, key: nextKey.current++, selected: false }] : [x])), 'Duplicated.')
  const blankAfter = (i: number) => change((s) => { const a = [...s]; a.splice(i + 1, 0, { key: nextKey.current++, op: { blank: true, width: blankSize[0], height: blankSize[1] }, selected: false }); return a }, 'Blank page added.')
  const keysOf = (xs: Slot[]) => new Set(xs.map((x) => x.key))

  const build = async (which: Slot[], suffix: string, step: string) => {
    setBusy(true); setError('')
    try {
      const bytes = await organise([file.bytes], which.map((s) => s.op))
      setResult({ name: outputName(file.name, suffix), bytes, steps: [...file.steps, step] })
      track('docstudio_pdf_tool', { tool: suffix === 'extract' ? 'extract' : 'organise' })
    } catch (e) { setError(e instanceof Error ? e.message : 'The PDF couldn’t be made.') }
    setBusy(false)
  }

  const onDrop = (e: DragEvent, to: number) => { e.preventDefault(); if (drag !== null && drag !== to) move(drag, to); setDrag(null) }
  const label = (s: Slot) => ('blank' in s.op ? 'Blank page' : `Page ${s.op.page + 1}`)

  return <>
    <p className="muted small">Select pages to turn, delete, duplicate or extract them. Drag a page to move it, or use its arrows. Nothing changes until you save a new PDF.</p>
    <div className="dw-bar">
      <button type="button" className="btn ghost sm" onClick={() => change((s) => s.map((x) => ({ ...x, selected: !sel.length || sel.length < s.length })), '')}>{sel.length === slots.length && slots.length ? 'Select none' : 'Select all'}</button>
      <span className="muted small">{sel.length} selected</span>
      <button type="button" className="btn ghost sm" disabled={!sel.length} onClick={() => rotate(keysOf(sel), -90)}>Turn left</button>
      <button type="button" className="btn ghost sm" disabled={!sel.length} onClick={() => rotate(keysOf(sel), 90)}>Turn right</button>
      <button type="button" className="btn ghost sm" disabled={!sel.length} onClick={() => duplicate(keysOf(sel))}>Duplicate</button>
      <button type="button" className="btn ghost sm" disabled={!sel.length || sel.length === slots.length} onClick={() => remove(keysOf(sel))}>Delete</button>
      <button type="button" className="btn ghost sm" disabled={!sel.length || busy} onClick={() => void build(sel, 'extract', 'Pages extracted')}>Extract selected to a new PDF</button>
    </div>
    <p className="sr-only" role="status">{msg}</p>
    <ol className="dw-pages">
      {slots.map((s, i) => (
        <li key={s.key} className={s.selected ? 'on' : undefined} draggable onDragStart={() => setDrag(i)} onDragOver={(e) => e.preventDefault()} onDrop={(e) => onDrop(e, i)}>
          <label className="dw-thumb">
            <input type="checkbox" checked={s.selected} onChange={(e) => change((xs) => xs.map((x) => (x.key === s.key ? { ...x, selected: e.target.checked } : x)), '')} />
            <span className="dw-img" style={{ transform: 'blank' in s.op ? undefined : `rotate(${s.op.rotate}deg)` }}>
              {/* eslint-disable-next-line @next/next/no-img-element -- a page drawn in this tab, not a site image */}
              {'blank' in s.op ? <span className="dw-blank" /> : thumbs[s.op.page] ? <img src={thumbs[s.op.page]} alt="" /> : <span className="dw-blank loading" />}
            </span>
            <span className="small">{i + 1}. {label(s)}{!('blank' in s.op) && s.op.rotate ? ` (turned ${s.op.rotate}°)` : ''}</span>
          </label>
          <span className="dw-page-acts">
            <button type="button" className="linkish small" aria-label={`Move ${label(s)} earlier`} disabled={i === 0} onClick={() => move(i, i - 1)}>↑</button>
            <button type="button" className="linkish small" aria-label={`Move ${label(s)} later`} disabled={i === slots.length - 1} onClick={() => move(i, i + 1)}>↓</button>
            <button type="button" className="linkish small" aria-label={`Turn ${label(s)} right`} disabled={'blank' in s.op} onClick={() => rotate(new Set([s.key]), 90)}>⟳</button>
            <button type="button" className="linkish small" aria-label={`Add a blank page after ${label(s)}`} onClick={() => blankAfter(i)}>+ blank</button>
          </span>
        </li>
      ))}
    </ol>
    {error && <p className="dr-error" role="alert">{error}</p>}
    <div className="dr-done-actions">
      <button type="button" className="btn primary" disabled={busy || !slots.length} onClick={() => void build(slots, 'organised', 'Pages organised')}>{busy ? 'Making the PDF…' : 'Save as a new PDF'}</button>
    </div>
    {result && <Output name={result.name} bytes={result.bytes} mime={PDF} steps={result.steps} onOutput={onOutput} />}
  </>
}

/* ---------------------------------------------------------------- merge */

function ImageOptions({ value, onChange, legend = 'Pictures' }: { value: ImagePageOptions; onChange: (v: ImagePageOptions) => void; legend?: string }) {
  return (
    <fieldset className="dw-fields">
      <legend>{legend}</legend>
      <label className="ds-field">Page size
        <select value={value.pageSize} onChange={(e) => onChange({ ...value, pageSize: e.target.value as ImagePageOptions['pageSize'] })}>
          <option value="A4">A4</option><option value="Letter">US Letter</option><option value="image">The size of the picture</option>
        </select>
      </label>
      {value.pageSize !== 'image' && <>
        <label className="ds-field">Margin (mm)<input type="number" min={0} max={50} value={value.marginMm} onChange={(e) => onChange({ ...value, marginMm: Number(e.target.value) || 0 })} /></label>
        <label className="dc-item"><input type="checkbox" checked={value.autoOrient} onChange={(e) => onChange({ ...value, autoOrient: e.target.checked })} /> Landscape pages for wide pictures</label>
      </>}
    </fieldset>
  )
}

function Merge({ file, tray, pageSize, onOutput, onAdd }: { file: TrayFile; tray: TrayFile[]; pageSize: 'A4' | 'Letter'; onOutput: Props['onOutput']; onAdd: Props['onAdd'] }) {
  const usable = useMemo(() => tray.filter((f) => f.type === 'pdf' || isImage(f)), [tray])
  const [order, setOrder] = useState<string[]>(() => [file.id, ...usable.filter((f) => f.id !== file.id).map((f) => f.id)])
  const [chosen, setChosen] = useState<Set<string>>(() => new Set(usable.map((f) => f.id)))
  // Files added while this tool is open join the end of the list, ticked.
  const known = useRef(new Set(usable.map((f) => f.id)))
  useEffect(() => {
    const added = usable.filter((f) => !known.current.has(f.id))
    if (!added.length) return
    added.forEach((f) => known.current.add(f.id))
    setOrder((o) => [...o, ...added.map((f) => f.id)])
    setChosen((c) => new Set([...c, ...added.map((f) => f.id)]))
  }, [usable])
  const [bookmarks, setBookmarks] = useState(true)
  const [img, setImg] = useState<ImagePageOptions>({ ...IMAGE_PAGE_DEFAULT, pageSize })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<Uint8Array | null>(null)
  const files = order.map((id) => usable.find((f) => f.id === id)).filter(Boolean) as TrayFile[]
  const picked = files.filter((f) => chosen.has(f.id))
  const move = (i: number, by: number) => { setOrder((o) => { const a = [...o]; const [x] = a.splice(i, 1); a.splice(i + by, 0, x); return a }); setResult(null) }

  const run = async () => {
    setBusy(true); setError('')
    try {
      const items: MergeInput[] = []
      for (const f of picked) items.push(f.type === 'pdf' ? { name: f.name, kind: 'pdf', bytes: f.bytes } : await asImage(f))
      setResult(await merge(items, { bookmarks, images: img }))
      track('docstudio_pdf_tool', { tool: 'merge', files: picked.length })
    } catch (e) { setError(e instanceof Error ? e.message : 'The files couldn’t be merged.') }
    setBusy(false)
  }

  return <>
    <p className="muted small">Merges the ticked files, top to bottom: PDFs and pictures (each picture becomes a page).</p>
    {usable.length < 2 && <p className="dr-warn" role="note">Add at least one more PDF or picture to merge.</p>}
    <p><AddFiles onAdd={onAdd} accept=".pdf,.png,.jpg,.jpeg,.webp" label="Add PDFs or pictures" /></p>
    <ol className="dw-files">
      {files.map((f, i) => (
        <li key={f.id}>
          <label className="dc-item"><input type="checkbox" checked={chosen.has(f.id)} onChange={(e) => { setChosen((s) => { const n = new Set(s); if (e.target.checked) n.add(f.id); else n.delete(f.id); return n }); setResult(null) }} /> {f.name} <span className="muted small">{f.info.pages ? `${f.info.pages} page${f.info.pages === 1 ? '' : 's'}` : 'picture'}</span></label>
          <span className="dw-page-acts">
            <button type="button" className="linkish small" aria-label={`Move ${f.name} up`} disabled={i === 0} onClick={() => move(i, -1)}>↑</button>
            <button type="button" className="linkish small" aria-label={`Move ${f.name} down`} disabled={i === files.length - 1} onClick={() => move(i, 1)}>↓</button>
          </span>
        </li>
      ))}
    </ol>
    <label className="dc-item"><input type="checkbox" checked={bookmarks} onChange={(e) => setBookmarks(e.target.checked)} /> Add a bookmark for each file (named after the file)</label>
    {picked.some(isImage) && <ImageOptions value={img} onChange={setImg} />}
    {error && <p className="dr-error" role="alert">{error}</p>}
    <div className="dr-done-actions"><button type="button" className="btn primary" disabled={busy || picked.length < 2} onClick={() => void run()}>{busy ? 'Merging…' : `Merge ${picked.length} files`}</button></div>
    <p className="muted small">Bookmarks, links and form fields inside each PDF are kept where pdf-lib can carry them; the merged file’s own bookmarks are the ones above.</p>
    {result && <Output name={outputName(file.name, 'merged', '.pdf')} bytes={result} mime={PDF} steps={['Merged']} onOutput={onOutput} />}
  </>
}

/* ---------------------------------------------------------------- split */

function Split({ file, onOutput }: { file: TrayFile; onOutput: Props['onOutput'] }) {
  const [kind, setKind] = useState<SplitMode['kind']>('ranges')
  const [spec, setSpec] = useState('1-2, 3-')
  const [n, setN] = useState(1)
  const [mb, setMb] = useState(5)
  const [marks, setMarks] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [parts, setParts] = useState<SplitPart[] | null>(null)
  const [sent, setSent] = useState(false)
  useEffect(() => { void readOutline(file.bytes).then((o) => setMarks(o.length)).catch(() => setMarks(0)) }, [file.bytes])

  const mode = (): SplitMode => (kind === 'ranges' ? { kind, spec } : kind === 'every' ? { kind, n } : kind === 'size' ? { kind, mb } : { kind })
  const name = (p: SplitPart, i: number) => outputName(file.name, kind === 'bookmarks' ? `${String(i + 1).padStart(2, '0')}-${p.label.replace(/[^\p{L}\p{N} _-]+/gu, '').trim().slice(0, 40) || 'part'}` : p.label.replace(/\s+/g, '-'))
  const run = async () => {
    setBusy(true); setError(''); setSent(false)
    try { setParts(await split(file.bytes, mode())); track('docstudio_pdf_tool', { tool: 'split', mode: kind }) } catch (e) { setError(e instanceof Error ? e.message : 'The PDF couldn’t be split.'); setParts(null) }
    setBusy(false)
  }
  const zipAll = async () => {
    const zip = new JSZip()
    parts!.forEach((p, i) => zip.file(name(p, i), p.bytes))
    download(outputName(file.name, 'split', '.zip'), await zip.generateAsync({ type: 'uint8array' }), 'application/zip')
  }

  return <>
    <fieldset className="dw-fields">
      <legend>Split {file.info.pages} pages</legend>
      <label className="dc-item"><input type="radio" name="dw-split" checked={kind === 'ranges'} onChange={() => setKind('ranges')} /> By page ranges, one file per range</label>
      {kind === 'ranges' && <label className="ds-field">Ranges<input value={spec} onChange={(e) => setSpec(e.target.value)} aria-describedby="dw-ranges-help" /><span id="dw-ranges-help" className="muted small">For example 1-3, 5, 8- (8- means 8 to the end).</span></label>}
      <label className="dc-item"><input type="radio" name="dw-split" checked={kind === 'every'} onChange={() => setKind('every')} /> Every N pages</label>
      {kind === 'every' && <label className="ds-field">Pages per file<input type="number" min={1} value={n} onChange={(e) => setN(Number(e.target.value))} /></label>}
      <label className="dc-item"><input type="radio" name="dw-split" checked={kind === 'bookmarks'} disabled={!marks} onChange={() => setKind('bookmarks')} /> At each top-level bookmark {marks === 0 && <span className="muted small">(this PDF has none)</span>}{!!marks && <span className="muted small">({marks})</span>}</label>
      <label className="dc-item"><input type="radio" name="dw-split" checked={kind === 'size'} onChange={() => setKind('size')} /> Into files of about N MB</label>
      {kind === 'size' && <label className="ds-field">Largest file (MB)<input type="number" min={0.1} step={0.5} value={mb} onChange={(e) => setMb(Number(e.target.value))} /><span className="muted small">A single page bigger than this gets a file of its own.</span></label>}
    </fieldset>
    {error && <p className="dr-error" role="alert">{error}</p>}
    <div className="dr-done-actions"><button type="button" className="btn primary" disabled={busy} onClick={() => void run()}>{busy ? 'Splitting…' : 'Split'}</button></div>
    {parts && (
      <div className="dr-done" role="status">
        <h3>{parts.length} file{parts.length === 1 ? '' : 's'}</h3>
        <ul className="dw-files">{parts.map((p, i) => (
          <li key={i}><span>{name(p, i)} <span className="muted small">{p.pages.length} page{p.pages.length === 1 ? '' : 's'}, {sizeOf(p.bytes.length)}</span></span>
            <button type="button" className="linkish small" onClick={() => download(name(p, i), p.bytes, PDF)}>Download</button></li>
        ))}</ul>
        <div className="dr-done-actions">
          <button type="button" className="btn primary" onClick={() => { void zipAll(); track('docstudio_output_downloaded', { module: 'pdf' }) }}>Download all as a zip</button>
          <button type="button" className="btn ghost" disabled={sent} onClick={() => { parts.forEach((p, i) => onOutput(new File([p.bytes.slice()], name(p, i), { type: PDF }), [...file.steps, 'Split'])); setSent(true) }}>{sent ? 'Added to your files' : 'Add them to your files'}</button>
        </div>
      </div>
    )}
  </>
}

/* ---------------------------------------------------------------- page numbers, headers and footers */

const SPOTS: { id: Spot; name: string }[] = [
  { id: 'top-left', name: 'Top left' }, { id: 'top-center', name: 'Top centre' }, { id: 'top-right', name: 'Top right' },
  { id: 'bottom-left', name: 'Bottom left' }, { id: 'bottom-center', name: 'Bottom centre' }, { id: 'bottom-right', name: 'Bottom right' },
]

function Numbers({ file, onOutput }: { file: TrayFile; onOutput: Props['onOutput'] }) {
  const [lines, setLines] = useState<StampLine[]>(STAMP_DEFAULT.lines)
  const [size, setSize] = useState(STAMP_DEFAULT.size)
  const [start, setStart] = useState(1)
  const [skipFirst, setSkipFirst] = useState(false)
  const [margin, setMargin] = useState(STAMP_DEFAULT.marginMm)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<Uint8Array | null>(null)
  const set = (i: number, l: Partial<StampLine>) => { setLines((ls) => ls.map((x, j) => (j === i ? { ...x, ...l } : x))); setResult(null) }
  const run = async () => {
    setBusy(true); setError('')
    try { setResult(await stamp(file.bytes, { lines, size, start, skipFirst, marginMm: margin, file: file.name, date: today() })); track('docstudio_pdf_tool', { tool: 'numbers' }) } catch (e) { setError(e instanceof Error ? e.message : 'The PDF couldn’t be stamped.') }
    setBusy(false)
  }
  return <>
    <p className="muted small">Up to three lines of text, each in its own place. Use <code>{'{page}'}</code>, <code>{'{pages}'}</code>, <code>{'{file}'}</code> and <code>{'{date}'}</code>. Text is drawn in Helvetica; characters it can’t draw show as “?”.</p>
    {lines.map((l, i) => (
      <div key={i} className="dw-line">
        <label className="ds-field">Where<select value={l.spot} onChange={(e) => set(i, { spot: e.target.value as Spot })}>{SPOTS.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
        <label className="ds-field dw-grow">Text<input value={l.text} onChange={(e) => set(i, { text: e.target.value })} /></label>
        {lines.length > 1 && <button type="button" className="linkish small" onClick={() => setLines((ls) => ls.filter((_, j) => j !== i))}>Remove</button>}
      </div>
    ))}
    {lines.length < 3 && <p><button type="button" className="btn ghost sm" onClick={() => setLines((ls) => [...ls, { spot: ls.some((x) => x.spot === 'top-right') ? 'top-left' : 'top-right', text: '{file}' }])}>Add a line</button></p>}
    <div className="dw-row">
      <label className="ds-field">Text size (pt)<input type="number" min={6} max={36} value={size} onChange={(e) => setSize(Number(e.target.value) || 10)} /></label>
      <label className="ds-field">First number<input type="number" min={0} value={start} onChange={(e) => setStart(Number(e.target.value) || 0)} /></label>
      <label className="ds-field">Margin (mm)<input type="number" min={0} max={50} value={margin} onChange={(e) => setMargin(Number(e.target.value) || 0)} /></label>
    </div>
    <label className="dc-item"><input type="checkbox" checked={skipFirst} onChange={(e) => setSkipFirst(e.target.checked)} /> Leave the first page (a cover) blank and out of the count</label>
    {error && <p className="dr-error" role="alert">{error}</p>}
    <div className="dr-done-actions"><button type="button" className="btn primary" disabled={busy} onClick={() => void run()}>{busy ? 'Adding…' : 'Add to every page'}</button></div>
    {result && <Output name={outputName(file.name, 'numbered')} bytes={result} mime={PDF} steps={[...file.steps, 'Page numbers']} onOutput={onOutput} />}
  </>
}

/* ---------------------------------------------------------------- watermark */

function PagesChoice({ value, onChange, name }: { value: PageChoice; onChange: (c: PageChoice) => void; name: string }) {
  return (
    <div className="dw-row">
      <label className="ds-field">Pages
        <select value={value.kind} onChange={(e) => onChange(e.target.value === 'ranges' ? { kind: 'ranges', spec: '1' } : { kind: e.target.value as 'all' })} aria-label={`${name}: pages`}>
          <option value="all">Every page</option><option value="first">First page only</option><option value="odd">Odd pages</option><option value="even">Even pages</option><option value="ranges">Pages I choose</option>
        </select>
      </label>
      {value.kind === 'ranges' && <label className="ds-field">Which<input value={value.spec} onChange={(e) => onChange({ kind: 'ranges', spec: e.target.value })} placeholder="1-3, 5" /></label>}
    </div>
  )
}

function Watermark({ file, tray, onOutput, onAdd }: { file: TrayFile; tray: TrayFile[]; onOutput: Props['onOutput']; onAdd: Props['onAdd'] }) {
  const images = useMemo(() => tray.filter(isImage), [tray])
  const [useImage, setUseImage] = useState(false)
  const [picked, setImageId] = useState('')
  const imageId = picked || images[0]?.id || ''
  const [o, setO] = useState({ ...WATERMARK_DEFAULT })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<Uint8Array | null>(null)
  const up = (p: Partial<typeof o>) => { setO((x) => ({ ...x, ...p })); setResult(null) }
  const run = async () => {
    setBusy(true); setError('')
    try {
      const img = useImage ? images.find((f) => f.id === imageId) : undefined
      if (useImage && !img) throw new Error('Add a picture to your files first.')
      setResult(await watermark(file.bytes, { ...o, text: useImage ? undefined : o.text, image: img ? await asImage(img) : undefined }))
      track('docstudio_pdf_tool', { tool: 'watermark', image: useImage })
    } catch (e) { setError(e instanceof Error ? e.message : 'The watermark couldn’t be added.') }
    setBusy(false)
  }
  return <>
    <fieldset className="dw-fields">
      <legend>Watermark</legend>
      <label className="dc-item"><input type="radio" name="dw-wm" checked={!useImage} onChange={() => setUseImage(false)} /> Text</label>
      {!useImage && <div className="dw-row">
        <label className="ds-field dw-grow">Text<input value={o.text ?? ''} onChange={(e) => up({ text: e.target.value })} /></label>
        <label className="ds-field">Colour<select value={o.color} onChange={(e) => up({ color: e.target.value as 'grey' })}><option value="grey">Grey</option><option value="red">Red</option></select></label>
        <label className="ds-field">Size (pt, 0 = fit)<input type="number" min={0} max={200} value={o.size} onChange={(e) => up({ size: Number(e.target.value) || 0 })} /></label>
      </div>}
      <label className="dc-item"><input type="radio" name="dw-wm" checked={useImage} disabled={!images.length} onChange={() => setUseImage(true)} /> A picture from your files</label>
      {!images.length && <p><AddFiles onAdd={onAdd} accept=".png,.jpg,.jpeg,.webp" label="Add a picture (PNG, JPEG or WebP)" /></p>}
      {useImage && <label className="ds-field">Picture<select value={imageId} onChange={(e) => setImageId(e.target.value)}>{images.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</select></label>}
      <div className="dw-row">
        <label className="ds-field">Opacity ({Math.round(o.opacity * 100)}%)<input type="range" min={5} max={100} value={Math.round(o.opacity * 100)} onChange={(e) => up({ opacity: Number(e.target.value) / 100 })} /></label>
        <label className="ds-field">Angle (°)<input type="number" min={-90} max={90} value={o.angle} onChange={(e) => up({ angle: Number(e.target.value) || 0 })} /></label>
      </div>
      <PagesChoice value={o.pages} onChange={(pages) => up({ pages })} name="Watermark" />
    </fieldset>
    {error && <p className="dr-error" role="alert">{error}</p>}
    <div className="dr-done-actions"><button type="button" className="btn primary" disabled={busy} onClick={() => void run()}>{busy ? 'Adding…' : 'Add the watermark'}</button></div>
    <p className="muted small">A watermark is drawn on top of the page. Anyone with a PDF editor can remove it: it labels a document, it doesn’t protect it.</p>
    {result && <Output name={outputName(file.name, 'watermarked')} bytes={result} mime={PDF} steps={[...file.steps, 'Watermark']} onOutput={onOutput} />}
  </>
}

/* ---------------------------------------------------------------- compress */

function Compress({ file, onOutput }: { file: TrayFile; onOutput: Props['onOutput'] }) {
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [result, setResult] = useState<{ bytes: Uint8Array; lossy: boolean; smaller: boolean } | null>(null)
  const [dpi, setDpi] = useState(120)
  const [quality, setQuality] = useState(0.7)
  const lossless = async () => {
    setBusy('lossless'); setError('')
    try { const r = await compressLossless(file.bytes); setResult({ ...r, lossy: false }); track('docstudio_pdf_tool', { tool: 'compress', mode: 'lossless' }) } catch { setError('The PDF couldn’t be read.') }
    setBusy('')
  }
  const lossy = async () => {
    setBusy('lossy'); setError('')
    try {
      const { doc, close } = await openPdf(file.bytes)
      try {
        const { units, pages } = await pdfUnits(doc)
        const rebuilt = []
        for (let n = 1; n <= doc.numPages; n++) {
          const page = await doc.getPage(n)
          const vp = page.getViewport({ scale: dpi / 72 })
          const c = document.createElement('canvas')
          c.width = Math.ceil(vp.width); c.height = Math.ceil(vp.height)
          await page.render({ canvas: c, viewport: vp, background: '#ffffff' }).promise
          const jpeg = await canvasBytes(c, 'image/jpeg', quality)
          c.width = 0; c.height = 0
          const g = pages[n - 1]
          const unit = units.find((u) => u.id === `p${n}`)
          rebuilt.push({ jpeg, width: g.width, height: g.height, runs: unit ? pageRuns(unit, g.toView, g.width, g.height, [], [], measureText) : [] })
          page.cleanup()
          setBusy(`lossy:${n}/${doc.numPages}`)
        }
        const bytes = await buildPdf(rebuilt)
        setResult({ bytes, lossy: true, smaller: bytes.length < file.bytes.length })
        track('docstudio_pdf_tool', { tool: 'compress', mode: 'lossy', dpi })
      } finally { await close() }
    } catch { setError('The pages couldn’t be redrawn. Try a lower quality, or a computer with more memory.') }
    setBusy('')
  }
  const pct = result ? Math.round((1 - result.bytes.length / file.bytes.length) * 100) : 0
  return <>
    <p>Now {sizeOf(file.bytes.length)}. Two honest options:</p>
    <div className="dw-choices">
      <div className="ds-card">
        <h3>Lossless</h3>
        <p className="small">Removes unused objects and packs the rest more tightly. Nothing on the page changes, and text, links, bookmarks and forms stay. Often a small saving; sometimes none.</p>
        <button type="button" className="btn primary sm" disabled={!!busy} onClick={() => void lossless()}>{busy === 'lossless' ? 'Compressing…' : 'Compress losslessly'}</button>
      </div>
      <div className="ds-card">
        <h3>Re-render pages (lossy)</h3>
        <p className="small">Redraws every page as a picture at the quality you choose, with the text kept searchable. Big savings on scans and photos; lines and small text get softer. Links, bookmarks, form fields and comments are dropped.</p>
        <div className="dw-row">
          <label className="ds-field">Resolution<select value={dpi} onChange={(e) => setDpi(Number(e.target.value))}><option value={96}>96 dpi (screen)</option><option value={120}>120 dpi</option><option value={150}>150 dpi (print)</option></select></label>
          <label className="ds-field">Picture quality<select value={quality} onChange={(e) => setQuality(Number(e.target.value))}><option value={0.5}>Low</option><option value={0.7}>Medium</option><option value={0.85}>High</option></select></label>
        </div>
        <button type="button" className="btn ghost sm" disabled={!!busy} onClick={() => void lossy()}>{busy.startsWith('lossy') ? `Redrawing ${busy.slice(6) || ''}…` : 'Re-render and compress'}</button>
      </div>
    </div>
    {error && <p className="dr-error" role="alert">{error}</p>}
    {result && !result.smaller && <p className="dr-warn" role="status">{result.lossy ? `Re-rendering made it bigger (${sizeOf(result.bytes.length)}), so there’s nothing to gain at these settings. Try a lower resolution or quality.` : 'It’s already as small as lossless compression can make it.'}</p>}
    {result && result.smaller && <>
      {result.lossy && <ComparePreview before={file.bytes} after={result.bytes} />}
      <Output name={outputName(file.name, 'compressed')} bytes={result.bytes} mime={PDF} steps={[...file.steps, result.lossy ? 'Compressed (re-rendered)' : 'Compressed']} onOutput={onOutput} note={`${pct}% smaller than ${sizeOf(file.bytes.length)}, ${result.lossy ? 'lossy' : 'lossless'}.`} />
    </>}
  </>
}

/** Page 1 before and after, side by side, so the reader can judge the loss before downloading. */
function ComparePreview({ before, after }: { before: Uint8Array; after: Uint8Array }) {
  const a = useThumbs(before, 360), b = useThumbs(after, 360)
  return (
    <div className="dw-compare">
      {/* eslint-disable-next-line @next/next/no-img-element -- a page drawn in this tab, not a site image */}
      <figure>{a[0] ? <img src={a[0]} alt="Page 1 before compressing" /> : <span className="dw-blank loading" />}<figcaption className="small">Before</figcaption></figure>
      {/* eslint-disable-next-line @next/next/no-img-element -- a page drawn in this tab, not a site image */}
      <figure>{b[0] ? <img src={b[0]} alt="Page 1 after compressing" /> : <span className="dw-blank loading" />}<figcaption className="small">After</figcaption></figure>
    </div>
  )
}

/* ---------------------------------------------------------------- convert */

function Convert({ file, tray, pageSize, onOutput, onAdd }: { file: TrayFile; tray: TrayFile[]; pageSize: 'A4' | 'Letter'; onOutput: Props['onOutput']; onAdd: Props['onAdd'] }) {
  const images = useMemo(() => tray.filter(isImage), [tray])
  const [mode, setMode] = useState<'toImages' | 'toPdf'>(file.type === 'pdf' ? 'toImages' : 'toPdf')
  const [format, setFormat] = useState<'png' | 'jpeg'>('png')
  const [dpi, setDpi] = useState(150)
  const [chosen, setChosen] = useState<Set<string>>(() => new Set(images.map((f) => f.id)))
  const known = useRef(new Set(images.map((f) => f.id)))
  useEffect(() => {
    const added = images.filter((f) => !known.current.has(f.id))
    if (!added.length) return
    added.forEach((f) => known.current.add(f.id))
    setChosen((c) => new Set([...c, ...added.map((f) => f.id)]))
  }, [images])
  const [img, setImg] = useState<ImagePageOptions>({ ...IMAGE_PAGE_DEFAULT, pageSize })
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [pdf, setPdf] = useState<Uint8Array | null>(null)

  const toImages = async () => {
    setBusy('0'); setError('')
    try {
      const { doc, close } = await openPdf(file.bytes)
      const zip = new JSZip()
      try {
        for (let n = 1; n <= doc.numPages; n++) {
          const page = await doc.getPage(n)
          const vp = page.getViewport({ scale: dpi / 72 })
          const c = document.createElement('canvas')
          c.width = Math.ceil(vp.width); c.height = Math.ceil(vp.height)
          await page.render({ canvas: c, viewport: vp, background: '#ffffff' }).promise
          zip.file(`${baseName(file.name)}-page-${String(n).padStart(3, '0')}.${format === 'png' ? 'png' : 'jpg'}`, await canvasBytes(c, `image/${format}`, 0.9))
          c.width = 0; c.height = 0
          page.cleanup()
          setBusy(`${n}/${doc.numPages}`)
        }
      } finally { await close() }
      download(outputName(file.name, 'pages', '.zip'), await zip.generateAsync({ type: 'uint8array' }), 'application/zip')
      track('docstudio_pdf_tool', { tool: 'convert', mode: 'to-images', format })
    } catch { setError('The pages couldn’t be drawn. Try a lower resolution.') }
    setBusy('')
  }
  const toPdf = async () => {
    setBusy('pdf'); setError('')
    try {
      const list = images.filter((f) => chosen.has(f.id))
      const inputs: ImageInput[] = []
      for (const f of list) inputs.push(await asImage(f))
      setPdf(await imagesToPdf(inputs, img))
      track('docstudio_pdf_tool', { tool: 'convert', mode: 'to-pdf', images: list.length })
    } catch (e) { setError(e instanceof Error ? e.message : 'The pictures couldn’t be converted.') }
    setBusy('')
  }

  return <>
    <fieldset className="dw-fields">
      <legend>Convert</legend>
      <label className="dc-item"><input type="radio" name="dw-conv" checked={mode === 'toImages'} disabled={file.type !== 'pdf'} onChange={() => setMode('toImages')} /> This PDF’s pages to pictures (one per page, in a zip)</label>
      <label className="dc-item"><input type="radio" name="dw-conv" checked={mode === 'toPdf'} onChange={() => setMode('toPdf')} /> Pictures to a PDF (one page each)</label>
    </fieldset>
    {mode === 'toImages' && <>
      <div className="dw-row">
        <label className="ds-field">Format<select value={format} onChange={(e) => setFormat(e.target.value as 'png')}><option value="png">PNG (sharp, larger)</option><option value="jpeg">JPEG (smaller)</option></select></label>
        <label className="ds-field">Resolution<select value={dpi} onChange={(e) => setDpi(Number(e.target.value))}><option value={96}>96 dpi</option><option value={150}>150 dpi</option><option value={300}>300 dpi</option></select></label>
      </div>
      <div className="dr-done-actions"><button type="button" className="btn primary" disabled={!!busy} onClick={() => void toImages()}>{busy ? `Drawing page ${busy}…` : `Download ${file.info.pages} picture${file.info.pages === 1 ? '' : 's'} as a zip`}</button></div>
    </>}
    {mode === 'toPdf' && <>
      <p><AddFiles onAdd={onAdd} accept=".png,.jpg,.jpeg,.webp" label="Add pictures" /></p>
      <ul className="dw-files">{images.map((f) => <li key={f.id}><label className="dc-item"><input type="checkbox" checked={chosen.has(f.id)} onChange={(e) => setChosen((s) => { const n = new Set(s); if (e.target.checked) n.add(f.id); else n.delete(f.id); return n })} /> {f.name}</label></li>)}</ul>
      <ImageOptions value={img} onChange={setImg} legend="Pages" />
      <div className="dr-done-actions"><button type="button" className="btn primary" disabled={!!busy || !chosen.size} onClick={() => void toPdf()}>{busy ? 'Converting…' : `Make a PDF from ${chosen.size} picture${chosen.size === 1 ? '' : 's'}`}</button></div>
      {pdf && <Output name={outputName(images.find((f) => chosen.has(f.id))?.name ?? 'pictures', 'pages', '.pdf')} bytes={pdf} mime={PDF} steps={['Pictures to PDF']} onOutput={onOutput} />}
    </>}
    {error && <p className="dr-error" role="alert">{error}</p>}
  </>
}

/* ---------------------------------------------------------------- properties */

function PropertiesTool({ file, onOutput }: { file: TrayFile; onOutput: Props['onOutput'] }) {
  const [p, setP] = useState<Properties | null>(null)
  const [error, setError] = useState('')
  const [result, setResult] = useState<Uint8Array | null>(null)
  useEffect(() => { void readProperties(file.bytes).then(setP).catch(() => setError('This PDF’s properties couldn’t be read.')) }, [file.bytes])
  if (!p) return <p role="status">{error || 'Reading…'}</p>
  const up = (k: keyof Properties, v: string) => { setP({ ...p, [k]: v }); setResult(null) }
  const run = async () => { try { setResult(await setProperties(file.bytes, p)); track('docstudio_pdf_tool', { tool: 'properties' }) } catch { setError('The properties couldn’t be saved.') } }
  return <>
    <p className="muted small">What a PDF reader shows under Document properties. Leave a box empty to remove it. To remove everything hidden (including the creating app, dates and XMP metadata), use <b>Clean before sharing</b>.</p>
    {(['title', 'author', 'subject', 'keywords'] as const).map((k) => (
      <label key={k} className="ds-field">{k[0].toUpperCase() + k.slice(1)}<input value={p[k]} onChange={(e) => up(k, e.target.value)} /></label>
    ))}
    {error && <p className="dr-error" role="alert">{error}</p>}
    <div className="dr-done-actions">
      <button type="button" className="btn primary" onClick={() => void run()}>Save as a new PDF</button>
      <button type="button" className="btn ghost" onClick={() => { setP({ title: '', author: '', subject: '', keywords: '' }); setResult(null) }}>Clear all four</button>
    </div>
    {result && <Output name={outputName(file.name, 'properties')} bytes={result} mime={PDF} steps={[...file.steps, 'Properties']} onOutput={onOutput} />}
  </>
}
