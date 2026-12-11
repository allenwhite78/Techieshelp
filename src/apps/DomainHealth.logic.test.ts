import { describe, expect, it } from 'vitest'
import type { DohResult, Rr } from './kit/doh'
import { parseLocal } from './kit/local-compare/parse'
import {
  CATEGORIES, NCSC, NCSC_CATS, badgeSnippets, badgeSvg, checkCaa, checkDangling, checkDnssec, checkNameServers, checkRpki, combinedScript, fetchSecurityTxt,
  grade, ipv6Findings, mailResolver, parseCaa, parseSecurityTxt, reportMarkdown, rpkiFindings, runCheck, securityTxtFindings, splitCombined, withSecurityTxt, zoneOf,
  type Fetcher, type Finding, type Q, SAMPLE_DOMAIN, sampleFetcher, sampleQ,
} from './DomainHealth.logic'

// A fake public DNS: "TYPE name" → answers. Names that appear anywhere exist (NOERROR); others are NXDOMAIN.
type Zone = Record<string, (string | [string, string])[]>
function fakeQ(zone: Zone, o: { ad?: string[]; servfail?: string[]; nx?: string[]; authority?: Record<string, Rr[]> } = {}): Q & { calls: string[] } {
  const names = new Set(Object.keys(zone).map((k) => k.split(' ')[1]))
  const calls: string[] = []
  const q = (async (name: string, type: string): Promise<DohResult> => {
    calls.push(`${type} ${name}`)
    const key = `${type} ${name}`
    if (o.servfail?.includes(key)) return { ok: true, provider: 'cloudflare', name, type, rcode: 2, flags: { tc: false, rd: true, ra: true, ad: false, cd: false }, answers: [], authority: [], ms: 1 }
    const raw = zone[key] ?? []
    const answers: Rr[] = raw.map((d) => (Array.isArray(d) ? { name, type: d[0], ttl: 300, data: d[1] } : { name, type, ttl: 300, data: d }))
    const exists = !o.nx?.includes(key) && names.has(name) || [...names].some((n) => n.endsWith(`.${name}`))
    return { ok: true, provider: 'cloudflare', name, type, rcode: exists ? 0 : 3, flags: { tc: false, rd: true, ra: true, ad: Boolean(o.ad?.includes(key)), cd: false }, answers, authority: o.authority?.[key] ?? [], ms: 1 }
  }) as Q & { calls: string[] }
  q.calls = calls
  return q
}

const GOOD: Zone = {
  'SOA contoso.example': ['ns1.contoso.example. hostmaster.contoso.example. 2026121101 3600 900 1209600 3600'],
  'NS contoso.example': ['ns1.dnshost.example.', 'ns2.dnshost.example.'],
  'A ns1.dnshost.example': ['192.0.2.53'],
  'A ns2.dnshost.example': ['198.51.100.53'],
  'DS contoso.example': ['12345 13 2 ABCDEF'],
  'DNSKEY contoso.example': ['257 3 13 AAAA'],
  'MX contoso.example': ['10 contoso-example.mail.protection.outlook.com.'],
  'A contoso-example.mail.protection.outlook.com': ['203.0.113.25'],
  'AAAA contoso-example.mail.protection.outlook.com': ['2001:db8::25'],
  'TXT contoso.example': ['"v=spf1 include:spf.protection.outlook.com -all"'],
  'TXT spf.protection.outlook.com': ['"v=spf1 ip4:203.0.113.0/24 -all"'],
  'TXT _dmarc.contoso.example': ['"v=DMARC1; p=reject; rua=mailto:dmarc@contoso.example"'],
  'TXT selector1._domainkey.contoso.example': [['CNAME', 'selector1-contoso-example._domainkey.contoso.onmicrosoft.com.'], ['TXT', `"v=DKIM1; k=rsa; p=${'A'.repeat(392)}"`]],
  'TXT selector2._domainkey.contoso.example': [['CNAME', 'selector2-contoso-example._domainkey.contoso.onmicrosoft.com.'], ['TXT', `"v=DKIM1; k=rsa; p=${'A'.repeat(392)}"`]],
  'TXT _mta-sts.contoso.example': ['"v=STSv1; id=2026120101"'],
  'TXT _smtp._tls.contoso.example': ['"v=TLSRPTv1; rua=mailto:tls@contoso.example"'],
  'CAA contoso.example': ['0 issue "letsencrypt.org"', '0 iodef "mailto:security@contoso.example"'],
  'A contoso.example': ['192.0.2.10'],
  'AAAA contoso.example': ['2001:db8::10'],
  'A www.contoso.example': ['192.0.2.10'],
  'AAAA www.contoso.example': ['2001:db8::10'],
}
const goodOpts = { ad: ['SOA contoso.example'] }

