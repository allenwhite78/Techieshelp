'use client'
import { isListingOnly, liveStudios } from '@/studio/platform/studios'
/**
 * ⌘K search palette (navigation handoff §4). Opens with ⌘K / Ctrl K, with "/" outside text fields, or from the
 * header Search button. The index loads on first open; matching runs in the browser, so queries never leave the
 * page. Analytics get only { action: 'search_select', type }.
 */
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { GROUP_LABELS, TYPE_LABELS, groupHits, prepare, searchIndex, type IndexItem, type SearchType } from '@/lib/fuzzy'
import { itemPath, type ItemType } from '@/lib/engage'
import { getRecent, isSaved, toggleSaved } from '@/components/engage/storage'
import { track } from '@/lib/track'

export const OPEN_EVENT = 'th:open-palette'
export const openPalette = () => window.dispatchEvent(new Event(OPEN_EVENT))

const TYPE_ICON: Record<SearchType, string> = { tool: '⚙', walkthrough: '▶', guide: '☰', template: '▤', 'cheat-sheet': '≡', reference: '◆', article: '✎', patch: '⛨', topic: '#' }
const SAVE_TYPE: Partial<Record<SearchType, ItemType>> = { tool: 'app', walkthrough: 'walkthrough', guide: 'guide', template: 'template', 'cheat-sheet': 'cheat-sheet', reference: 'reference', article: 'article', patch: 'patch-release' }
const FROM_ITEM_TYPE: Record<ItemType, SearchType> = { app: 'tool', walkthrough: 'walkthrough', guide: 'guide', template: 'template', 'cheat-sheet': 'cheat-sheet', reference: 'reference', article: 'article', 'patch-release': 'patch' }

type Row = { key: string; item: IndexItem; label?: string }
type Section = { label: string; rows: Row[] }

let indexPromise: Promise<IndexItem[]> | null = null
function loadIndex(): Promise<IndexItem[]> {
  indexPromise ??= fetch('/data/search-index.json')
    .then((r) => (r.ok ? r.json() : { items: [] }))
    .then((d: { items?: IndexItem[] }) => d.items ?? [])
    .catch(() => {
      indexPromise = null
      return []
    })
  return indexPromise
}

const slugOf = (u: string) => u.split('/').filter(Boolean).pop() ?? ''
const isTyping = (el: Element | null) => {
  if (!el) return false
  const tag = el.tagName
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (el as HTMLElement).isContentEditable
}

export default function CommandPalette({ studioHref }: { studioHref: string }) {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setOpen((o) => !o)
      } else if (e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey && !isTyping(document.activeElement)) {
        e.preventDefault()
        setOpen(true)
      }
    }
    const onOpen = () => setOpen(true)
    window.addEventListener('keydown', onKey)
    window.addEventListener(OPEN_EVENT, onOpen)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener(OPEN_EVENT, onOpen)
    }
  }, [])
  return open ? <Palette studioHref={studioHref} onClose={() => setOpen(false)} /> : null
}

