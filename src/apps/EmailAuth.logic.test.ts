import { describe, expect, it } from 'vitest'
import { buildDkim, buildDmarc, buildSpf, checkSpf, splitTxt } from './EmailAuth.logic'

describe('SPF', () => {
  it('builds a record from providers and IPs', () => {
    const r = buildSpf('contoso.com', { providers: ['m365', 'sendgrid'], includes: '', ip4: '203.0.113.10, 198.51.100.0/24', ip6: '', a: false, mx: false, all: '-all' })
    expect(r.value).toBe('v=spf1 ip4:203.0.113.10 ip4:198.51.100.0/24 include:spf.protection.outlook.com include:sendgrid.net -all')
    expect(r.lookups).toBe(2)
  })
  it('flags invalid IPs and too many lookups', () => {
    const r = buildSpf('x.com', { providers: [], includes: Array.from({ length: 11 }, (_, i) => `s${i}.example.com`).join(' '), ip4: '300.1.1.1', ip6: '', a: false, mx: false, all: '~all' })
    expect(r.warnings.join(' ')).toMatch(/isn’t a valid IPv4/)
    expect(r.warnings.join(' ')).toMatch(/at most 10/)
  })
  it('checks existing records', () => {
    expect(checkSpf('v=spf1 include:_spf.google.com ~all').ok).toBe(true)
    const bad = checkSpf('v=spf1 ptr +all include:late.example.com')
    expect(bad.problems.join(' ')).toMatch(/deprecated/)
    expect(bad.problems.join(' ')).toMatch(/\+all/)
    expect(bad.problems.join(' ')).toMatch(/after “all”/)
    expect(checkSpf('spf1 mx').problems[0]).toMatch(/must start/)
  })
  it('splits long TXT values', () => {
    expect(splitTxt('a'.repeat(300))).toBe(`"${'a'.repeat(255)}" "${'a'.repeat(45)}"`)
  })
})

describe('DKIM', () => {
  it('normalises PEM keys and estimates size', () => {
    const key = `-----BEGIN PUBLIC KEY-----\n${'A'.repeat(392)}\n-----END PUBLIC KEY-----`
    const r = buildDkim('contoso.com', 's1', key, 'rsa')
    expect(r.host).toBe('s1._domainkey.contoso.com')
    expect(r.value).toBe(`v=DKIM1; k=rsa; p=${'A'.repeat(392)}`)
    expect(r.bits).toBe(2048)
  })
  it('refuses private keys', () => {
    expect(buildDkim('x.com', 's', '-----BEGIN PRIVATE KEY-----abc', 'rsa').warnings[0]).toMatch(/PRIVATE/)
  })
})

describe('DMARC', () => {
  it('builds a record and warns about external report domains', () => {
    const r = buildDmarc('contoso.com', { p: 'quarantine', sp: '', pct: 50, rua: 'dmarc@reports.example.net', ruf: '', adkim: 'r', aspf: 's', fo: '0' })
    expect(r.host).toBe('_dmarc.contoso.com')
    expect(r.value).toBe('v=DMARC1; p=quarantine; pct=50; rua=mailto:dmarc@reports.example.net; aspf=s')
    expect(r.warnings.join(' ')).toMatch(/_report\._dmarc/)
  })
})