describe('domain health: resolver adapter', () => {
  it('maps DoH results to the troubleshooter’s lookups', async () => {
    const r = mailResolver(fakeQ({ 'MX a.example': ['10 mx.a.example.'] }, { servfail: ['TXT b.a.example'] }))
    expect(await r('a.example', 'MX')).toMatchObject({ status: 'ok', answers: [{ type: 'MX', data: '10 mx.a.example.' }] })
    expect((await r('nope.example', 'MX')).status).toBe('nxdomain')
    expect(await r('b.a.example', 'TXT')).toMatchObject({ status: 'error', error: expect.stringMatching(/SERVFAIL.*DNSSEC/) })
  })
})

describe('domain health: zone, name servers, DNSSEC', () => {
  it('finds the zone from the SOA owner, in the answer or authority section', async () => {
    const q = fakeQ({ 'SOA contoso.example': ['ns1. h. 1 2 3 4 5'] }, { authority: { 'SOA www.contoso.example': [{ name: 'contoso.example', type: 'SOA', ttl: 60, data: 'ns1. h. 1 2 3 4 5' }] } })
    expect(zoneOf('contoso.example', await q('contoso.example', 'SOA'))).toBe('contoso.example')
    expect(zoneOf('www.contoso.example', await q('www.contoso.example', 'SOA'))).toBe('contoso.example')
  })
  it('passes two working name servers on different networks', async () => {
    const r = await checkNameServers(fakeQ(GOOD), 'contoso.example')
    expect(r.findings.filter((f) => f.level === 'fail' || f.level === 'warn')).toEqual([])
    expect(r.soa?.serial).toBe(2026121101)
  })
  it('fails a single name server and one with no address; warns when all share a /24', async () => {
    const one = await checkNameServers(fakeQ({ ...GOOD, 'NS contoso.example': ['ns1.dnshost.example.'] }), 'contoso.example')
    expect(one.findings.some((f) => f.level === 'fail' && /Only one name server/.test(f.title))).toBe(true)
    const noIp = await checkNameServers(fakeQ({ ...GOOD, 'A ns2.dnshost.example': [] }), 'contoso.example')
    expect(noIp.findings.some((f) => f.level === 'fail' && /ns2.dnshost.example has no IP/.test(f.title))).toBe(true)
    const same = await checkNameServers(fakeQ({ ...GOOD, 'A ns2.dnshost.example': ['192.0.2.54'] }), 'contoso.example')
    expect(same.findings.some((f) => f.level === 'warn' && /same \/24/.test(f.title))).toBe(true)
  })
  it('reports a domain that doesn’t exist', async () => {
    const r = await checkNameServers(fakeQ({}), 'nothing.example')
    expect(r.exists).toBe(false)
  })
  it('tells signed-and-validated, broken, unlinked and unsigned apart', async () => {
    expect((await checkDnssec(fakeQ(GOOD, goodOpts), 'contoso.example'))[0]).toMatchObject({ level: 'ok' })
    expect((await checkDnssec(fakeQ(GOOD, { servfail: ['SOA contoso.example'] }), 'contoso.example'))[0]).toMatchObject({ level: 'fail', title: expect.stringMatching(/broken/) })
    expect((await checkDnssec(fakeQ({ ...GOOD, 'DS contoso.example': [] }), 'contoso.example'))[0].title).toMatch(/not linked/)
    expect((await checkDnssec(fakeQ({ ...GOOD, 'DS contoso.example': [], 'DNSKEY contoso.example': [] }), 'contoso.example'))[0]).toMatchObject({ level: 'warn', title: 'Not signed with DNSSEC' })
  })
})

