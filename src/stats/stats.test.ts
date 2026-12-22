import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
vi.mock('server-only', () => ({}))
import { aggregate, DimCaps, seenKey } from './aggregate'
import { browserOf, deviceOf, normalisePath, referrerDomain, toHit, type Hit } from './classify'
import { DIM_CAP, LANDING_CAP, OTHER, STATS_EVENTS } from './config'
import { landingSource } from './sources'
import { dailyCutoff, earlyCutoff, monthlyCutoff } from './dates'
import { visitorHash } from './visitor'

const CHROME = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1'
const hit = (o: Partial<Hit> = {}): Hit => ({ day: '2026-12-21', path: '/apps/cidr', notFound: false, referrer: null, device: 'desktop', browser: 'Chrome', event: null, visitor: 'v1', ...o })
const known = new Set(['/', '/apps/cidr', '/guides/x', '/studio/documents'])
const resolve = (p: string, nf: boolean) => (known.has(p) ? { page: p } : nf ? { notFound: p } : { page: OTHER })

describe('classifying a beacon', () => {
  it('reads device and browser from the user agent', () => {
    expect([deviceOf(CHROME), browserOf(CHROME)]).toEqual(['desktop', 'Chrome'])
    expect([deviceOf(IPHONE), browserOf(IPHONE)]).toEqual(['mobile', 'Safari'])
    expect(browserOf('Mozilla/5.0 (Windows NT 10.0) AppleWebKit/537.36 Chrome/131.0 Safari/537.36 Edg/131.0')).toBe('Edge')
    expect(browserOf('Mozilla/5.0 (X11; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0')).toBe('Firefox')
    expect(deviceOf('Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Safari/604.1')).toBe('tablet')
  })
  it('keeps the pathname only', () => {
    expect(normalisePath('/apps/cidr/?q=10.0.0.0#x')).toBe('/apps/cidr')
    expect(normalisePath('/')).toBe('/')
    expect(normalisePath('https://evil.example/x')).toBeNull()
    expect(normalisePath('//evil.example')).toBeNull()
    expect(normalisePath('/a b')).toBeNull()
    expect(normalisePath(`/${'x'.repeat(300)}`)).toBeNull()
    expect(normalisePath(42)).toBeNull()
  })
  it('keeps the referrer domain only, never our own', () => {
    expect(referrerDomain('https://www.google.com/search?q=cidr+calculator', 'techieshelp.com')).toBe('google.com')
    expect(referrerDomain('https://chatgpt.com/c/123', 'techieshelp.com')).toBe('chatgpt.com')
    expect(referrerDomain('https://techieshelp.com/apps', 'techieshelp.com')).toBeNull()
    expect(referrerDomain('https://www.techieshelp.com/apps', 'techieshelp.com')).toBeNull()
    expect(referrerDomain('android-app://com.slack', 'techieshelp.com')).toBeNull()
    expect(referrerDomain('not a url', 'techieshelp.com')).toBeNull()
  })
  it('drops Global Privacy Control, bots, bad paths and unknown events', () => {
    expect(toHit({ p: '/' }, CHROME, true, 'techieshelp.com', '2026-12-21', 'v')).toBe('gpc')
    expect(toHit({ p: '/' }, 'Googlebot/2.1', false, 'techieshelp.com', '2026-12-21', 'v')).toBe('bot')
    expect(toHit({ p: '/' }, null, false, 'techieshelp.com', '2026-12-21', 'v')).toBe('bot')
    expect(toHit({ p: 'x' }, CHROME, false, 'techieshelp.com', '2026-12-21', 'v')).toBe('bad-path')
    expect(toHit({ p: '/', e: 'drop_table' }, CHROME, false, 'techieshelp.com', '2026-12-21', 'v')).toBe('bad-event')
    expect(toHit({ p: '/apps/cidr', e: 'app_use', r: 'https://google.com/' }, CHROME, false, 'techieshelp.com', '2026-12-21', 'v')).toMatchObject({ event: 'app_use', referrer: null })
    expect(toHit({ p: '/', r: 'https://google.com/', nf: 1 }, IPHONE, false, 'techieshelp.com', '2026-12-21', 'v')).toEqual({ day: '2026-12-21', path: '/', notFound: true, referrer: 'google.com', device: 'mobile', browser: 'Safari', event: null, visitor: 'v' })
  })
})

describe('the visitor hash', () => {
  const req = (ip: string, ua = CHROME) => new Request('https://techieshelp.com/api/s', { headers: { 'x-forwarded-for': ip, 'user-agent': ua } })
  it('is stable for a day and changes with the salt, the IP or the browser', () => {
    const a = visitorHash(req('203.0.113.7'), 'salt-1')
    expect(a).toHaveLength(22)
    expect(visitorHash(req('203.0.113.7'), 'salt-1')).toBe(a)
    expect(visitorHash(req('203.0.113.7'), 'salt-2')).not.toBe(a)
    expect(visitorHash(req('203.0.113.8'), 'salt-1')).not.toBe(a)
    expect(visitorHash(req('203.0.113.7', IPHONE), 'salt-1')).not.toBe(a)
    expect(a).not.toContain('203')
  })
})

