import { describe, expect, it } from 'vitest'
import { certreqInf, csrWarnings, decodeAll, fingerprint, opensslConfig, type CsrInput } from './CertToolkit.logic'
import { SAMPLE_CERT, SAMPLE_CSR, SAMPLE_EC_CSR } from './CertToolkit.samples'

describe('decode certificate', () => {
  const now = new Date(Date.UTC(2027, 0, 15))
  const { items, errors } = decodeAll(SAMPLE_CERT, now)
  const c = items[0]
  it('reads subject, issuer, serial, key and validity', () => {
    expect(errors).toEqual([])
    expect(c.kind).toBe('certificate')
    expect(c.subject).toBe('CN=mail.contoso.com, O=Contoso Ltd, L=London, C=GB')
    expect(c.selfSigned).toBe(true)
    expect(c.serial).toBe('5A:3C:9E:01')
    expect(c.key.detail).toBe('RSA 2048-bit')
    expect(c.signature).toBe('SHA-256 with RSA')
    expect(c.notAfter!.getUTCFullYear()).toBe(2027)
  })
  it('reads extensions', () => {
    expect(c.ext.san).toEqual(['DNS:mail.contoso.com', 'DNS:autodiscover.contoso.com', 'DNS:owa.contoso.com', 'IP:203.0.113.25'])
    expect(c.ext.keyUsage).toEqual(['Digital signature', 'Key encipherment'])
    expect(c.ext.eku).toEqual(['Server authentication', 'Client authentication'])
    expect(c.ext.isCA).toBe(false)
  })
  it('reports expiry', () => {
    expect(c.findings[0].text).toMatch(/Valid for another/)
    const later = decodeAll(SAMPLE_CERT, new Date(Date.UTC(2028, 0, 1))).items[0]
    expect(later.findings[0].level).toBe('bad')
  })
  it('computes the SHA-256 fingerprint', async () => {
    expect(await fingerprint(c.der)).toMatch(/^([0-9A-F]{2}:){31}[0-9A-F]{2}$/)
  })
})

describe('decode CSRs', () => {
  it('reads an RSA CSR with SANs', () => {
    const r = decodeAll(SAMPLE_CSR).items[0]
    expect(r.kind).toBe('csr')
    expect(r.ext.san).toContain('DNS:autodiscover.contoso.com')
  })
  it('reads an EC CSR', () => {
    const r = decodeAll(SAMPLE_EC_CSR).items[0]
    expect(r.key.detail).toBe('ECDSA P-256')
    expect(r.ext.san).toEqual(['DNS:api.contoso.com'])
  })
  it('refuses private keys and rejects garbage', () => {
    expect(decodeAll('-----BEGIN PRIVATE KEY-----\nAAAA\n-----END PRIVATE KEY-----').privateKey).toBe(true)
    expect(decodeAll('hello').errors[0]).toMatch(/No PEM/)
    expect(decodeAll('-----BEGIN CERTIFICATE-----\nAAAA\n-----END CERTIFICATE-----').errors[0]).toMatch(/Couldn’t decode/)
  })
})

describe('CSR builder', () => {
  const i: CsrInput = { cn: 'mail.contoso.com', sans: 'autodiscover.contoso.com, owa.contoso.com', o: 'Contoso Ltd', l: 'London', st: '', c: 'GB', key: 'rsa2048', file: '' }
  it('builds an OpenSSL config with the CN as the first SAN', () => {
    const cfg = opensslConfig(i)
    expect(cfg).toContain('DNS.1 = mail.contoso.com')
    expect(cfg).toContain('DNS.3 = owa.contoso.com')
  })
  it('builds a certreq INF', () => expect(certreqInf(i)).toContain('_continue_ = "dns=autodiscover.contoso.com&"'))
  it('warns about internal names and bad country codes', () => {
    const w = csrWarnings({ ...i, sans: 'mail, exch01.contoso.local', c: 'UK1' }).join(' ')
    expect(w).toMatch(/single-label/)
    expect(w).toMatch(/internal CA/)
    expect(w).toMatch(/2-letter/)
  })
})