describe('domain health: CAA', () => {
  it('parses presentation and RFC 3597 generic formats', () => {
    expect(parseCaa('0 issue "letsencrypt.org"')).toEqual({ flags: 0, tag: 'issue', value: 'letsencrypt.org' })
    // 0 issue "letsencrypt.org": flags 00, tag length 05, "issue", value
    const hex = '00 05 69 73 73 75 65 6c 65 74 73 65 6e 63 72 79 70 74 2e 6f 72 67'
    expect(parseCaa(`\\# 22 ${hex}`)).toEqual({ flags: 0, tag: 'issue', value: 'letsencrypt.org' })
    expect(parseCaa('\\# 9 00 05 69')).toBeNull()
    expect(parseCaa('nonsense')).toBeNull()
  })
  it('climbs to the zone, flags unknown critical tags, and warns when missing', async () => {
    const inherited = await checkCaa(fakeQ(GOOD), 'shop.contoso.example', 'contoso.example')
    expect(inherited.at).toBe('contoso.example')
    expect(inherited.findings[0]).toMatchObject({ level: 'ok', title: 'CAA allows: letsencrypt.org', detail: 'Inherited from contoso.example.' })
    const crit = await checkCaa(fakeQ({ ...GOOD, 'CAA contoso.example': ['128 tbs "x"', '0 issue "ca.example"'] }), 'contoso.example', 'contoso.example')
    expect(crit.findings.some((f) => f.level === 'fail')).toBe(true)
    const none = await checkCaa(fakeQ({ ...GOOD, 'CAA contoso.example': [] }), 'contoso.example', 'contoso.example')
    expect(none.findings[0]).toMatchObject({ level: 'warn', title: 'No CAA record' })
  })
})

describe('domain health: dangling CNAMEs and IPv6', () => {
  it('flags an alias whose target doesn’t exist, and stays within the common-name list', async () => {
    const q = fakeQ({ ...GOOD, 'A blog.contoso.example': [['CNAME', 'gone-app.azurewebsites.example.']], 'A shop.contoso.example': [['CNAME', 'v6only.cdn.example.']] }, { nx: ['A blog.contoso.example'] })
    const r = await checkDangling(q, 'contoso.example')
    expect(r.aliases).toEqual([{ host: 'blog.contoso.example', target: 'gone-app.azurewebsites.example', dangling: true }, { host: 'shop.contoso.example', target: 'v6only.cdn.example', dangling: false }])
    expect(r.findings).toHaveLength(1)
    expect(r.findings[0]).toMatchObject({ cat: 'dangling', level: 'warn', title: expect.stringMatching(/^blog\.contoso\.example/) })
    expect(q.calls.length).toBe(12)
  })
  it('grades IPv6 as a signal: AAAA for web and mail', () => {
    expect(ipv6Findings([{ host: 'a', v4: ['192.0.2.1'], v6: [] }], [{ host: 'mx', v4: ['192.0.2.2'], v6: [] }]).map((f) => f.level)).toEqual(['warn', 'warn'])
    expect(ipv6Findings([{ host: 'a', v4: [], v6: ['2001:db8::1'] }], []).map((f) => f.level)).toEqual(['ok'])
    expect(ipv6Findings([{ host: 'a', v4: [], v6: [] }], [])).toEqual([])
  })
})

