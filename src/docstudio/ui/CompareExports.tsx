'use client'
/**
 * Compare versions, exports (handoff §6): a Word file with real tracked changes, a marked-up PDF and an HTML
 * report, all made in the browser. The marked-up PDF can also go into the file tray for the next module.
 */
import { useState } from 'react'
import { track } from '@/lib/track'
import type { Comparison } from '../compare'
import { exportName, htmlReport, markedUpPdf, redlineDocx } from '../compare-export'
import { download } from './apply'

const DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
type Format = 'docx' | 'pdf' | 'html'

export default function CompareExports({ result, onAdd }: { result: Comparison; onAdd: (files: File[]) => void }) {
  const [busy, setBusy] = useState<Format | 'add' | null>(null)
  const [error, setError] = useState('')
  const [added, setAdded] = useState(false)

  const make = async (f: Format): Promise<{ name: string; bytes: Uint8Array | string; mime: string }> =>
    f === 'docx' ? { name: exportName(result, 'docx'), bytes: await redlineDocx(result), mime: DOCX }
      : f === 'pdf' ? { name: exportName(result, 'pdf'), bytes: await markedUpPdf(result), mime: 'application/pdf' }
        : { name: exportName(result, 'html'), bytes: htmlReport(result), mime: 'text/html' }

  const save = async (f: Format) => {
    setBusy(f); setError('')
    try {
      const out = await make(f)
      download(out.name, out.bytes, out.mime)
      track('docstudio_output_downloaded', { module: 'compare', format: f })
    } catch {
      setError('That export couldn’t be made. Try a different format, or compare shorter sections.')
    } finally { setBusy(null) }
  }
  const add = async () => {
    setBusy('add'); setError('')
    try {
      const out = await make('pdf')
      onAdd([new File([(out.bytes as Uint8Array).slice()], out.name, { type: out.mime })])
      setAdded(true)
    } catch {
      setError('The marked-up PDF couldn’t be made.')
    } finally { setBusy(null) }
  }

  if (!result.changes.length) return null
  return (
    <div className="dcmp-exports">
      <h3 className="small">Export the redline</h3>
      <div className="dr-done-actions">
        <button type="button" className="btn primary" disabled={!!busy} onClick={() => void save('docx')}>{busy === 'docx' ? 'Making…' : 'Word with tracked changes'}</button>
        <button type="button" className="btn" disabled={!!busy} onClick={() => void save('pdf')}>{busy === 'pdf' ? 'Making…' : 'Marked-up PDF'}</button>
        <button type="button" className="btn" disabled={!!busy} onClick={() => void save('html')}>{busy === 'html' ? 'Making…' : 'HTML report'}</button>
        <button type="button" className="btn ghost" disabled={!!busy || added} onClick={() => void add()}>{added ? 'Added to your files' : 'Add the PDF to your files'}</button>
      </div>
      <p className="muted small">In Word, each change can be accepted or rejected; accept them all and you have the revised text, reject them all and you have the original. Text only: formatting, table layout and pictures aren’t carried over.</p>
      {error && <p role="alert">{error}</p>}
    </div>
  )
}
