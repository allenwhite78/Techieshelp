'use client'
/**
 * Clean before sharing (handoff §3): see what a file carries besides what it shows, tick what to remove, then
 * download the cleaned file and a short report. The output is inspected again before it can be downloaded.
 */
import { useEffect, useState } from 'react'
import { track } from '@/lib/track'
import { applyClean, cleanReport, findHidden, verifyClean, type CleanItem, type CleanResult } from '../cleaning'
import { outputName } from '../project'
import type { TrayFile } from '../types'
import { download } from './apply'

const MIME: Record<string, string> = {
  pdf: 'application/pdf', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', png: 'image/png', jpeg: 'image/jpeg', webp: 'image/webp',
}

/** A rotated photo can't lose its EXIF without turning, so it's redrawn the right way up (a new JPEG at 95%). */
async function redraw(file: TrayFile): Promise<Uint8Array> {
  const bmp = await createImageBitmap(new Blob([file.bytes.slice()], { type: MIME[file.type] }), { imageOrientation: 'from-image' })
  const c = document.createElement('canvas')
  c.width = bmp.width; c.height = bmp.height
  c.getContext('2d')!.drawImage(bmp, 0, 0)
  bmp.close()
  const blob = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/jpeg', 0.95))
  if (!blob) throw new Error('The photo couldn’t be redrawn.')
  return new Uint8Array(await blob.arrayBuffer())
}

export default function Clean({ file, onOutput, onClose }: { file: TrayFile; onOutput: (f: File, steps: string[]) => void; onClose: () => void }) {
  const [items, setItems] = useState<CleanItem[] | null>(null)
  const [error, setError] = useState('')
  const [chosen, setChosen] = useState<Set<string>>(() => new Set())
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<(CleanResult & { redrawn?: boolean }) | null>(null)
  const [sent, setSent] = useState(false)

  useEffect(() => { track('docstudio_file_loaded', { module: 'clean', type: file.type }) }, [file.type])
  useEffect(() => {
    let on = true
    findHidden(file.type, file.bytes)
      .then((list) => { if (on) { setItems(list); setChosen(new Set(list.filter((i) => i.removable && i.defaultOn).map((i) => i.id))) } })
      .catch(() => { if (on) setError('This file couldn’t be read. It may be damaged.') })
    return () => { on = false }
  }, [file.bytes, file.type])

  const removable = (items ?? []).filter((i) => i.removable)
  const info = (items ?? []).filter((i) => !i.removable)
  const name = outputName(file.name, 'clean')

  const run = async () => {
    setBusy(true)
    try {
      let r = await applyClean(file.type, file.bytes, chosen)
      let redrawn = false
      if (!r.bytes) { r = await verifyClean(file.type, await redraw(file), items ?? [], chosen); redrawn = true }
      setResult({ ...r, redrawn })
      if (!r.still.length) track('docstudio_clean_applied', { file_type: file.type })
    } catch {
      setResult({ bytes: null, removed: [], still: ['the cleaned file couldn’t be made, so nothing was saved'] })
    }
    setBusy(false)
  }

  const outName = result?.redrawn ? name.replace(/\.[^.]+$/, '.jpg') : name

  return (
    <section className="dr" aria-labelledby="dc-h">
      <div className="dr-head">
        <h2 id="dc-h">Clean before sharing: {file.name}</h2>
        <span className="sd-spacer" />
        <button type="button" className="btn ghost sm" onClick={onClose}>Back to the studio</button>
      </div>
      <div className="ds-card dr-result" aria-live="polite">
        {error && <p role="alert">{error}</p>}
        {!error && !items && <p role="status">Looking inside the file…</p>}
        {items && !result && <>
          <h3>What this file carries besides what you can see</h3>
          {!items.length && <p>Nothing hidden found: no properties, comments, notes or other extras that Clean looks for. Clean doesn’t check what’s on the page itself: use Redact for that.</p>}
          {removable.length > 0 && (
            <fieldset className="dc-list" aria-label="Tick what to remove">
              {removable.map((i) => (
                <label key={i.id} className="dc-item">
                  <input type="checkbox" checked={chosen.has(i.id)} onChange={(e) => setChosen((s) => { const n = new Set(s); if (e.target.checked) n.add(i.id); else n.delete(i.id); return n })} />
                  <span><b>{i.label}</b>{i.detail && <span className="muted small"> {i.detail}</span>}{i.warn && <span className="dr-warn-inline small"> {i.warn}</span>}</span>
                </label>
              ))}
            </fieldset>
          )}
          {info.length > 0 && <>
            <h4>Also in the file (Clean leaves these)</h4>
            <ul className="dc-info">{info.map((i) => <li key={i.id}><b>{i.label}</b>{i.detail && <span className="muted small"> {i.detail}</span>}</li>)}</ul>
          </>}
          <div className="dr-done-actions">
            <button type="button" className="btn primary" disabled={busy || !chosen.size} onClick={() => void run()}>{busy ? 'Cleaning…' : 'Clean and check'}</button>
          </div>
          <p className="muted small">Makes a new file without what you ticked, then looks inside it again to check. Your original isn’t changed.</p>
        </>}
        {result && result.still.length > 0 && (
          <div className="dr-blocked" role="alert">
            <h3>Download blocked: the check found something you asked to remove</h3>
            <p>Still in the output: {result.still.join(', ')}.</p>
            <p>Nothing was saved. This is a bug in Document Studio: please tell us through the About page (describe the file; don’t send it).</p>
            <button type="button" className="btn ghost" onClick={() => setResult(null)}>Back</button>
          </div>
        )}
        {result && !result.still.length && result.bytes && (
          <div className="dr-done">
            <h3>Cleaned and checked</h3>
            <p>Removed: {result.removed.join('; ') || 'nothing'}.</p>
            {result.redrawn && <p className="dr-warn" role="note">This photo was turned by its camera settings, so it was redrawn the right way up as a new JPEG. That changes the picture data slightly.</p>}
            <div className="dr-done-actions">
              <button type="button" className="btn primary" onClick={() => { download(outName, result.bytes!, result.redrawn ? 'image/jpeg' : MIME[file.type]); track('docstudio_output_downloaded', { module: 'clean' }) }}>Download {outName}</button>
              <button type="button" className="btn ghost" onClick={() => download(outName.replace(/\.[^.]+$/, '-report.txt'), cleanReport(file.name, outName, result, (items ?? []).filter((i) => !(i.removable && chosen.has(i.id)))), 'text/plain')}>Download the report</button>
              <button type="button" className="btn ghost" disabled={sent} onClick={() => { onOutput(new File([result.bytes!.slice()], outName, { type: MIME[file.type] }), [...file.steps, 'Cleaned']); setSent(true) }}>{sent ? 'Added to your files' : 'Add to your files for the next step'}</button>
            </div>
            <p><button type="button" className="linkish" onClick={() => setResult(null)}>Back</button></p>
          </div>
        )}
      </div>
    </section>
  )
}
