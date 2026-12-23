'use client'
import { usePathname } from 'next/navigation'
import { useEffect, useRef } from 'react'

/**
 * Site stats beacon (claude/proposal-site-stats.md §2): one small POST per page view, sent with
 * navigator.sendBeacon while the browser is idle after the page is interactive. No cookies and nothing stored in
 * the browser. Skipped entirely when the browser sends Global Privacy Control, or says it's being driven by
 * automation (that's read here only, never sent). The referrer (domain only, kept
 * by the server) is sent with the first page of a visit only. Events reach it through track() (src/lib/track.ts).
 */
export default function SiteStatsBeacon() {
  const path = usePathname()
  const first = useRef(true)
  useEffect(() => {
    const n = navigator as Navigator & { globalPrivacyControl?: boolean }
    if (n.globalPrivacyControl || n.webdriver || typeof n.sendBeacon !== 'function') return
    const send = (b: Record<string, unknown>) => { try { n.sendBeacon('/api/s', JSON.stringify(b)) } catch { /* never affects the page */ } }
    const w = window as Window & { __thStats?: (e: string) => void }
    w.__thStats ??= (e: string) => send({ p: location.pathname, e })
    const body: Record<string, unknown> = { p: path }
    if (first.current && document.referrer) body.r = document.referrer
    if (document.querySelector('[data-th-404]')) body.nf = 1
    first.current = false
    const go = () => send(body)
    if ('requestIdleCallback' in window) requestIdleCallback(go, { timeout: 5000 })
    else setTimeout(go, 1500)
  }, [path])
  return null
}
