'use client'
/**
 * Mail merge (handoff §10): a spreadsheet and a Word template or a ready-made layout in; letters, certificates, labels
 * or email drafts out. Every check comes before anything is made. Everything happens in this tab, and nothing is ever sent.
 */
import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { track } from '@/lib/track'
import { addresses, addressBlock, cannotDraw, certificateDocx, certificatePdf, eml, fillText, labelLines, labelsDocx, labelSize, labelsPdf, LAYOUTS, layoutProblem, letterDocx, letterPdf, measurer, pdfCharacters, sheetsFor, startCertificate, startEmail, startLetter, type LabelOptions } from '../merge/designs'
import { brokenPlaceholders, check, fieldKey, fileNames, FORMATS, matchFields, placeholders, rowReader, rowsToMake, type Check, type Format, type Rules } from '../merge/fields'
import { cannotCombine, combined, previewRow, readTemplate, rowFiles, type Template } from '../merge/word'
import type { Table } from '../sheet/table'
import type { TrayFile } from '../types'
import { download } from './apply'
import { DesignForm, KINDS, LabelSettings, LabelSheet, type Kind, type Texts } from './MergeDesign'
import { AddFile, Second } from './SheetCombine'
import { num, rowsText, Tick } from './sheet-parts'

const PDF = 'application/pdf'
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

/** "row 3" or "rows 3, 4 and 2 more". */
const which = (rows: number[]) => `${rows.length === 1 ? 'row' : 'rows'} ${rows.slice(0, 5).map((r) => num(r + 1)).join(', ')}${rows.length > 5 ? ` and ${num(rows.length - 5)} more` : ''}`

type Done = { name: string; bytes: Uint8Array; mime: string; summary: string; tray: boolean }

