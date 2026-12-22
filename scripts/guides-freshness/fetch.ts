/**
 * Polite page fetching for the site bot's weekly checks (guides and the rest of the site): robots.txt respected,
 * at most one request per host every 1.5 s, redirects followed by hand so every hop is recorded, results cached
 * for the run. No network calls at import time.
 */
import { robotsDisallows, type Hop } from './checks'

// Without Accept-Language, Google's documentation comes back in a different language on each visit (22 Dec 2026).

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

export function politeFetcher(ua: string) {
  const robotsCache = new Map<string, string>()
  const lastHit = new Map<string, number>()
  async function polite(host: string) {
    const wait = (lastHit.get(host) ?? 0) + 1500 - Date.now()
    if (wait > 0) await sleep(wait)
    lastHit.set(host, Date.now())
  }
  async function allowed(url: string): Promise<boolean> {
    const u = new URL(url)
    if (!robotsCache.has(u.host)) {
      try {
        const r = await fetch(`${u.origin}/robots.txt`, { headers: { 'User-Agent': ua }, signal: AbortSignal.timeout(15000) })
        robotsCache.set(u.host, r.ok ? await r.text() : '')
      } catch { robotsCache.set(u.host, '') }
    }
    return !robotsDisallows(robotsCache.get(u.host)!, u.pathname)
  }
  const pageCache = new Map<string, { hops: Hop[]; html: string; headers: Record<string, string> }>()
  async function fetchPage(url: string) {
    if (pageCache.has(url)) return pageCache.get(url)!
    const hops: Hop[] = []
    let cur = url, html = '', headers: Record<string, string> = {}
    for (let i = 0; i < 6; i++) {
      await polite(new URL(cur).host)
      try {
        const r = await fetch(cur, { redirect: 'manual', headers: { 'User-Agent': ua, Accept: 'text/html,application/xhtml+xml,*/*;q=0.8', 'Accept-Language': 'en' }, signal: AbortSignal.timeout(20000) })
        hops.push({ url: cur, status: r.status })
        if (r.status >= 300 && r.status < 400 && r.headers.get('location')) { cur = new URL(r.headers.get('location')!, cur).toString(); continue }
        if (r.ok) { html = await r.text(); headers = Object.fromEntries(r.headers.entries()) }
        break
      } catch { hops.push({ url: cur, status: 0 }); break }
    }
    const res = { hops, html, headers }
    pageCache.set(url, res)
    return res
  }
  return { allowed, fetchPage }
}
