'use client'
/**
 * Batch redaction (handoff §2.7): one policy across many files. Either review each file in Redact, or, after a
 * confirmation that names the risk, accept every match the rules and lists find. Every output is still checked;
 * files that fail the check are left out of the download. One zip, one combined log.
 */
import JSZip from 'jszip'
import { useState } from 'react'
import { track } from '@/lib/track'
import { batchLogCsv, type LogRow } from '../apply'
import { detect } from '../detect'
import { TYPE_LABEL } from '../intake'
import { itemsBand, labelFor, type RedactLists, type RedactSettings } from '../redact'
import type { TrayFile } from '../types'
import { describeLocation, unitsFor, type PageGeometry, type TextUnit } from '../units'
import { redactedStep } from '../bundle'
import { applyRedaction, download, type ApplyResult } from './apply'
import { openPdf, pdfUnits } from './pdfjs'

/** Images need boxes drawn by hand, so they're reviewed one at a time, not batched. */
export const BATCH_TYPES = new Set(['pdf', 'docx', 'xlsx', 'csv', 'text', 'eml', 'json', 'markdown'])

type Row = { file: TrayFile; result?: ApplyResult; rows: LogRow[]; error?: string }

async function read(file: TrayFile): Promise<{ units: TextUnit[]; pages: PageGeometry[] }> {
  if (file.type !== 'pdf') return { units: await unitsFor(file.type, file.bytes), pages: [] }
  const { doc, close } = await openPdf(file.bytes)
  try { return await pdfUnits(doc) } finally { await close() }
}

