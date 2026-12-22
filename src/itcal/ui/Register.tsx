'use client'
/**
 * IT Calendar release 2 (K4a) panels: your own dates, notes and status per item, the heat strip, the sortable
 * table, countdown cards and the per-product view. All of it stays in the reader's browser.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { CERTAINTY_LABEL, KIND_LABEL, MILESTONE_LABEL, displayDate, type Category, type ItEvent, type LifecycleNote, type ProductInfo } from '../model'
import { eventTitle, relative, timelineRow, type TimelineRow } from '../logic'
import { OWN_TYPES, STATUS_LABEL, STATUSES, customProblems, productEvents, safeLink, sortEvents, type Countdown, type CustomEvent, type Heat, type ItemNote, type OwnType, type Sort, type SortKey, type Status } from '../register'
import Timeline from './Timeline'

// ---------- your own dates ----------

type Draft = { id?: string; title: string; date: string; type: OwnType; repeat: 'none' | 'yearly'; notes: string }
const EMPTY: Draft = { title: '', date: '', type: 'contract', repeat: 'none', notes: '' }

export function OwnDatesPanel({ list, editing, today, onSave, onDelete, onClose }: { list: CustomEvent[]; editing?: CustomEvent; today: string; onSave: (c: CustomEvent) => void; onDelete: (id: string) => void; onClose: () => void }) {
  const [d, setD] = useState<Draft>(() => (editing ? { ...editing, notes: editing.notes ?? '' } : EMPTY))
  const [problems, setProblems] = useState<string[]>([])
  const first = useRef<HTMLInputElement>(null)
  useEffect(() => { first.current?.focus() }, [])
  const submit = (ev: React.FormEvent) => {
    ev.preventDefault()
    const p = customProblems(d)
    setProblems(p)
    if (p.length) return
    const now = new Date().toISOString()
    const prev = list.find((x) => x.id === d.id)
    onSave({ id: d.id ?? crypto.randomUUID(), title: d.title.trim(), date: d.date, type: d.type, repeat: d.repeat, notes: d.notes.trim() || undefined, createdAt: prev?.createdAt ?? now, updatedAt: now })
    setD(EMPTY)
  }
  return (
    <section className="ic-panel" aria-label="Your own dates">
      <div className="ic-panel-head"><h2>Your own dates</h2><button type="button" className="btn ghost sm" onClick={onClose} aria-label="Close your own dates">✕</button></div>
      <p className="muted small">Contract renewals, certificate expiries, change freezes, audits: shown alongside ours, in exports and in your stack’s calendar file. They stay in this browser.</p>
      <form className="ic-own-form" onSubmit={submit} noValidate>
        <label>Name <input ref={first} value={d.title} maxLength={120} onChange={(e) => setD({ ...d, title: e.target.value })} placeholder="e.g. Fabrikam firewall support contract" /></label>
        <label>Date <input type="date" value={d.date} min="2000-01-01" max="2100-12-31" onChange={(e) => setD({ ...d, date: e.target.value })} /></label>
        <label>Type <select value={d.type} onChange={(e) => setD({ ...d, type: e.target.value as OwnType })}>{(Object.keys(OWN_TYPES) as OwnType[]).map((t) => <option key={t} value={t}>{OWN_TYPES[t]}</option>)}</select></label>
        <label className="ic-inline"><input type="checkbox" checked={d.repeat === 'yearly'} onChange={(e) => setD({ ...d, repeat: e.target.checked ? 'yearly' : 'none' })} /> Repeats every year</label>
        <label className="ic-own-notes">Notes <textarea rows={2} maxLength={2000} value={d.notes} onChange={(e) => setD({ ...d, notes: e.target.value })} /></label>
        {problems.length > 0 && <ul className="ic-problems" role="alert">{problems.map((p) => <li key={p}>{p}</li>)}</ul>}
        <p><button type="submit" className="btn primary sm">{d.id ? 'Save changes' : 'Add date'}</button>{d.id && <> <button type="button" className="btn ghost sm" onClick={() => setD(EMPTY)}>Cancel</button></>}</p>
      </form>
      {list.length > 0 && (
        <ul className="ic-own-list">
          {list.map((c) => (
            <li key={c.id}>
              <span><b>{c.title}</b> <span className="muted small">{OWN_TYPES[c.type]} · {displayDate({ date: c.date, precision: 'day' })}{c.repeat === 'yearly' ? ', every year' : ''}{c.date < today && c.repeat !== 'yearly' ? ' (past)' : ''}</span></span>
              <span><button type="button" className="linkish" onClick={() => setD({ ...c, notes: c.notes ?? '' })}>Edit</button> · <button type="button" className="linkish" onClick={() => { if (confirm(`Delete “${c.title}”?`)) onDelete(c.id) }}>Delete</button></span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

// ---------- notes and status ----------

export function NoteEditor({ itemKey, label, note, onSave }: { itemKey: string; label: string; note?: ItemNote; onSave: (n: ItemNote) => void }) {
  const [n, setN] = useState<ItemNote>(() => note ?? { key: itemKey, status: 'not-started', updatedAt: '' })
  const [saved, setSaved] = useState('')
  const save = (patch: Partial<ItemNote>) => {
    const next = { ...n, ...patch, key: itemKey, updatedAt: new Date().toISOString() }
    setN(next)
    onSave(next)
    setSaved('Saved in this browser.')
  }
  const link = safeLink(n.ticket)
  return (
    <div className="ic-note">
      <h3>Your notes for {label}</h3>
      <label>Status <select value={n.status} onChange={(e) => save({ status: e.target.value as Status })}>{STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}</select></label>
      <label>Owner <input value={n.owner ?? ''} maxLength={80} onChange={(e) => setN({ ...n, owner: e.target.value })} onBlur={() => save({})} placeholder="Who’s handling it" /></label>
      <label>Ticket <input value={n.ticket ?? ''} maxLength={300} onChange={(e) => setN({ ...n, ticket: e.target.value })} onBlur={() => save({})} placeholder="Link or reference" /></label>
      {link && <p className="small"><a href={link} target="_blank" rel="noopener noreferrer">Open ticket</a></p>}
      <label>Notes <textarea rows={3} maxLength={2000} value={n.notes ?? ''} onChange={(e) => setN({ ...n, notes: e.target.value })} onBlur={() => save({})} /></label>
      <p className="muted small" role="status">{saved || 'Kept in this browser only, and included in your exports.'}</p>
    </div>
  )
}

export const StatusBadge = ({ status }: { status?: Status }) => (status && status !== 'not-started' ? <span className={`ic-status-badge st-${status}`}>{STATUS_LABEL[status]}</span> : null)

// ---------- heat strip ----------

export function HeatStrip({ heat, onPick }: { heat: Heat; onPick: (cat: Category, month: string) => void }) {
  if (!heat.categories.length) return null
  const rows = heat.categories.slice(0, 10)
  const label = (m: string) => new Date(`${m}-01T00:00:00Z`).toLocaleDateString('en-GB', { month: 'short', timeZone: 'UTC' })
  return (
    <details className="ic-heat" open>
      <summary>Busy months by category <span className="muted small">(next 12 months; pick a square to filter)</span></summary>
      <table>
        <caption className="sr-only">Number of dates per category and month for the next 12 months</caption>
        <thead><tr><th scope="col"><span className="sr-only">Category</span></th>{heat.months.map((m) => <th key={m} scope="col">{label(m)}</th>)}</tr></thead>
        <tbody>
          {rows.map((c) => (
            <tr key={c.id}>
              <th scope="row">{c.label}</th>
              {c.counts.map((n, i) => (
                <td key={heat.months[i]}>
                  {n > 0 ? (
                    <button type="button" className="ic-heat-cell" style={{ ['--k' as string]: String(0.25 + 0.75 * (n / heat.max)) }} onClick={() => onPick(c.id, heat.months[i]!)} aria-label={`${c.label}, ${label(heat.months[i]!)}: ${n} date${n === 1 ? '' : 's'}`}>{n}</button>
                  ) : <span className="ic-heat-zero" aria-label="none">·</span>}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {heat.categories.length > rows.length && <p className="muted small">{heat.categories.length - rows.length} quieter categories not shown.</p>}
    </details>
  )
}

// ---------- table ----------

const COLS: { key: SortKey; label: string }[] = [
  { key: 'date', label: 'Date' }, { key: 'product', label: 'Product' }, { key: 'milestone', label: 'Milestone' }, { key: 'kind', label: 'Kind' }, { key: 'certainty', label: 'Certainty' }, { key: 'status', label: 'Your status' },
]

export function TableView({ events, products, today, statusOf, onSelect, selected }: { events: ItEvent[]; products: Map<string, ProductInfo>; today: string; statusOf: (e: ItEvent) => Status | undefined; onSelect: (e: ItEvent) => void; selected?: string }) {
  const [sort, setSort] = useState<Sort>({ key: 'date', dir: 'asc' })
  const [limit, setLimit] = useState(200)
  const rows = useMemo(() => sortEvents(events, sort, (e) => eventTitle(e, products), statusOf), [events, sort, products, statusOf])
  return (
    <div className="ic-table-wrap">
      <table className="ic-table">
        <caption className="sr-only">Dates in view, sortable by column</caption>
        <thead>
          <tr>
            {COLS.map((c) => (
              <th key={c.key} scope="col" aria-sort={sort.key === c.key ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}>
                <button type="button" onClick={() => setSort({ key: c.key, dir: sort.key === c.key && sort.dir === 'asc' ? 'desc' : 'asc' })}>{c.label}{sort.key === c.key ? (sort.dir === 'asc' ? ' ▲' : ' ▼') : ''}</button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.slice(0, limit).map((e) => (
            <tr key={e.id} className={selected === e.id ? 'selected' : undefined}>
              <td><button type="button" className="linkish" onClick={() => onSelect(e)}>{displayDate(e)}</button><span className="muted small"> {relative(e, today)}</span></td>
              <td>{eventTitle(e, products)}</td>
              <td>{MILESTONE_LABEL[e.milestone]}</td>
              <td>{KIND_LABEL[e.kind]}</td>
              <td>{CERTAINTY_LABEL[e.certainty]}</td>
              <td>{statusOf(e) ? STATUS_LABEL[statusOf(e)!] : '–'}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length > limit && <p><button type="button" className="btn ghost sm" onClick={() => setLimit(limit + 300)}>Show more ({(rows.length - limit).toLocaleString('en-GB')} left)</button></p>}
    </div>
  )
}

// ---------- countdown cards ----------

export function Countdowns({ items, products, onSelect }: { items: Countdown[]; products: Map<string, ProductInfo>; onSelect: (e: ItEvent) => void }) {
  if (!items.length) return null
  return (
    <section className="ic-countdowns" aria-label="Next deadlines in your stack">
      {items.map(({ e, days }) => (
        <button key={e.id} type="button" className={`ic-countdown${days <= 90 ? ' soon' : ''}`} onClick={() => onSelect(e)}>
          <strong className="ic-countdown-n">{days.toLocaleString('en-GB')}</strong>
          <span className="muted small">day{days === 1 ? '' : 's'}{e.precision !== 'day' ? ' (about)' : ''}</span>
          <span className="ic-countdown-what">{eventTitle(e, products)}</span>
          <span className="muted small">{MILESTONE_LABEL[e.milestone]}, {displayDate(e)}</span>
        </button>
      ))}
    </section>
  )
}

// ---------- products with no published end dates ----------

export function LifecycleNoteText({ note }: { note: LifecycleNote }) {
  return <>{note.text} <span className="muted small">Source: <a href={note.source} rel="noopener" target="_blank">{new URL(note.source).hostname}</a>, checked {displayDate({ date: note.lastChecked, precision: 'day' })}.</span></>
}

/** Products whose vendor doesn't say when support ends. Folded away until a search, a filter or the stack finds one. */
export function UndatedProducts({ list, open, inStack, onAdd }: { list: ProductInfo[]; open: boolean; inStack: (id: string) => boolean; onAdd: (id: string) => void }) {
  if (!list.length) return null
  return (
    <details className="ic-undated-products" open={open} key={String(open)}>
      <summary>{list.length} product{list.length === 1 ? '' : 's'} with no published end dates</summary>
      <ul>
        {list.map((p) => (
          <li key={p.id}>
            <p><b>{p.name}</b> <span className="muted small">{p.vendor}</span></p>
            <p><LifecycleNoteText note={p.lifecycleNote!} /></p>
            {inStack(p.id) ? <p className="muted small">In your stack</p> : <p><button type="button" className="btn ghost sm" onClick={() => onAdd(p.id)} aria-label={`Add to my stack: ${p.name}`}>Add to my stack</button></p>}
          </li>
        ))}
      </ul>
    </details>
  )
}

