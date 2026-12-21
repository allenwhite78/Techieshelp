#!/usr/bin/env node
/**
 * Load test (the #183 method, kept in the repo for Site stats S1): N concurrent readers each fetch a random page
 * from a mix of nine, for a fixed time. With --beacon, every page view also sends a Site stats beacon, as a
 * browser would. Reports page response times (p50, p95, p99), errors and the server's peak memory (RSS, read
 * from /proc for --pid).
 *
 *   node scripts/perf/load.mjs --base http://127.0.0.1:3001 --readers 60 --seconds 60 --pid 1234 [--beacon]
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs'

const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d }
const base = arg('base', 'http://127.0.0.1:3001')
const readers = Number(arg('readers', 60)), seconds = Number(arg('seconds', 60))
/** The server's process: --pid, or the first process running "node server.js". */
const findPid = () => { for (const d of readdirSync('/proc')) { if (!/^\d+$/.test(d)) continue; try { if (/^next-server|node\u0000server\.js/.test(readFileSync(`/proc/${d}/cmdline`, 'utf8'))) return d } catch {} } return null }
const pid = arg('pid') && existsSync(`/proc/${arg('pid')}`) ? arg('pid') : findPid()
const beacon = process.argv.includes('--beacon')
/** Like a browser: the beacon is sent without waiting for it, and the reader moves on to the next page. */
const async_ = process.argv.includes('--async')
const pending = []
/** On a build without the beacon: the same number of requests, using a cheap stand-in (e.g. /robots.txt). */
const standin = arg('standin')
const PAGES = (arg('pages') ?? '/,/studio,/diagram-studio,/apps/it-deadline-calendar,/guides,/patch-tuesday,/walkthroughs,/apps,/sitemap.xml').split(',')
const UAS = [
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15',
]

const rss = () => { try { return Number(/VmRSS:\s+(\d+)/.exec(readFileSync(`/proc/${pid}/status`, 'utf8'))[1]) * 1024 } catch { return 0 } }
let peak = rss(), start = rss()
const sampler = pid ? setInterval(() => { peak = Math.max(peak, rss()) }, 250) : null

const times = [], beaconTimes = []
let errors = 0, beaconErrors = 0
const end = Date.now() + seconds * 1000

async function reader(n) {
  const ua = UAS[n % UAS.length], ip = `198.51.100.${(n % 250) + 1}` // RFC 5737 documentation range
  while (Date.now() < end) {
    const path = PAGES[Math.floor(Math.random() * PAGES.length)]
    const t = performance.now()
    try {
      const r = await fetch(base + path, { headers: { 'user-agent': ua, 'x-forwarded-for': ip } })
      await r.arrayBuffer()
      if (!r.ok) errors++
    } catch { errors++ }
    times.push(performance.now() - t)
    if (standin && !beacon) {
      const b = performance.now()
      try { const r = await fetch(base + standin, { headers: { 'user-agent': ua, 'x-forwarded-for': ip } }); await r.arrayBuffer() } catch { beaconErrors++ }
      beaconTimes.push(performance.now() - b)
    }
    if (beacon && async_) {
      const b = performance.now()
      pending.push(fetch(`${base}/api/s`, { method: 'POST', body: JSON.stringify({ p: path, r: 'https://www.google.com/' }), headers: { 'content-type': 'text/plain;charset=UTF-8', 'user-agent': ua, 'x-forwarded-for': ip } })
        .then((r) => { if (r.status !== 204) beaconErrors++; beaconTimes.push(performance.now() - b) }, () => { beaconErrors++ }))
      continue
    }
    if (beacon) {
      const b = performance.now()
      try {
        const r = await fetch(`${base}/api/s`, { method: 'POST', body: JSON.stringify({ p: path, r: 'https://www.google.com/' }), headers: { 'content-type': 'text/plain;charset=UTF-8', 'user-agent': ua, 'x-forwarded-for': ip } })
        if (r.status !== 204) beaconErrors++
      } catch { beaconErrors++ }
      beaconTimes.push(performance.now() - b)
    }
  }
}

await Promise.all(Array.from({ length: readers }, (_, i) => reader(i)))
await Promise.all(pending)
if (sampler) clearInterval(sampler)
const pct = (a, p) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))] : 0 }
const out = {
  readers, seconds, beacon, pages: times.length, errors,
  p50: Math.round(pct(times, 50)), p95: Math.round(pct(times, 95)), p99: Math.round(pct(times, 99)),
  ...(beacon || standin ? { [beacon ? 'beacons' : 'standins']: beaconTimes.length, beaconErrors, beaconP95: Math.round(pct(beaconTimes, 95)) } : {}),
  ...(false ? { beacons: beaconTimes.length, beaconErrors, beaconP95: Math.round(pct(beaconTimes, 95)) } : {}),
  startRssMb: Math.round(start / 1048576), peakRssMb: Math.round(peak / 1048576),
}
console.log(JSON.stringify(out))
