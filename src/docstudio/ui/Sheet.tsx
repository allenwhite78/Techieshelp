'use client'
/**
 * Spreadsheet workbench (handoff §9): tidy, standardise and de-duplicate a CSV or one sheet of a workbook. Each change
 * is a step in a recipe that can be undone, saved and run again on another file. Everything happens in this tab.
 */
import { useDeferredValue, useEffect, useId, useMemo, useRef, useState } from 'react'
import { track } from '@/lib/track'
import { outputName } from '../project'
import { DEFAULT_NEAR, nearDuplicates, type NearGroup, type NearOptions } from '../sheet/duplicates'
import { leftBehind, type TextStyle } from '../sheet/redact'
import { redactedStep } from '../bundle'
import { describe, findRegex, readRecipe, recipeFileName, recipeJson, reusable, runRecipe, toRecipe, type Recipe, type Step, type StepResult } from '../sheet/recipe'
import { DATE_OUT, dateEvidence, KINDS, PHONE_OUT, standardise, type DateOrder, type DateOut, type Kind, type PhoneOut } from '../sheet/standardise'
import { countFormulas, MAX_ROWS, openSpreadsheet, toCsv, toTable, type Grid, type Loaded, type Table } from '../sheet/table'
import type { TrayFile } from '../types'
import { download } from './apply'
import { Column, Columns, num, Preview, rowsText, Tick, tooLong, workbook, XLSX } from './sheet-parts'
import { Combine, OutcomeView, Summarise, type Outcome } from './SheetCombine'

type TidyId = 'trim' | 'replace' | 'case' | 'split' | 'join' | 'fill' | 'empty' | 'rename' | 'remove'
const TIDY: { id: TidyId; label: string }[] = [
  { id: 'trim', label: 'Trim spaces' }, { id: 'replace', label: 'Find and replace' }, { id: 'case', label: 'Change capitals' }, { id: 'split', label: 'Split a column' }, { id: 'join', label: 'Join columns' },
  { id: 'fill', label: 'Fill down' }, { id: 'empty', label: 'Remove empty rows or columns' }, { id: 'rename', label: 'Rename a column' }, { id: 'remove', label: 'Remove columns' },
]
const DELIMITERS: [string, string][] = [[',', 'Comma'], [' ', 'Space'], [';', 'Semicolon'], ['-', 'Hyphen'], ['/', 'Slash'], ['|', 'Bar (|)'], ['\n', 'Line break']]

