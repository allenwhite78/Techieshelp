import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { detectFormat, localCommand, parseLocal } from './parse'
import { compare } from './compare'
import type { DohOk } from '../doh'

const fx = (f: string) => readFileSync(join(__dirname, 'fixtures', f), 'utf8')
const vals = (f: string, type?: string) => parseLocal(fx(f)).records.filter((r) => !type || r.type === type).map((r) => r.value)

describe('local DNS output parsers', () => {
  it('PowerShell 5.1 Format-List, A records with TTLs', () => {
    const r = parseLocal(fx('ps51-a-list.txt'))
    expect(r.format).toBe('powershell-list')
    expect(r.status).toBe('ok')
    expect(r.records).toEqual([
      { name: 'contoso.com', type: 'A', ttl: 300, value: '192.0.2.10' },
      { name: 'contoso.com', type: 'A', ttl: 300, value: '192.0.2.11' },
    ])
  })
  it('PowerShell 7 Format-List, MX', () => expect(vals('ps7-mx-list.txt')).toEqual(['0 contoso-com.mail.protection.outlook.com']))
  it('PowerShell TXT strip braces', () => expect(vals('ps-txt-list.txt', 'TXT')).toEqual(['v=spf1 include:spf.protection.outlook.com -all', 'MS=ms12345678']))
  it('PowerShell CNAME chain', () => {
    const r = parseLocal(fx('ps-cname-list.txt'))
    expect(r.records.map((x) => [x.type, x.value])).toEqual([['CNAME', 'contoso.azurewebsites.net'], ['A', '198.51.100.20']])
  })
  it('PowerShell default table view', () => {
    const r = parseLocal(fx('ps-a-table.txt'))
    expect(r.format).toBe('powershell-table')
    expect(r.records).toEqual([{ name: 'www.contoso.com', type: 'A', ttl: 60, value: '10.20.0.15' }])
  })
  it('PowerShell NXDOMAIN error', () => {
    const r = parseLocal(`Name : x\nType : A\nSection : Answer\n\n${fx('ps51-nx.txt')}`)
    expect(r.status).toBe('nxdomain')
  })
  it('nslookup on Windows: A and AAAA, server', () => {
    const r = parseLocal(fx('nslookup-win-a.txt'))
    expect(r.format).toBe('nslookup-windows')
    expect(r.server).toBe('10.0.0.5')
    expect(r.serverName).toBe('dc01.contoso.local')
    expect(r.records.map((x) => [x.type, x.value])).toEqual([['AAAA', '2001:db8::10'], ['A', '192.0.2.10']])
  })
  it('nslookup on Windows: MX, TXT, CNAME aliases, SOA, NXDOMAIN', () => {
    expect(vals('nslookup-win-mx.txt')).toEqual(['10 contoso-com.mail.protection.outlook.com'])
    expect(vals('nslookup-win-txt.txt', 'TXT')).toEqual(['v=spf1 include:spf.protection.outlook.com -all', 'MS=ms12345678'])
    const c = parseLocal(fx('nslookup-win-cname.txt')).records
    expect(c).toContainEqual({ name: 'www.contoso.com', type: 'CNAME', value: 'contoso.azurewebsites.net' })
    expect(c).toContainEqual({ name: 'contoso.azurewebsites.net', type: 'A', value: '198.51.100.20' })
    expect(vals('nslookup-win-soa.txt', 'SOA')).toEqual(['ns1.contoso.com hostmaster.contoso.com 2026121001 3600 600 1209600 300'])
    expect(parseLocal(fx('nslookup-win-nx.txt')).status).toBe('nxdomain')
  })
  it('nslookup on macOS: A, MX, TXT, SOA, NXDOMAIN', () => {
    const a = parseLocal(fx('nslookup-mac-a.txt'))
    expect(a.format).toBe('nslookup-bind')
    expect(a.server).toBe('10.0.0.5')
    expect(a.records).toEqual([{ name: 'contoso.com', type: 'A', value: '192.0.2.10' }])
    expect(vals('nslookup-mac-mx.txt')).toEqual(['10 contoso-com.mail.protection.outlook.com'])
    expect(vals('nslookup-mac-txt.txt')).toEqual(['v=spf1 include:spf.protection.outlook.com -all'])
    expect(vals('nslookup-mac-soa.txt')).toEqual(['ns1.contoso.com hostmaster.contoso.com 2026121001 3600 600 1209600 300'])
    expect(parseLocal(fx('nslookup-mac-nx.txt')).status).toBe('nxdomain')
  })
  it('dig 9.18 and 9.16', () => {
    const c = parseLocal(fx('dig918-cname.txt'))
    expect(c.format).toBe('dig')
    expect(c.server).toBe('10.0.0.5')
    expect(c.aa).toBe(false)
    expect(c.records).toEqual([
      { name: 'www.contoso.com', type: 'CNAME', ttl: 3600, value: 'contoso.azurewebsites.net' },
      { name: 'contoso.azurewebsites.net', type: 'A', ttl: 30, value: '198.51.100.20' },
    ])
    const t = parseLocal(fx('dig916-txt.txt'))
    expect(t.aa).toBe(true)
    expect(t.records[0].value).toBe('v=spf1 include:spf.protection.outlook.com -all')
    const nx = parseLocal(fx('dig-nx.txt'))
    expect(nx.status).toBe('nxdomain')
    expect(nx.server).toBe('192.168.1.1')
  })
  it('refuses to guess at unknown or non-English output', () => {
    expect(parseLocal('hello world').format).toBe('unknown')
    const fr = parseLocal(fx('nslookup-win-fr.txt'))
    expect(fr.format).toBe('unknown')
    expect(fr.warnings[0]).toMatch(/isn’t in English/)
  })
  it('survives huge and hostile input', () => {
    const big = `Server:  x\nAddress:  10.0.0.5\n\n${'contoso.com     text =\n\n        "' + 'a'.repeat(200000) + '"\n'}`
    const r = parseLocal(big)
    expect(r.warnings).toContain('Only the first 64 KB was read.')
    expect(() => parseLocal('<script>alert(1)</script>\n'.repeat(5000))).not.toThrow()
    expect(detectFormat('')).toBe('unknown')
  })
  it('builds safe commands', () => {
    expect(localCommand('powershell', 'contoso.com', 'MX')).toBe('Resolve-DnsName contoso.com -Type MX | Format-List')
    expect(localCommand('cmd', 'contoso.com', 'txt', '10.0.0.5')).toBe('nslookup -type=TXT contoso.com 10.0.0.5')
    expect(localCommand('unix', 'contoso.com; rm -rf /', 'A', '10.0.0.5')).toBe('dig @10.0.0.5 contoso.comrm-rf A +noall +answer +comments +stats')
  })
})

