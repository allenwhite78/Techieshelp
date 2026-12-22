'use client'

import { useEffect, useRef, useState } from 'react'
import Link from '../Link'
import { track } from '@/lib/track'
import { liveStudios, nextStudio, type StudioInfo } from '@/studio/platform/studios'

/**
 * The header's "Studios ▾" menu (CIO direction §4.3): each live studio with its icon, name and the job it does,
 * the next studio greyed as "In development", and "All studios". Rendered by SiteHeader only once a second studio
 * is live (`showStudiosMenu`); until then the header keeps its single "Diagram Studio" button.
 * Clicks are counted with the existing `nav_click` event, labels only.
 */
export default function StudiosMenu({ studios }: { studios?: StudioInfo[] }) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const live = liveStudios(studios)
  const next = nextStudio(studios)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    const onDown = (e: MouseEvent) => { if (root.current && !root.current.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('keydown', onKey)
    document.addEventListener('mousedown', onDown)
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('mousedown', onDown) }
  }, [open])

  const go = (item: string) => { track('nav_click', { menu: 'Studios', item }); setOpen(false) }

  return (
    <div className="studios-menu" ref={root}>
      <button type="button" className="studio-btn" aria-expanded={open} aria-controls="studios-menu-list" onClick={() => setOpen((o) => !o)}>
        Studios <span aria-hidden="true">▾</span>
      </button>
      {open && (
        <div id="studios-menu-list" className="studios-menu-panel">
          <ul>
            {live.map((s) => (
              <li key={s.id}>
                <Link href={s.landing} className="studios-menu-item" onClick={() => go(s.name)}>
                  <span className="studios-menu-icon" aria-hidden="true">{s.icon}</span>
                  <span><strong>{s.name}{s.beta && <span className="chip studio-beta">Beta</span>}</strong><span className="muted small">{s.tagline}</span></span>
                </Link>
              </li>
            ))}
            {next && (
              <li>
                <span className="studios-menu-item is-next" aria-disabled="true">
                  <span className="studios-menu-icon" aria-hidden="true">{next.icon}</span>
                  <span><strong>{next.name}</strong><span className="muted small">In development · {next.tagline}</span></span>
                </span>
              </li>
            )}
          </ul>
          <Link href="/studios" className="studios-menu-all" onClick={() => go('All studios')}>All studios →</Link>
        </div>
      )}
    </div>
  )
}
