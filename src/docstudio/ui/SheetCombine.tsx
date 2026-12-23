'use client'
/**
 * Spreadsheet workbench: work with a second file, take one apart, and summarise (handoff §9). Results open beside the
 * table and never change it; each can be downloaded or added to the reader's files for the next step.
 */
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { track } from '@/lib/track'
import { compareTables, matchLists, MAX_SPLIT, MEASURES, mergeTables, safeName, splitTable, summarise, type Measure, type Period } from '../sheet/combine'
import { DEFAULT_NEAR } from '../sheet/duplicates'
import { MAX_ROWS, openSpreadsheet, toCsv, toTable, type Table } from '../sheet/table'
import { outputName } from '../project'
import type { TrayFile } from '../types'
import { download } from './apply'
import { Column, Columns, num, Preview, rowsText, Tick, tooLong, workbook, XLSX } from './sheet-parts'

export type View = { id: string; label: string; table: Table; empty: string }
export type Outcome = {
  id: number; title: string; /** Added to the file's history when it goes back to the tray. */ step: string; /** For the file name. */ suffix: string
  summary: string; notes: string[]; views: View[]
  bars?: { label: string; value: number }[]
  parts?: { name: string; table: Table }[]
}
type Run = (work: () => Promise<Outcome | string>) => void
let ids = 0
const plural = (n: number, one: string) => `${num(n)} ${one}${n === 1 ? '' : 's'}`

/** Read one sheet of a file in the tray. */
async function load(f: TrayFile, sheet: number | null, headers: boolean): Promise<Table> {
  const book = await openSpreadsheet(f.type, f.bytes)
  const g = await book.read(sheet ?? Math.max(0, book.sheets.findIndex((s) => !s.hidden)))
  if (g.rows.length > MAX_ROWS) throw new Error('too many rows')
  return toTable(g.rows, headers)
}

const sheets = (tray: TrayFile[], not: TrayFile) => tray.filter((f) => f.id !== not.id && (f.type === 'csv' || f.type === 'xlsx'))

export function AddFile({ onAdd, many = false, accept = '.csv,.xlsx', what }: { onAdd: (fs: File[]) => void; many?: boolean; accept?: string; what?: string }) {
  const input = useRef<HTMLInputElement>(null)
  return <>
    <button type="button" className="btn ghost sm" onClick={() => input.current?.click()}>Add {what ?? (many ? 'files' : 'a file')} from this device</button>
    <input ref={input} type="file" accept={accept} multiple={many} hidden aria-hidden="true" onChange={(e) => { const fs = [...(e.target.files ?? [])]; e.target.value = ''; if (fs.length) onAdd(fs) }} />
  </>
}

