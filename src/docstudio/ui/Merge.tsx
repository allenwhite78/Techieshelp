'use client'
/**
 * Mail merge (handoff §10): a Word template and a spreadsheet in, one letter per row out, as separate files or one
 * document. Every check comes before anything is made. Everything happens in this tab, and nothing is ever sent.
 */
import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { track } from '@/lib/track'
import { check, fieldKey, fileNames, FORMATS, matchFields, rowReader, rowsToMake, type Format, type Rules } from '../merge/fields'
import { cannotCombine, combined, previewRow, readTemplate, rowFiles, type Template } from '../merge/word'
import type { Table } from '../sheet/table'
import type { TrayFile } from '../types'
import { download } from './apply'
import { AddFile, Second } from './SheetCombine'
import { num, rowsText, Tick } from './sheet-parts'

const DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
/** Files of this size are held in memory while the zip is made. */
const MAX_TOTAL = 400 * 1048576
const MAX_ROWS = 5000
const BLANK = '\u0000blank'
const stem = (name: string) => name.replace(/\.[^.]+$/, '')

function Field({ field, rules, columns, onRule }: { field: string; rules: Rules; columns: string[]; onRule: (r: Rules[string] | null) => void }) {
  const r = rules[fieldKey(field)]
  const settled = r && (r.column === null || columns.includes(r.column))
  return (
    <fieldset className="sh-pair">
      <legend>{`{{${field}}}`}</legend>
      <label className="ds-field">Filled from<select value={!settled ? '' : r.column ?? BLANK} onChange={(e) => onRule(e.target.value === '' ? null : { format: r?.format ?? 'asis', empty: r?.empty ?? '', column: e.target.value === BLANK ? null : e.target.value })}>
        <option value="">Choose a column</option>{columns.map((c) => <option key={c} value={c}>{c}</option>)}<option value={BLANK}>Leave it blank</option>
      </select></label>
      {settled && r.column !== null && <details className="small"><summary>{r.format === 'asis' && !r.empty ? 'Change how it’s written' : `${FORMATS[r.format]}${r.empty ? `; “${r.empty}” if empty` : ''}`}</summary>
        <label className="ds-field">Write as<select value={r.format} onChange={(e) => onRule({ ...r, format: e.target.value as Format })}>{Object.entries(FORMATS).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>
        <label className="ds-field">If it’s empty, write<input value={r.empty} maxLength={200} onChange={(e) => onRule({ ...r, empty: e.target.value })} placeholder="Nothing" /></label>
      </details>}
    </fieldset>
  )
}

type Done = { name: string; bytes: Uint8Array; mime: string; summary: string; tray: boolean }

export default function Merge({ file, tray, onAdd, onOutput, onClose }: { file: TrayFile; tray: TrayFile[]; onAdd: (fs: File[]) => void; onOutput: (f: File, steps: string[]) => void; onClose: () => void }) {
  const docs = tray.filter((f) => f.type === 'docx')
  const sheets = tray.filter((f) => f.type === 'csv' || f.type === 'xlsx')
  const [templateId, setTemplateId] = useState(file.type === 'docx' ? file.id : '')
  const tplFile = docs.find((f) => f.id === templateId) ?? (docs.length === 1 ? docs[0] : undefined)
  const [read, setRead] = useState<{ id: string; template?: Template; error?: string } | null>(null)
  const [table, setTable] = useState<Table | null>(null)
  const [source, setSource] = useState('')
  const [changes, setChanges] = useState<Record<string, Rules[string] | null>>({})
  const [needs, setNeeds] = useState('')
  const [dropLines, setDropLines] = useState(true)
  const [nameBy, setNameBy] = useState('')
  const [as, setAs] = useState<'files' | 'one'>('files')
  const [at, setAt] = useState(0)
  const [progress, setProgress] = useState<number | null>(null)
  const [problem, setProblem] = useState('')
  const [done, setDone] = useState<Done | null>(null)
  const [sent, setSent] = useState(false)
  const stop = useRef(false)

  useEffect(() => { track('docstudio_file_loaded', { module: 'merge', type: file.type }) }, [file.type])
  useEffect(() => () => { stop.current = true }, [])
  useEffect(() => {
    if (!tplFile) return
    let on = true
    readTemplate(tplFile.bytes).then((template) => { if (on) setRead({ id: tplFile.id, template }) }).catch(() => { if (on) setRead({ id: tplFile.id, error: 'This template couldn’t be read. It may be damaged or protected with a password.' }) })
    return () => { on = false }
  }, [tplFile])
  const template = read && read.id === tplFile?.id ? read.template : undefined

  const rules = useMemo(() => {
    if (!template || !table) return {}
    const out = matchFields(template.fields, table.columns)
    for (const [k, r] of Object.entries(changes)) { if (r) out[k] = r; else delete out[k] }
    return out
  }, [template, table, changes])
  const need = table?.columns.includes(needs) ? needs : ''
  const chosen = useMemo(() => (table ? rowsToMake(table, need || null) : null), [table, need])
  const by = table?.columns.includes(nameBy) ? nameBy : ''
  const base = tplFile ? stem(tplFile.name) : ''
  const names = useMemo(() => (table && chosen ? fileNames(table, chosen.rows, base, by || null) : null), [table, chosen, by, base])
  const checks = useMemo(() => (template && table && chosen ? check(template.fields, table, rules, chosen.rows) : []), [template, table, rules, chosen])
  const slow = useDeferredValue(rules)
  const row = chosen?.rows[Math.min(at, (chosen?.rows.length ?? 1) - 1)]
  const lines = useMemo(() => (template && table && row !== undefined ? previewRow(template, rowReader(table, slow)(row), dropLines) : []), [template, table, slow, row, dropLines])
  const cannot = useMemo(() => (template ? cannotCombine(template) : null), [template])
  /** "Page 1 of 2" in a header or footer: counted per person when the template is one section, or for the whole document. */
  const pageTotals = useMemo(() => (!template?.parts.some((p) => /\bNUMPAGES\b/.test(p.xml)) ? null : (template.parts.find((p) => p.file === 'word/document.xml')!.xml.match(/<w:sectPr\b/g) ?? []).length > 1 ? 'all' : 'each'), [template])

  /** Anything that changes the output makes the finished file out of date. */
  const change = (f: () => void) => { f(); setDone(null); setSent(false); setProblem('') }
  const count = chosen?.rows.length ?? 0
  const big = !!template && as === 'files' && template.size * count > MAX_TOTAL
  const blocked = checks.some((c) => c.level === 'stop') || count > MAX_ROWS || big || (as === 'one' && !!cannot)

  const make = async () => {
    if (!template || !table || !chosen || !tplFile || !names) return
    stop.current = false
    setProblem(''); setDone(null); setSent(false); setProgress(0)
    const pause = async (n: number) => { setProgress(n); await new Promise((r) => setTimeout(r)); if (stop.current) throw new Error('stopped') }
    try {
      await pause(0)
      const reader = rowReader(table, rules)
      let result: Done
      if (as === 'one') {
        const bytes = await combined(template, chosen.rows.map(reader), dropLines, pause)
        result = { name: `${stem(tplFile.name)}-merged.docx`, bytes, mime: DOCX, tray: true, summary: `One Word document with ${rowsText(count)}, each starting on a new page.` }
      } else {
        const { default: JSZip } = await import('jszip')
        const one = await rowFiles(template, dropLines)
        const zip = new JSZip()
        for (const [i, r] of chosen.rows.entries()) {
          zip.file(`${names.names[i]}.docx`, await one(reader(r)))
          if (i % 20 === 19) await pause(i + 1)
        }
        result = { name: `${stem(tplFile.name)}-merged.zip`, bytes: await zip.generateAsync({ type: 'uint8array', compression: 'STORE' }), mime: 'application/zip', tray: false, summary: `${num(count)} Word file${count === 1 ? '' : 's'} in a zip.` }
      }
      if (!stop.current) setDone(result)
    } catch (e) {
      setProblem(e instanceof Error && e.message === 'stopped' ? 'Stopped. Nothing was made.' : 'That didn’t work. The template may be damaged, or there are too many rows for this browser tab.')
    }
    setProgress(null)
  }

  return (
    <section className="dr" aria-labelledby="mm-h">
      <div className="dr-head">
        <h2 id="mm-h">Mail merge</h2>
        <span className="sd-spacer" />
        <button type="button" className="btn ghost sm" onClick={onClose}>Back to the studio</button>
      </div>
      <div className={`sh-grid mm-grid${checks.some((c) => c.level === 'stop') ? ' mm-open' : ''}`}>
        <div className="sh-side">
          <section className="ds-card sh-form" aria-labelledby="mm-files">
            <h3 id="mm-files">Files</h3>
            {docs.length > 0 ? <label className="ds-field">Word template<select value={tplFile?.id ?? ''} onChange={(e) => change(() => { setTemplateId(e.target.value); setChanges({}) })}><option value="">Choose a template</option>{docs.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</select></label> : <p className="small">Template: add a Word document (.docx) with a placeholder such as {'{{First name}}'} wherever a value should go.</p>}
            <AddFile onAdd={onAdd} accept=".docx" what="a template" />
            <Second label="Spreadsheet" choices={sheets} first={file.type === 'docx' ? '' : file.id} onAdd={onAdd} what="a spreadsheet" onTable={(t, f) => change(() => { setTable(t); setAt(0); if (f && f.id !== source) { setSource(f.id); setChanges({}) } })} />
          </section>
          {template && table && template.fields.length > 0 && (
            <section className="ds-card sh-form" aria-labelledby="mm-fields">
              <h3 id="mm-fields">Placeholders</h3>
              {template.fields.map((f) => <Field key={f} field={f} rules={rules} columns={table.columns} onRule={(r) => change(() => setChanges({ ...changes, [fieldKey(f)]: r }))} />)}
              <Tick checked={dropLines} onChange={(v) => change(() => setDropLines(v))}>Close up lines that would be blank, such as an empty second line of an address</Tick>
              <label className="ds-field">Leave out rows with nothing in<select value={need} onChange={(e) => change(() => { setNeeds(e.target.value); setAt(0) })}><option value="">Don’t leave any out</option>{table.columns.map((c) => <option key={c}>{c}</option>)}</select></label>
            </section>
          )}
        </div>
        <div className="ds-card sh-main">
          {read?.error && read.id === tplFile?.id && <p role="alert">{read.error}</p>}
          {!(template && table) ? (!read?.error && <div>
            <h3>How it works</h3>
            <ol>
              <li>In Word, type a placeholder in double curly brackets wherever a value should go: Dear {'{{First name}}'}. Word’s own merge fields work too.</li>
              <li>Choose a CSV or Excel file with one row per person, and column names in the first row.</li>
              <li>Check a few rows here, then make one Word file per row, or one document to print.</li>
            </ol>
            <p className="muted small">{template ? 'The template is ready. Choose the spreadsheet.' : table ? 'The spreadsheet is ready. Choose the template.' : 'Nothing is sent to anyone, by email or otherwise.'}</p>
          </div>) : <>
            <p className="sh-count" role="status">{rowsText(count)} to make{chosen!.left ? `; ${num(chosen!.left)} left out with nothing in ${need}` : ''}{chosen!.blank ? `; ${num(chosen!.blank)} empty ${chosen!.blank === 1 ? 'row' : 'rows'} ignored` : ''}.</p>
            <h3>Checks</h3>
            {checks.length || template.notes.length || names!.repeats || names!.blanks ? <ul className="mm-checks">
              {checks.map((c) => <li key={c.text} className={`mm-${c.level}`}><b>{c.level === 'stop' ? 'To fix' : c.level === 'warn' ? 'Check' : 'Note'}</b> {c.text}</li>)}
              {as === 'files' && names!.repeats > 0 && <li className="mm-warn"><b>Check</b> {num(names!.repeats)} file name{names!.repeats === 1 ? '' : 's'} would repeat, so a number is added.</li>}
              {as === 'files' && names!.blanks > 0 && <li className="mm-warn"><b>Check</b> {rowsText(names!.blanks)} {names!.blanks === 1 ? 'has' : 'have'} nothing in {by}, so the row number is used in the file name.</li>}
              {template.notes.map((n) => <li key={n} className="mm-info"><b>Note</b> {n}</li>)}
            </ul> : <p className="sh-ok">Every placeholder has a column, and no values are missing.</p>}
            {count > 0 && <>
              <h3 id="mm-prev">Preview</h3>
              <p className="sh-pager"><button type="button" className="btn ghost sm" disabled={at <= 0} onClick={() => setAt(at - 1)}>Previous</button> <span role="status">Row {num(row! + 1)} ({num(Math.min(at, count - 1) + 1)} of {num(count)})</span> <button type="button" className="btn ghost sm" disabled={at >= count - 1} onClick={() => setAt(at + 1)}>Next</button></p>
              <div className="mm-page" tabIndex={0} role="region" aria-labelledby="mm-prev">
                {lines.map((l, i) => <p key={i} className={l.part === 'body' ? undefined : 'mm-edge'}>{l.part !== 'body' && <span className="sr-only">{l.part === 'note' ? 'Note' : l.part === 'header' ? 'Header' : 'Footer'}: </span>}{l.runs.map((r, k) => (r.value ? <mark key={k}>{r.text}</mark> : <span key={k}>{r.text}</span>))}</p>)}
              </div>
              <p className="muted small">This shows the words only, with your data marked. The Word files keep the template’s fonts, tables, pictures and layout.</p>
              <h3>Make them</h3>
              <fieldset className="sh-pair mm-as"><legend>What to make</legend>
                <label className="dr-inline"><input type="radio" name="mm-as" checked={as === 'files'} onChange={() => change(() => setAs('files'))} /> <span>One Word file per row, in a zip</span></label>
                <label className="dr-inline"><input type="radio" name="mm-as" checked={as === 'one'} onChange={() => change(() => setAs('one'))} /> <span>One Word document, each row on a new page, ready to print</span></label>
                {as === 'files' && <label className="ds-field">Name the files from<select value={by} onChange={(e) => change(() => setNameBy(e.target.value))}><option value="">The row number</option>{table.columns.map((c) => <option key={c}>{c}</option>)}</select><span className="muted small">Such as {names!.names[0]}.docx</span></label>}
              </fieldset>
              {as === 'one' && cannot && <p className="dr-warn small" role="note">{cannot}</p>}
              {as === 'one' && !cannot && pageTotals && <p className="muted small">{pageTotals === 'each' ? 'Page totals (“Page 1 of 2”) count each person’s own pages in Word. LibreOffice doesn’t have that field, so it leaves the total out.' : 'Page totals (“Page 1 of 2”) will count the whole document, because this template has more than one section. Make one file per row if they matter.'}</p>}
              {count > MAX_ROWS && <p className="dr-warn small" role="note">That’s more than {num(MAX_ROWS)} rows, which is more than a browser tab can hold safely. Split the spreadsheet first, in the Spreadsheet workbench.</p>}
              {big && <p className="dr-warn small" role="note">A template this size for every row would make a zip of about {num(Math.round((template.size * count) / 1048576))} MB. Make one document instead, which holds each picture once, or use smaller pictures in the template.</p>}
              <div className="dr-done-actions">
                <button type="button" className="btn primary" disabled={blocked || progress !== null} onClick={() => void make()}>{progress === null ? (as === 'files' ? `Make ${num(count)} Word file${count === 1 ? '' : 's'}` : 'Make the document') : `Making them: ${num(progress)} of ${num(count)}`}</button>
                {progress !== null && <button type="button" className="btn ghost" onClick={() => { stop.current = true }}>Stop</button>}
              </div>
              <div role="status">
                {problem && <p>{problem}</p>}
                {done && <div className="mm-done">
                  <p><b>Done.</b> {done.summary}</p>
                  <div className="dr-done-actions">
                    <button type="button" className="btn primary" onClick={() => { download(done.name, done.bytes, done.mime); track('docstudio_output_downloaded', { module: 'merge' }) }}>Download {done.name}</button>
                    {done.tray && <button type="button" className="btn ghost" disabled={sent} onClick={() => { onOutput(new File([done.bytes.slice()], done.name, { type: done.mime }), ['Merged']); setSent(true) }}>{sent ? 'Added to your files' : 'Add to your files for the next step'}</button>}
                  </div>
                </div>}
              </div>
              <p className="muted small">Nothing is sent to anyone. Read a few of the finished files in Word before you post or email them.</p>
            </>}
          </>}
        </div>
      </div>
    </section>
  )
}