const pub = (answers: [string, number, number, string][], rcode = 0): DohOk => ({
  ok: true, provider: 'cloudflare', name: 'x', type: 'A', rcode, ms: 1, authority: [],
  flags: { tc: false, rd: true, ra: true, ad: false, cd: false },
  answers: answers.map(([name, type, ttl, data]) => ({ name, type: ({ 1: 'A', 5: 'CNAME', 16: 'TXT', 15: 'MX' } as Record<number, string>)[type], ttl, data })),
})

describe('compare', () => {
  it('same', () => {
    const c = compare('contoso.com', 'A', parseLocal(fx('nslookup-mac-a.txt')), pub([['contoso.com', 1, 200, '192.0.2.10']]))
    expect(c.diagnosis).toBe('same')
  })
  it('split DNS when the local answer is private', () => {
    const c = compare('www.contoso.com', 'A', parseLocal(fx('ps-a-table.txt')), pub([['www.contoso.com', 1, 60, '198.51.100.20']]))
    expect(c.diagnosis).toBe('split')
    expect(c.rows[0].status).toBe('different')
  })
  it('cache when values differ but both are public', () => {
    const c = compare('contoso.com', 'A', parseLocal(fx('nslookup-mac-a.txt')), pub([['contoso.com', 1, 300, '192.0.2.99']]))
    expect(c.diagnosis).toBe('cache')
    expect(c.commands?.[0].command).toBe('ipconfig /flushdns')
  })
  it('TXT joined strings compare equal', () => {
    const c = compare('contoso.com', 'TXT', parseLocal(fx('dig916-txt.txt')), pub([['contoso.com', 16, 300, '"v=spf1 include:spf.protection.outlook.com -all"']]))
    expect(c.diagnosis).toBe('same')
  })
  it('only public and only internal', () => {
    expect(compare('nope.contoso.com', 'A', parseLocal(fx('nslookup-mac-nx.txt')), pub([['nope.contoso.com', 1, 60, '192.0.2.1']])).diagnosis).toBe('only-public')
    expect(compare('intranet.contoso.com', 'A', parseLocal('Server:\t\t10.0.0.5\nAddress:\t10.0.0.5#53\n\nName:\tintranet.contoso.com\nAddress: 10.1.2.3\n'), pub([], 3)).diagnosis).toBe('only-internal')
  })
  it('explains the local answer alone when the internet view is blocked', () => {
    const c = compare('www.contoso.com', 'A', parseLocal(fx('ps-a-table.txt')), null)
    expect(c.diagnosis).toBe('local-only')
    expect(c.title).toMatch(/internal address/)
  })
})
