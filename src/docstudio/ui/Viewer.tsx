'use client'
/**
 * The document viewer (handoff §1, §2.3): PDF pages rendered by PDF.js as they scroll into view, images, and
 * readable previews of Word, Excel, CSV, email and text. Everything is read from the bytes already in this tab.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { decodeText, VIEW_KIND } from '../intake'
import { csvRows, docxParagraphs, emlPreview, xlsxSheets, type DocxParagraph, type SheetPreview } from '../preview'
import type { TrayFile } from '../types'
import { openPdf, scannedPages, type PdfDoc } from './pdfjs'

const MAX_TEXT = 200_000
const MAX_ROWS = 200

export default function Viewer({ file, onScanned }: { file: TrayFile; onScanned?: (pages: number[]) => void }) {
  const kind = VIEW_KIND[file.type]
  return (
    <section className="dv-viewer" aria-label={`Preview of ${file.name}`}>
      {kind === 'pdf' && <PdfView file={file} onScanned={onScanned} />}
      {kind === 'image' && <ImageView file={file} />}
      {kind === 'document' && (file.type === 'docx' ? <DocxView file={file} /> : <p className="dv-note">PowerPoint files are inspected and cleaned in <b>Clean before sharing</b>. This one has {file.info.slides ?? 0} slides.</p>)}
      {kind === 'table' && (file.type === 'xlsx' ? <XlsxView file={file} /> : <CsvView file={file} />)}
      {kind === 'text' && (file.type === 'eml' ? <EmlView file={file} /> : <TextView file={file} />)}
    </section>
  )
}

/* ---------- PDF ---------- */

