import { beforeEach, describe, expect, it } from 'vitest'
import { MAX_IN_FLIGHT, buildUrl, cleanName, detectNetwork, ipScope, normValue, parseDoh, parseIp, query, queryMany, resetDohState, reverseName, workingProvider, type Fetcher } from './doh'

const json = (body: unknown, status = 200, ct = 'application/dns-json') => new Response(JSON.stringify(body), { status, headers: { 'content-type': ct } })
const answer = { Status: 0, TC: false, RD: true, RA: true, AD: true, CD: false, Answer: [{ name: 'contoso.com.', type: 1, TTL: 300, data: '192.0.2.10' }] }

beforeEach(() => resetDohState())

describe('parseDoh', () => {
  it('reads answers, flags and TTLs', () => {
    const r = parseDoh('cloudflare', 'contoso.com', 'A', answer)
    expect(r.ok && r.answers).toEqual([{ name: 'contoso.com', type: 'A', ttl: 300, data: '192.0.2.10' }])
    expect(r.ok && r.flags.ad).toBe(true)
  })
  it('treats non-DNS JSON as intercepted', () => {
    expect(parseDoh('google', 'x', 'A', { hello: 1 })).toMatchObject({ ok: false, kind: 'intercepted' })
    expect(parseDoh('google', 'x', 'A', null)).toMatchObject({ ok: false })
  })
  it('reads Google’s client subnet echo', () => {
    const r = parseDoh('google', 'x', 'A', { ...answer, edns_client_subnet: '34.4.48.0/24/0' })
    expect(r.ok && r.ecs).toEqual({ subnet: '34.4.48.0/24', scope: 0 })
  })
  it('ignores malformed records', () => {
    const r = parseDoh('google', 'x', 'A', { Status: 0, Answer: [{ name: 1 }, { name: 'a.', type: 16, data: 'x'.repeat(20000) }] })
    expect(r.ok && r.answers.length).toBe(1)
    expect(r.ok && r.answers[0].data.length).toBe(8192)
  })
})

describe('query', () => {
  it('builds provider-specific URLs', () => {
    expect(buildUrl('google', 'contoso.com', 'A', { dnssec: true, ecs: '34.4.48.0/24' })).toBe('https://dns.google/resolve?name=contoso.com&type=A&do=true&edns_client_subnet=34.4.48.0%2F24')
    expect(buildUrl('cloudflare', 'contoso.com', 'A', { dnssec: true, ecs: '34.4.48.0/24' })).toBe('https://cloudflare-dns.com/dns-query?name=contoso.com&type=A&do=1')
  })
  it('caches for 60 seconds and never caches failures', async () => {
    let n = 0
    const f: Fetcher = async () => (n++, json(answer))
    await query('cloudflare', 'contoso.com', 'A', {}, f)
    await query('cloudflare', 'contoso.com', 'A', {}, f)
    expect(n).toBe(1)
    let m = 0
    const bad: Fetcher = async () => { m++; throw new TypeError('Failed to fetch') }
    expect(await query('google', 'contoso.com', 'A', {}, bad)).toMatchObject({ ok: false, kind: 'blocked' })
    await new Promise((r) => setTimeout(r, 0))
    await query('google', 'contoso.com', 'A', {}, bad)
    expect(m).toBe(2)
  })
  it('spots block pages, rate limits and HTTP errors', async () => {
    expect(await query('google', 'a.com', 'A', {}, async () => new Response('<html>Blocked by policy</html>', { headers: { 'content-type': 'text/html' } }))).toMatchObject({ kind: 'intercepted' })
    expect(await query('google', 'b.com', 'A', {}, async () => json({}, 429))).toMatchObject({ kind: 'rate-limited' })
    expect(await query('google', 'c.com', 'A', {}, async () => json({}, 503))).toMatchObject({ kind: 'http' })
  })
  it('keeps at most 6 requests in flight', async () => {
    let live = 0
    let peak = 0
    const f: Fetcher = async () => {
      live++
      peak = Math.max(peak, live)
      await new Promise((r) => setTimeout(r, 5))
      live--
      return json(answer)
    }
    await Promise.all(Array.from({ length: 20 }, (_, i) => query('cloudflare', `h${i}.contoso.com`, 'A', {}, f)))
    expect(peak).toBeLessThanOrEqual(MAX_IN_FLIGHT)
    const res = await queryMany(Array.from({ length: 13 }, (_, i) => i), (i) => query('google', `q${i}.contoso.com`, 'A', {}, f), 1)
    expect(res).toHaveLength(13)
  })
})