function Palette({ studioHref, onClose }: { studioHref: string; onClose: () => void }) {
  const router = useRouter()
  const uid = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const returnFocus = useRef<Element | null>(null)
  const [q, setQ] = useState('')
  const [items, setItems] = useState<IndexItem[] | null>(null)
  const [active, setActive] = useState(0)
  const [, bump] = useState(0)

  useEffect(() => {
    returnFocus.current = document.activeElement
    inputRef.current?.focus()
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    loadIndex().then(setItems)
    return () => {
      document.body.style.overflow = prev
      const el = returnFocus.current as HTMLElement | null
      if (el && document.contains(el)) el.focus()
    }
  }, [])

  const prepared = useMemo(() => (items ? prepare(items) : []), [items])

  const sections: Section[] = useMemo(() => {
    const query = q.trim()
    if (query) {
      return groupHits(searchIndex(prepared, query)).map((g) => ({ label: GROUP_LABELS[g.type], rows: g.items.map((item) => ({ key: item.u, item })) }))
    }
    const out: Section[] = []
    const jumps: Row[] = [{ key: 'j-studio', label: 'Open Diagram Studio', item: { t: 'tool', n: 'Open Diagram Studio', u: studioHref, s: 'Draw architecture diagrams in your browser' } }]
    // Listing-only studios (Patch Tuesday) already have their own jump below.
    for (const st of liveStudios().filter((x) => x.id !== 'diagram' && !isListingOnly(x))) jumps.push({ key: `j-${st.id}`, label: `Open ${st.name}`, item: { t: 'tool', n: `Open ${st.name}`, u: st.app, s: st.tagline } })
    const latestPatch = items?.find((i) => i.t === 'patch')
    if (latestPatch) jumps.push({ key: 'j-patch', label: 'Latest Patch Tuesday', item: { ...latestPatch, n: `Latest: ${latestPatch.n}` } })
    const dhc = items?.find((i) => i.u === '/apps/domain-health-check')
    if (dhc) jumps.push({ key: 'j-dhc', item: dhc })
    const recent = getRecent()
      .slice(0, 5)
      .map((r) => ({ key: `r-${r.type}-${r.slug}`, item: { t: FROM_ITEM_TYPE[r.type] ?? 'tool', n: r.title, u: itemPath(r.type, r.slug) } as IndexItem }))
    if (recent.length) out.push({ label: 'Recently used', rows: recent })
    out.push({ label: 'Quick jumps', rows: jumps })
    const picks = (items ?? []).filter((i) => i.p && i.t === 'tool').slice(0, 5)
    if (picks.length) out.push({ label: "Editor's picks", rows: picks.map((item) => ({ key: `p-${item.u}`, item })) })
    return out
  }, [q, prepared, items, studioHref])

  const rows = useMemo(() => sections.flatMap((s) => s.rows), [sections])
  const total = rows.length
  const current = rows[Math.min(active, total - 1)]
  const optId = (i: number) => `${uid}-o${i}`

  useEffect(() => {
    const el = listRef.current?.querySelector<HTMLElement>(`[data-i="${active}"]`)
    el?.scrollIntoView({ block: 'nearest' })
  }, [active])

  const go = useCallback(
    (row: Row, newTab: boolean) => {
      track('search_select', { action: 'search_select', type: row.item.t })
      if (row.key === 'j-studio' && row.item.u.startsWith('/studio')) track('studio_open', { source: 'palette' })
      if (newTab) window.open(row.item.u, '_blank', 'noopener')
      else {
        onClose()
        router.push(row.item.u)
      }
    },
    [onClose, router],
  )

  const save = (row: Row | undefined) => {
    const type = row && SAVE_TYPE[row.item.t]
    if (!row || !type || row.key.startsWith('j-')) return
    toggleSaved({ type, slug: slugOf(row.item.u), title: row.item.n })
    bump((n) => n + 1)
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    const mod = e.metaKey || e.ctrlKey
    if (e.key === 'Escape') {
      e.preventDefault()
      onClose()
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      if (total) setActive((a) => (a + 1) % total)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      if (total) setActive((a) => (a - 1 + total) % total)
    } else if (e.key === 'Home' && mod) {
      e.preventDefault()
      setActive(0)
    } else if (e.key === 'End' && mod) {
      e.preventDefault()
      setActive(Math.max(0, total - 1))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (current) go(current, mod)
      else if (q.trim()) {
        onClose()
        router.push(`/search?q=${encodeURIComponent(q.trim())}`)
      }
    } else if (mod && e.key.toLowerCase() === 's') {
      e.preventDefault()
      save(current)
    } else if (e.key === 'Tab') {
      // keep focus inside the dialog: the input and the close button
      const focusables = [inputRef.current, document.getElementById(`${uid}-close`)].filter(Boolean) as HTMLElement[]
      const i = focusables.indexOf(document.activeElement as HTMLElement)
      e.preventDefault()
      focusables[(i + (e.shiftKey ? -1 : 1) + focusables.length) % focusables.length]?.focus()
    }
  }

  const modKey = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘' : 'Ctrl'
  const query = q.trim()
  const status = !items ? 'Loading search…' : query ? (total ? `${total} result${total === 1 ? '' : 's'}` : `No results for ${query}`) : ''
  let n = -1
  return (
    <div className="cmdk-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="cmdk" role="dialog" aria-modal="true" aria-label="Search Techies Help" onKeyDown={onKeyDown}>
        <div className="cmdk-head">
          <span className="cmdk-icon" aria-hidden="true">⌕</span>
          <input
            ref={inputRef}
            className="cmdk-input"
            type="text"
            role="combobox"
            aria-expanded={total > 0}
            aria-controls={`${uid}-list`}
            aria-activedescendant={total ? optId(Math.min(active, total - 1)) : undefined}
            aria-autocomplete="list"
            aria-label="Search tools, walkthroughs, guides and articles"
            placeholder="Search tools, walkthroughs, guides…"
            autoComplete="off"
            spellCheck={false}
            value={q}
            onChange={(e) => {
              setQ(e.target.value)
              setActive(0)
            }}
          />
          <button id={`${uid}-close`} type="button" className="cmdk-esc" onClick={onClose} aria-label="Close search"><span className="cmdk-esc-k">Esc</span><span className="cmdk-esc-m">Close</span></button>
        </div>
        <div ref={listRef} id={`${uid}-list`} className="cmdk-list" role="listbox" aria-label="Results">
          {sections.map((s) => (
            <div key={s.label} role="group" aria-labelledby={`${uid}-${s.label}`} className="cmdk-group">
              <div id={`${uid}-${s.label}`} className="cmdk-group-label" role="presentation">{s.label}</div>
              {s.rows.map((row) => {
                n++
                const i = n
                const on = i === Math.min(active, total - 1)
                const saveType = SAVE_TYPE[row.item.t]
                const saved = Boolean(saveType && !row.key.startsWith('j-') && isSaved(saveType, slugOf(row.item.u)))
                return (
                  <a
                    key={row.key}
                    id={optId(i)}
                    data-i={i}
                    href={row.item.u}
                    role="option"
                    aria-selected={on}
                    tabIndex={-1}
                    className={`cmdk-row${on ? ' on' : ''}`}
                    onMouseMove={() => active !== i && setActive(i)}
                    onClick={(e) => {
                      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
                      e.preventDefault()
                      go(row, false)
                    }}
                  >
                    <span className={`cmdk-type t-${row.item.t}`} aria-hidden="true">{TYPE_ICON[row.item.t]}</span>
                    <span className="cmdk-text">
                      <span className="cmdk-title">{row.label ?? row.item.n}{saved && <span className="cmdk-saved" aria-label="(saved)"> ★</span>}</span>
                      {row.item.s && <span className="cmdk-sum">{row.item.s}</span>}
                    </span>
                    <span className="cmdk-kind">{TYPE_LABELS[row.item.t]}</span>
                  </a>
                )
              })}
            </div>
          ))}
          {query && items && !total && <p className="cmdk-empty">No matches. Try a different word, or <a href={`/search?q=${encodeURIComponent(query)}`}>search the full site</a>.</p>}
        </div>
        <div className="cmdk-foot">
          <span><kbd>↑</kbd><kbd>↓</kbd> move</span>
          <span><kbd>Enter</kbd> open</span>
          <span><kbd>{modKey}</kbd>+<kbd>Enter</kbd> new tab</span>
          <span><kbd>{modKey}</kbd>+<kbd>S</kbd> save to toolkit</span>
          {query && <a className="cmdk-all" href={`/search?q=${encodeURIComponent(query)}`} onClick={() => onClose()}>See all results →</a>}
        </div>
        <p className="sr-only" role="status" aria-live="polite">{status}</p>
      </div>
    </div>
  )
}