function Tidy({ table, onAdd }: { table: Table; onAdd: (s: Step) => void }) {
  const [kind, setKind] = useState<TidyId>('trim')
  const [cols, setCols] = useState<string[] | null>(null)
  const [col, setCol] = useState('')
  const [text, setText] = useState('')
  const [find, setFind] = useState('')
  const [opt, setOpt] = useState({ pattern: false, matchCase: false, whole: false, keep: false, rows: true, cols: false })
  const [to, setTo] = useState<'upper' | 'lower' | 'sentence'>('sentence')
  const [by, setBy] = useState(',')
  const [glue, setGlue] = useState(' ')
  const columns = table.columns
  const picked = cols?.filter((c) => columns.includes(c)) ?? null
  const one = columns.includes(col) ? col : ''
  const choose = (k: TidyId) => { setKind(k); setCols(k === 'trim' || k === 'replace' ? null : []); setText('') }

  const step: Step | null = kind === 'trim' ? (picked === null || picked.length ? { type: 'trim', cols: picked } : null)
    : kind === 'replace' ? (find && (picked === null || picked.length) ? { type: 'replace', cols: picked, find, with: text, pattern: opt.pattern, matchCase: opt.matchCase, whole: opt.whole } : null)
    : kind === 'case' ? (picked?.length ? { type: 'case', cols: picked, to } : null)
    : kind === 'split' ? (one && by ? { type: 'split', col: one, by, keep: opt.keep } : null)
    : kind === 'join' ? (picked && picked.length > 1 ? { type: 'join', cols: picked, by: glue, name: text.trim() || picked.join(' and '), keep: opt.keep } : null)
    : kind === 'fill' ? (picked?.length ? { type: 'fill', cols: picked } : null)
    : kind === 'empty' ? (opt.rows || opt.cols ? { type: 'empty', rows: opt.rows, cols: opt.cols } : null)
    : kind === 'rename' ? (one && text.trim() ? { type: 'rename', col: one, to: text } : null)
    : picked?.length ? { type: 'remove', cols: picked } : null
  const problem = step?.type === 'replace' ? findRegex(step) : null

  return (
    <form className="sh-form" onSubmit={(e) => { e.preventDefault(); if (step && typeof problem !== 'string') onAdd(step) }}>
      <label className="ds-field">What to do<select value={kind} onChange={(e) => choose(e.target.value as TidyId)}>{TIDY.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}</select></label>
      {kind === 'replace' && <>
        <label className="ds-field">Find<input value={find} onChange={(e) => setFind(e.target.value)} spellCheck={false} /></label>
        <label className="ds-field">Replace with<input value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} placeholder="Leave empty to remove it" /></label>
        <Tick checked={opt.matchCase} onChange={(v) => setOpt({ ...opt, matchCase: v })}>Match capitals</Tick>
        <Tick checked={opt.whole} onChange={(v) => setOpt({ ...opt, whole: v })}>Whole cell only</Tick>
        <Tick checked={opt.pattern} onChange={(v) => setOpt({ ...opt, pattern: v })}>It’s a pattern (regular expression; $1 puts back a group)</Tick>
        {typeof problem === 'string' && <p className="dr-error small" role="alert">{problem}</p>}
      </>}
      {kind === 'case' && <label className="ds-field">Change to<select value={to} onChange={(e) => setTo(e.target.value as typeof to)}><option value="sentence">Sentence case</option><option value="upper">CAPITALS</option><option value="lower">lower case</option></select></label>}
      {kind === 'case' && <p className="muted small">For people’s names, use Standardise instead: it handles O’Brien and McDonald.</p>}
      {(kind === 'split' || kind === 'rename') && <Column columns={columns} value={one} onChange={setCol} />}
      {kind === 'split' && <>
        <label className="ds-field">Split at<select value={by} onChange={(e) => setBy(e.target.value)}>{DELIMITERS.map(([v, l]) => <option key={l} value={v}>{l}</option>)}</select></label>
        <Tick checked={opt.keep} onChange={(v) => setOpt({ ...opt, keep: v })}>Keep the original column</Tick>
      </>}
      {kind === 'rename' && <label className="ds-field">New name<input value={text} onChange={(e) => setText(e.target.value)} /></label>}
      {['trim', 'replace'].includes(kind) && <Columns columns={columns} value={picked} onChange={setCols} every />}
      {['case', 'join', 'fill', 'remove'].includes(kind) && <Columns columns={columns} value={picked ?? []} onChange={setCols} />}
      {kind === 'join' && <>
        <label className="ds-field">Put between them<select value={glue} onChange={(e) => setGlue(e.target.value)}><option value=" ">A space</option><option value=", ">A comma and a space</option><option value="-">A hyphen</option><option value="">Nothing</option></select></label>
        <label className="ds-field">Name of the new column<input value={text} onChange={(e) => setText(e.target.value)} placeholder={picked && picked.length > 1 ? picked.join(' and ') : ''} /></label>
        <Tick checked={opt.keep} onChange={(v) => setOpt({ ...opt, keep: v })}>Keep the original columns</Tick>
      </>}
      {kind === 'fill' && <p className="muted small">Each empty cell takes the value above it. Useful after merged cells or grouped reports.</p>}
      {kind === 'empty' && <>
        <Tick checked={opt.rows} onChange={(v) => setOpt({ ...opt, rows: v })}>Empty rows</Tick>
        <Tick checked={opt.cols} onChange={(v) => setOpt({ ...opt, cols: v })}>Empty columns (a heading but no values)</Tick>
      </>}
      <button type="submit" className="btn primary sm" disabled={!step || typeof problem === 'string'}>Add this step</button>
    </form>
  )
}

