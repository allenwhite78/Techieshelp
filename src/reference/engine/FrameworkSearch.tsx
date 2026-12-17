'use client'
import { useEffect, useState } from 'react'

/** A node's own words (code, name, summary, details), read from the page once, so the HTML needn't carry a copy. */
const ownText = new WeakMap<HTMLElement, string>()
function textOf(n: HTMLDetailsElement): string {
  let t = ownText.get(n)
  if (t === undefined) {
    const parts = [...n.querySelectorAll(':scope > summary .fw-code, :scope > summary .fw-title > span:not(.fw-level), :scope > summary .fw-sum, :scope > .fw-body > p:not(.fw-anchor):not(.fw-src):not(.fw-links)')]
    t = parts.map((e) => e.textContent ?? '').join(' ').toLowerCase()
    ownText.set(n, t)
  }
  return t
}

/**
 * Filters a framework tree as you type: a node stays visible if it or anything under it matches, and matching
 * branches open. Clearing the box puts back what was open before. Without JavaScript the whole tree shows.
 */
export default function FrameworkSearch({ placeholder, rootId }: { placeholder: string; rootId: string }) {
  const [q, setQ] = useState('')
  const [count, setCount] = useState<number | null>(null)
  useEffect(() => {
    const root = document.getElementById(rootId)
    if (!root) return
    const nodes = [...root.querySelectorAll<HTMLDetailsElement>('details[data-fw]')]
    const needle = q.trim().toLowerCase()
    if (!needle) {
      for (const n of nodes) {
        n.hidden = false
        if (n.dataset.wasOpen !== undefined) { n.open = n.dataset.wasOpen === '1'; delete n.dataset.wasOpen }
      }
      setCount(null) // eslint-disable-line react-hooks/set-state-in-effect -- counts what the DOM filter just did
      return
    }
    let hits = 0
    // Deepest first, so a parent knows whether any child is visible.
    for (const n of nodes.reverse()) {
      if (n.dataset.wasOpen === undefined) n.dataset.wasOpen = n.open ? '1' : '0'
      const self = textOf(n).includes(needle)
      const child = [...n.querySelectorAll<HTMLDetailsElement>(':scope > .fw-children > details[data-fw]')].some((c) => !c.hidden)
      n.hidden = !self && !child
      n.open = child
      if (self) hits++
    }
    setCount(hits)
  }, [q, rootId])
  return (
    <div className="fw-search">
      <label className="ref-search">
        <span className="sr-only">Search</span>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder} />
      </label>
      <p className="muted small" role="status" aria-live="polite">{count === null ? '' : `${count} match${count === 1 ? '' : 'es'}`}</p>
    </div>
  )
}