/** Choose the other file (and sheet), and read it. */
export function Second({ label, choices, onAdd, onTable, first = '', what }: { label: string; choices: TrayFile[]; onAdd: (fs: File[]) => void; /** The file to start with. */ first?: string; what?: string; onTable: (t: Table | null, f: TrayFile | null) => void }) {
  const [id, setId] = useState(first)
  const [sheet, setSheet] = useState<number | null>(null)
  const [names, setNames] = useState<{ name: string; hidden: boolean }[]>([])
  const [headers, setHeaders] = useState(true)
  const [error, setError] = useState('')
  const chosen = choices.find((f) => f.id === id) ?? (choices.length === 1 ? choices[0] : undefined)
  const tell = useRef(onTable)
  useEffect(() => { tell.current = onTable })
  useEffect(() => {
    let on = true
    tell.current(null, null)
    if (!chosen) return
    ;(async () => {
      try {
        const book = await openSpreadsheet(chosen.type, chosen.bytes)
        const t = await load(chosen, sheet !== null && sheet < book.sheets.length ? sheet : null, headers)
        if (on) { setNames(book.sheets); setError(''); tell.current(t, chosen) }
      } catch { if (on) setError('That file couldn’t be read, or it has too many rows.') }
    })()
    return () => { on = false }
  }, [chosen, sheet, headers])
  return <>
    {choices.length > 0 ? <label className="ds-field">{label}<select value={chosen?.id ?? ''} onChange={(e) => { setId(e.target.value); setSheet(null) }}><option value="">Choose a file</option>{choices.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</select></label> : <p className="small">{label}: add another CSV or Excel file first.</p>}
    {chosen && names.length > 1 && <label className="ds-field">Its sheet<select value={sheet ?? Math.max(0, names.findIndex((n) => !n.hidden))} onChange={(e) => setSheet(Number(e.target.value))}>{names.map((n, i) => <option key={i} value={i}>{n.name}{n.hidden ? ' (hidden)' : ''}</option>)}</select></label>}
    {chosen && <Tick checked={headers} onChange={setHeaders}>Its first row has the column names</Tick>}
    {error && <p className="dr-error small" role="alert">{error}</p>}
    <AddFile onAdd={onAdd} what={what} />
  </>
}

const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase()

function Match({ table, other, file, onRun, busy }: { table: Table; other: Table; file: TrayFile; onRun: Run; busy: boolean }) {
  const guess = table.columns.find((c) => other.columns.some((x) => same(x, c)))
  const [on, setOn] = useState<[string, string][]>([[guess ?? '', guess ? other.columns.find((x) => same(x, guess))! : '']])
  const [bring, setBring] = useState<string[]>([])
  const [near, setNear] = useState(false)
  const [alike, setAlike] = useState(DEFAULT_NEAR.alike)
  const pairs = on.filter(([a, b]) => table.columns.includes(a) && other.columns.includes(b))
  const ready = pairs.length === on.length
  const run = () => onRun(async () => {
    const r = matchLists(table, other, { on: pairs, bring, near: near ? { ...DEFAULT_NEAR, alike } : null })
    if (!r) return 'Stopped: many of these values share the same text, so comparing them all at this likeness would take too long. Choose a higher likeness, or match on a column that tells rows apart.'
    const found = r.exact + r.nearly
    return {
      id: ++ids, title: `Matched with ${file.name}`, step: 'Matched', suffix: 'matched', notes: r.notes,
      summary: `${num(found)} of ${rowsText(table.rows.length)} here ${found === 1 ? 'has' : 'have'} a match${near ? `: ${num(r.exact)} exact, ${num(r.nearly)} by likeness` : ''}. ${rowsText(r.onlyRight.rows.length)} ${r.onlyRight.rows.length === 1 ? 'is' : 'are'} only in ${file.name}.`,
      views: [
        { id: 'all', label: 'Every row here', table: r.all, empty: 'This table has no rows.' },
        { id: 'matched', label: 'Matched', table: r.matched, empty: 'Nothing matched.' },
        { id: 'left', label: 'Only here', table: r.onlyLeft, empty: 'Every row here has a match.' },
        { id: 'right', label: 'Only in the other list', table: r.onlyRight, empty: 'Every row there was matched.' },
      ],
    }
  })
  return <>
    {on.map(([a, b], i) => (
      <fieldset key={i} className="sh-pair"><legend>{i ? 'And' : 'Rows match when'}</legend>
        <Column columns={table.columns} value={table.columns.includes(a) ? a : ''} onChange={(v) => setOn(on.map((p, k) => (k === i ? [v, p[1] || other.columns.find((x) => same(x, v)) || ''] : p)))} label="This column here" />
        <Column columns={other.columns} value={other.columns.includes(b) ? b : ''} onChange={(v) => setOn(on.map((p, k) => (k === i ? [p[0], v] : p)))} label="Is the same as this one there" />
        {i > 0 && <button type="button" className="linkish small" onClick={() => setOn(on.filter((_, k) => k !== i))}>Remove this pair</button>}
      </fieldset>
    ))}
    {on.length < 4 && <button type="button" className="linkish small" onClick={() => setOn([...on, ['', '']])}>Also match on another column</button>}
    <Columns columns={other.columns} value={bring} onChange={(v) => setBring(v ?? [])} label="Bring these columns across" />
    <Tick checked={near} onChange={setNear}>Match near values too, such as typing slips</Tick>
    {near && <label className="ds-field">How alike<select value={alike} onChange={(e) => setAlike(Number(e.target.value))}><option value={0.95}>95%</option><option value={0.9}>90%</option><option value={0.85}>85% (a good start)</option><option value={0.8}>80%</option></select></label>}
    <p className="muted small">Capitals and extra spaces are ignored.{near ? ' A Match column shows how alike each near match is.' : ''}</p>
    <button type="button" className="btn primary sm" disabled={!ready || busy} onClick={run}>{busy ? 'Matching…' : 'Match the lists'}</button>
  </>
}

function Compare({ table, other, file, onRun, busy }: { table: Table; other: Table; file: TrayFile; onRun: Run; busy: boolean }) {
  const shared = table.columns.filter((c) => other.columns.some((x) => same(x, c)))
  const [on, setOn] = useState<string[]>(shared.slice(0, 1))
  const [older, setOlder] = useState(true)
  const [loose, setLoose] = useState(false)
  const keys = on.filter((c) => shared.includes(c))
  const run = () => onRun(async () => {
    const r = compareTables(older ? other : table, older ? table : other, keys, { loose })
    return {
      id: ++ids, title: `Compared with ${file.name}`, step: 'Compared', suffix: 'changes', notes: r.notes,
      summary: r.changedRows || r.added.rows.length || r.removed.rows.length ? `${rowsText(r.changedRows)} changed, ${num(r.added.rows.length)} added, ${num(r.removed.rows.length)} removed, ${num(r.same)} the same.` : `No differences in ${rowsText(r.same)}.`,
      views: [
        { id: 'changed', label: 'Changed', table: r.changed, empty: 'No row in both versions changed.' },
        { id: 'added', label: 'Added', table: r.added, empty: 'No rows were added.' },
        { id: 'removed', label: 'Removed', table: r.removed, empty: 'No rows were removed.' },
      ],
    }
  })
  if (!shared.length) return <p className="dr-warn small" role="note">These two files have no column names in common, so they can’t be compared. Check that the first row holds the names.</p>
  return <>
    <label className="ds-field">Which is older?<select value={older ? 'there' : 'here'} onChange={(e) => setOlder(e.target.value === 'there')}><option value="there">{file.name}</option><option value="here">The table on this page</option></select></label>
    <Columns columns={shared} value={keys} onChange={(v) => setOn(v ?? [])} label="What identifies a row, such as an ID" />
    <Tick checked={loose} onChange={setLoose}>Ignore capitals and extra spaces in the values</Tick>
    <button type="button" className="btn primary sm" disabled={!keys.length || busy} onClick={run}>{busy ? 'Comparing…' : 'Compare them'}</button>
  </>
}

function Merge({ table, file, choices, onAdd, onRun, busy }: { table: Table; file: TrayFile; choices: TrayFile[]; onAdd: (fs: File[]) => void; onRun: Run; busy: boolean }) {
  const [off, setOff] = useState<string[]>([])
  const [source, setSource] = useState(true)
  const picked = choices.filter((f) => !off.includes(f.id))
  const run = () => onRun(async () => {
    const parts = [{ name: file.name, table }]
    for (const f of picked) {
      try { parts.push({ name: f.name, table: await load(f, null, true) }) } catch { return `${f.name} couldn’t be read, so nothing was merged.` }
      if (parts.reduce((n, p) => n + p.table.rows.length, 0) > MAX_ROWS) return `Together these files have more than ${num(MAX_ROWS)} rows, which is more than a browser tab can hold safely.`
    }
    const r = mergeTables(parts, { source })
    return { id: ++ids, title: `${num(parts.length)} files in one`, step: 'Merged', suffix: 'merged', notes: r.notes, summary: `${rowsText(r.table.rows.length)}, ${plural(r.table.columns.length, 'column')}.`, views: [{ id: 'all', label: 'Merged', table: r.table, empty: 'These files have no rows.' }] }
  })
  return <>
    {choices.length ? <fieldset className="sh-cols"><legend>Add the rows from</legend>{choices.map((f) => <label key={f.id} className="dr-inline"><input type="checkbox" checked={!off.includes(f.id)} onChange={(e) => setOff(e.target.checked ? off.filter((x) => x !== f.id) : [...off, f.id])} /> <span>{f.name}</span></label>)}</fieldset> : <p className="small">Add the other CSV or Excel files first.</p>}
    <AddFile onAdd={onAdd} many />
    <Tick checked={source} onChange={setSource}>Add a column saying which file each row came from</Tick>
    <p className="muted small">Columns are lined up by name, in any order. For Excel files, the first visible sheet is used, and its first row must hold the names.</p>
    <button type="button" className="btn primary sm" disabled={!picked.length || busy} onClick={run}>{busy ? 'Merging…' : 'Merge them'}</button>
  </>
}

function Split({ table, onRun, busy }: { table: Table; onRun: Run; busy: boolean }) {
  const [col, setCol] = useState('')
  const at = table.columns.indexOf(col)
  const parts = useMemo(() => (at >= 0 ? new Set(table.rows.map((r) => r[at].replace(/\s+/g, ' ').trim().toLowerCase())).size : 0), [table, at])
  const run = () => onRun(async () => {
    const list = splitTable(table, col)
    return {
      id: ++ids, title: `Split by ${col}`, step: 'Split', suffix: 'split', notes: [], summary: `${plural(list.length, 'file')}, one for each value of ${col}.`, parts: list,
      views: [{ id: 'list', label: 'Files', table: { columns: ['File', 'Rows'], rows: list.map((p) => [p.name, String(p.table.rows.length)]) }, empty: 'There are no rows to split.' }],
    }
  })
  return <>
    <Column columns={table.columns} value={at >= 0 ? col : ''} onChange={setCol} label="One file for each value of" />
    {at >= 0 && <p className={parts > MAX_SPLIT ? 'small dr-warn' : 'small'} role={parts > MAX_SPLIT ? 'note' : undefined}>{parts > MAX_SPLIT ? `${num(parts)} different values. The most is ${MAX_SPLIT} files, so choose a column with fewer.` : `This makes ${plural(parts, 'file')}.`}</p>}
    <button type="button" className="btn primary sm" disabled={at < 0 || !parts || parts > MAX_SPLIT || busy} onClick={run}>Split it</button>
  </>
}

const JOBS = [['match', 'Match with another list'], ['compare', 'Compare with another version'], ['merge', 'Merge files with the same columns'], ['split', 'Split into one file per value']] as const

export function Combine({ file, tray, table, onAdd, onRun, busy }: { file: TrayFile; tray: TrayFile[]; table: Table; onAdd: (fs: File[]) => void; onRun: Run; busy: boolean }) {
  const [job, setJob] = useState<(typeof JOBS)[number][0]>('match')
  const [second, setSecond] = useState<{ table: Table; file: TrayFile } | null>(null)
  const choices = useMemo(() => sheets(tray, file), [tray, file])
  const pair = job === 'match' || job === 'compare'
  // A new file or sheet starts the form again, so a column that isn't there can't stay chosen.
  const key = second ? `${second.file.id}|${second.table.columns.join('|')}|${table.columns.join('|')}` : ''
  return (
    <div className="sh-form">
      <label className="ds-field">What to do<select value={job} onChange={(e) => setJob(e.target.value as typeof job)}>{JOBS.map(([id, l]) => <option key={id} value={id}>{l}</option>)}</select></label>
      {pair && <Second label={job === 'match' ? 'The other list' : 'The other version'} choices={choices} onAdd={onAdd} onTable={(t, f) => setSecond(t && f ? { table: t, file: f } : null)} />}
      {second && job === 'match' && <Match key={key} table={table} other={second.table} file={second.file} onRun={onRun} busy={busy} />}
      {second && job === 'compare' && <Compare key={key} table={table} other={second.table} file={second.file} onRun={onRun} busy={busy} />}
      {job === 'merge' && <Merge table={table} file={file} choices={choices} onAdd={onAdd} onRun={onRun} busy={busy} />}
      {job === 'split' && <Split table={table} onRun={onRun} busy={busy} />}
    </div>
  )
}

export function Summarise({ table, onRun, busy }: { table: Table; onRun: Run; busy: boolean }) {
  const [by, setBy] = useState<string[]>([])
  const [measure, setMeasure] = useState<Measure>('count')
  const [of, setOf] = useState('')
  const [period, setPeriod] = useState<Period>('value')
  const [order, setOrder] = useState<'biggest' | 'name'>('biggest')
  const picked = by.filter((c) => table.columns.includes(c))
  const value = table.columns.includes(of) ? of : ''
  const dates = useMemo(() => picked.some((c) => { const i = table.columns.indexOf(c); return table.rows.slice(0, 500).some((r) => /^\d{4}-\d{2}-\d{2}/.test(r[i])) }), [picked, table])
  const run = () => onRun(async () => {
    const s = summarise(table, { by: picked, measure, of: value, period: dates ? period : 'value', order })
    return { id: ++ids, title: s.title, step: 'Summarised', suffix: 'summary', notes: s.notes, summary: `${plural(s.table.rows.length, 'group')} from ${rowsText(table.rows.length)}.`, bars: s.bars, views: [{ id: 'all', label: 'Summary', table: s.table, empty: 'There are no rows to summarise.' }] }
  })
  return (
    <div className="sh-form">
      <Columns columns={table.columns} value={picked} onChange={(v) => { setBy((v ?? []).slice(0, 3)); setPeriod('value') }} label="Group by (up to three)" />
      {dates && <label className="ds-field">Group dates by<select value={period} onChange={(e) => { setPeriod(e.target.value as Period); if (e.target.value !== 'value') setOrder('name') }}><option value="value">The exact date</option><option value="month">Month</option><option value="year">Year</option></select></label>}
      <label className="ds-field">Work out<select value={measure} onChange={(e) => setMeasure(e.target.value as Measure)}>{MEASURES.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}</select></label>
      {measure !== 'count' && <Column columns={table.columns} value={value} onChange={setOf} label="Of the numbers in" />}
      <label className="ds-field">Order<select value={order} onChange={(e) => setOrder(e.target.value as typeof order)}><option value="biggest">Biggest first</option><option value="name">By name or date</option></select></label>
      <button type="button" className="btn primary sm" disabled={!picked.length || (measure !== 'count' && !value) || busy} onClick={run}>Summarise</button>
      <p className="muted small">Numbers can have £, commas, a % sign or brackets for negatives.</p>
    </div>
  )
}

const BARS = 20
/** Horizontal bars, one hue, each with its value. The table under it holds the same figures, so it's hidden from screen readers. */
function Bars({ bars }: { bars: { label: string; value: number }[] }) {
  const shown = bars.slice(0, BARS)
  const low = Math.min(0, ...shown.map((b) => b.value))
  const span = Math.max(0, ...shown.map((b) => b.value)) - low || 1
  return (
    <figure className="sh-bars">
      <figcaption>{bars.length > BARS ? `The first ${BARS} of ${num(bars.length)} groups. All of them are in the table below.` : <span className="sr-only">Bar chart. The same figures are in the table below.</span>}</figcaption>
      <div aria-hidden="true">{shown.map((b, i) => (
        <div key={i} className="sh-bar" title={`${b.label}: ${b.value.toLocaleString('en-GB', { maximumFractionDigits: 2 })}`}>
          <span className="sh-bar-l">{b.label}</span>
          <span className="sh-bar-t"><span className={b.value < 0 ? 'neg' : undefined} style={{ left: `${((Math.min(0, b.value) - low) / span) * 100}%`, width: `${(Math.abs(b.value) / span) * 100}%` }} /></span>
          <span className="sh-bar-v">{b.value.toLocaleString('en-GB', { maximumFractionDigits: 2 })}</span>
        </div>
      ))}</div>
    </figure>
  )
}

export function OutcomeView({ outcome, name, onOutput, onClose }: { outcome: Outcome; name: string; onOutput: (f: File) => void; onClose: () => void }) {
  const [view, setView] = useState(outcome.views[0].id)
  const [page, setPage] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [sent, setSent] = useState<string[]>([])
  const heading = useRef<HTMLHeadingElement>(null)
  const tabs = useId()
  useEffect(() => heading.current?.focus(), [])
  const v = outcome.views.find((x) => x.id === view)!
  const { parts, views } = outcome
  const base = views.length > 1 ? `${outcome.suffix}-${safeName(v.label).toLowerCase().replace(/\s+/g, '-')}` : outcome.suffix
  const long = useMemo(() => (parts ? parts.some((p) => tooLong(p.table)) : views.some((x) => tooLong(x.table))), [parts, views])
  const job = (work: () => Promise<void>) => async () => { setBusy(true); setError(''); try { await work() } catch { setError('The file couldn’t be made. It may be too large for this browser tab.') } setBusy(false) }
  const save = (out: string, data: string | Uint8Array, type: string) => { download(out, data, type); track('docstudio_output_downloaded', { module: 'sheet' }) }
  const zip = (as: 'csv' | 'xlsx') => job(async () => {
    const { default: JSZip } = await import('jszip')
    const z = new JSZip()
    for (const p of parts!) z.file(`${p.name}.${as}`, as === 'csv' ? toCsv(p.table) : await workbook([{ name: 'Data', table: p.table }], p.name))
    save(outputName(name, outcome.suffix, '.zip'), await z.generateAsync({ type: 'uint8array', compression: 'DEFLATE' }), 'application/zip')
  })
  return (
    <div>
      <h3 ref={heading} tabIndex={-1}>{outcome.title}</h3>
      <p>{outcome.summary}</p>
      {outcome.notes.length > 0 && <ul className="ds-notes">{outcome.notes.map((x) => <li key={x}>{x}</li>)}</ul>}
      {outcome.bars && outcome.bars.length > 1 && <Bars bars={outcome.bars} />}
      {views.length > 1 && <div id={tabs} className="dr-tabs sh-tabs" role="group" aria-label="Results">{views.map((x) => <button key={x.id} type="button" aria-pressed={x.id === view} className={x.id === view ? 'on' : undefined} onClick={() => { setView(x.id); setPage(0) }}>{x.label} ({num(x.table.rows.length)})</button>)}</div>}
      {v.table.rows.length ? <Preview columns={v.table.columns} rows={v.table.rows} page={page} onPage={setPage} label={`${outcome.title}: ${v.label}`} /> : <p>{v.empty}</p>}
      <div className="dr-done-actions">
        {parts ? <>
          <button type="button" className="btn primary sm" disabled={busy || long} onClick={zip('xlsx')}>Download as Excel files (zip)</button>
          <button type="button" className="btn primary sm" disabled={busy} onClick={zip('csv')}>Download as CSV files (zip)</button>
        </> : <>
          <button type="button" className="btn primary sm" disabled={busy || long} onClick={job(async () => save(outputName(name, outcome.suffix, '.xlsx'), await workbook(views.map((x) => ({ name: x.label, table: x.table })), name), XLSX))}>Download Excel{views.length > 1 ? ', a sheet for each' : ''}</button>
          <button type="button" className="btn ghost sm" disabled={busy || !v.table.rows.length} onClick={() => save(outputName(name, base, '.csv'), toCsv(v.table), 'text/csv')}>Download {views.length > 1 ? `“${v.label}” as ` : ''}CSV</button>
          <button type="button" className="btn ghost sm" disabled={busy || !v.table.rows.length || sent.includes(v.id)} onClick={() => { onOutput(new File([toCsv(v.table)], outputName(name, base, '.csv'), { type: 'text/csv' })); setSent([...sent, v.id]) }}>{sent.includes(v.id) ? 'Added to your files' : `Add ${views.length > 1 ? `“${v.label}”` : 'it'} to your files`}</button>
        </>}
        <button type="button" className="btn ghost sm" onClick={onClose}>Back to the table</button>
      </div>
      {long && <p className="small dr-warn" role="note">A cell holds more than 32,767 characters, which is more than Excel allows. Use CSV.</p>}
      {error && <p className="dr-error" role="alert">{error}</p>}
    </div>
  )
}