function Standardise({ table, onAdd }: { table: Table; onAdd: (s: Step) => void }) {
  const [col, setCol] = useState('')
  const [kind, setKind] = useState<Kind>('date')
  const [order, setOrder] = useState<DateOrder | ''>('')
  const [dateOut, setDateOut] = useState<DateOut>('iso')
  const [phoneOut, setPhoneOut] = useState<PhoneOut>('national')
  const at = table.columns.indexOf(col)
  const evidence = useMemo(() => (kind === 'date' && at >= 0 ? dateEvidence(table.rows.map((r) => r[at])) : null), [table, at, kind])
  // Never guess: with no proof either way, the reader says which order the column uses.
  const unsure = !!evidence && !evidence.order && (evidence.ambiguous > 0 || evidence.dmy > 0)
  const used: DateOrder | '' = order || evidence?.order || (unsure ? '' : 'dmy')
  const samples = useMemo(() => {
    if (at < 0 || (kind === 'date' && !used)) return []
    const seen = new Set<string>()
    const out: { from: string; to: string; ok: boolean }[] = []
    for (const r of table.rows) {
      const v = r[at]
      if (!v.trim() || seen.has(v)) continue
      seen.add(v)
      const f = standardise(kind, v, { order: used || 'dmy', dateOut, phoneOut })
      if (!f.ok || f.value !== v) out.push({ from: v, to: f.ok ? f.value : f.why, ok: f.ok })
      if (out.length === 4 || seen.size > 2000) break
    }
    return out
  }, [table, at, kind, used, dateOut, phoneOut])

  return (
    <form className="sh-form" onSubmit={(e) => { e.preventDefault(); if (at >= 0 && (kind !== 'date' || used)) onAdd({ type: 'standardise', col, kind, ...(kind === 'date' ? { order: used || 'dmy', dateOut } : {}), ...(kind === 'phone' ? { phoneOut } : {}) }) }}>
      <Column columns={table.columns} value={at >= 0 ? col : ''} onChange={(c) => { setCol(c); setOrder('') }} />
      <label className="ds-field">It holds<select value={kind} onChange={(e) => setKind(e.target.value as Kind)}>{KINDS.map((k) => <option key={k.id} value={k.id}>{k.label}</option>)}</select></label>
      {kind === 'date' && <>
        <label className="ds-field">Dates such as 03/04/2026 mean<select value={used} onChange={(e) => setOrder(e.target.value as DateOrder)}>{!used && <option value="">Choose</option>}<option value="dmy">3 April (day first)</option><option value="mdy">March 4 (month first)</option></select></label>
        {evidence?.order && <p className="small sh-note">{evidence.order === 'dmy' ? 'Day first' : 'Month first'}, because {num(evidence[evidence.order])} date{evidence[evidence.order] === 1 ? '' : 's'} in this column can’t be read the other way.{order && order !== evidence.order ? ' You’ve chosen the other order, so those will be left as they are.' : ''}</p>}
        {unsure && <p className="small dr-warn" role="note">{evidence!.dmy && evidence!.mdy ? `This column mixes both orders: ${num(evidence!.dmy)} can only be day first and ${num(evidence!.mdy)} only month first.` : 'Nothing in this column shows which order it uses.'}{evidence!.ambiguous ? ` ${num(evidence!.ambiguous)} could be read either way, such as ${evidence!.example}.` : ''} Check with whoever made the file.</p>}
        <label className="ds-field">Write them as<select value={dateOut} onChange={(e) => setDateOut(e.target.value as DateOut)}>{DATE_OUT.map((d) => <option key={d.id} value={d.id}>{d.label}</option>)}</select></label>
        <p className="muted small">Two-digit years follow Excel: 00 to 29 are the 2000s, 30 to 99 the 1900s.</p>
      </>}
      {kind === 'phone' && <label className="ds-field">Write them as<select value={phoneOut} onChange={(e) => setPhoneOut(e.target.value as PhoneOut)}>{PHONE_OUT.map((d) => <option key={d.id} value={d.id}>{d.label}</option>)}</select></label>}
      {samples.length > 0 && <div className="sh-samples"><p className="small"><b>For example</b></p><ul>{samples.map((s, i) => <li key={i}><span>{s.from}</span> <span aria-hidden="true">→</span><span className="sr-only"> becomes </span> {s.ok ? <b>{s.to}</b> : <span className="muted">left as it is: {s.to}</span>}</li>)}</ul></div>}
      {at >= 0 && !samples.length && (kind !== 'date' || used) && <p className="muted small">Nothing to change: this column already looks like that.</p>}
      <p className="muted small">Anything that doesn’t fit is left as it was and listed.</p>
      <button type="submit" className="btn primary sm" disabled={at < 0 || (kind === 'date' && !used)}>Add this step</button>
    </form>
  )
}

