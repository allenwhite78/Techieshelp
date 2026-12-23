#!/usr/bin/env node
/**
 * Core Web Vitals in the lab (for Site stats S1, before and after): for each page, loads it in Chromium with a
 * 4× slower CPU, waits for the page to settle and reads LCP, CLS and total blocking time (TBT, the lab stand-in
 * for INP). Each page runs `--runs` times; the median is reported.
 *
 *   node scripts/perf/vitals.mjs --base http://127.0.0.1:3001 --runs 5 --pages /,/apps/x
 */
import { chromium } from 'playwright'

const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d }
const base = arg('base', 'http://127.0.0.1:3001'), runs = Number(arg('runs', 5))
const pages = arg('pages', '/,/apps/it-deadline-calendar,/guides,/walkthroughs,/document-studio').split(',')
const median = (a) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)] }

const OBSERVE = `(() => {
  window.__v = { lcp: 0, cls: 0, tbt: 0, beacons: 0 }
  new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__v.lcp = e.startTime }).observe({ type: 'largest-contentful-paint', buffered: true })
  new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__v.cls += e.value }).observe({ type: 'layout-shift', buffered: true })
  new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__v.tbt += Math.max(0, e.duration - 50) }).observe({ type: 'longtask', buffered: true })
  const sb = navigator.sendBeacon?.bind(navigator)
  if (sb) navigator.sendBeacon = (u, d) => { if (String(u).includes('/api/s')) window.__v.beacons++; return sb(u, d) }
})()`

const b = await chromium.launch()
const result = {}
for (const p of pages) {
  const rows = []
  for (let i = 0; i < runs; i++) {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 800 } })
    // The beacon skips automated browsers; this measures what a reader's browser does, so say it isn't one.
    await ctx.addInitScript(() => Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }))
    await ctx.addInitScript(OBSERVE)
    await ctx.addInitScript(() => { try { localStorage.setItem('th-consent-v1', JSON.stringify({ analytics: false, ads: false, at: 'test' })) } catch {} })
    const page = await ctx.newPage()
    const cdp = await ctx.newCDPSession(page)
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
    await page.goto(base + p, { waitUntil: 'load', timeout: 120000 })
    await page.waitForTimeout(6000)
    rows.push(await page.evaluate(() => window.__v))
    await ctx.close()
  }
  result[p] = { lcpMs: Math.round(median(rows.map((r) => r.lcp))), cls: Number(median(rows.map((r) => r.cls)).toFixed(3)), tbtMs: Math.round(median(rows.map((r) => r.tbt))), beaconsSent: median(rows.map((r) => r.beacons)) }
}
await b.close()
console.log(JSON.stringify(result, null, 1))
