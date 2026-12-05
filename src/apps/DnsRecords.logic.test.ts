import { describe, expect, it } from 'vitest'
import { PRESETS, azureCli, check, txtChunks, windowsDns, zoneFile, type Rec } from './DnsRecords.logic'

const d = 'contoso.com'
const preset = (k: string) => PRESETS.find((p) => p.key === k)!.build(d)

describe('DNS record generator', () => {
  it('every preset is valid on its own', () => {
    for (const p of PRESETS) expect(check(d, p.build(d)).filter((i) => i.level === 'error'), p.key).toEqual([])
  })
  it('writes a BIND zone file with FQDNs, priorities and CAA', () => {
    const z = zoneFile(d, [...preset('m365'), ...preset('caa-le')])
    expect(z).toContain('$ORIGIN contoso.com.')
    expect(z).toMatch(/@\s+3600\s+IN MX\s+0 contoso-com\.mail\.protection\.outlook\.com\./)
    expect(z).toMatch(/autodiscover\s+3600\s+IN CNAME\s+autodiscover\.outlook\.com\./)
    expect(z).toContain('0 issue "letsencrypt.org"')
    expect(z).toContain('"v=spf1 include:spf.protection.outlook.com -all"')
  })
  it('splits long TXT values', () => {
    const c = txtChunks('a'.repeat(300))
    expect(c).toHaveLength(2)
    expect(c[0]).toHaveLength(257)
  })
  it('catches the classic mistakes', () => {
    const recs: Rec[] = [
      { type: 'CNAME', name: '@', value: 'example.net', ttl: 3600 },
      { type: 'MX', name: '@', value: '203.0.113.5', ttl: 3600, priority: 10 },
      { type: 'TXT', name: '@', value: 'v=spf1 -all', ttl: 3600 },
      { type: 'TXT', name: '@', value: 'v=spf1 include:x.com -all', ttl: 3600 },
      { type: 'SRV', name: 'sip', value: 'sip.contoso.com', ttl: 3600, priority: 10, weight: 5, port: 5061 },
      { type: 'A', name: 'www.contoso.com', value: '10.0.0.1', ttl: 10 },
      { type: 'TXT', name: '@', value: 'v=DMARC1; p=none', ttl: 3600 },
    ]
    const msgs = check(d, recs).map((i) => i.msg).join('\n')
    expect(msgs).toMatch(/can’t be at the zone apex/)
    expect(msgs).toMatch(/never an IP address/)
    expect(msgs).toMatch(/Only one SPF/)
    expect(msgs).toMatch(/SRV names look like/)
    expect(msgs).toMatch(/would become www\.contoso\.com\.contoso\.com/)
    expect(msgs).toMatch(/TTL between/)
    expect(msgs).toMatch(/DMARC records go at _dmarc/)
    expect(msgs).toMatch(/CNAME must be the only record/)
  })
  it('generates Azure CLI and Windows DNS commands', () => {
    const recs = preset('m365')
    expect(azureCli(d, recs)).toContain('az network dns record-set mx add-record -g rg-dns -z contoso.com -n "@" -e contoso-com.mail.protection.outlook.com -p 0 --ttl 3600')
    expect(windowsDns(d, recs)).toContain("-MX -MailExchange 'contoso-com.mail.protection.outlook.com.' -Preference 0")
  })
})