function Duplicates({ table, onAdd, onReview, busy }: { table: Table; onAdd: (s: Step) => void; onReview: (cols: string[], o: NearOptions) => void; busy: boolean }) {
  const [near, setNear] = useState(false)
  const [cols, setCols] = useState<string[] | null>(null)
  const [keep, setKeep] = useState<'first' | 'last'>('first')
  const [ignoreCase, setIgnoreCase] = useState(true)
  const [o, setO] = useState<NearOptions>(DEFAULT_NEAR)
  const name = useId()
  const picked = near ? (cols ?? []).filter((c) => table.columns.includes(c)) : cols?.filter((c) => table.columns.includes(c)) ?? null
  const ready = picked === null || picked.length > 0
  return (
    <form className="sh-form" onSubmit={(e) => { e.preventDefault(); if (!ready) return; if (near) onReview(picked ?? [], o); else onAdd({ type: 'dedupe', cols: picked, keep, ignoreCase }) }}>
      <fieldset className="sh-cols"><legend>Find</legend>
        <label className="dr-inline"><input type="radio" name={name} checked={!near} onChange={() => setNear(false)} /> <span>Exact duplicates</span></label>
        <label className="dr-inline"><input type="radio" name={name} checked={near} onChange={() => setNear(true)} /> <span>Near duplicates, such as typing slips (you check them first)</span></label>
      </fieldset>
      <Columns columns={table.columns} value={picked} onChange={setCols} label="Rows are the same when these match" every={!near} />
      {near ? <>
        <label className="ds-field">How alike<select value={o.alike} onChange={(e) => setO({ ...o, alike: Number(e.target.value) })}><option value={0.95}>95%: one slip in a long value</option><option value={0.9}>90%</option><option value={0.85}>85% (a good start)</option><option value={0.8}>80%</option><option value={0.7}>70%: finds more, with more false matches</option></select></label>
        <Tick checked={o.anyOrder} onChange={(v) => setO({ ...o, anyOrder: v })}>Words in any order (Smith, Jo and Jo Smith)</Tick>
        <Tick checked={o.business} onChange={(v) => setO({ ...o, business: v })}>Treat Ltd as Limited, and &amp; as and</Tick>
      </> : <>
        <label className="ds-field">Keep<select value={keep} onChange={(e) => setKeep(e.target.value as 'first' | 'last')}><option value="first">The first of each</option><option value="last">The last of each</option></select></label>
        <Tick checked={ignoreCase} onChange={setIgnoreCase}>Ignore capitals</Tick>
      </>}
      <button type="submit" className="btn primary sm" disabled={!ready || busy}>{near ? (busy ? 'Looking…' : 'Find near duplicates') : 'Add this step'}</button>
      {near && <p className="muted small">Rules, not AI: it counts how many letters differ.</p>}
    </form>
  )
}

function RedactColumns({ table, onAdd }: { table: Table; onAdd: (s: Step) => void }) {
  const [cols, setCols] = useState<string[]>([])
  const [how, setHow] = useState<'whole' | 'rules'>('whole')
  const [style, setStyle] = useState<TextStyle>('tag')
  const name = useId()
  const picked = cols.filter((c) => table.columns.includes(c))
  return (
    <form className="sh-form" onSubmit={(e) => { e.preventDefault(); if (picked.length) { onAdd({ type: 'redact', cols: picked, how, style }); setCols([]) } }}>
      <Columns columns={table.columns} value={picked} onChange={(v) => setCols(v ?? [])} />
      <fieldset className="sh-cols"><legend>Take out</legend>
        <label className="dr-inline"><input type="radio" name={name} checked={how === 'whole'} onChange={() => setHow('whole')} /> <span>Everything in these columns</span></label>
        <label className="dr-inline"><input type="radio" name={name} checked={how === 'rules'} onChange={() => setHow('rules')} /> <span>Only personal details and secrets found in them</span></label>
      </fieldset>
      {how === 'rules' && <p className="small dr-warn" role="note">Rules find emails, phone numbers, postcodes, UK identifiers, bank and card numbers and secrets. They don’t find names, and can miss unusual formats, so check the result.</p>}
      <label className="ds-field">Put in their place<select value={style} onChange={(e) => setStyle(e.target.value as TextStyle)}><option value="tag">[REDACTED]</option><option value="placeholder">Numbered, so repeats show: [NAME-1]</option><option value="bar">A solid bar</option></select></label>
      <button type="submit" className="btn primary sm" disabled={!picked.length}>Redact</button>
      <p className="muted small">To use your own lists of names, add the result to your files and open it in the Redact module.</p>
    </form>
  )
}

