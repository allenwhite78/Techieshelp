'use client'
import Link from '../Link'
import { useEffect, useState } from 'react'
import { openPalette } from './CommandPalette'

/** Header Search: opens the ⌘K palette, or falls back to /search without JS or with a modifier click. */
export default function SearchButton() {
  const [hint, setHint] = useState('')
  useEffect(() => setHint(/Mac|iPhone|iPad/.test(navigator.platform) ? '⌘K' : 'Ctrl K'), [])
  return (
    <Link
      href="/search"
      prefetch={false}
      className="btn ghost sm header-cta search-btn"
      aria-keyshortcuts="Control+K Meta+K /"
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
        e.preventDefault()
        openPalette()
      }}
    >
      <span aria-hidden="true">⌕</span> <span className="search-label">Search</span>
      {hint && <kbd className="search-kbd" aria-hidden="true">{hint}</kbd>}
    </Link>
  )
}