function PdfView({ file, onScanned }: { file: TrayFile; onScanned?: (pages: number[]) => void }) {
  const [doc, setDoc] = useState<PdfDoc | null>(null)
  const [error, setError] = useState('')
  const [sizes, setSizes] = useState<{ w: number; h: number }[]>([])
  useEffect(() => {
    let cancelled = false
    let close: (() => Promise<void>) | null = null
    openPdf(file.bytes).then(async ({ doc: d, close: c }) => {
      close = c
      if (cancelled) { void c(); return }
      const s: { w: number; h: number }[] = []
      for (let i = 1; i <= d.numPages; i++) { const p = await d.getPage(i); const v = p.getViewport({ scale: 1 }); s.push({ w: v.width, h: v.height }) }
      if (cancelled) return
      setSizes(s); setDoc(d)
      if (onScanned) onScanned(await scannedPages(d))
    }).catch(() => { if (!cancelled) setError('This PDF couldn’t be displayed. It may be damaged.') })
    return () => { cancelled = true; void close?.() }
    // onScanned is a callback from the parent; re-running on its identity would reload the PDF.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file.id, file.bytes])

  if (error) return <p className="dv-note" role="alert">{error}</p>
  if (!doc) return <p className="dv-note" role="status">Opening the PDF…</p>
  return (
    <ol className="dv-pages" aria-label={`${doc.numPages} pages`}>
      {sizes.map((s, i) => <PdfPage key={i} doc={doc} n={i + 1} ratio={s.h / s.w} />)}
    </ol>
  )
}

/** One PDF page, rendered when it scrolls near view. `children` are drawn over it (highlights, boxes). */
export function PdfPage({ doc, n, ratio, children, className, id }: { doc: PdfDoc; n: number; ratio: number; children?: React.ReactNode; className?: string; id?: string }) {
  const box = useRef<HTMLLIElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [visible, setVisible] = useState(() => typeof IntersectionObserver === 'undefined')
  useEffect(() => {
    const el = box.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { setVisible(true); io.disconnect() } }, { rootMargin: '600px 0px' })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  useEffect(() => {
    if (!visible || !canvas.current || !box.current) return
    let task: { cancel: () => void; promise: Promise<void> } | null = null
    let stop = false
    void doc.getPage(n).then((page) => {
      if (stop || !canvas.current || !box.current) return
      const width = box.current.clientWidth || 800
      const scale = (width / page.getViewport({ scale: 1 }).width) * Math.min(window.devicePixelRatio || 1, 2)
      const vp = page.getViewport({ scale })
      const c = canvas.current
      c.width = Math.floor(vp.width); c.height = Math.floor(vp.height)
      task = page.render({ canvas: c, viewport: vp })
      task.promise.catch(() => {})
    })
    return () => { stop = true; task?.cancel() }
  }, [visible, doc, n])
  return (
    <li ref={box} id={id} className={`dv-page${className ? ` ${className}` : ''}`} style={{ aspectRatio: `1 / ${ratio}` }}>
      <canvas ref={canvas} role="img" aria-label={`Page ${n}`} />
      <span className="dv-page-no" aria-hidden="true">{n}</span>
      {children}
    </li>
  )
}

/* ---------- Images ---------- */

export function useImageUrl(file: TrayFile) {
  const url = useMemo(() => URL.createObjectURL(new Blob([file.bytes.slice()], { type: `image/${file.type}` })), [file.bytes, file.type])
  useEffect(() => () => URL.revokeObjectURL(url), [url])
  return url
}

function ImageView({ file }: { file: TrayFile }) {
  const url = useImageUrl(file)
  // eslint-disable-next-line @next/next/no-img-element
  return <img className="dv-image" src={url} alt={`Preview of ${file.name}`} />
}

/* ---------- Word ---------- */

const PART_LABEL: Record<DocxParagraph['part'], string> = { body: 'Body', header: 'Headers', footer: 'Footers', footnote: 'Footnotes', endnote: 'Endnotes', comment: 'Comments' }

function DocxView({ file }: { file: TrayFile }) {
  const [paras, setParas] = useState<DocxParagraph[] | null>(null)
  useEffect(() => { let on = true; void docxParagraphs(file.bytes).then((p) => { if (on) setParas(p) }).catch(() => { if (on) setParas([]) }); return () => { on = false } }, [file.bytes])
  if (!paras) return <p className="dv-note" role="status">Reading the document…</p>
  const parts = [...new Set(paras.map((p) => p.part))]
  return (
    <div className="dv-doc">
      {parts.map((part) => (
        <div key={part} className="dv-doc-part">
          {part !== 'body' && <p className="dv-doc-part-label">{PART_LABEL[part]}</p>}
          {paras.filter((p) => p.part === part && p.text.trim()).map((p, i) => (
            <p key={i} className={p.style && /^Heading\d|^Title$/i.test(p.style) ? 'dv-doc-heading' : undefined}>{p.text}</p>
          ))}
        </div>
      ))}
      <p className="dv-note small">A readable preview of the text, not the page layout. Deleted text in tracked changes isn’t shown here but is still in the file.</p>
    </div>
  )
}

/* ---------- Tables ---------- */

const colName = (i: number): string => (i < 26 ? String.fromCharCode(65 + i) : colName(Math.floor(i / 26) - 1) + String.fromCharCode(65 + (i % 26)))

function Table({ rows, caption }: { rows: string[][]; caption: string }) {
  const cols = Math.max(0, ...rows.map((r) => r.length))
  return (
    <div className="dv-table-wrap" tabIndex={0} role="region" aria-label={caption}>
      <table className="dv-table">
        <caption className="sr-only">{caption}</caption>
        <thead><tr><th scope="col"><span className="sr-only">Row</span></th>{Array.from({ length: cols }, (_, i) => <th key={i} scope="col">{colName(i)}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i}><th scope="row">{i + 1}</th>{Array.from({ length: cols }, (_, j) => <td key={j}>{r[j] ?? ''}</td>)}</tr>)}</tbody>
      </table>
    </div>
  )
}

function XlsxView({ file }: { file: TrayFile }) {
  const [sheets, setSheets] = useState<SheetPreview[] | null>(null)
  const [i, setI] = useState(0)
  useEffect(() => { let on = true; void xlsxSheets(file.bytes, MAX_ROWS).then((s) => { if (on) setSheets(s) }).catch(() => { if (on) setSheets([]) }); return () => { on = false } }, [file.bytes])
  if (!sheets) return <p className="dv-note" role="status">Reading the workbook…</p>
  if (!sheets.length) return <p className="dv-note">No sheets found.</p>
  const s = sheets[i]
  return (
    <div>
      <div className="dv-sheet-tabs" role="tablist" aria-label="Sheets">
        {sheets.map((sh, k) => <button key={k} type="button" role="tab" aria-selected={k === i} className={k === i ? 'on' : ''} onClick={() => setI(k)}>{sh.name}{sh.hidden && <span className="dv-tag">hidden</span>}</button>)}
      </div>
      <Table rows={s.rows} caption={`Sheet ${s.name}`} />
      {s.truncated && <p className="dv-note small">Showing the first {MAX_ROWS} of {s.totalRows} rows.</p>}
      <p className="dv-note small">Cells show the values Excel last saved, including formula results.</p>
    </div>
  )
}

function CsvView({ file }: { file: TrayFile }) {
  const { rows, truncated } = useMemo(() => csvRows(decodeText(file.bytes), MAX_ROWS), [file.bytes])
  return (
    <div>
      <Table rows={rows} caption={file.name} />
      {truncated && <p className="dv-note small">Showing the first {MAX_ROWS} rows.</p>}
    </div>
  )
}

/* ---------- Text and email ---------- */

function TextView({ file }: { file: TrayFile }) {
  const text = useMemo(() => {
    const t = decodeText(file.bytes)
    if (file.type === 'json' && t.length < MAX_TEXT) { try { return JSON.stringify(JSON.parse(t), null, 2) } catch { /* show as is */ } }
    return t
  }, [file.bytes, file.type])
  return (
    <div>
      <pre className="dv-text" tabIndex={0}>{text.slice(0, MAX_TEXT)}</pre>
      {text.length > MAX_TEXT && <p className="dv-note small">Showing the first {MAX_TEXT.toLocaleString('en-GB')} characters.</p>}
    </div>
  )
}

function EmlView({ file }: { file: TrayFile }) {
  const e = useMemo(() => emlPreview(file.bytes), [file.bytes])
  return (
    <div>
      <dl className="dv-headers">
        {e.headers.map(([k, v], i) => <div key={i}><dt>{k}</dt><dd>{v}</dd></div>)}
      </dl>
      <pre className="dv-text" tabIndex={0}>{e.body.slice(0, MAX_TEXT)}</pre>
    </div>
  )
}
