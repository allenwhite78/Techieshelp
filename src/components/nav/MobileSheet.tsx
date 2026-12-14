'use client'
import Link from '../Link'
import { useEffect, useRef, useState } from 'react'
import type { Menu, MenuLink } from '@/lib/nav'
import { itemPath } from '@/lib/engage'
import { track } from '@/lib/track'
import ThemeToggle from '@/components/ThemeToggle'
import { getRecent, getToolkit, storageOk, type RecentItem } from '@/components/engage/storage'

/**
 * Mobile menu (navigation handoff §8): a full-screen sheet with search at the top, My toolkit and Recently used
 * pinned under it, the menus as accordions, then the theme toggle and footer links. Focus is kept inside while
 * it's open, Escape closes it and the page behind doesn't scroll.
 */
/**
 * `studios`: once the Studios menu is live (`showStudiosMenu`), the sheet lists every live studio under a "Studios"
 * accordion, matching the desktop menu, instead of the single Diagram Studio button.
 */
export default function MobileSheet({ menus, studio, studios, footer }: { menus: Menu[]; studio: MenuLink; studios?: (MenuLink & { icon: string })[]; footer: MenuLink[] }) {
  const [open, setOpen] = useState(false)
  const [saved, setSaved] = useState(0)
  const [recent, setRecent] = useState<RecentItem[]>([])
  const sheet = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    if (storageOk()) {
      setSaved(getToolkit().length)
      setRecent(getRecent().slice(0, 4))
    }
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    // The sticky header's backdrop blur would otherwise make it the sheet's containing block.
    document.documentElement.classList.add('ms-open')
    sheet.current?.querySelector<HTMLElement>('input, a, button')?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        button.current?.focus()
      }
      if (e.key === 'Tab' && sheet.current) {
        const f = [...sheet.current.querySelectorAll<HTMLElement>('a[href], button, input, summary')].filter((el) => !el.closest('[hidden]') && el.offsetParent !== null)
        if (!f.length) return
        const first = f[0]
        const last = f[f.length - 1]
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      document.documentElement.classList.remove('ms-open')
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const go = (menu: string, item: string) => {
    track('nav_click', { menu, item })
    setOpen(false)
  }

  return (
    <>
      <button ref={button} type="button" className="menu-btn" aria-expanded={open} aria-controls="mobile-sheet" onClick={() => setOpen(true)}>
        menu
      </button>
      <div id="mobile-sheet" ref={sheet} className="mobile-sheet" role="dialog" aria-modal="true" aria-label="Menu" hidden={!open}>
        <div className="ms-top">
          <form action="/search" method="get" role="search" className="ms-search" onSubmit={() => setOpen(false)}>
            <label htmlFor="ms-q" className="sr-only">Search Techies Help</label>
            <input id="ms-q" name="q" type="search" placeholder="Search tools, walkthroughs, articles…" autoComplete="off" />
          </form>
          <button type="button" className="ms-close" aria-label="Close menu" onClick={() => { setOpen(false); button.current?.focus() }}>×</button>
        </div>
        <div className="ms-pinned">
          <Link prefetch={false} href="/my-toolkit" onClick={() => go('mobile', 'My toolkit')}>☆ My toolkit{saved ? ` (${saved})` : ''}</Link>
          {recent.length > 0 && (
            <div className="ms-recent">
              <span className="eyebrow">Recently used</span>
              {recent.map((r) => <Link prefetch={false} key={`${r.type}:${r.slug}`} href={itemPath(r.type, r.slug)} onClick={() => go('mobile', 'recent')}>{r.title}</Link>)}
            </div>
          )}
        </div>
        {studios ? (
          <details className="ms-acc">
            <summary>Studios</summary>
            <Link prefetch={false} href="/studios" className="ms-hub" onClick={() => go('Studios', 'All studios')}>All studios →</Link>
            <ul className="ms-studios">
              {studios.map((s) => <li key={s.href}><Link prefetch={false} href={s.href} onClick={() => go('Studios', s.label)}><span aria-hidden="true">{s.icon}</span> {s.label}</Link></li>)}
            </ul>
          </details>
        ) : (
          <Link prefetch={false} href={studio.href} className="btn ghost sm ms-studio" onClick={() => { go('mobile', studio.label); if (studio.href.startsWith('/studio')) track('studio_open', { source: 'header' }) }}>{studio.label}</Link>
        )}
        {menus.map((m) => (
          <details key={m.key} className="ms-acc">
            <summary>{m.label}</summary>
            <Link prefetch={false} href={m.href} className="ms-hub" onClick={() => go(m.key, m.label)}>All {m.label.toLowerCase()} →</Link>
            {m.columns.map((c) => (
              <div key={c.heading} className="ms-sec">
                <h2 className="eyebrow">{c.heading}</h2>
                <ul>
                  {c.links.map((l) => <li key={`${l.label}|${l.href}`}><Link prefetch={false} href={l.href} onClick={() => go(m.key, l.label)}>{l.label}</Link></li>)}
                  {c.more && <li><Link prefetch={false} href={c.more.href} onClick={() => go(m.key, c.more!.label)}>{c.more.label} →</Link></li>}
                </ul>
              </div>
            ))}
          </details>
        ))}
        <div className="ms-foot">
          <ThemeToggle />
          <nav aria-label="More">{footer.map((l) => <Link prefetch={false} key={l.href} href={l.href} onClick={() => go('mobile', l.label)}>{l.label}</Link>)}</nav>
        </div>
      </div>
    </>
  )
}
