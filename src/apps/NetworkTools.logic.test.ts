import { describe, expect, it } from 'vitest'
import { explain, rsaBits, soaMail, summary, asText, SAMPLE } from './DnsLookup.logic'
import { PROBES, REGIONS, summarise, verdict } from './DnsPropagation.logic'
import { checkIp, looksGeneric, parseIps, MAX_IPS } from './ReverseDns.logic'
import { daysUntil, expiryNote, findServer, inPrefix, objectUrl, parseTarget, readRdap, SAMPLE_RDAP } from './Rdap.logic'
import { describeIp, ipv6Readiness, readEcho, SAMPLE_REPORT } from './WhatsMyIp.logic'
import { parseIp, type DohResult } from './kit/doh'

const ok = (type: string, data: string[], rcode = 0, ttl = 300, scope?: number): DohResult => ({
  ok: true, provider: 'google', name: 'x', type, rcode, ms: 1, authority: [],
  flags: { tc: false, rd: true, ra: true, ad: false, cd: false },
  answers: data.map((d) => ({ name: 'x', type, ttl, data: d })),
  ...(scope !== undefined ? { ecs: { subnet: '', scope } } : {}),
})

describe('DNS Lookup explanations', () => {
  it('explains common records', () => {
    expect(explain({ name: 'c', type: 'MX', data: '10 mail.contoso.com.' })).toMatch(/delivered to mail\.contoso\.com. Preference 10/)
    expect(explain({ name: 'c', type: 'MX', data: '0 .' })).toMatch(/Null MX/)
    expect(explain({ name: 'c', type: 'TXT', data: '"v=spf1 -all"' })).toMatch(/^SPF/)
    expect(explain({ name: 'c', type: 'TXT', data: 'MS=ms123' })).toMatch(/Microsoft 365/)
    expect(explain({ name: 'c', type: 'A', data: '10.0.0.5' })).toMatch(/private address/)
    expect(explain({ name: 'c', type: 'CAA', data: '0 issue "letsencrypt.org"' })).toBe('letsencrypt.org may issue certificates for this name.')
    expect(explain({ name: 'c', type: 'CAA', data: '0 issue ";"' })).toMatch(/No certificate authority/)
    expect(explain({ name: 'c', type: 'DS', data: '2371 13 2 ABCD' })).toMatch(/tag 2371 \(ECDSA P-256\/SHA-256, digest type SHA-256\)/)
    expect(explain({ name: 'c', type: 'DNSKEY', data: '257 3 13 abc' })).toMatch(/Key-signing key \(KSK\), ECDSA P-256\/SHA-256, 256-bit/)
    expect(explain({ name: 'c', type: 'DNSKEY', data: '256 3 5 abc' })).toMatch(/deprecated/)
  })
  it('reads SOA contacts and RSA key sizes', () => {
    expect(soaMail('hostmaster.contoso.com.')).toBe('hostmaster@contoso.com')
    expect(soaMail('john\\.smith.contoso.com.')).toBe('john.smith@contoso.com')
    // exponent 3 bytes (AQAB) + 256-byte modulus = RSA 2048
    const key = btoa(String.fromCharCode(3, 1, 0, 1, ...new Array(256).fill(7)))
    expect(rsaBits(8, key)).toBe(2048)
    expect(rsaBits(8, '!!!')).toBeNull()
  })
  it('summarises answers and exports text', () => {
    expect(summary(SAMPLE.A)).toBe('2 A records, DNSSEC-validated.')
    expect(summary({ ...SAMPLE.A, rcode: 3, answers: [] })).toMatch(/NXDOMAIN/)
    expect(asText([SAMPLE.MX], 'Cloudflare')).toContain('contoso.com.\t3600\tIN\tMX\t0 contoso-com.mail.protection.outlook.com.')
  })
})

describe('DNS Propagation', () => {
  it('uses real Google Cloud region ranges as /24s', () => {
    for (const r of REGIONS) expect(r.subnet).toMatch(/^\d+\.\d+\.\d+\.0\/24$/)
    expect(PROBES).toHaveLength(2 + REGIONS.length)
  })
  it('finds the consensus and the odd one out', () => {
    const results = PROBES.slice(0, 4).map((probe, i) => ({ probe, result: ok('A', [i === 0 ? '192.0.2.1' : '192.0.2.2']) }))
    const s = summarise('A', results)
    expect(s.consensus).toEqual(['192.0.2.2'])
    expect(s.agree).toBe(3)
    expect(s.rows[0].matches).toBe(false)
    expect(verdict(s)).toMatch(/3 of 4 agree/)
  })
  it('says when answers don’t vary by region', () => {
    const results = PROBES.map((probe) => ({ probe, result: ok('A', ['192.0.2.2'], 0, 300, probe.ecs ? 0 : undefined) }))
    expect(verdict(summarise('A', results))).toMatch(/All 9 answered the same. The answer doesn’t vary by region/)
  })
  it('keeps failed probes out of the count', () => {
    const results = [{ probe: PROBES[0], result: { ok: false, provider: 'cloudflare', kind: 'blocked', message: 'no' } as DohResult }, { probe: PROBES[1], result: ok('A', ['192.0.2.2']) }]
    const s = summarise('A', results)
    expect(s.total).toBe(1)
    expect(s.rows[0].state).toBe('error')
  })
})