describe('domain health: RPKI via RIPEstat', () => {
  const ripe = (status: string, calls: string[] = []): Fetcher => async (url) => {
    calls.push(url)
    const body = url.includes('network-info') ? { status: 'ok', data: { asns: ['64500'], prefix: '192.0.2.0/24' } } : { status: 'ok', data: { status } }
    return new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } })
  }
  it('looks up the prefix then validates it, with sourceapp, public IPs only and at most 6', async () => {
    const calls: string[] = []
    const ips = ['10.0.0.1', ...Array.from({ length: 8 }, (_, i) => `192.0.2.${i + 1}`)].map((ip) => ({ ip, role: 'website' }))
    const r = await checkRpki(ips, ripe('valid', calls))
    // 192.0.2.x is documentation space, so nothing public here: only a real public range is sent.
    expect(r.rows).toEqual([])
    const pub = Array.from({ length: 8 }, (_, i) => ({ ip: `8.8.4.${i + 1}`, role: 'website' }))
    const r2 = await checkRpki(pub, ripe('valid', calls))
    expect(r2.rows).toHaveLength(6)
    expect(r2.reachable).toBe(true)
    expect(calls.every((u) => u.startsWith('https://stat.ripe.net/data/') && u.includes('sourceapp=techieshelp'))).toBe(true)
    expect(calls.some((u) => u.includes('rpki-validation') && u.includes('resource=AS64500') && u.includes('prefix=192.0.2.0%2F24'))).toBe(true)
  })
  it('reports unreachable when the browser can’t get an answer (no CORS), and grades statuses', async () => {
    const blocked = await checkRpki([{ ip: '8.8.8.8', role: 'website' }], async () => { throw new TypeError('Failed to fetch') })
    expect(blocked).toEqual({ rows: [{ ip: '8.8.8.8', role: 'website', status: 'error' }], reachable: false })
    expect(rpkiFindings(blocked.rows)).toEqual([])
    const unk = await checkRpki([{ ip: '8.8.8.8', role: 'website' }], ripe('unknown'))
    expect(rpkiFindings(unk.rows)[0].level).toBe('warn')
    const bad = await checkRpki([{ ip: '8.8.8.8', role: 'website' }], ripe('invalid_asn'))
    expect(rpkiFindings(bad.rows)[0].level).toBe('fail')
  })
})

describe('domain health: security.txt', () => {
  const now = new Date('2026-12-11T12:00:00Z')
  it('checks the RFC 9116 required fields', () => {
    const ok = securityTxtFindings(parseSecurityTxt('Contact: mailto:security@contoso.example\nExpires: 2027-06-30T00:00:00Z\nPolicy: https://contoso.example/vdp'), 'contoso.example', now)
    expect(ok.every((f) => f.level === 'ok' || f.level === 'info')).toBe(true)
    const bad = securityTxtFindings(parseSecurityTxt('# hi\nExpires: 2026-01-01T00:00:00Z'), 'contoso.example', now)
    expect(bad.filter((f) => f.level === 'fail').map((f) => f.title)).toEqual(['No Contact field', 'Expired on 2026-01-01'])
    const far = securityTxtFindings(parseSecurityTxt('Contact: https://contoso.example/report\nExpires: 2029-01-01T00:00:00Z'), 'contoso.example', now)
    expect(far.some((f) => f.level === 'warn' && /more than a year/.test(f.title))).toBe(true)
    expect(securityTxtFindings(parseSecurityTxt('<html>'), 'x.example', now)[0].level).toBe('fail')
  })
  it('handles signed files', () => {
    const s = parseSecurityTxt('-----BEGIN PGP SIGNED MESSAGE-----\nHash: SHA256\n\nContact: mailto:a@b.example\nExpires: 2027-01-01T00:00:00Z\n-----BEGIN PGP SIGNATURE-----\nabc\n-----END PGP SIGNATURE-----')
    expect(s).toMatchObject({ signed: true, contacts: ['mailto:a@b.example'], expires: ['2027-01-01T00:00:00Z'] })
  })
  it('tells missing from unreachable (CORS) and ignores an HTML fallback page', async () => {
    expect(await fetchSecurityTxt('contoso.example', async () => { throw new TypeError('CORS') })).toEqual({ state: 'unreachable' })
    expect(await fetchSecurityTxt('contoso.example', async () => new Response('nope', { status: 404 }))).toEqual({ state: 'missing' })
    expect(await fetchSecurityTxt('contoso.example', async () => new Response('<!doctype html><html>', { status: 200 }))).toEqual({ state: 'missing' })
    expect(await fetchSecurityTxt('contoso.example', async (u) => { expect(u).toBe('https://contoso.example/.well-known/security.txt'); return new Response('Contact: x', { status: 200 }) })).toEqual({ state: 'found', text: 'Contact: x' })
  })
})

