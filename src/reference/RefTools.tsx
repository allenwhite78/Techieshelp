'use client'
import { useEffect, useState } from 'react'

/** Opens the card a deep link points at (#application-component) and scrolls it into view. */
export function HashOpen() {
  useEffect(() => {
    const open = () => {
      const id = decodeURIComponent(location.hash.slice(1))
      if (!id) return
      const el = document.getElementById(id)
      if (el instanceof HTMLDetailsElement) el.open = true
      // A nested node (framework references): open every level above it too.
      for (let p = el?.parentElement?.closest('details'); p; p = p.parentElement?.closest('details')) p.open = true
      el?.scrollIntoView({ block: 'start' })
    }
    open()
    window.addEventListener('hashchange', open)
    return () => window.removeEventListener('hashchange', open)
  }, [])
  return null
}

/** Filters cards ([data-ref-card], text in data-ref-text) as you type. Without JavaScript everything shows. */
export function RefSearch({ placeholder }: { placeholder: string }) {
  const [q, setQ] = useState('')
  useEffect(() => {
    const needle = q.trim().toLowerCase()
    document.querySelectorAll<HTMLElement>('[data-ref-card]').forEach((el) => {
      el.hidden = Boolean(needle) && !(el.dataset.refText ?? '').includes(needle)
    })
    document.querySelectorAll<HTMLElement>('[data-ref-section]').forEach((sec) => {
      sec.hidden = Boolean(needle) && !sec.querySelector('[data-ref-card]:not([hidden])')
    })
  }, [q])
  return (
    <label className="ref-search">
      <span className="sr-only">Search</span>
      <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder} />
    </label>
  )
}