describe('Reverse DNS', () => {
  it('parses and caps the list', () => {
    const p = parseIps(Array.from({ length: 25 }, (_, i) => `198.51.100.${i}`).join('\n'))
    expect(p.items).toHaveLength(MAX_IPS)
    expect(p.extra).toBe(5)
    expect(parseIps('nope, 8.8.8.8').items[0].ip).toBeNull()
  })
  it('confirms forward-confirmed reverse DNS', async () => {
    const ip = parseIp('8.8.8.8')
    const r = await checkIp('8.8.8.8', ip, async (name, type) => (type === 'PTR' ? ok('PTR', ['dns.google.']) : ok('A', ['8.8.8.8', '8.8.4.4'])))
    expect(r.status).toBe('pass')
    expect(r.ptrs).toEqual(['dns.google'])
  })
  it('flags mismatches, missing PTRs and private addresses', async () => {
    const ip = parseIp('8.8.4.4')
    expect((await checkIp('8.8.4.4', ip, async (_n, t) => (t === 'PTR' ? ok('PTR', ['host.example.net.']) : ok('A', ['192.0.2.9'])))).status).toBe('fail')
    expect((await checkIp('8.8.4.4', ip, async () => ok('PTR', [], 3))).status).toBe('no-ptr')
    expect((await checkIp('10.0.0.5', parseIp('10.0.0.5'), async () => { throw new Error('should not look up') })).status).toBe('skipped')
  })
  it('spots generic ISP names', () => {
    expect(looksGeneric('host-81-2-69-142.dynamic.isp.example', parseIp('81.2.69.142')!)).toBe(true)
    expect(looksGeneric('mail.contoso.com', parseIp('81.2.69.142')!)).toBe(false)
  })
})

describe('RDAP', () => {
  it('parses targets', () => {
    expect(parseTarget('AS64500').target).toMatchObject({ kind: 'asn', asn: 64500 })
    expect(parseTarget('https://Contoso.co.uk/x').target).toMatchObject({ kind: 'domain', query: 'contoso.co.uk', tld: 'uk' })
    expect(parseTarget('2001:db8::1').target).toMatchObject({ kind: 'ip', query: '2001:db8::1' })
    expect(parseTarget('nope').error).toBeTruthy()
  })
  it('picks the registry from the bootstrap', () => {
    const dns = { services: [[['com', 'net'], ['http://insecure.example/', 'https://rdap.verisign.com/com/v1/']], [['uk'], ['https://rdap.nominet.uk/uk/']]] as [string[], string[]][] }
    expect(findServer(parseTarget('contoso.com').target!, dns)).toBe('https://rdap.verisign.com/com/v1/')
    expect(findServer(parseTarget('contoso.co.uk').target!, dns)).toBe('https://rdap.nominet.uk/uk/')
    const ipv4 = { services: [[['192.0.0.0/8'], ['https://rdap.arin.net/registry/']], [['192.0.2.0/24'], ['https://rdap.example/']]] as [string[], string[]][] }
    expect(findServer(parseTarget('192.0.2.5').target!, ipv4)).toBe('https://rdap.example/')
    const asn = { services: [[['64496-64511'], ['https://rdap.example/']]] as [string[], string[]][] }
    expect(findServer(parseTarget('AS64500').target!, asn)).toBe('https://rdap.example/')
    expect(objectUrl('https://rdap.arin.net/registry', parseTarget('AS64500').target!)).toBe('https://rdap.arin.net/registry/autnum/64500')
    expect(inPrefix([10, 1, 2, 3], [10, 0, 0, 0], 8)).toBe(true)
  })
  it('reads a domain record', () => {
    const r = readRdap('domain', SAMPLE_RDAP)!
    expect(r.registrar).toBe('Example Registrar, Inc.')
    expect(r.abuse).toEqual({ email: 'abuse@registrar.example', phone: '+1.5555550100' })
    expect(r.nameservers).toEqual(['ns1.contoso.com', 'ns2.contoso.com'])
    expect(r.status[1].help).toMatch(/Locked by the registrar/)
    expect(r.dnssec).toBe(true)
    expect(readRdap('domain', { hello: 1 })).toBeNull()
  })
  it('counts down to expiry', () => {
    const now = Date.parse('2026-12-10T00:00:00Z')
    expect(daysUntil('2027-01-01T00:00:00Z', now)).toBe(22)
    expect(expiryNote(22)?.level).toBe('bad')
    expect(expiryNote(60)?.level).toBe('warn')
    expect(expiryNote(-3)?.text).toBe('Expired 3 days ago')
  })
})

describe('What’s my IP', () => {
  it('reads the echo safely', () => {
    expect(readEcho({ ip: '2001:DB8::1', hosts: { v4: 'v4.techieshelp.com', v6: '<x>' } })).toEqual({ ip: '2001:db8::1', family: 6, hosts: { v4: 'v4.techieshelp.com', v6: null } })
    expect(readEcho(null)).toBeNull()
  })
  it('scores IPv6 readiness', () => {
    expect(ipv6Readiness(SAMPLE_REPORT).level).toBe('ready')
    expect(ipv6Readiness({ ...SAMPLE_REPORT, main: { ip: '203.0.113.4', family: 4 } }).level).toBe('partial')
    expect(ipv6Readiness({ ...SAMPLE_REPORT, v6: { state: 'fail' } }).level).toBe('not-ready')
    expect(ipv6Readiness({ ...SAMPLE_REPORT, main: { ip: '203.0.113.4', family: 4 }, v6: { state: 'not-set-up' } }).level).toBe('unknown')
  })
  it('explains CGNAT', () => expect(describeIp('100.72.1.2')).toMatch(/carrier-grade NAT/))
})
