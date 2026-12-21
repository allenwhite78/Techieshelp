'use client'
/**
 * Bundle builder (handoff §5): sections of documents → one PDF with a cover, index, page or Bates numbers,
 * bookmarks, an optional watermark and an evidence manifest (page and CSV). Nothing is uploaded.
 */
import { useMemo, useRef, useState } from 'react'
import { track } from '@/lib/track'
import { BUNDLE_DEFAULT, buildBundle, type BundleDoc, type BundleOptions, type BundleResult, type Numbering } from '../bundle'
import { docxReadable } from '../office/docx'
import { outputName } from '../project'
import type { TrayFile } from '../types'
import { baseName, type ImageInput, type Spot } from '../workbench'
import { download } from './apply'

const OK = new Set(['pdf', 'png', 'jpeg', 'webp', 'docx'])
export const BUNDLE_TYPES = OK
const sizeOf = (n: number) => (n < 1048576 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1048576).toFixed(1)} MB`)
const today = () => new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })

type Item = { key: number; fileId: string; title: string }
/** Keys for sections and rows (only need to be unique in this tab). */
let seq = 1
const next = () => seq++
type Section = { key: number; title: string; items: Item[] }

/** WebP is redrawn as PNG first: pdf-lib reads PNG and JPEG only. */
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

type Props = { file: TrayFile; tray: TrayFile[]; /** Start with just this file (in a workflow: the file the last step made). */ only?: boolean; pageSize: 'A4' | 'Letter'; onOutput: (f: File, steps: string[]) => void; onAdd: (files: File[]) => void; onClose: () => void }

export default function Bundle({ file, tray, only, pageSize, onOutput, onAdd, onClose }: Props) {
  const usable = useMemo(() => tray.filter((f) => OK.has(f.type)), [tray])
  const [sections, setSections] = useState<Section[]>(() => [{ key: next(), title: 'Documents', items: (only ? [file] : [file, ...usable.filter((f) => f.id !== file.id)]).filter((f) => OK.has(f.type)).map((f) => ({ key: next(), fileId: f.id, title: baseName(f.name) })) }])
  const [cover, setCover] = useState(true)
  const [coverText, setCoverText] = useState({ title: '', reference: '', date: today(), preparedBy: '' })
  const [index, setIndex] = useState(true)
  const [numKind, setNumKind] = useState<Numbering['kind']>('pages')
  const [start, setStart] = useState(1)
  const [prefix, setPrefix] = useState('BUNDLE-')
  const [digits, setDigits] = useState(4)
  const [spot, setSpot] = useState<Spot>('bottom-right')
  const [wm, setWm] = useState('')
  const [manifestPage, setManifestPage] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<BundleResult | null>(null)
  const [sent, setSent] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const byId = (id: string) => usable.find((f) => f.id === id)
  const used = new Set(sections.flatMap((s) => s.items.map((i) => i.fileId)))
  const unused = usable.filter((f) => !used.has(f.id))
  const hasWord = sections.some((s) => s.items.some((i) => byId(i.fileId)?.type === 'docx'))

  const edit = (f: (s: Section[]) => Section[]) => { setSections(f); setResult(null) }
  const setSec = (k: number, p: Partial<Section>) => edit((ss) => ss.map((s) => (s.key === k ? { ...s, ...p } : s)))
  const moveItem = (sk: number, i: number, by: number) => edit((ss) => ss.map((s) => { if (s.key !== sk) return s; const a = [...s.items]; const [x] = a.splice(i, 1); a.splice(i + by, 0, x); return { ...s, items: a } }))
  const toSection = (from: number, i: number, to: number) => edit((ss) => { const item = ss.find((s) => s.key === from)!.items[i]; return ss.map((s) => (s.key === from ? { ...s, items: s.items.filter((_, j) => j !== i) } : s.key === to ? { ...s, items: [...s.items, item] } : s)) })
  const moveSec = (i: number, by: number) => edit((ss) => { const a = [...ss]; const [x] = a.splice(i, 1); a.splice(i + by, 0, x); return a })

  const run = async () => {
    setBusy(true); setError(''); setSent(false)
    try {
      const built = []
      for (const s of sections) {
        const docs: BundleDoc[] = []
        for (const it of s.items) {
          const f = byId(it.fileId)
          if (!f) continue
          if (f.type === 'pdf') docs.push({ name: f.name, kind: 'pdf', bytes: f.bytes, title: it.title, steps: f.steps })
          else if (f.type === 'docx') docs.push({ name: f.name, kind: 'docx', bytes: f.bytes, title: it.title, steps: f.steps, paragraphs: (await docxReadable(f.bytes)).filter((p) => p.part === 'body').map((p) => p.text) })
          else { const img = await asImage(f); docs.push({ name: f.name, kind: img.kind, bytes: img.bytes, original: f.bytes, title: it.title, steps: f.steps }) }
        }
        built.push({ title: s.title, docs })
      }
      const numbering: Numbering = numKind === 'none' ? { kind: 'none' } : numKind === 'pages' ? { kind: 'pages', start } : { kind: 'bates', prefix, start, digits }
      const o: BundleOptions = { ...BUNDLE_DEFAULT, cover: cover ? coverText : null, index, numbering, numberSpot: spot, watermark: wm, manifestPage, pageSize, images: { ...BUNDLE_DEFAULT.images, pageSize } }
      const r = await buildBundle(built, o)
      setResult(r)
      track('docstudio_bundle_built', { documents: r.manifest.length, pages: r.pages, numbering: numKind, cover, index })
    } catch (e) { setError(e instanceof Error ? e.message : 'The bundle couldn’t be made.') }
    setBusy(false)
  }
  const name = outputName(coverText.reference.trim() ? `${coverText.reference.trim().replace(/[^\p{L}\p{N} _.-]+/gu, '')}.pdf` : file.name, 'bundle', '.pdf')

  return (
    <section className="dr dw" aria-labelledby="db-h">
      <div className="dr-head">
        <h2 id="db-h">Bundle builder</h2>
        <span className="sd-spacer" />
        <button type="button" className="btn ghost sm" onClick={onClose}>Back to the studio</button>
      </div>
      <div className="ds-card">
        <p className="muted small">Put documents into sections, in order. The bundle gets a cover, an index with page ranges, numbers on every document page, bookmarks, and an evidence manifest with each file’s SHA-256 hash. Your files aren’t changed or uploaded.</p>
        {sections.map((s, si) => (
          <fieldset key={s.key} className="db-section">
            <legend className="sr-only">Section {si + 1}</legend>
            <div className="dw-line">
              <label className="ds-field dw-grow">Section {si + 1} title<input value={s.title} onChange={(e) => setSec(s.key, { title: e.target.value })} /></label>
              <span className="dw-page-acts">
                <button type="button" className="linkish small" aria-label={`Move section ${si + 1} up`} disabled={si === 0} onClick={() => moveSec(si, -1)}>↑</button>
                <button type="button" className="linkish small" aria-label={`Move section ${si + 1} down`} disabled={si === sections.length - 1} onClick={() => moveSec(si, 1)}>↓</button>
                {sections.length > 1 && <button type="button" className="linkish small" onClick={() => edit((ss) => { const rest = ss.filter((x) => x.key !== s.key); rest[0] = { ...rest[0], items: [...rest[0].items, ...s.items] }; return rest })}>Remove section</button>}
              </span>
            </div>
            {!s.items.length && <p className="muted small">No documents yet.</p>}
            <ol className="dw-files">
              {s.items.map((it, i) => {
                const f = byId(it.fileId)
                if (!f) return null
                return (
                  <li key={it.key}>
                    <label className="ds-field dw-grow">Title in the index<input value={it.title} onChange={(e) => edit((ss) => ss.map((x) => (x.key === s.key ? { ...x, items: x.items.map((y) => (y.key === it.key ? { ...y, title: e.target.value } : y)) } : x)))} /><span className="muted small">{f.name} · {f.info.pages ? `${f.info.pages} page${f.info.pages === 1 ? '' : 's'}` : f.type === 'docx' ? 'Word (plain text)' : 'picture'} · {sizeOf(f.size)}{f.steps.length ? ` · ${f.steps.join(', ')}` : ''}</span></label>
                    <span className="dw-page-acts">
                      <button type="button" className="linkish small" aria-label={`Move ${it.title} up`} disabled={i === 0} onClick={() => moveItem(s.key, i, -1)}>↑</button>
                      <button type="button" className="linkish small" aria-label={`Move ${it.title} down`} disabled={i === s.items.length - 1} onClick={() => moveItem(s.key, i, 1)}>↓</button>
                      {sections.length > 1 && (
                        <select aria-label={`Move ${it.title} to another section`} value="" onChange={(e) => toSection(s.key, i, Number(e.target.value))}>
                          <option value="">Move to…</option>
                          {sections.filter((x) => x.key !== s.key).map((x) => <option key={x.key} value={x.key}>{x.title || 'Untitled section'}</option>)}
                        </select>
                      )}
                      <button type="button" className="linkish small" aria-label={`Take ${it.title} out of the bundle`} onClick={() => edit((ss) => ss.map((x) => (x.key === s.key ? { ...x, items: x.items.filter((y) => y.key !== it.key) } : x)))}>Remove</button>
                    </span>
                  </li>
                )
              })}
            </ol>
            {unused.length > 0 && (
              <label className="ds-field">{only ? 'Add another document (your files include the originals: pick the redacted copies)' : 'Add a document'}
                <select value="" onChange={(e) => { const f = byId(e.target.value); if (f) edit((ss) => ss.map((x) => (x.key === s.key ? { ...x, items: [...x.items, { key: next(), fileId: f.id, title: baseName(f.name) }] } : x))) }}>
                  <option value="">Choose from your files…</option>
                  {unused.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
                </select>
              </label>
            )}
          </fieldset>
        ))}
        <div className="dw-bar">
          <button type="button" className="btn ghost sm" onClick={() => edit((ss) => [...ss, { key: next(), title: `Section ${ss.length + 1}`, items: [] }])}>Add a section</button>
          <button type="button" className="btn ghost sm" onClick={() => input.current?.click()}>Add files</button>
          <input ref={input} type="file" accept=".pdf,.png,.jpg,.jpeg,.webp,.docx" multiple hidden onChange={(e) => { const fs = [...(e.target.files ?? [])]; if (fs.length) onAdd(fs); e.target.value = '' }} />
        </div>
        {hasWord && <p className="dr-warn" role="note">Word files go in as plain text pages: formatting, tables and pictures aren’t kept. For an exact copy, save the Word file as PDF (File → Save as → PDF) and add that instead.</p>}
      </div>

      <div className="ds-card">
        <h3>Cover and index</h3>
        <label className="dc-item"><input type="checkbox" checked={cover} onChange={(e) => { setCover(e.target.checked); setResult(null) }} /> A cover page</label>
        {cover && <div className="dw-row">
          {(['title', 'reference', 'date', 'preparedBy'] as const).map((k) => (
            <label key={k} className="ds-field dw-grow">{k === 'preparedBy' ? 'Prepared by' : k[0].toUpperCase() + k.slice(1)}<input value={coverText[k]} placeholder={k === 'title' ? 'Subject access request response' : k === 'reference' ? 'DSAR-2026-014' : ''} onChange={(e) => { setCoverText((c) => ({ ...c, [k]: e.target.value })); setResult(null) }} /></label>
          ))}
        </div>}
        <label className="dc-item"><input type="checkbox" checked={index} onChange={(e) => { setIndex(e.target.checked); setResult(null) }} /> An index with each document’s page range</label>
        <h3>Numbers</h3>
        <fieldset className="dw-fields">
          <legend className="sr-only">Page numbering</legend>
          <label className="dc-item"><input type="radio" name="db-num" checked={numKind === 'pages'} onChange={() => { setNumKind('pages'); setResult(null) }} /> Page numbers, continuous through the documents</label>
          <label className="dc-item"><input type="radio" name="db-num" checked={numKind === 'bates'} onChange={() => { setNumKind('bates'); setResult(null) }} /> Bates-style numbers (a prefix and a number, like {prefix}{String(start).padStart(digits, '0')})</label>
          <label className="dc-item"><input type="radio" name="db-num" checked={numKind === 'none'} onChange={() => { setNumKind('none'); setResult(null) }} /> No numbers</label>
        </fieldset>
        {numKind !== 'none' && <div className="dw-row">
          {numKind === 'bates' && <label className="ds-field">Prefix<input value={prefix} onChange={(e) => { setPrefix(e.target.value); setResult(null) }} /></label>}
          <label className="ds-field">First number<input type="number" min={0} value={start} onChange={(e) => { setStart(Math.max(0, Number(e.target.value) || 0)); setResult(null) }} /></label>
          {numKind === 'bates' && <label className="ds-field">Digits<input type="number" min={1} max={12} value={digits} onChange={(e) => { setDigits(Number(e.target.value) || 4); setResult(null) }} /></label>}
          <label className="ds-field">Where<select value={spot} onChange={(e) => { setSpot(e.target.value as Spot); setResult(null) }}><option value="bottom-right">Bottom right</option><option value="bottom-center">Bottom centre</option><option value="top-right">Top right</option></select></label>
        </div>}
        <p className="muted small">Numbers go on the documents’ pages only; the cover, index, appendix and manifest aren’t numbered.</p>
        <h3>Extras</h3>
        <label className="ds-field">Watermark on every page (leave empty for none)<input value={wm} placeholder="CONFIDENTIAL" onChange={(e) => { setWm(e.target.value); setResult(null) }} /></label>
        <label className="dc-item"><input type="checkbox" checked={manifestPage} onChange={(e) => { setManifestPage(e.target.checked); setResult(null) }} /> Add the evidence manifest as the last page (the CSV is always offered)</label>
        {error && <p className="dr-error" role="alert">{error}</p>}
        <div className="dr-done-actions"><button type="button" className="btn primary" disabled={busy || !used.size} onClick={() => void run()}>{busy ? 'Building the bundle…' : 'Build the bundle'}</button></div>
      </div>

      {result && (
        <div className="dr-done" role="status">
          <h3>Done: {name}</h3>
          <p className="muted small">{result.manifest.length} document{result.manifest.length === 1 ? '' : 's'}, {result.pages} page{result.pages === 1 ? '' : 's'} in all, {sizeOf(result.bytes.length)}. Check it before you send it: a bundle is your responsibility, and this isn’t legal advice.</p>
          <div className="dr-done-actions">
            <button type="button" className="btn primary" onClick={() => { download(name, result.bytes, 'application/pdf'); track('docstudio_output_downloaded', { module: 'bundle' }) }}>Download {name}</button>
            <button type="button" className="btn ghost" onClick={() => download(outputName(name, 'manifest', '.csv'), new TextEncoder().encode(result.csv), 'text/csv')}>Download the manifest (CSV)</button>
            <button type="button" className="btn ghost" disabled={sent} onClick={() => { onOutput(new File([result.bytes.slice()], name, { type: 'application/pdf' }), ['Bundled']); setSent(true) }}>{sent ? 'Added to your files' : 'Add to your files for the next step'}</button>
          </div>
          <details>
            <summary className="small">What’s in the manifest</summary>
            <div className="dv-table-wrap">
              <table className="dv-table small">
                <thead><tr><th scope="col">Document</th><th scope="col">Pages</th><th scope="col">SHA-256</th></tr></thead>
                <tbody>{result.manifest.map((r, i) => <tr key={i}><td>{r.title}</td><td>{r.from === r.to ? r.from : `${r.from} – ${r.to}`}</td><td className="db-hash">{r.sha256}</td></tr>)}</tbody>
              </table>
            </div>
          </details>
        </div>
      )}
    </section>
  )
}