describe('domain health: grading', () => {
  const ctx = { exists: true, dmarcPolicy: 'reject', hasSpf: true }
  it('weights add up to 100', () => {
    expect(Object.values(CATEGORIES).reduce((s, c) => s + c.weight, 0)).toBe(100)
  })
  it('scores ok, warn and fail as 1, 0.5 and 0, leaving out skipped categories', () => {
    const f: Finding[] = [{ cat: 'dmarc', level: 'warn', title: 'x' }, { cat: 'spf', level: 'fail', title: 'y' }]
    const g = grade(f, new Set(['rpki', 'securitytxt']), ctx)
    // graded weight 90; lost 10 (DMARC half) + 15 (SPF) = 25 → 65/90 = 72
    expect(g.score).toBe(72)
    expect(g.letter).toBe('C')
    expect(g.cats.find((c) => c.cat === 'rpki')?.score).toBeNull()
  })
  it('caps at B when DMARC isn’t enforcing and at D without SPF or DMARC', () => {
    expect(grade([], new Set(), { ...ctx, dmarcPolicy: 'none' })).toMatchObject({ letter: 'B', caps: [expect.stringMatching(/p=none/)] })
    expect(grade([], new Set(), { ...ctx, hasSpf: false })).toMatchObject({ letter: 'D', caps: [expect.stringMatching(/no SPF record/)] })
    expect(grade([], new Set(), { ...ctx, dmarcPolicy: null }).letter).toBe('D')
    expect(grade([], new Set(), { ...ctx, exists: false }).letter).toBe('F')
  })
})

