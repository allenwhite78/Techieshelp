'use client'
import { useEffect, useMemo, useState } from 'react'
import Link from '@/components/Link'
import type { RefSource, RefStatus } from './types'

/** A row as the server prepares it: links resolved, sources looked up, everything serialisable. */
export type CatRow = {
  id: string
  name: string
  category: string
  summary: string
  icon?: { pack: string; key: string }
  cells: { provider: string; name: string; status?: RefStatus; statusNote?: string; none?: boolean; icon?: string; empty?: boolean }[]
  note?: string
  details?: { label: string; text: string }[]
  links: { href: string; title: string; kind: string }[]
  sources: RefSource[]
  /** Lower-cased text the search matches against. */
  text: string
}

const STATUS = { preview: 'Preview', retiring: 'Retiring', retired: 'Retired', 'closed-to-new': 'Closed to new customers' } as const

export default function CatalogueView({ rows, providers, categories, noun }: {
  rows: CatRow[]
  providers: { id: string; name: string }[]
  categories: { id: string; name: string }[]
  noun: { one: string; many: string }
}) {
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('')
  const [shown, setShown] = useState<string[]>(providers.map((p) => p.id))
  const [notesOnly, setNotesOnly] = useState(false)
  const [sort, setSort] = useState<'category' | 'name'>('category')
  const hasNotes = rows.some((r) => r.note)

  // A deep link (#row-id) to a row the filters hide clears the filters, so the link always lands.
  useEffect(() => {
    const check = () => {
      const id = decodeURIComponent(location.hash.slice(1))
      if (rows.some((r) => r.id === id)) { setQ(''); setCat(''); setNotesOnly(false) }
    }
    check()
    window.addEventListener('hashchange', check)
    return () => window.removeEventListener('hashchange', check)
  }, [rows])

  const needle = q.trim().toLowerCase()
  const visible = (r: CatRow) => (!needle || r.text.includes(needle)) && (!cat || r.category === cat) && (!notesOnly || !!r.note)
  const count = rows.filter(visible).length
  const order = useMemo(() => {
    if (sort === 'name') return [...rows].sort((a, b) => a.name.localeCompare(b.name, 'en-GB'))
    const rank = new Map(categories.map((c, i) => [c.id, i]))
    return [...rows].sort((a, b) => (rank.get(a.category) ?? 99) - (rank.get(b.category) ?? 99))
  }, [rows, categories, sort])
  const cols = providers.filter((p) => shown.includes(p.id))
  const catName = new Map(categories.map((c) => [c.id, c.name]))
  const usedCats = categories.filter((c) => rows.some((r) => r.category === c.id))

  return (
    <div className="refcat">
      <div className="refcat-controls">
        <label className="ref-search">
          <span className="sr-only">Search {noun.many}</span>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${rows.length} ${noun.many}…`} />
        </label>
        <div className="refcat-chips" role="group" aria-label="Category">
          <button type="button" className="refcat-chip" aria-pressed={cat === ''} onClick={() => setCat('')}>All</button>
          {usedCats.map((c) => <button key={c.id} type="button" className="refcat-chip" aria-pressed={cat === c.id} onClick={() => setCat(cat === c.id ? '' : c.id)}>{c.name}</button>)}
        </div>
        <div className="refcat-opts">
          {providers.length > 1 && (
            <fieldset className="refcat-provs">
              <legend className="sr-only">Show columns</legend>
              {providers.map((p) => (
                <label key={p.id}><input type="checkbox" checked={shown.includes(p.id)} onChange={(e) => setShown(e.target.checked ? providers.map((x) => x.id).filter((x) => x === p.id || shown.includes(x)) : shown.filter((x) => x !== p.id))} /> {p.name}</label>
              ))}
            </fieldset>
          )}
          {hasNotes && <label><input type="checkbox" checked={notesOnly} onChange={(e) => setNotesOnly(e.target.checked)} /> Only rows with a “watch out” note</label>}
        </div>
        <p className="muted small" role="status" aria-live="polite">Showing {count} of {rows.length} {rows.length === 1 ? noun.one : noun.many}</p>
      </div>

      <div className="refcat-wrap" tabIndex={0} role="region" aria-label={`${noun.many[0]!.toUpperCase()}${noun.many.slice(1)} table`}>
        <table className={`refcat-table${cols.length ? '' : ' single'}`}>
          <thead>
            <tr>
              <th scope="col" aria-sort={sort === 'name' ? 'ascending' : 'none'}>
                <button type="button" className="linkish" onClick={() => setSort(sort === 'name' ? 'category' : 'name')}>
                  {noun.one[0]!.toUpperCase()}{noun.one.slice(1)} {sort === 'name' ? '(A–Z)' : '(by category)'}
                </button>
              </th>
              {cols.map((p) => <th key={p.id} scope="col">{p.name}</th>)}
            </tr>
          </thead>
          <tbody>
            {order.map((r, i) => {
              const head = sort === 'category' && order[i - 1]?.category !== r.category
              const catVisible = order.some((x) => x.category === r.category && visible(x))
              return [
                head && (
                  <tr key={`h-${r.category}`} className="refcat-cat" hidden={!catVisible}>
                    <th scope="colgroup" colSpan={1 + cols.length}>{catName.get(r.category)}</th>
                  </tr>
                ),
                <tr key={r.id} id={r.id} hidden={!visible(r)}>
                  <th scope="row" className="refcat-item">
                    <span className="refcat-name">
                      {/* eslint-disable-next-line @next/next/no-img-element -- small vendor SVGs, same as Diagram Studio */}
                      {r.icon && <img src={`/icons/${r.icon.pack}/studio/${r.icon.key}.svg`} alt="" width={24} height={24} loading="lazy" />}
                      <a href={`#${r.id}`} className="refcat-anchor">{r.name}</a>
                      {sort === 'name' && <span className="refcat-catlabel">{catName.get(r.category)}</span>}
                    </span>
                    <span className="refcat-sum">{r.summary}</span>
                    {r.details?.map((d) => <span key={d.label} className="refcat-detail"><b>{d.label}:</b> {d.text}</span>)}
                    {r.note && <span className="refcat-note"><b>Watch out:</b> {r.note}</span>}
                    {r.links.length > 0 && (
                      <span className="refcat-links">On Techies Help: {r.links.map((l, k) => <span key={l.href}>{k > 0 && ', '}<Link href={l.href}>{l.title}</Link></span>)}</span>
                    )}
                    <details className="refcat-src">
                      <summary>Sources ({r.sources.length})</summary>
                      <ul>{r.sources.map((s) => <li key={s.url}><a href={s.url} rel="noopener" target="_blank">{s.title}</a></li>)}</ul>
                    </details>
                  </th>
                  {cols.map((p) => {
                    const c = r.cells.find((x) => x.provider === p.id)
                    return (
                      <td key={p.id} data-label={p.name}>
                        {!c || c.empty ? <span className="muted" title="No official source maps one yet">—</span>
                          : c.none ? <span className="muted">No direct equivalent{c.name ? <>; nearest: {c.name}</> : null}</span>
                          : (
                            <>
                              {/* eslint-disable-next-line @next/next/no-img-element -- small vendor SVGs */}
                              {c.icon && <img src={`/icons/${p.id}/studio/${c.icon}.svg`} alt="" width={20} height={20} loading="lazy" className="refcat-icon" />}
                              <span>{c.name}</span>
                              {c.status && <span className={`refcat-status ${c.status}`} title={c.statusNote}>{STATUS[c.status]}</span>}
                              {c.statusNote && <span className="refcat-statusnote">{c.statusNote}</span>}
                            </>
                          )}
                      </td>
                    )
                  })}
                </tr>,
              ]
            })}
          </tbody>
        </table>
      </div>
      {count === 0 && <p className="muted">Nothing matches. <button type="button" className="linkish" onClick={() => { setQ(''); setCat(''); setNotesOnly(false) }}>Clear the filters</button></p>}
    </div>
  )
}
