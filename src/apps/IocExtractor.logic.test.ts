import { describe, expect, it } from 'vitest'
import { SAMPLE, asCsv, asText, defang, extract, refang } from './IocExtractor.logic'

const opts = { excludePrivate: false, excludeAllow: '', includeSubdomainsOfUrls: true }
const by = (text: string, o = opts) => {
  const r = extract(text, o).iocs
  return (t: string) => r.filter((i) => i.type === t).map((i) => i.value)
}

describe('IOC extractor', () => {
  it('refangs common styles', () => {
    expect(refang('hxxps://evil[.]com/a and bad(.)net and user[at]x[.]org and 1.2.3[.]4')).toBe('https://evil.com/a and bad.net and user@x.org and 1.2.3.4')
  })
  it('extracts every type from the sample', () => {
    const g = by(SAMPLE)
    expect(g('url')).toEqual(['https://contoso-invoices.com/pay/login.php?id=4471', 'http://198.51.100.23:8080/gate', 'https://learn.microsoft.com/security'])
    expect(g('email')).toEqual(['billing@contoso-invoices.com'])
    expect(g('ipv4')).toEqual(['203.0.113.77', '10.20.30.40'])
    expect(g('ipv6')).toEqual(['2001:db8:85a3::8a2e:370:7334'])
    expect(g('domain')).toEqual(['contoso-invoices.com', 'learn.microsoft.com', 'update-cdn.example'])
    expect(g('sha256')).toEqual(['3f79bb7b435b05321651daefd374cdc681dc06faa65e374e38337b88ca046dea'])
    expect(g('md5')).toEqual(['d41d8cd98f00b204e9800998ecf8427e'])
    expect(g('cve')).toEqual(['CVE-2024-21413'])
    expect(g('mitre')).toEqual(['T1053.005'])
  })
  it('skips file names, times and allow-listed domains, and private IPs on request', () => {
    const g = by('ran payload.exe and notes.txt at 14:22:05, host 10.0.0.1, contacted good.microsoft.com and evil.io', { excludePrivate: true, excludeAllow: 'microsoft.com', includeSubdomainsOfUrls: true })
    expect(g('domain')).toEqual(['evil.io'])
    expect(g('ipv4')).toEqual([])
    expect(g('ipv6')).toEqual([])
  })
  it('does not count a hash twice as a shorter one', () => {
    const g = by('cf83e1357eefb8bdf1542850d66d8007d620e4050b5715dc83f4a921d36ce9ce47d0d13c5d85f2b0ff8318d2877eec2f63b931bd47417a81a538327af927da3e')
    expect(g('sha512')).toHaveLength(1)
    expect(g('sha256')).toEqual([])
    expect(g('md5')).toEqual([])
  })
  it('defangs for safe sharing and exports', () => {
    expect(defang('url', 'https://evil.com/x')).toBe('hxxps[://]evil[.]com/x')
    expect(defang('email', 'a@b.com')).toBe('a[@]b[.]com')
    const iocs = extract('see 203.0.113.5 and "evil,co".com', opts).iocs
    expect(asText(iocs, true)).toContain('203[.]0[.]113[.]5')
    expect(asCsv(iocs, false).split('\n')[0]).toBe('type,value,note')
  })
})
