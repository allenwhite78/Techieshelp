'use client'
import Link from '../Link'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { Menu } from '@/lib/nav'
import { track } from '@/lib/track'

/**
 * Desktop drop-down menus (navigation handoff §3.5). Each heading is a real link to its hub, so the site works
 * without JavaScript; the ▾ button beside it opens the panel (disclosure pattern). Panels are server-rendered,
 * positioned over the page (no layout shift), close on Escape, outside click or Tab away, and arrow keys move
 * between items and columns.
 */
export default function MegaMenus({ menus, afterFirst }: { menus: Menu[]; afterFirst?: React.ReactNode }) {
  const [open, setOpen] = useState<string | null>(null)
  const root = useRef<HTMLDivElement>(null)
  const triggers = useRef<Record<string, HTMLButtonElement | null>>({})

  const close = useCallback((focusKey?: string) => {
    setOpen(null)
    if (focusKey) triggers.current[focusKey]?.focus()
  }, [])

  useEffect(() => {
    if (!open) return
    const onDoc = (e: MouseEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(null)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close(open)
    }
    document.addEventListener('mousedown', onDoc)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDoc)
      document.removeEventListener('keydown', onKey)
    }
  }, [open, close])

  const onPanelKey = (e: React.KeyboardEvent<HTMLDivElement>, key: string) => {
    const cols = [...e.currentTarget.querySelectorAll<HTMLElement>('[data-col]')]
    const items = (c: HTMLElement) => [...c.querySelectorAll<HTMLAnchorElement>('a')]
    const active = document.activeElement as HTMLElement | null
    const ci = cols.findIndex((c) => c.contains(active))
    if (ci < 0) return
    const list = items(cols[ci])
    const i = list.indexOf(active as HTMLAnchorElement)
    const go = (el?: HTMLElement) => {
      if (el) {
        e.preventDefault()
        el.focus()
      }
    }
    if (e.key === 'ArrowDown') go(list[i + 1] ?? list[0])
    else if (e.key === 'ArrowUp') go(list[i - 1] ?? list[list.length - 1])
    else if (e.key === 'ArrowRight') go(items(cols[(ci + 1) % cols.length])[0])
    else if (e.key === 'ArrowLeft') go(items(cols[(ci - 1 + cols.length) % cols.length])[0])
    else if (e.key === 'Home') go(list[0])
    else if (e.key === 'End') go(list[list.length - 1])
    else if (e.key === 'Tab' && !e.shiftKey && i === list.length - 1 && ci === cols.length - 1) close(key)
  }

  const clickItem = (menu: string, item: string) => {
    track('nav_click', { menu, item })
    setOpen(null)
  }

  return (
    <div className="mega" ref={root}>
      {menus.map((m, mi) => {
        const isOpen = open === m.key
        const panelId = `mega-${m.key}`
        return (
          <div key={m.key} className="mega-slot">
          <div className={`mega-item${isOpen ? ' open' : ''}`}>
            <Link prefetch={false} href={m.href} className="mega-top" onClick={() => clickItem(m.key, m.label)}>{m.label}</Link>
            <button
              type="button"
              ref={(el) => { triggers.current[m.key] = el }}
              className="mega-toggle"
              aria-expanded={isOpen}
              aria-controls={panelId}
              aria-label={`${m.label} menu`}
              onClick={() => setOpen(isOpen ? null : m.key)}
              onKeyDown={(e) => {
                if (e.key === 'ArrowDown' && !isOpen) {
                  e.preventDefault()
                  setOpen(m.key)
                  requestAnimationFrame(() => document.getElementById(panelId)?.querySelector<HTMLAnchorElement>('a')?.focus())
                }
              }}
            >
              <span aria-hidden="true">▾</span>
            </button>
            <div id={panelId} className={`mega-panel cols-${m.columns.length}`} hidden={!isOpen} onKeyDown={(e) => onPanelKey(e, m.key)}>
              {m.columns.map((c) => (
                <div key={c.heading} className="mega-col" data-col>
                  <h2 className="mega-h">{c.href ? <Link prefetch={false} href={c.href} onClick={() => clickItem(m.key, c.heading)}>{c.heading}</Link> : c.heading}</h2>
                  <ul>
                    {c.links.map((l) => (
                      <li key={`${l.label}|${l.href}`}>
                        <Link prefetch={false} href={l.href} onClick={() => clickItem(m.key, l.label)}>
                          <span className="mega-l">{l.label}</span>
                          {typeof l.count === 'number' && <span className="mega-n">{l.count}</span>}
                          {l.description && <span className="mega-d">{l.description}</span>}
                        </Link>
                      </li>
                    ))}
                    {c.more && (
                      <li className="mega-more"><Link prefetch={false} href={c.more.href} onClick={() => clickItem(m.key, c.more!.label)}>{c.more.label} →</Link></li>
                    )}
                  </ul>
                </div>
              ))}
            </div>
          </div>
          {mi === 0 && afterFirst}
          </div>
        )
      })}
      {menus.length === 0 && afterFirst}
    </div>
  )
}