describe('domain health: full check', () => {
  const now = new Date('2026-12-11T12:00:00Z')
  const noNet: Fetcher = async () => { throw new TypeError('blocked') }
  it('grades a well-configured domain A, and leaves unreachable checks out of the grade', async () => {
    const r = await runCheck(fakeQ(GOOD, goodOpts), 'contoso.example', { rpki: true, securityTxt: true, fetcher: noNet, now })
    const problems = r.findings.filter((f) => f.level === 'fail' || f.level === 'warn')
    expect(problems).toEqual([])
    expect(r.grade).toMatchObject({ letter: 'A', score: 100 })
    expect(r.securityTxt).toEqual({ state: 'unreachable' })
    expect(r.grade.cats.find((c) => c.cat === 'securitytxt')?.score).toBeNull()
    expect(r.grade.cats.find((c) => c.cat === 'rpki')?.score).toBeNull()
    expect(Object.keys(r.pub).sort()).toEqual(['MX contoso.example', 'NS contoso.example', 'TXT _dmarc.contoso.example', 'TXT contoso.example'])
  })
  it('re-grades with a pasted security.txt', async () => {
    const r = await runCheck(fakeQ(GOOD, goodOpts), 'contoso.example', { rpki: false, securityTxt: true, fetcher: noNet, now })
    const pasted = withSecurityTxt(r, 'Expires: 2027-06-01T00:00:00Z', now)
    expect(pasted.grade.cats.find((c) => c.cat === 'securitytxt')).toMatchObject({ score: 0, worst: 'fail' })
    expect(pasted.grade.score).toBe(95)
  })
  it('a bare domain with no mail setup fails the caps', async () => {
    const bare: Zone = { 'SOA bare.example': GOOD['SOA contoso.example'], 'NS bare.example': GOOD['NS contoso.example'], 'A ns1.dnshost.example': ['192.0.2.53'], 'A ns2.dnshost.example': ['198.51.100.53'], 'A bare.example': ['192.0.2.9'] }
    const r = await runCheck(fakeQ(bare), 'bare.example', { rpki: false, securityTxt: false, now })
    expect(r.grade.letter).toBe('F')
    expect(r.findings.some((f) => f.cat === 'dmarc' && f.level === 'fail')).toBe(true)
    expect(reportMarkdown(r)).toMatch(/^# Domain health: bare.example/)
  })
  it('stops early for a domain that doesn’t exist', async () => {
    const q = fakeQ({})
    const r = await runCheck(q, 'nothing.example', { rpki: true, securityTxt: true, fetcher: noNet, now })
    expect(r.exists).toBe(false)
    expect(r.grade.letter).toBe('F')
    expect(q.calls.length).toBeLessThan(5)
  })
})

describe('domain health: offline sample', () => {
  it('shows a realistic mix: p=none cap, no CAA, a dangling alias and an RPKI table, with no network', async () => {
    const r = await runCheck(sampleQ(), SAMPLE_DOMAIN, { rpki: true, securityTxt: true, fetcher: sampleFetcher, now: new Date('2026-12-11T12:00:00Z'), sample: true })
    expect(r.grade.letter).toBe('C')
    expect(r.grade.caps).toEqual([])
    expect(r.findings.some((f) => f.cat === 'dangling' && f.level === 'warn')).toBe(true)
    expect(r.findings.some((f) => f.cat === 'caa' && f.title === 'No CAA record')).toBe(true)
    expect(r.rpki?.map((x) => x.status)).toEqual(['unknown', 'valid'])
    expect(r.securityTxt).toEqual({ state: 'unreachable' })
  })
})

describe('domain health: NCSC view and badge', () => {
  it('maps every graded check, and only to ncsc.gov.uk pages', () => {
    for (const c of NCSC_CATS) {
      expect(NCSC[c].note.length).toBeGreaterThan(20)
      for (const r of NCSC[c].refs) expect(r.url).toMatch(/^https:\/\/www\.ncsc\.gov\.uk\//)
    }
    expect(new Set(NCSC_CATS)).toEqual(new Set(Object.keys(CATEGORIES).filter((c) => CATEGORIES[c as keyof typeof CATEGORIES].weight > 0)))
  })
  it('builds a self-reported badge with the date, and links to the live check', () => {
    const svg = badgeSvg('A', '2026-12-11T09:00:00Z')
    expect(svg).toMatch(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/)
    expect(svg).toContain('A · checked 11 Dec 2026 · techieshelp.com')
    expect(svg).not.toMatch(/<script|href=/)
    const s = badgeSnippets('contoso.example', 'B', '2026-12-11T09:00:00Z')
    expect(s.markdown).toBe('[![Domain health: B, checked 11 Dec 2026](domain-health.svg)](https://techieshelp.com/apps/domain-health-check?d=contoso.example)')
    expect(badgeSnippets('a"><script>.example', 'A', '2026-12-11T09:00:00Z').html).not.toContain('"><script>')
  })
})

describe('domain health: combined “What you see” script', () => {
  it('has a marked section per lookup for each OS, and splits pasted output back up', () => {
    for (const os of ['powershell', 'cmd', 'unix'] as const) {
      const s = combinedScript(os, 'contoso.example', 'contoso.example')
      expect(s.match(/### TH /g)).toHaveLength(4)
    }
    const pasted = [
      'C:\\> echo ### TH MX contoso.example',
      '### TH MX contoso.example',
      'Server:  dc01.corp.contoso.example',
      'Address:  10.0.0.5',
      '',
      'contoso.example  MX preference = 10, mail exchanger = contoso-example.mail.protection.outlook.com',
      '### TH NS contoso.example',
      'contoso.example  nameserver = ns1.dnshost.example',
    ].join('\n')
    const parts = splitCombined(pasted)
    expect(parts.map((p) => `${p.section.type} ${p.section.name}`)).toEqual(['MX contoso.example', 'NS contoso.example'])
    expect(parseLocal(parts[0].body).records.map((r) => r.value)).toEqual(['10 contoso-example.mail.protection.outlook.com'])
  })
})