export default function Batch({ files, settings, lists, dpi, onReview, onOutput, onClose }: {
  files: TrayFile[]
  settings: RedactSettings
  lists: RedactLists
  dpi: number
  onReview: (id: string) => void
  onOutput: (f: File, steps: string[]) => void
  onClose: () => void
}) {
  const eligible = files.filter((f) => BATCH_TYPES.has(f.type))
  const skipped = files.filter((f) => !BATCH_TYPES.has(f.type))
  const [chosen, setChosen] = useState<Set<string>>(() => new Set(eligible.map((f) => f.id)))
  const [confirmed, setConfirmed] = useState(false)
  const [busy, setBusy] = useState('')
  const [rows, setRows] = useState<Row[] | null>(null)

  const run = async () => {
    const out: Row[] = []
    const options = { rules: settings.rules, custom: lists.custom, always: lists.always.map((t) => ({ ...t, matchCase: lists.alwaysMatchCase, wholeWord: lists.alwaysWholeWord })), never: lists.never, searches: lists.searches }
    const todo = eligible.filter((f) => chosen.has(f.id))
    for (const [i, file] of todo.entries()) {
      setBusy(`File ${i + 1} of ${todo.length}: ${file.name}`)
      try {
        const { units, pages } = await read(file)
        const matches = detect(units, options)
        const unitById = new Map(units.map((u) => [u.id, u]))
        const result = await applyRedaction({ file, units, pages, matches, boxes: [], settings, dpi, office: { removeComments: true, removeImages: [] } })
        const logRows = matches.map((m) => ({ type: m.type, rule: m.ruleId, location: unitById.get(m.unitId) ? describeLocation(unitById.get(m.unitId)!, m.start) : '', label: labelFor(settings.labelMode, settings.codes), source: m.source === 'rule' ? 'rule' : m.source === 'list' ? 'your list' : 'your search', value: m.value }))
        out.push({ file, result, rows: logRows })
        track(result.ok ? 'docstudio_redaction_applied' : 'docstudio_verify_failed', result.ok ? { items_band: itemsBand(result.count), file_type: file.type } : { file_type: file.type })
      } catch {
        out.push({ file, rows: [], error: 'couldn’t be read' })
      }
      setRows([...out])
    }
    setBusy('')
  }

  const good = (rows ?? []).filter((r) => r.result?.ok && r.result.bytes)
  const zipAll = async () => {
    const zip = new JSZip()
    for (const r of good) zip.file(r.result!.name, r.result!.bytes!)
    zip.file('redaction-log.csv', batchLogCsv(good.map((r) => ({ file: r.file.name, rows: r.rows }))))
    download('redacted-files.zip', await zip.generateAsync({ type: 'uint8array' }), 'application/zip')
    track('docstudio_output_downloaded', { module: 'redact' })
  }

  return (
    <section className="dr" aria-labelledby="db-h">
      <div className="dr-head">
        <h2 id="db-h">Redact several files</h2>
        <span className="sd-spacer" />
        <button type="button" className="btn ghost sm" onClick={onClose}>Back to the studio</button>
      </div>
      <div className="ds-card dr-result" aria-live="polite">
        {!rows && <>
          <p>Uses the current rules and lists ({settings.rules.length} rules{lists.always.length ? `, ${lists.always.length} names or terms on your list` : ''}). Change them, or choose a policy, in Redact first.</p>
          <fieldset className="dc-list" aria-label="Files to redact">
            {eligible.map((f) => (
              <div key={f.id} className="dc-item">
                <input id={`db-${f.id}`} type="checkbox" checked={chosen.has(f.id)} onChange={(e) => setChosen((s) => { const n = new Set(s); if (e.target.checked) n.add(f.id); else n.delete(f.id); return n })} />
                <label htmlFor={`db-${f.id}`}><b>{f.name}</b> <span className="muted small">{TYPE_LABEL[f.type]}</span></label>
                <span className="sd-spacer" />
                <button type="button" className="linkish small" onClick={() => onReview(f.id)}>Review this one instead</button>
              </div>
            ))}
          </fieldset>
          {skipped.length > 0 && <p className="muted small">Not included: {skipped.map((f) => f.name).join(', ')}. Pictures need boxes drawn by hand, so redact them one at a time.</p>}
          <label className="dc-item dr-confirm">
            <input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} />
            <span><b>Redact every match without reviewing.</b> Rules can miss unusual formats and can match things that aren’t personal. Nothing is found inside pictures or scanned pages. You won’t see each match first, so check the outputs before sharing them.</span>
          </label>
          <div className="dr-done-actions">
            <button type="button" className="btn primary" disabled={!confirmed || !chosen.size || !!busy} onClick={() => void run()}>Redact {chosen.size} {chosen.size === 1 ? 'file' : 'files'} and check</button>
          </div>
        </>}
        {busy && <p role="status">{busy}</p>}
        {rows && !busy && <>
          <h3>{good.length} of {rows.length} {rows.length === 1 ? 'file' : 'files'} verified</h3>
          <table className="dv-table">
            <thead><tr><th scope="col">File</th><th scope="col">Result</th><th scope="col">Next step</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.file.id}>
                  <th scope="row">{r.file.name}</th>
                  <td>{r.error ? `Not done: the file ${r.error}.` : r.result!.ok ? r.result!.summary : `Blocked: ${[...r.result!.survivors.map((s) => `“${s.value}” in ${s.where}`), ...r.result!.leftovers].join('; ')}. Not in the download; review it on its own.`}</td>
                  <td>{r.result?.ok && <button type="button" className="linkish small" onClick={() => onOutput(new File([r.result!.bytes!.slice()], r.result!.name, { type: r.result!.mime }), [...r.file.steps, redactedStep(r.result!.count)])}>Add to your files</button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.some((r) => r.result?.warnings?.length) && <p className="dr-warn" role="note">{rows.flatMap((r) => (r.result?.warnings ?? []).map((w) => `${r.file.name}: ${w}`)).join(' ')}</p>}
          <div className="dr-done-actions">
            <button type="button" className="btn primary" disabled={!good.length} onClick={() => void zipAll()}>Download {good.length} {good.length === 1 ? 'file' : 'files'} and the log (zip)</button>
            <button type="button" className="btn ghost" onClick={() => { setRows(null); setConfirmed(false) }}>Start again</button>
          </div>
          <p className="muted small">The log in the zip lists each redaction’s file, type, location and rule, without the values.</p>
        </>}
      </div>
    </section>
  )
}