describe('aggregating a batch into daily totals', () => {
  it('counts views per page and visitors once per scope', () => {
    const b = aggregate([hit(), hit(), hit({ visitor: 'v2' }), hit({ path: '/guides/x' })], resolve, new DimCaps().fits)
    expect(b.pages).toEqual([{ day: '2026-12-21', path: '/apps/cidr', views: 3 }, { day: '2026-12-21', path: '/guides/x', views: 1 }])
    expect(b.dims.find((d) => d.dim === 'site')).toMatchObject({ value: 'all', views: 4 })
    // v1 on two pages and v2 on one: three page keys, two site keys, two device and two browser keys.
    expect(b.seen.filter((s) => s.target.kind === 'page')).toHaveLength(3)
    expect(b.seen.filter((s) => s.target.kind === 'dim' && s.target.dim === 'site')).toHaveLength(2)
    expect(b.seen[0].key).toBe(seenKey('v1', 'p:/apps/cidr'))
    expect(b.seen.every((s) => s.key !== 'v1' && s.key !== 'v2')).toBe(true)
  })
  it('puts unknown paths in "(other)" and 404s in their own list', () => {
    const b = aggregate([hit({ path: '/wp-login.php' }), hit({ path: '/old-post', notFound: true })], resolve, new DimCaps().fits)
    expect(b.pages).toEqual([{ day: '2026-12-21', path: OTHER, views: 1 }])
    expect(b.dims.find((d) => d.dim === '404')).toMatchObject({ value: '/old-post', views: 1 })
  })
  it('counts events per page and event, not as views', () => {
    const b = aggregate([hit({ event: 'app_use' }), hit({ event: 'app_use' }), hit({ path: '/studio/documents', event: 'docstudio_file_loaded' })], resolve, new DimCaps().fits)
    expect(b.pages).toEqual([])
    expect(b.events).toEqual([{ day: '2026-12-21', path: '/apps/cidr', event: 'app_use', count: 2 }, { day: '2026-12-21', path: '/studio/documents', event: 'docstudio_file_loaded', count: 1 }])
  })
  it('caps distinct referrers a day; the rest count as "(other)"', () => {
    const caps = new DimCaps()
    const hits = Array.from({ length: DIM_CAP + 5 }, (_, i) => hit({ referrer: `site${i}.example`, visitor: `v${i}` }))
    const b = aggregate(hits, resolve, caps.fits)
    const refs = b.dims.filter((d) => d.dim === 'referrer')
    expect(refs).toHaveLength(DIM_CAP + 1)
    expect(refs.find((r) => r.value === OTHER)?.views).toBe(5)
    // Values already counted today still fit after the cap.
    expect(caps.fits('2026-12-21', 'referrer', 'site0.example')).toBe(true)
    expect(caps.fits('2026-12-21', 'referrer', 'new.example')).toBe(false)
  })
})

describe('visitors per event and landings (S4)', () => {
  it('counts each visitor once per event and page', () => {
    const b = aggregate([hit({ event: 'app_use' }), hit({ event: 'app_use' }), hit({ event: 'app_use', visitor: 'v2' }), hit({ event: 'share' })], resolve, new DimCaps().fits)
    expect(b.seen.map((s) => s.target)).toEqual([
      { kind: 'event', path: '/apps/cidr', event: 'app_use' }, { kind: 'event', path: '/apps/cidr', event: 'app_use' }, { kind: 'event', path: '/apps/cidr', event: 'share' },
    ])
    expect(b.landings).toEqual([])
  })
  it('groups landings by source from the domain alone', () => {
    const of = (list: string[]) => list.map(landingSource)
    expect(of(['google.com', 'www.google.co.uk', 'google.com.au', 'google.de'])).toEqual(Array(4).fill('google'))
    expect(of(['bing.com', 'cn.bing.com'])).toEqual(['bing', 'bing'])
    expect(of(['chatgpt.com', 'gemini.google.com', 'copilot.microsoft.com', 'claude.ai', 'perplexity.ai'])).toEqual(Array(5).fill('ai'))
    // Search Console and Gmail are Google's, but nobody searched there.
    expect(of(['search.google.com', 'mail.google.com', 'notgoogle.com', 'google.com.evil.example', 'notbing.com', 'reddit.com'])).toEqual(Array(6).fill('other'))
  })
  it('counts only pages reached from another site, with missing pages as other pages', () => {
    const b = aggregate([hit({ referrer: 'google.com' }), hit({ referrer: 'google.co.uk', visitor: 'v2' }), hit(), hit({ path: '/guides/x', referrer: 'chatgpt.com' }), hit({ path: '/gone', notFound: true, referrer: 'bing.com' })], resolve, new DimCaps().fits)
    expect(b.landings).toEqual([
      { day: '2026-12-21', source: 'google', path: '/apps/cidr', views: 2 }, { day: '2026-12-21', source: 'ai', path: '/guides/x', views: 1 }, { day: '2026-12-21', source: 'bing', path: OTHER, views: 1 },
    ])
  })
  it('caps landing rows a day; the rest count as other pages', () => {
    const many = Array.from({ length: LANDING_CAP + 7 }, (_, i) => hit({ path: `/apps/t${i}`, referrer: 'google.com', visitor: `v${i}` }))
    const b = aggregate(many, (p) => ({ page: p }), new DimCaps().fits)
    expect(b.landings).toHaveLength(LANDING_CAP + 1)
    expect(b.landings.find((l) => l.path === OTHER)?.views).toBe(7)
  })
})