export default function Merge({ file, tray, onAdd, onOutput, onClose }: { file: TrayFile; tray: TrayFile[]; onAdd: (fs: File[]) => void; onOutput: (f: File, steps: string[]) => void; onClose: () => void }) {
  const docs = tray.filter((f) => f.type === 'docx')
  const sheets = tray.filter((f) => f.type === 'csv' || f.type === 'xlsx')
  const [templateId, setTemplateId] = useState(file.type === 'docx' ? file.id : '')
  const [kind, setKind] = useState<Kind>(docs.length ? 'word' : 'letter')
  const wordFile = docs.find((f) => f.id === templateId) ?? (docs.length === 1 ? docs[0] : undefined)
  const [read, setRead] = useState<{ id: string | Texts['letter'] | Texts['certificate']; template?: Template; error?: string } | null>(null)
  const [table, setTable] = useState<Table | null>(null)
  const [source, setSource] = useState('')
  const [changes, setChanges] = useState<Record<string, Rules[string] | null>>({})
  const [needs, setNeeds] = useState('')
  const [edits, setEdits] = useState<Partial<Texts>>({})
  const [sheet, setSheet] = useState('21')
  const [labels, setLabels] = useState<LabelOptions>({ layout: LAYOUTS[21], size: 11, centre: false, start: 1, dx: 0, dy: 0, outlines: false })
  const [format, setFormat] = useState<'docx' | 'pdf'>('pdf')
  const [tools, setTools] = useState<{ measure: (t: string) => number; chars: Set<number> } | null>(null)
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
  useEffect(() => { let on = true; void Promise.all([measurer(), pdfCharacters()]).then(([measure, chars]) => { if (on) setTools({ measure, chars }) }); return () => { on = false } }, [])

  // A ready-made layout starts from the columns there are, until the reader types in it.
  const columns = useMemo(() => table?.columns ?? [], [table])
  const texts = useMemo<Texts>(() => ({
    letter: edits.letter ?? startLetter(columns), certificate: edits.certificate ?? startCertificate(columns),
    labels: edits.labels ?? { text: addressBlock(columns) }, email: edits.email ?? startEmail(columns),
  }), [edits, columns])
  // Letters and certificates become a Word template behind the scenes, so they share the reader's-own-template engine.
  const designId = useDeferredValue(kind === 'letter' ? texts.letter : kind === 'certificate' ? texts.certificate : null)
  const readId = kind === 'word' ? wordFile?.id : designId ?? undefined
  useEffect(() => {
    if (kind === 'word' ? !wordFile : !designId) return
    let on = true
    const id = kind === 'word' ? wordFile!.id : designId!
    const bytes = kind === 'word' ? Promise.resolve(wordFile!.bytes) : 'body' in designId! ? letterDocx(designId as Texts['letter']) : certificateDocx(designId as Texts['certificate'])
    bytes.then(readTemplate).then((template) => { if (on) setRead({ id, template }) }).catch(() => { if (on) setRead({ id, error: 'This template couldn’t be read. It may be damaged or protected with a password.' }) })
    return () => { on = false }
  }, [kind, wordFile, designId])
  const template = kind === 'labels' || kind === 'email' ? undefined : read && (kind === 'word' ? read.id === readId : typeof read.id === 'object' && ('body' in read.id) === (kind === 'letter')) ? read.template : undefined
  const words = kind === 'word' ? '' : Object.values(texts[kind]).join('\n')
  const fields = useMemo(() => (kind === 'word' ? template?.fields ?? [] : placeholders(words)), [kind, template, words])
  const ready = kind === 'word' ? !!template : true
  const pdf = kind === 'labels' || kind === 'letter' || kind === 'certificate' ? format === 'pdf' : false

  const rules = useMemo(() => {
    if (!table) return {}
    const out = matchFields(fields, table.columns)
    for (const [k, r] of Object.entries(changes)) { if (r) out[k] = r; else delete out[k] }
    return out
  }, [fields, table, changes])
  const need = table?.columns.includes(needs) ? needs : ''
  const chosen = useMemo(() => (table ? rowsToMake(table, need || null) : null), [table, need])
  const by = table?.columns.includes(nameBy) ? nameBy : ''
  const base = kind === 'word' ? (wordFile ? stem(wordFile.name) : '') : { letter: 'Letter', certificate: 'Certificate', labels: 'Labels', email: 'Email' }[kind]
  const names = useMemo(() => (table && chosen ? fileNames(table, chosen.rows, base, by || null) : null), [table, chosen, by, base])
  const slow = useDeferredValue(rules)
  const slowTexts = useDeferredValue(texts)
  const reader = useMemo(() => (table ? rowReader(table, slow) : null), [table, slow])
  const badSheet = kind === 'labels' ? layoutProblem(labels.layout) ?? (Number.isInteger(labels.start) && labels.start >= 1 && labels.start <= labels.layout.across * labels.layout.down ? null : `The first label to use has to be from 1 to ${labels.layout.across * labels.layout.down}.`) ?? ([labels.dx, labels.dy].every((n) => Math.abs(n) <= 10) ? null : 'Move the text by 10 mm at most.') : null
  const checks = useMemo(() => {
    if (!ready || !table || !chosen || !reader) return []
    const out: Check[] = kind !== 'word' && !fields.length ? [{ level: 'stop', text: 'There are no placeholders yet, so every one would be the same. Use “Insert a column” to add some.' }] : check(fields, table, rules, chosen.rows)
    if (kind === 'word') return out
    const more: Check[] = []
    const t = slowTexts[kind]
    const broken = brokenPlaceholders(Object.values(t).join('\n'))
    if (broken.length) more.push({ level: 'warn', text: `The curly brackets don’t match in ${broken.slice(0, 3).map((b) => `“${b}”`).join(', ')}, so it stays as written.` })
    const { rows } = chosen
    if (pdf && tools) {
      const odd = new Set<string>()
      const bad = rows.filter((r) => { const x = cannotDraw(fillText(Object.values(t).join('\n'), reader(r), false), tools.chars); x.forEach((c) => odd.add(c)); return x.length > 0 })
      if (bad.length) more.push({ level: 'stop', text: `The PDF’s built-in font can’t write ${[...odd].slice(0, 6).join(' ')} (${which(bad)}). Choose Word instead, which can.` })
    }
    if (kind === 'labels' && tools && !badSheet) {
      const long = rows.filter((r) => labelSize(labelLines(slowTexts.labels.text, reader(r)), labels.layout, labels.size, tools.measure) === null)
      if (long.length) more.push({ level: 'warn', text: `The text is too long for the label in ${which(long)}, even at 6 pt, so some of it won’t fit. Use a bigger label or shorter lines.` })
    }
    if (kind === 'email') {
      const to = rows.map((r) => addresses(fillText(slowTexts.email.to, reader(r), false)))
      const bad = rows.filter((_, i) => !to[i].ok)
      if (bad.length) more.push({ level: 'warn', text: `There’s no address, or one that doesn’t look right, in ${which(bad)}. Those drafts are made without it, for you to fill in.` })
      const seen = new Set<string>()
      const twice = rows.filter((_, i) => { const k = to[i].list.join().toLowerCase(); if (!k) return false; const had = seen.has(k); seen.add(k); return had })
      if (twice.length) more.push({ level: 'warn', text: `The same address comes up again in ${which(twice)}.` })
      if (!slowTexts.email.subject.trim()) more.push({ level: 'warn', text: 'The subject is empty.' })
    }
    return [...out, ...more].sort((a, b) => ['stop', 'warn', 'info'].indexOf(a.level) - ['stop', 'warn', 'info'].indexOf(b.level))
  }, [ready, table, chosen, reader, kind, fields, rules, slowTexts, pdf, tools, labels, badSheet])
  const row = chosen?.rows[Math.min(at, (chosen?.rows.length ?? 1) - 1)]
  const lines = useMemo(() => (template && reader && row !== undefined ? previewRow(template, reader(row), dropLines) : []), [template, reader, row, dropLines])
  const cannot = useMemo(() => (template && kind === 'word' ? cannotCombine(template) : null), [template, kind])
  /** "Page 1 of 2" in a header or footer: counted per person when the template is one section, or for the whole document. */
  const pageTotals = useMemo(() => (!template?.parts.some((p) => /\bNUMPAGES\b/.test(p.xml)) ? null : (template.parts.find((p) => p.file === 'word/document.xml')!.xml.match(/<w:sectPr\b/g) ?? []).length > 1 ? 'all' : 'each'), [template])

  /** Whether there's one file per row, each with its own name. */
  const named = kind === 'email' || (kind !== 'labels' && as === 'files')
  /** Anything that changes the output makes the finished file out of date. */
  const change = (f: () => void) => { f(); setDone(null); setSent(false); setProblem('') }
  const count = chosen?.rows.length ?? 0
  const sheets2 = kind === 'labels' && !badSheet ? sheetsFor(count, labels) : 0
  const page = Math.min(at, Math.max(0, sheets2 - 1))
  const big = !!template && !pdf && as === 'files' && template.size * count > MAX_TOTAL
  const blocked = checks.some((c) => c.level === 'stop') || count > MAX_ROWS || big || !!badSheet || (kind === 'word' && as === 'one' && !!cannot)

  const make = async () => {
    if (!table || !chosen || !names) return
    stop.current = false
    setProblem(''); setDone(null); setSent(false); setProgress(0)
    const pause = async (n: number) => { setProgress(n); await new Promise((r) => setTimeout(r)); if (stop.current) throw new Error('stopped') }
    try {
      await pause(0)
      const reader = rowReader(table, rules)
      const values = chosen.rows.map(reader)
      let result: Done
      const zipped = async (ext: string, what: string, one: (v: (typeof values)[number]) => Promise<Uint8Array> | Uint8Array) => {
        const { default: JSZip } = await import('jszip')
        const zip = new JSZip()
        for (const [i, v] of values.entries()) { zip.file(`${names.names[i]}.${ext}`, await one(v)); if (i % 20 === 19) await pause(i + 1) }
        return { name: `${base}-merged.zip`, bytes: await zip.generateAsync({ type: 'uint8array', compression: 'STORE' }), mime: 'application/zip', tray: false, summary: `${num(count)} ${what}${count === 1 ? '' : 's'} in a zip.` }
      }
      if (kind === 'labels') {
        const bytes = await (pdf ? labelsPdf : labelsDocx)(texts.labels.text, values, labels)
        result = { name: `Labels.${format}`, bytes, mime: pdf ? PDF : DOCX, tray: true, summary: `${num(count)} label${count === 1 ? '' : 's'} on ${num(sheets2)} sheet${sheets2 === 1 ? '' : 's'}. Print at actual size (100%), not “fit to page”.` }
      } else if (kind === 'email') {
        result = await zipped('eml', 'email draft', (v) => eml(texts.email, v, dropLines))
      } else if (pdf && kind !== 'word') {
        const some = (v: typeof values) => (kind === 'letter' ? letterPdf(texts.letter, v, dropLines) : certificatePdf(texts.certificate, v, dropLines))
        result = as === 'one' ? { name: `${base}-merged.pdf`, bytes: await some(values), mime: PDF, tray: true, summary: `One PDF with ${rowsText(count)}, each starting on a new page.` } : await zipped('pdf', 'PDF', (v) => some([v]))
      } else {
        const tpl = kind === 'word' ? template : await readTemplate(await (kind === 'letter' ? letterDocx(texts.letter) : certificateDocx(texts.certificate)))
        if (!tpl) return
        if (as === 'one') result = { name: `${base}-merged.docx`, bytes: await combined(tpl, values, dropLines, pause), mime: DOCX, tray: true, summary: `One Word document with ${rowsText(count)}, each starting on a new page.` }
        else result = await zipped('docx', 'Word file', await rowFiles(tpl, dropLines))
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
            <label className="ds-field">What to make<select value={kind} onChange={(e) => change(() => { setKind(e.target.value as Kind); setChanges({}); setAt(0) })}>{(Object.keys(KINDS) as Kind[]).map((k) => <option key={k} value={k}>{KINDS[k]}</option>)}</select></label>
            {kind === 'word' && <>{docs.length > 0 ? <label className="ds-field">Word template<select value={wordFile?.id ?? ''} onChange={(e) => change(() => { setTemplateId(e.target.value); setChanges({}) })}><option value="">Choose a template</option>{docs.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</select></label> : <p className="small">Template: add a Word document (.docx) with a placeholder such as {'{{First name}}'} wherever a value should go.</p>}
            <AddFile onAdd={onAdd} accept=".docx" what="a template" /></>}
            <Second label="Spreadsheet" choices={sheets} first={file.type === 'docx' ? '' : file.id} onAdd={onAdd} what="a spreadsheet" onTable={(t, f) => change(() => { setTable(t); setAt(0); if (f && f.id !== source) { setSource(f.id); setChanges({}) } })} />
          </section>
          {kind !== 'word' && table && (
            <section className="ds-card sh-form" aria-labelledby="mm-text">
              <h3 id="mm-text">{kind === 'labels' ? 'Labels' : 'Words'}</h3>
              <DesignForm kind={kind} text={texts[kind]} columns={table.columns} onText={(t) => change(() => setEdits({ ...edits, [kind]: t }))} />
              {kind === 'labels' && <LabelSettings sheet={sheet} o={labels} onSheet={(id) => change(() => { setSheet(id); if (LAYOUTS[id]) setLabels({ ...labels, layout: LAYOUTS[id], start: Math.min(labels.start || 1, Number(id)) }) })} onChange={(o) => change(() => setLabels(o))} />}
              {(kind === 'letter' || kind === 'certificate') && <button type="button" className="btn ghost sm" onClick={() => void (kind === 'letter' ? letterDocx(texts.letter) : certificateDocx(texts.certificate)).then((b) => download(`${base} template.docx`, b, DOCX))}>Download as a Word template</button>}
              {(kind === 'letter' || kind === 'certificate') && <p className="muted small">Add your logo or fonts to it in Word, then use it as your own template.</p>}
            </section>
          )}
          {ready && table && fields.length > 0 && (
            <section className="ds-card sh-form" aria-labelledby="mm-fields">
              <h3 id="mm-fields">Placeholders</h3>
              {fields.map((f) => <Field key={f} field={f} rules={rules} columns={table.columns} onRule={(r) => change(() => setChanges({ ...changes, [fieldKey(f)]: r }))} />)}
              {kind !== 'labels' && <Tick checked={dropLines} onChange={(v) => change(() => setDropLines(v))}>Close up lines that would be blank, such as an empty second line of an address</Tick>}
              <label className="ds-field">Leave out rows with nothing in<select value={need} onChange={(e) => change(() => { setNeeds(e.target.value); setAt(0) })}><option value="">Don’t leave any out</option>{table.columns.map((c) => <option key={c}>{c}</option>)}</select></label>
            </section>
          )}
        </div>
        <div className="ds-card sh-main">
          {kind === 'word' && read?.error && read.id === wordFile?.id && <p role="alert">{read.error}</p>}
          {!(ready && table) ? (!(kind === 'word' && read?.error) && <div>
            <h3>How it works</h3>
            <ol>
              {kind === 'word' ? <li>In Word, type a placeholder in double curly brackets wherever a value should go: Dear {'{{First name}}'}. Word’s own merge fields work too.</li> : <li>Choose what to make: letters, certificates, labels or email drafts.</li>}
              <li>Choose a CSV or Excel file with one row per person, and column names in the first row.</li>
              <li>{kind === 'word' ? 'Check a few rows here, then make one Word file per row, or one document to print.' : 'Change the words, check a few rows here, then download.'}</li>
            </ol>
            <p className="muted small">{kind !== 'word' || template ? 'Next: choose the spreadsheet.' : table ? 'The spreadsheet is ready. Choose the template.' : 'Nothing is sent to anyone, by email or otherwise.'}</p>
          </div>) : <>
            <p className="sh-count" role="status">{rowsText(count)} to make{chosen!.left ? `; ${num(chosen!.left)} left out with nothing in ${need}` : ''}{chosen!.blank ? `; ${num(chosen!.blank)} empty ${chosen!.blank === 1 ? 'row' : 'rows'} ignored` : ''}.</p>
            <h3>Checks</h3>
            {checks.length || (kind === 'word' && template!.notes.length) || (named && (names!.repeats || names!.blanks)) ? <ul className="mm-checks">
              {checks.map((c) => <li key={c.text} className={`mm-${c.level}`}><b>{c.level === 'stop' ? 'To fix' : c.level === 'warn' ? 'Check' : 'Note'}</b> {c.text}</li>)}
              {named && names!.repeats > 0 && <li className="mm-warn"><b>Check</b> {num(names!.repeats)} file name{names!.repeats === 1 ? '' : 's'} would repeat, so a number is added.</li>}
              {named && names!.blanks > 0 && <li className="mm-warn"><b>Check</b> {rowsText(names!.blanks)} {names!.blanks === 1 ? 'has' : 'have'} nothing in {by}, so the row number is used in the file name.</li>}
              {kind === 'word' && template!.notes.map((n) => <li key={n} className="mm-info"><b>Note</b> {n}</li>)}
            </ul> : <p className="sh-ok">Every placeholder has a column, and no values are missing.</p>}
            {count > 0 && <>
              <h3 id="mm-prev">Preview</h3>
              {kind === 'labels' ? (badSheet ? <p className="dr-warn small" role="note">{badSheet}</p> : tools && reader && <>
                <p className="sh-pager"><button type="button" className="btn ghost sm" disabled={page <= 0} onClick={() => setAt(page - 1)}>Previous</button> <span role="status">Sheet {num(page + 1)} of {num(sheets2)}</span> <button type="button" className="btn ghost sm" disabled={page >= sheets2 - 1} onClick={() => setAt(page + 1)}>Next</button></p>
                <LabelSheet text={slowTexts.labels.text} rows={chosen!.rows.map(reader)} o={labels} sheet={page} measure={tools.measure} />
                <p className="muted small">The outlines are only printed if you tick that option. Measurements are for common A4 sheets: check them against your pack, and test on plain paper first.</p>
              </>) : <>
              <p className="sh-pager"><button type="button" className="btn ghost sm" disabled={at <= 0} onClick={() => setAt(at - 1)}>Previous</button> <span role="status">Row {num(row! + 1)} ({num(Math.min(at, count - 1) + 1)} of {num(count)})</span> <button type="button" className="btn ghost sm" disabled={at >= count - 1} onClick={() => setAt(at + 1)}>Next</button></p>
              {kind === 'email' && reader ? <div className="mm-page" tabIndex={0} role="region" aria-labelledby="mm-prev">
                <p><b>To:</b> {addresses(fillText(slowTexts.email.to, reader(row!), false)).list.join(', ') || 'nobody yet'}</p>
                <p><b>Subject:</b> {fillText(slowTexts.email.subject, reader(row!), false) || 'none yet'}</p><hr />
                <p>{fillText(slowTexts.email.body, reader(row!), dropLines)}</p>
              </div> : <div className="mm-page" tabIndex={0} role="region" aria-labelledby="mm-prev">
                {lines.map((l, i) => <p key={i} className={l.part === 'body' ? undefined : 'mm-edge'}>{l.part !== 'body' && <span className="sr-only">{l.part === 'note' ? 'Note' : l.part === 'header' ? 'Header' : 'Footer'}: </span>}{l.runs.map((r, k) => (r.value ? <mark key={k}>{r.text}</mark> : <span key={k}>{r.text}</span>))}</p>)}
              </div>}
              {kind !== 'email' && <p className="muted small">This shows the words only, with your data marked. The {kind === 'word' ? 'Word files keep the template’s fonts, tables, pictures and layout' : 'files are laid out as a page'}.</p>}
              </>}
              <h3>Make them</h3>
              <fieldset className="sh-pair mm-as"><legend>Files</legend>
                {kind !== 'word' && kind !== 'email' && <label className="ds-field">File type<select value={format} onChange={(e) => change(() => setFormat(e.target.value as 'pdf' | 'docx'))}><option value="pdf">PDF</option><option value="docx">Word</option></select></label>}
                {kind !== 'labels' && kind !== 'email' && <>
                  <label className="dr-inline"><input type="radio" name="mm-as" checked={as === 'files'} onChange={() => change(() => setAs('files'))} /> <span>One {pdf ? 'PDF' : 'Word file'} per row, in a zip</span></label>
                  <label className="dr-inline"><input type="radio" name="mm-as" checked={as === 'one'} onChange={() => change(() => setAs('one'))} /> <span>One {pdf ? 'PDF' : 'Word document'}, each row on a new page, ready to print</span></label>
                </>}
                {named && <label className="ds-field">Name the files from<select value={by} onChange={(e) => change(() => setNameBy(e.target.value))}><option value="">The row number</option>{table.columns.map((c) => <option key={c}>{c}</option>)}</select><span className="muted small">Such as {names!.names[0]}.{kind === 'email' ? 'eml' : pdf ? 'pdf' : 'docx'}</span></label>}
              </fieldset>
              {kind === 'word' && <p className="muted small">For PDFs that look like your template, make one document, open it in Word and save it as a PDF.</p>}
              {kind === 'email' && <p className="muted small">Each draft is an .eml file you open in your mail app, check and send yourself. Outlook and Thunderbird open them ready to send. Some apps, and some versions of the new Outlook, show them as received messages instead, so try one first.</p>}
              {kind === 'word' && as === 'one' && cannot && <p className="dr-warn small" role="note">{cannot}</p>}
              {kind === 'word' && as === 'one' && !cannot && pageTotals && <p className="muted small">{pageTotals === 'each' ? 'Page totals (“Page 1 of 2”) count each person’s own pages in Word. LibreOffice doesn’t have that field, so it leaves the total out.' : 'Page totals (“Page 1 of 2”) will count the whole document, because this template has more than one section. Make one file per row if they matter.'}</p>}
              {count > MAX_ROWS && <p className="dr-warn small" role="note">That’s more than {num(MAX_ROWS)} rows, which is more than a browser tab can hold safely. Split the spreadsheet first, in the Spreadsheet workbench.</p>}
              {big && <p className="dr-warn small" role="note">A template this size for every row would make a zip of about {num(Math.round((template!.size * count) / 1048576))} MB. Make one document instead, which holds each picture once, or use smaller pictures in the template.</p>}
              <div className="dr-done-actions">
                <button type="button" className="btn primary" disabled={blocked || progress !== null} onClick={() => void make()}>{progress === null ? (kind === 'labels' ? 'Make the labels' : kind === 'email' ? `Make ${num(count)} email draft${count === 1 ? '' : 's'}` : as === 'files' ? `Make ${num(count)} ${pdf ? 'PDF' : 'Word file'}${count === 1 ? '' : 's'}` : pdf ? 'Make the PDF' : 'Make the document') : `Making them: ${num(progress)} of ${num(count)}`}</button>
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
              <p className="muted small">Nothing is sent to anyone. Read a few of the finished files before you post or email them.</p>
            </>}
          </>}
        </div>
      </div>
    </section>
  )
}