const SHOWN = 100
/** Near duplicates, group by group. Nothing is ticked until the reader ticks it. */
function Review({ table, groups, cols, onRemove, onClose }: { table: Table; groups: NearGroup[]; cols: string[]; onRemove: (rows: number[]) => void; onClose: () => void }) {
  const [off, setOff] = useState<Set<number>>(() => new Set())
  const key = cols.map((c) => table.columns.indexOf(c))
  const others = table.columns.map((_, i) => i).filter((i) => !key.includes(i)).slice(0, 4)
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => heading.current?.focus(), [])
  const whole = groups.filter((g) => g.rows.every((r) => off.has(r))).length
  return (
    <div>
      <h3 ref={heading} tabIndex={-1}>{groups.length ? `${num(groups.length)} group${groups.length === 1 ? '' : 's'} to check` : 'No near duplicates found'}</h3>
      {groups.length === 0 ? <p>Nothing in {cols.join(', ')} is that alike. Try a lower likeness or other columns.</p> : <>
        <p>Tick the rows to remove. Nothing is removed until you choose the button below.</p>
        <p className="dr-done-actions">
          <button type="button" className="btn ghost sm" onClick={() => setOff(new Set(groups.flatMap((g) => g.rows.slice(1))))}>Tick all but the first in every group</button>
          <button type="button" className="btn ghost sm" onClick={() => setOff(new Set())}>Untick all</button>
        </p>
        <ol className="sh-groups">
          {groups.slice(0, SHOWN).map((g, i) => (
            <li key={g.rows[0]}>
              <fieldset><legend>Group {i + 1}: {g.score === 1 ? 'the same, apart from capitals, punctuation or word order' : `${Math.floor(g.score * 100)}% alike or more`}</legend>
                {g.rows.map((r) => (
                  <label key={r} className="dr-inline"><input type="checkbox" checked={off.has(r)} onChange={(e) => setOff((s) => { const n = new Set(s); if (e.target.checked) n.add(r); else n.delete(r); return n })} />
                    <span className={off.has(r) ? 'sh-off' : undefined}><b>{key.map((c) => table.rows[r][c]).join(' · ')}</b> <span className="muted small">row {num(r + 1)}{others.map((c) => (table.rows[r][c] ? `; ${table.columns[c]}: ${table.rows[r][c]}` : '')).join('')}</span></span>
                  </label>
                ))}
              </fieldset>
            </li>
          ))}
        </ol>
        {groups.length > SHOWN && <p className="muted small">Showing the first {SHOWN} groups. Remove what you’ve ticked, then look again for the rest. “Tick all” covers every group, including those not shown.</p>}
        {whole > 0 && <p className="dr-warn" role="note">{whole === 1 ? 'One group has' : `${num(whole)} groups have`} every row ticked, so none of it would be kept.</p>}
      </>}
      <p className="dr-done-actions">
        {groups.length > 0 && <button type="button" className="btn primary sm" disabled={!off.size} onClick={() => onRemove([...off].sort((a, b) => a - b))}>Remove {off.size ? rowsText(off.size) : 'the ticked rows'}</button>}
        <button type="button" className="btn ghost sm" onClick={onClose}>Back to the table</button>
      </p>
    </div>
  )
}

const TABS = [['tidy', 'Tidy'], ['standardise', 'Standardise'], ['duplicates', 'Duplicates'], ['redact', 'Redact'], ['combine', 'Combine'], ['summarise', 'Summarise']] as const