describe('retention dates', () => {
  it('rolls up whole months', () => {
    expect(dailyCutoff('2026-12-21', 13)).toBe('2025-11-01')
    expect(dailyCutoff('2026-03-05', 3)).toBe('2025-12-01')
    expect(monthlyCutoff('2026-12-21', 5)).toBe('2021-12-01')
    expect(monthlyCutoff('2026-12-21', 'forever')).toBeNull()
  })
  it('rolls up early a month at a time, never the current month', () => {
    expect(earlyCutoff('2026-03-14', '2026-12-21')).toBe('2026-04-01')
    expect(earlyCutoff('2026-11-30', '2026-12-21')).toBe('2026-12-01')
    expect(earlyCutoff('2026-12-02', '2026-12-21')).toBeNull()
  })
})

/* ---------- Guards over the source ---------- */

const walk = (dir: string): string[] => readdirSync(dir).flatMap((f) => { const p = join(dir, f); return statSync(p).isDirectory() ? walk(p) : /\.tsx?$/.test(f) ? [p] : [] })
const SRC = walk('src')

describe('privacy and consistency guards', () => {
  it('every track() event name is one Site stats accepts', () => {
    const used = new Set<string>()
    for (const f of SRC) for (const m of readFileSync(f, 'utf8').matchAll(/\btrack\(\s*([^,)]*)/g)) for (const n of m[1].matchAll(/'([a-z][a-z0-9_]+)'/g)) if (n[1].includes('_')) used.add(n[1])
    const missing = [...used].filter((e) => !(STATS_EVENTS as readonly string[]).includes(e))
    expect(missing).toEqual([])
    expect(used.size).toBeGreaterThan(30)
  })
  it('the beacon uses no cookies or browser storage and honours Global Privacy Control', () => {
    const src = readFileSync('src/components/SiteStatsBeacon.tsx', 'utf8')
    expect(src).not.toMatch(/document\.cookie|localStorage|sessionStorage|indexedDB|caches\./)
    expect(src).toMatch(/globalPrivacyControl/)
    expect(src).toMatch(/sendBeacon/)
    // Automated browsers are skipped before anything is sent, and the flag itself is never part of what's sent.
    expect(src).toMatch(/if \(n\.globalPrivacyControl \|\| n\.webdriver \|\|[^\n]*\) return/)
    expect(src.match(/n\.webdriver/g)).toHaveLength(1)
    // Under 1 KB of logic once comments and whitespace are gone (§2).
    const code = src.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '').replace(/\s+/g, ' ')
    expect(code.length).toBeLessThan(1024)
  })
  it('only visitor.ts reads the IP, and nothing in Site stats logs or stores it or the user agent', () => {
    for (const f of SRC.filter((p) => /src\/stats\/|src\/app\/api\/s\/|src\/app\/api\/site-stats\//.test(p) && !p.endsWith('.test.ts'))) {
      const src = readFileSync(f, 'utf8')
      if (!f.endsWith('visitor.ts')) expect(src, f).not.toMatch(/clientIp|x-forwarded-for|x-real-ip|cf-connecting-ip|remoteAddress/i)
      expect(src, f).not.toMatch(/console\.(log|info|warn|error)\(/)
      expect(src, f).not.toMatch(/set-cookie|cookies\(\)/i)
    }
    // The tables hold no IP, user agent or raw visitor hash column.
    const mig = ['20261221_163210_site_stats', '20261222_222500_site_stats_landings'].map((m) => readFileSync(`src/migrations/${m}.ts`, 'utf8')).join('\n')
    expect(mig).not.toMatch(/"ip|user_agent|"ua"|"visitor"/i)
  })
  it('the endpoint answers 204 for every outcome', () => {
    const src = readFileSync('src/app/api/s/route.ts', 'utf8')
    expect([...src.matchAll(/return (\w+)\(/g)].every((m) => m[1] === 'done')).toBe(true)
    expect(src).toMatch(/status: 204/)
  })
})
