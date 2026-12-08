'use client'
import { useEffect, useState } from 'react'

/** Search within the sheet: hides blocks and rows that don't match. Everything stays in the server HTML. */
export default function SheetSearch() {
  const [q, setQ] = useState('')
  const [count, setCount] = useState<number | null>(null)
  useEffect(() => {
    const term = q.trim().toLowerCase()
    const blocks = [...document.querySelectorAll<HTMLElement>('#sheet [data-cs-block]')]
    let shown = 0
    for (const b of blocks) {
      const rows = [...b.querySelectorAll<HTMLElement>('[data-cs-row]')]
      if (!term) {
        b.hidden = false
        rows.forEach((r) => (r.hidden = false))
        continue
      }
      const titleHit = (b.querySelector('h2, h3')?.textContent ?? '').toLowerCase().includes(term)
      let any = false
      for (const r of rows) {
        const hit = titleHit || (r.dataset.csRow ?? '').includes(term)
        r.hidden = !hit
        any ||= hit
      }
      const show = titleHit || any || (!rows.length && (b.dataset.csBlock ?? '').includes(term))
      b.hidden = !show
      if (show) shown++
    }
    setCount(term ? shown : null)
  }, [q])
  return (
    <div className="cs-search" role="search">
      <label htmlFor="cs-q" className="sr-only">Search this cheat sheet</label>
      <input id="cs-q" type="search" placeholder="Search this sheet" value={q} onChange={(e) => setQ(e.target.value)} />
      <span className="muted" aria-live="polite">{count === null ? '' : count === 0 ? 'Nothing matches' : `${count} section${count === 1 ? '' : 's'} match`}</span>
    </div>
  )
}
