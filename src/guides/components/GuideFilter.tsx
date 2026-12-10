'use client'
import { useEffect, useState } from 'react'

type Opt = [value: string, label: string]

/**
 * Filters the /guides grid by vendor, category, difficulty, time and "free to try", plus a text search.
 * Works without JavaScript: everything shows. Filters stay on the page (not in the URL), so the index has one
 * indexable view.
 */
export default function GuideFilter({ vendors, categories }: { vendors: Opt[]; categories: Opt[] }) {
  const [q, setQ] = useState('')
  const [vendor, setVendor] = useState('')
  const [category, setCategory] = useState('')
  const [difficulty, setDifficulty] = useState('')
  const [time, setTime] = useState('')
  const [free, setFree] = useState(false)
  const [shown, setShown] = useState<number | null>(null)

  // Links from the "Guides & templates" menu (?vendor=…) pre-select a filter. Menu shortcuts that are really
  // categories (Microsoft Entra, Firewalls) map to the matching category.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search)
    const v = q.get('vendor') ?? '', c = q.get('category') ?? ''
    const alias: Record<string, string> = { 'microsoft-entra': 'identity', entra: 'identity', firewalls: 'firewalls-vpn', vpn: 'firewalls-vpn' }
    if (v && vendors.some(([x]) => x === v)) setVendor(v) // eslint-disable-line react-hooks/set-state-in-effect -- read once from the URL
    else if (v || c) {
      const cat = alias[v || c] ?? (v || c)
      if (categories.some(([x]) => x === cat)) setCategory(cat)
    }
  }, [vendors, categories])

  useEffect(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean)
    let n = 0
    document.querySelectorAll<HTMLElement>('[data-guide]').forEach((el) => {
      const d = el.dataset
      const hide = Boolean(
        (vendor && !(d.vendors ?? '').split(' ').includes(vendor)) ||
          (category && d.category !== category) ||
          (difficulty && d.difficulty !== difficulty) ||
          (time && d.time !== time) ||
          (free && d.free !== '1') ||
          (words.length && !words.every((w) => (d.text ?? '').includes(w))),
      )
      el.hidden = hide
      if (!hide && !el.classList.contains('planned')) n++
    })
    document.querySelectorAll<HTMLElement>('[data-guide-group]').forEach((g) => { g.hidden = !g.querySelector('[data-guide]:not([hidden])') })
    setShown(n)
  }, [q, vendor, category, difficulty, time, free])

  const select = (label: string, value: string, set: (v: string) => void, opts: Opt[]) => (
    <label className="field gd-filter-field">
      <span>{label}</span>
      <select value={value} onChange={(e) => set(e.target.value)}>
        <option value="">All</option>
        {opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </label>
  )

  return (
    <div className="gd-filter" role="search" aria-label="Filter guides">
      <label className="field gd-filter-search">
        <span>Search guides</span>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="e.g. Conditional Access, VPN, Caddy" />
      </label>
      {select('Vendor', vendor, setVendor, vendors)}
      {select('Category', category, setCategory, categories)}
      {select('Difficulty', difficulty, setDifficulty, [['beginner', 'Beginner'], ['intermediate', 'Intermediate'], ['advanced', 'Advanced']])}
      {select('Time', time, setTime, [['short', 'Up to 30 min'], ['medium', '30–90 min'], ['long', 'Over 90 min']])}
      <label className="gd-filter-free"><input type="checkbox" checked={free} onChange={(e) => setFree(e.target.checked)} /> Free to try</label>
      <p className="muted gd-filter-count" aria-live="polite">{shown === null ? '' : `${shown} guide${shown === 1 ? '' : 's'}`}</p>
    </div>
  )
}
