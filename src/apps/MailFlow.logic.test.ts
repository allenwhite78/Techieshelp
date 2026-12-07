import { describe, expect, it } from 'vitest'
import {
  bulkSender, cached, checkDkim, checkDomain, cleanDomain, decodeCode, dohResolver, expandSpf, fixRecords, ndrMarkdown,
  orgDomain, parseDohJson, parseNdr, parseTags, reportMarkdown, SAMPLE_DOMAIN, SAMPLE_NDR, sampleResolver, spfLines, txtValue,
  type Answer, type Resolver,
} from './MailFlow.logic'
import { CODES } from './MailFlow.ndr'

/** Build a resolver from a small zone: { 'name|TYPE': ['data', …] }. */
function zone(z: Record<string, string[]>): Resolver {
  return async (name, type) => {
    const k = `${name}|${type}`
    if (!(k in z)) return { status: Object.keys(z).some((x) => x.startsWith(`${name}|`)) ? 'ok' : 'nxdomain', answers: [] }
    return { status: 'ok', answers: z[k].map((data): Answer => ({ name, type, data })) }
  }
}

describe('NDR decoding', () => {
  it('decodes the Exchange Online DMARC sample', () => {
    const n = parseNdr(SAMPLE_NDR)
    expect(n.codes[0].status).toBe('5.7.509')
    expect(n.codes[0].smtp).toBe('550')
    expect(n.codes[0].permanent).toBe(true)
    expect(n.codes[0].specific?.title).toMatch(/DMARC/)
    expect(n.codes[0].text).toMatch(/does not pass DMARC/)
    expect(n.recipient).toBe('alex@fabrikam.example')
    expect(n.reportingMta).toMatch(/outlook\.com$/)
    expect(n.provider).toBe('microsoft')
  })
  it('reads a delivery status notification', () => {
    const n = parseNdr(`Reporting-MTA: dns; mx1.example.net\nFinal-Recipient: rfc822; sam@example.org\nAction: failed\nStatus: 5.2.2\nRemote-MTA: dns; mx.example.org\nDiagnostic-Code: smtp; 552 5.2.2 Mailbox full`)
    expect(n.codes.map((c) => c.status)).toEqual(['5.2.2'])
    expect(n.codes[0].text).toBe('Mailbox full')
    expect(n.recipient).toBe('sam@example.org')
    expect(n.remoteMta).toBe('mx.example.org')
  })
  it('matches code ranges', () => {
    expect(decodeCode('5.7.620').specific?.title).toBe('Banned sending IP')
    expect(decodeCode('4.7.650').specific?.title).toMatch(/Throttled/)
    expect(decodeCode('5.7.650').specific).toBeUndefined()
  })
  it('falls back to the RFC meaning', () => {
    const d = decodeCode('5.1.3')
    expect(d.specific).toBeUndefined()
    expect(d.generic).toBe('Bad destination mailbox address syntax')
    expect(d.subject).toBe('Addressing')
    expect(decodeCode('4.7.0').permanent).toBe(false)
  })
  it('decodes Gmail and RFC 7372 codes', () => {
    const n = parseNdr("550-5.7.26 Unauthenticated email from contoso.example is not accepted due to domain's DMARC policy. mx.google.com")
    expect(n.codes[0].specific?.provider).toBe('google')
    expect(decodeCode('5.7.25').generic).toBe('Reverse DNS validation failed')
  })
  it('handles bare SMTP replies and Exchange #codes', () => {
    expect(parseNdr('421 Service not available, try later').codes[0].generic).toMatch(/Service not available/)
    expect(parseNdr('#550 5.1.10 RESOLVER.ADR.RecipientNotFound; Recipient not found ##').codes[0].status).toBe('5.1.10')
    expect(parseNdr('nothing here').codes).toEqual([])
  })
  it('every specific code is well-formed and unique', () => {
    const seen = new Set<string>()
    for (const c of CODES) {
      expect(c.code).toMatch(/^[245]\.\d+\.\d+(-\d+)?$/)
      expect(seen.has(c.code)).toBe(false)
      seen.add(c.code)
      expect(c.fix.length).toBeGreaterThan(10)
    }
  })
  it('writes a markdown summary', () => {
    expect(ndrMarkdown(parseNdr(SAMPLE_NDR))).toMatch(/## 550 5.7.509: DMARC rejected/)
  })
})

describe('DNS helpers', () => {
  it('joins TXT strings', () => {
    expect(txtValue('"v=spf1 include:a.example " "-all"')).toBe('v=spf1 include:a.example -all')
    expect(txtValue('v=spf1 -all')).toBe('v=spf1 -all')
    expect(txtValue('"a\\"b"')).toBe('a"b')
  })
  it('parses DoH JSON', () => {
    expect(parseDohJson({ Status: 3 }).status).toBe('nxdomain')
    expect(parseDohJson({ Status: 2 }).error).toMatch(/SERVFAIL/)
    const ok = parseDohJson({ Status: 0, AD: true, Answer: [{ name: 'contoso.example.', type: 15, data: '10 mx.contoso.example.' }] })
    expect(ok).toMatchObject({ status: 'ok', secure: true, answers: [{ name: 'contoso.example', type: 'MX' }] })
    expect(parseDohJson('nope').status).toBe('error')
  })
  it('builds DoH requests and survives network errors', async () => {
    let url = ''
    const r = dohResolver('google', (async (u: string) => { url = u; return { ok: true, json: async () => ({ Status: 0, Answer: [] }) } }) as unknown as typeof fetch)
    await r('contoso.example', 'TXT')
    expect(url).toBe('https://dns.google/resolve?name=contoso.example&type=TXT')
    const bad = dohResolver('cloudflare', (async () => { throw new Error('x') }) as unknown as typeof fetch)
    expect((await bad('a.example', 'A')).status).toBe('error')
  })
  it('caches and limits queries', async () => {
    let n = 0
    const r = cached(async () => { n++; return { status: 'ok', answers: [] } }, 2)
    await r('a.example', 'A'); await r('A.example', 'A'); await r('b.example', 'A')
    expect(n).toBe(2)
    expect((await r('c.example', 'A')).error).toBe('Query limit reached')
  })
  it('cleans domains and finds the organisational domain', () => {
    expect(cleanDomain(' https://Contoso.example/path ').domain).toBe('contoso.example')
    expect(cleanDomain('alex@fabrikam.example').domain).toBe('fabrikam.example')
    expect(cleanDomain('not a domain').error).toBeTruthy()
    expect(cleanDomain('').error).toBeTruthy()
    expect(orgDomain('mail.contoso.co.uk')).toBe('contoso.co.uk')
    expect(orgDomain('a.b.contoso.com')).toBe('contoso.com')
    expect(parseTags('v=DMARC1; p=reject ; rua=mailto:x@y')).toEqual({ v: 'DMARC1', p: 'reject', rua: 'mailto:x@y' })
  })
})

describe('SPF expansion', () => {
  it('counts nested lookups and void lookups', async () => {
    const r = await expandSpf(zone({
      'contoso.example|TXT': ['"v=spf1 include:a.example include:gone.example mx -all"'],
      'a.example|TXT': ['"v=spf1 include:b.example ip4:192.0.2.0/24 -all"'],
      'b.example|TXT': ['"v=spf1 ip4:198.51.100.1 -all"'],
    }), 'contoso.example')
    expect(r.lookups).toBe(4) // a, gone, mx, b
    expect(r.voids).toBe(2) // gone (no record) and mx (no MX)
    expect(r.errors.join()).toMatch(/gone\.example has no SPF record/)
    expect(r.ip4).toBe(2)
    expect(spfLines(r.root).map((l) => l.depth)).toEqual([0, 1, 2, 2, 1, 1, 0, 0, 0])
  })
  it('stops at loops', async () => {
    const r = await expandSpf(zone({ 'a.example|TXT': ['"v=spf1 include:b.example -all"'], 'b.example|TXT': ['"v=spf1 include:a.example -all"'] }), 'a.example')
    expect(r.lookups).toBe(2)
    expect(spfLines(r.root).some((l) => /Already counted/.test(l.note ?? ''))).toBe(true)
  })
  it('flags two SPF records', async () => {
    const r = await expandSpf(zone({ 'a.example|TXT': ['"v=spf1 -all"', '"v=spf1 ~all"'] }), 'a.example')
    expect(r.root.error).toMatch(/More than one/)
  })
  it('does not expand macros', async () => {
    const r = await expandSpf(zone({ 'a.example|TXT': ['"v=spf1 exists:%{i}.spf.a.example include:%{d}.x.example -all"'] }), 'a.example')
    expect(r.lookups).toBe(2)
    expect(r.root.terms[1].note).toMatch(/macro/)
  })
})

describe('DKIM', () => {
  it('follows CNAMEs and sizes keys', async () => {
    const res: Resolver = async () => ({ status: 'ok', answers: [{ name: 's', type: 'CNAME', data: 'x.example.' }, { name: 'x.example', type: 'TXT', data: `"v=DKIM1; k=rsa; p=${'A'.repeat(392)}"` }] })
    const d = await checkDkim(res, 'contoso.example', 'selector1')
    expect(d).toMatchObject({ status: 'found', bits: 2048, target: 'x.example' })
  })
  it('spots revoked, missing and CNAME-only selectors', async () => {
    expect((await checkDkim(zone({ 's._domainkey.a.example|TXT': ['"v=DKIM1; p="'] }), 'a.example', 's')).status).toBe('revoked')
    expect((await checkDkim(zone({}), 'a.example', 's')).status).toBe('missing')
    expect((await checkDkim(async () => ({ status: 'ok', answers: [{ name: 'x', type: 'CNAME', data: 'y.example.' }] }), 'a.example', 's')).status).toBe('cname-only')
  })
})

describe('domain check', () => {
  it('checks the sample domain offline', async () => {
    const steps: string[] = []
    const r = await checkDomain(sampleResolver, SAMPLE_DOMAIN, [], (s) => steps.push(s))
    expect(steps[0]).toMatch(/MX/)
    expect(r.provider?.key).toBe('m365')
    expect(r.spf?.lookups).toBe(10)
    const t = r.findings.map((f) => `${f.level}:${f.title}`)
    expect(t).toContain('warn:10 of 10 DNS lookups: close to the limit')
    expect(t.some((x) => /^fail:include:_spf\.crm\.example has no SPF/.test(x))).toBe(true)
    expect(t).toContain('ok:Policy is p=quarantine')
    expect(t.some((x) => /^warn:pct=50/.test(x))).toBe(true)
    expect(t.some((x) => /^warn:dmarc-vendor\.example hasn’t authorised/.test(x))).toBe(true)
    expect(t.some((x) => /^warn:Selector selector1 uses a 1024-bit key/.test(x))).toBe(true)
    expect(t.some((x) => /^warn:Microsoft 365 DKIM selector2 not published/.test(x))).toBe(true)
    expect(r.dkim.map((d) => d.selector)).toEqual(['selector1', 'selector2'])
    expect(r.queries).toBeLessThanOrEqual(80)
    expect(reportMarkdown(r)).toMatch(/# Email delivery check: contoso\.example/)
  })
  it('handles a domain with nothing set up', async () => {
    const r = await checkDomain(zone({ 'bare.example|A': ['192.0.2.1'] }), 'bare.example')
    const fails = r.findings.filter((f) => f.level === 'fail').map((f) => f.area)
    expect(fails).toEqual(expect.arrayContaining(['MX', 'SPF', 'DMARC']))
    const fixes = fixRecords(r)
    expect(fixes.find((x) => x.host === '_dmarc.bare.example')?.value).toMatch(/^v=DMARC1; p=none/)
    expect(bulkSender(r).find((x) => x.id === 'dmarc')?.state).toBe('fail')
  })
  it('recognises a parked domain with null MX', async () => {
    const r = await checkDomain(zone({
      'parked.example|MX': ['0 .'],
      'parked.example|TXT': ['"v=spf1 -all"'],
      '_dmarc.parked.example|TXT': ['"v=DMARC1; p=reject"'],
    }), 'parked.example')
    expect(r.nullMx).toBe(true)
    expect(r.findings.filter((f) => f.level === 'fail')).toEqual([])
    expect(r.findings.some((f) => f.area === 'MTA-STS')).toBe(false)
  })
  it('inherits DMARC from the organisational domain and flags strict alignment and sp=none', async () => {
    const r = await checkDomain(zone({
      'news.contoso.co.uk|MX': ['10 mx.contoso.co.uk.'],
      'mx.contoso.co.uk|A': ['192.0.2.5'],
      'news.contoso.co.uk|TXT': ['"v=spf1 ip4:192.0.2.5 -all"'],
      '_dmarc.contoso.co.uk|TXT': ['"v=DMARC1; p=reject; sp=quarantine; adkim=s; rua=mailto:d@contoso.co.uk"'],
    }), 'news.contoso.co.uk')
    expect(r.dmarc?.inherited).toBe(true)
    const t = r.findings.map((f) => f.title)
    expect(t).toContain('Policy is p=quarantine')
    expect(t.some((x) => /Strict alignment/.test(x))).toBe(true)
  })
  it('flags SPF over the limit, missing provider include and +all', async () => {
    const inc = Array.from({ length: 11 }, (_, i) => `include:s${i}.example`).join(' ')
    const z: Record<string, string[]> = { 'a.example|MX': ['0 a-example.mail.protection.outlook.com.'], 'a-example.mail.protection.outlook.com|A': ['192.0.2.1'], 'a.example|TXT': [`"v=spf1 ${inc} +all"`] }
    for (let i = 0; i < 11; i++) z[`s${i}.example|TXT`] = ['"v=spf1 -all"']
    const r = await checkDomain(zone(z), 'a.example')
    const t = r.findings.filter((f) => f.level === 'fail').map((f) => f.title)
    expect(t).toContain('11 of 10 DNS lookups: over the limit')
    expect(t.some((x) => /\+all/.test(x))).toBe(true)
    expect(r.findings.some((f) => /doesn’t include spf\.protection\.outlook\.com/.test(f.title))).toBe(true)
  })
  it('flags MX hosts that do not resolve', async () => {
    const r = await checkDomain(zone({ 'a.example|MX': ['10 mail.a.example.'], 'a.example|TXT': ['"v=spf1 mx -all"'] }), 'a.example')
    expect(r.findings.some((f) => f.level === 'fail' && /mail\.a\.example has no IP/.test(f.title))).toBe(true)
  })
  it('reports BIMI needing enforcement', async () => {
    const r = await checkDomain(zone({ 'a.example|TXT': ['"v=spf1 -all"'], '_dmarc.a.example|TXT': ['"v=DMARC1; p=none; rua=mailto:x@a.example"'], 'default._bimi.a.example|TXT': ['"v=BIMI1; l=https://a.example/logo.svg"'] }), 'a.example')
    expect(r.findings.find((f) => f.area === 'BIMI')?.level).toBe('warn')
  })
})