export default function Sheet({ file, tray, onAdd: addFiles, recipes, onSaveRecipe, onDeleteRecipe, onOutput, onClose }: { file: TrayFile; tray: TrayFile[]; onAdd: (fs: File[]) => void; recipes: Recipe[]; onSaveRecipe: (r: Recipe) => void; onDeleteRecipe: (name: string) => void; onOutput: (f: File, steps: string[]) => void; onClose: () => void }) {
  const [book, setBook] = useState<Loaded | null>(null)
  const [sheet, setSheet] = useState(0)
  const [grid, setGrid] = useState<Grid | null>(null)
  const [headers, setHeaders] = useState(true)
  const [error, setError] = useState('')
  const [steps, setSteps] = useState<Step[]>([])
  const [results, setResults] = useState<StepResult[]>([])
  const [tab, setTab] = useState<(typeof TABS)[number][0]>('tidy')
  const [page, setPage] = useState(0)
  const [message, setMessage] = useState('')
  const [review, setReview] = useState<{ groups: NearGroup[]; cols: string[] } | null>(null)
  const [outcome, setOutcome] = useState<Outcome | null>(null)
  const [busy, setBusy] = useState(false)
  const [guard, setGuard] = useState(false)
  const [name, setName] = useState('')
  const [sent, setSent] = useState('')
  const picker = useRef<HTMLInputElement>(null)

  useEffect(() => { track('docstudio_file_loaded', { module: 'sheet', type: file.type }) }, [file.type])
  useEffect(() => {
    let on = true
    openSpreadsheet(file.type, file.bytes).then((b) => { if (!on) return; setBook(b); setSheet(Math.max(0, b.sheets.findIndex((s) => !s.hidden))) }).catch(() => { if (on) setError('This file couldn’t be read. It may be damaged.') })
    return () => { on = false }
  }, [file.bytes, file.type])
  useEffect(() => {
    if (!book) return
    let on = true
    book.read(sheet).then((g) => { if (on) { setGrid(g); setError(g.rows.length > MAX_ROWS ? `This sheet has more than ${num(MAX_ROWS)} rows, which is more than a browser tab can hold safely. Split it first.` : '') } }).catch(() => { if (on) setError('This sheet couldn’t be read. It may be damaged.') })
    return () => { on = false }
  }, [book, sheet])

  const start = useMemo(() => (grid && !error ? toTable(grid.rows, headers) : null), [grid, headers, error])
  const table = results.at(-1)?.table ?? start
  const last = results.at(-1)
  const rows = useDeferredValue(table?.rows ?? [])
  /** Redacted values that are still somewhere in the table, such as a name in a notes column. */
  const left = useMemo(() => { const removed = results.flatMap((r) => r.removed ?? []); return table && removed.length ? leftBehind(table, removed) : null }, [results, table])
  const redacted = results.some((r) => r.removed)
  const formulas = useMemo(() => (table ? countFormulas(table) : 0), [table])

  /** Set the steps, redoing the work from the first one that changed. */
  const put = (next: Step[], from: number, base = start) => {
    if (!base) return
    const r = runRecipe(base, next, results, from)
    setSteps(next); setResults(r); setPage(0); setSent(''); setReview(null); setOutcome(null)
    return r
  }
  const add = (s: Step) => { const r = put([...steps, s], steps.length); if (r) setMessage(`${describe(s)}. ${r.at(-1)!.summary}.`) }
  /** Row numbers picked by hand mean nothing once a step before them changes, so undoing that step undoes them too. */
  const removeStep = (i: number) => {
    const next = steps.filter((s, k) => k !== i && !(k > i && s.type === 'drop'))
    put(next, i)
    setMessage(`Undone: ${describe(steps[i])}${next.length < steps.length - 1 ? ', and the rows you removed by hand after it' : ''}.`)
  }
  /** Another sheet or header setting is a different table: keep the steps that still make sense and run them again. */
  const restart = (g: Grid, h: boolean) => { const keep = reusable(steps); const base = toTable(g.rows, h); setSteps(keep); setResults(runRecipe(base, keep)); setPage(0); setSent(''); setReview(null); setOutcome(null) }
  const openSheet = async (i: number) => { if (!book) return; setBusy(true); try { const g = await book.read(i); setSheet(i); setGrid(g); if (g.rows.length <= MAX_ROWS) restart(g, headers) } catch { setError('This sheet couldn’t be read.') } setBusy(false) }

  const addRecipe = (r: Recipe) => { const out = put([...steps, ...r.steps], steps.length); const skipped = out?.slice(steps.length).filter((x) => x.skipped).length ?? 0; setMessage(`Added ${r.steps.length} step${r.steps.length === 1 ? '' : 's'} from “${r.name}”.${skipped ? ` ${skipped} skipped: see the recipe.` : ''}`) }
  const openRecipe = async (f: File) => { const r = readRecipe(await f.text()); if (r.ok) { addRecipe(r.recipe); if (r.warnings.length) setMessage((m) => `${m} ${r.warnings.join(' ')}`) } else setMessage(r.reason) }

  const look = (cols: string[], o: NearOptions) => {
    if (!table) return
    setBusy(true)
    // Let the button say "Looking…" before the work starts.
    setTimeout(() => {
      const groups = nearDuplicates(table.rows, cols.map((c) => table.columns.indexOf(c)), o)
      setBusy(false)
      setOutcome(null)
      setReview(groups && { cols, groups })
      setMessage(groups ? '' : `Stopped: many values in ${cols.join(', ')} share the same text, so comparing them all at this likeness would take too long. Choose a higher likeness, or tick a column that tells rows apart.`)
    }, 30)
  }

  /** Work out a result (a match, a comparison, a summary) beside the table, which it never changes. */
  const show = (work: () => Promise<Outcome | string>) => {
    setBusy(true)
    setTimeout(() => {
      work().then((o) => { setReview(null); setOutcome(typeof o === 'string' ? null : o); setMessage(typeof o === 'string' ? o : '') })
        .catch(() => setMessage('That didn’t work. One of the files may be damaged or too large for this browser tab.'))
        .finally(() => setBusy(false))
    }, 30)
  }

  const csv = () => toCsv(table!, { delimiter: book?.delimiter ?? ',', headers, guard: guard && formulas > 0 })
  const xlsx = () => workbook([{ name: book && file.type === 'xlsx' ? book.sheets[sheet].name : 'Data', table: table! }], file.name)
  const long = useMemo(() => !!table && tooLong(table), [table])
  const save = async (as: 'csv' | 'xlsx', to: 'download' | 'tray') => {
    setBusy(true)
    try {
      const out = outputName(file.name, redacted ? 'redacted' : 'tidied', `.${as}`)
      const type = as === 'csv' ? 'text/csv' : XLSX
      const data = as === 'csv' ? csv() : await xlsx()
      if (to === 'tray') { onOutput(new File([typeof data === 'string' ? data : data.slice()], out, { type }), [...file.steps, 'Tidied', ...(redacted ? [redactedStep(results.reduce((n, r) => n + (r.items ?? 0), 0))] : [])]); setSent(as) }
      else { download(out, data, type); track('docstudio_output_downloaded', { module: 'sheet' }) }
    } catch { setMessage('The file couldn’t be made. It may be too large for this browser tab.') }
    setBusy(false)
  }

  const saveable = reusable(steps)

  return (
    <section className="dr" aria-labelledby="sh-h">
      <div className="dr-head">
        <h2 id="sh-h">Spreadsheet workbench: {file.name}</h2>
        <span className="sd-spacer" />
        <button type="button" className="btn ghost sm" onClick={onClose}>Back to the studio</button>
      </div>
      {error && <div className="ds-card"><p role="alert">{error}</p>{book && book.sheets.length > 1 && <label className="ds-field">Sheet<select value={sheet} onChange={(e) => void openSheet(Number(e.target.value))}>{book.sheets.map((s, i) => <option key={i} value={i}>{s.name}</option>)}</select></label>}</div>}
      {!error && !table && <div className="ds-card"><p role="status">Reading the spreadsheet…</p></div>}
      {table && (
        <div className="sh-grid">
          <div className="sh-side">
            <section className="ds-card" aria-labelledby="sh-do">
              <h3 id="sh-do" className="sr-only">Change the table</h3>
              {book!.sheets.length > 1 && <label className="ds-field">Sheet<select value={sheet} disabled={busy} onChange={(e) => void openSheet(Number(e.target.value))}>{book!.sheets.map((s, i) => <option key={i} value={i}>{s.name}{s.hidden ? ' (hidden)' : ''}</option>)}</select></label>}
              <Tick checked={headers} onChange={(v) => { setHeaders(v); if (grid) restart(grid, v) }}>The first row has the column names</Tick>
              <div className="dr-tabs sh-tabs" role="group" aria-label="Kind of change">{TABS.map(([id, label]) => <button key={id} type="button" aria-pressed={tab === id} className={tab === id ? 'on' : undefined} onClick={() => setTab(id)}>{label}</button>)}</div>
              {tab === 'tidy' && <Tidy table={table} onAdd={add} />}
              {tab === 'standardise' && <Standardise table={table} onAdd={add} />}
              {tab === 'redact' && <RedactColumns table={table} onAdd={add} />}
              {tab === 'combine' && <Combine file={file} tray={tray} table={table} onAdd={addFiles} busy={busy} onRun={show} />}
              {tab === 'summarise' && <Summarise table={table} busy={busy} onRun={show} />}
              {tab === 'duplicates' && <Duplicates table={table} onAdd={add} onReview={look} busy={busy} />}
            </section>
            <section className="ds-card" aria-labelledby="sh-recipe">
              <h3 id="sh-recipe">Recipe</h3>
              {steps.length === 0 ? <p className="muted small">Your steps are listed here. Undo any of them, or save them to run on next month’s file.</p> : (
                <ol className="sh-steps">
                  {steps.map((s, i) => (
                    <li key={i}>
                      <span>{describe(s)}</span>
                      <span className={`small ${results[i]?.skipped ? 'dr-warn-inline' : 'muted'}`}>{results[i]?.summary}</span>
                      {!!results[i]?.problems.length && (
                        <details className="small"><summary>See what was left</summary>
                          <ul>{results[i].problems.slice(0, 50).map((p, k) => <li key={k}>Row {num(p.row + 1)}: “{p.value}”. {p.why}</li>)}</ul>
                          {results[i].problemCount > 50 && <p>And {num(results[i].problemCount - 50)} more.</p>}
                        </details>
                      )}
                      <button type="button" className="linkish small" onClick={() => removeStep(i)}>Undo<span className="sr-only"> {describe(s)}</span></button>
                    </li>
                  ))}
                </ol>
              )}
              {recipes.length > 0 && <ul className="sh-saved" aria-label="Saved recipes">{recipes.map((r) => <li key={r.name}><button type="button" className="linkish" onClick={() => addRecipe(r)}>Run “{r.name}”</button> <button type="button" className="linkish small" onClick={() => onDeleteRecipe(r.name)}>Delete<span className="sr-only"> {r.name}</span></button></li>)}</ul>}
              {saveable.length > 0 && (
                <form className="sh-save" onSubmit={(e) => { e.preventDefault(); const r = toRecipe(name, steps); onSaveRecipe(r); setMessage(`Saved “${r.name}” in this project.`) }}>
                  <label className="ds-field">Recipe name<input value={name} onChange={(e) => setName(e.target.value)} placeholder="Monthly starters list" maxLength={80} /></label>
                  <button type="submit" className="btn ghost sm">Save in this project</button>
                  <button type="button" className="btn ghost sm" onClick={() => { const r = toRecipe(name, steps); download(recipeFileName(r), recipeJson(r), 'application/json') }}>Download it</button>
                </form>
              )}
              <p><button type="button" className="btn ghost sm" onClick={() => picker.current?.click()}>Open a recipe file</button></p>
              <input ref={picker} type="file" accept=".json,application/json" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void openRecipe(f) }} />
              <p className="muted small">A recipe holds column names and any text you typed to find or replace, not your rows.{steps.some((s) => s.type === 'drop') ? ' Rows you picked by hand aren’t saved in it.' : ''}</p>
            </section>
          </div>
          <div className="ds-card sh-main">
            <p className="sh-count" role="status">{message && <><b>{message}</b> </>}{rowsText(table.rows.length)}, {num(table.columns.length)} column{table.columns.length === 1 ? '' : 's'}{start && start.rows.length !== table.rows.length ? ` (${rowsText(start.rows.length)} to start with)` : ''}.</p>
            {grid!.notes.length > 0 && steps.length === 0 && <ul className="ds-notes">{grid!.notes.map((x) => <li key={x}>{x}</li>)}</ul>}
            {outcome ? <OutcomeView key={outcome.id} outcome={outcome} name={file.name} onOutput={(f) => onOutput(f, [...file.steps, outcome.step])} onClose={() => setOutcome(null)} /> : review ? <Review key={review.groups.length + review.cols.join()} table={table} groups={review.groups} cols={review.cols} onClose={() => setReview(null)} onRemove={(r) => add({ type: 'drop', rows: r, why: `Remove ${rowsText(r.length)} picked from near duplicates` })} /> : <>
              <Preview columns={table.columns} rows={rows} page={page} onPage={setPage} changed={last?.changed} />
              {!!last?.changed.size && <p className="muted small">Cells the last step changed are marked with a bar.</p>}
              {left && (left.count ? (
                <div className="dr-warn" role="note">
                  <p><b>{left.count === 1 ? 'A redacted value is still in 1 other cell.' : `Redacted values are still in ${num(left.count)} other cells.`}</b> Redact those columns too, or use Find and replace.</p>
                  <details><summary>See where</summary><ul>{left.items.map((x, i) => <li key={i}>Row {num(x.row + 1)}, {x.col}: “{x.value}”</li>)}</ul>{left.count > left.items.length && <p>And {num(left.count - left.items.length)} more.</p>}</details>
                </div>
              ) : <p className="sh-ok" role="note">Checked: no redacted value is left in the table. This looks for whole values, so read through free text for nicknames and part names.</p>)}
              <h3>Save the result</h3>
              {formulas > 0 && <Tick checked={guard} onChange={setGuard}>In the CSV, put an apostrophe in front of {formulas === 1 ? 'the cell' : `the ${num(formulas)} cells`} a spreadsheet would run as a formula. Do this if the file came from people you don’t know.</Tick>}
              <div className="dr-done-actions">
                <button type="button" className="btn primary" disabled={busy || long} onClick={() => void save('xlsx', 'download')}>Download Excel</button>
                <button type="button" className="btn primary" disabled={busy} onClick={() => void save('csv', 'download')}>Download CSV</button>
                <button type="button" className="btn ghost" disabled={busy || sent !== ''} onClick={() => void save(file.type === 'xlsx' && !long ? 'xlsx' : 'csv', 'tray')}>{sent ? 'Added to your files' : 'Add to your files for the next step'}</button>
              </div>
              {long && <p className="small dr-warn" role="note">A cell holds more than 32,767 characters, which is more than Excel allows. Use CSV.</p>}
              <p className="muted small">Your original isn’t changed. The new file has this sheet’s values only: no formulas, colours, charts or other sheets. In Excel, plain numbers and dates written as 2026-12-25 become real numbers and dates; codes with leading zeros stay as text.{redacted ? ' The original file still has everything you redacted, so share only the new one.' : ''}</p>
            </>}
          </div>
        </div>
      )}
    </section>
  )
}