describe('network detection', () => {
  it('falls back to the other provider when the first is blocked', async () => {
    const f: Fetcher = async (url) => {
      if (url.includes('cloudflare')) throw new TypeError('blocked')
      return json(answer)
    }
    const r = await detectNetwork('cloudflare', f)
    expect(r).toEqual({ working: 'google', probes: { cloudflare: 'blocked', google: 'ok' } })
    expect(workingProvider()).toBe('google')
  })
  it('reports every provider blocked, including a block page', async () => {
    const f: Fetcher = async (url) => (url.includes('google') ? new Response('<html>', { headers: { 'content-type': 'text/html' } }) : Promise.reject(new TypeError('x')))
    const r = await detectNetwork('google', f)
    expect(r.working).toBeNull()
    expect(r.probes).toEqual({ google: 'intercepted', cloudflare: 'blocked' })
  })
})

describe('names and addresses', () => {
  it('cleans names and converts IDNs', () => {
    expect(cleanName('https://WWW.Contoso.com/path?q=1')).toEqual({ name: 'www.contoso.com' })
    expect(cleanName('user@contoso.com.')).toEqual({ name: 'contoso.com' })
    expect(cleanName('bücher.example').name).toBe('xn--bcher-kva.example')
    expect(cleanName('_dmarc.contoso.com').error).toBeUndefined()
    expect(cleanName('bad name!').error).toBeTruthy()
    expect(cleanName('').error).toBeTruthy()
    expect(cleanName('a'.repeat(400)).error).toBeTruthy()
  })
  it('parses IPs strictly', () => {
    expect(parseIp('192.0.2.1')?.family).toBe(4)
    expect(parseIp('192.0.2.256')).toBeNull()
    expect(parseIp('192.0.02.1')).toBeNull()
    expect(parseIp('2001:DB8:0:0:0:0:0:1')?.text).toBe('2001:db8::1')
    expect(parseIp('::ffff:192.0.2.1')?.text).toBe('::ffff:c000:201')
    expect(parseIp('2001:db8::1::1')).toBeNull()
    expect(parseIp('contoso.com')).toBeNull()
  })
  it('builds reverse names', () => {
    expect(reverseName(parseIp('192.0.2.10')!)).toBe('10.2.0.192.in-addr.arpa')
    expect(reverseName(parseIp('2001:db8::1')!)).toBe('1.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.8.b.d.0.1.0.0.2.ip6.arpa')
  })
  it('classifies scopes', () => {
    expect(ipScope(parseIp('10.1.2.3')!)).toBe('private')
    expect(ipScope(parseIp('100.64.0.1')!)).toBe('cgnat')
    expect(ipScope(parseIp('8.8.8.8')!)).toBe('public')
    expect(ipScope(parseIp('fd00::1')!)).toBe('private')
    expect(ipScope(parseIp('2001:db8::1')!)).toBe('documentation')
    expect(ipScope(parseIp('2a00:1450::1')!)).toBe('public')
  })
  it('normalises values', () => {
    expect(normValue('MX', '10 Mail.Contoso.com.')).toBe('10 mail.contoso.com')
    expect(normValue('TXT', '"a" "b"')).toBe('ab')
    expect(normValue('AAAA', '2001:DB8::0:1')).toBe('2001:db8::1')
  })
})