// ---------- product view ----------

export function ProductView({ product, info, events, today, onSelect, onClose }: { product: string; info?: ProductInfo; events: ItEvent[]; today: string; onSelect: (e: ItEvent) => void; onClose: () => void }) {
  const list = useMemo(() => productEvents(product, events, info), [product, events, info])
  const rows: TimelineRow[] = useMemo(() => {
    const cycles = info?.cycles.length ? info.cycles.slice(0, 30).map((c) => ({ id: c.id, label: c.label })) : [{ id: undefined as string | undefined, label: '' }]
    return cycles.map((c) => timelineRow(product, c.id, `${info?.name ?? product}${c.label ? ` ${c.label}` : ''}`, events)).filter((r) => r.milestones.length)
  }, [product, info, events])
  const ref = useRef<HTMLElement>(null)
  useEffect(() => { ref.current?.focus() }, [product])
  return (
    <section className="ic-panel ic-product" aria-label={`${info?.name ?? product}: every version`} tabIndex={-1} ref={ref}>
      <div className="ic-panel-head"><h2>{info?.name ?? product}: every version</h2><button type="button" className="btn ghost sm" onClick={onClose} aria-label="Close product view">✕</button></div>
      <p className="muted small">{info?.vendor ? `${info.vendor}. ` : ''}{rows.length} version{rows.length === 1 ? '' : 's'} with dates, {list.length} date{list.length === 1 ? '' : 's'} in all.</p>
      {info?.lifecycleNote && <p><LifecycleNoteText note={info.lifecycleNote} /></p>}
      {rows.length > 0 && <Timeline rows={rows} today={today} onSelect={onSelect} />}
    </section>
  )
}
