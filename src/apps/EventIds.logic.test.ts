import { describe, expect, it } from 'vitest'
import { EVENTS } from './EventIds.data'
import { explainCode, key, kql, powershell, search, xpath } from './EventIds.logic'

const ev = (id: number) => EVENTS.find((e) => e.id === id)!
const o = { hours: 24, computer: '', max: 500 }

describe('Windows Event ID lookup', () => {
  it('has unique log+id keys', () => {
    expect(new Set(EVENTS.map(key)).size).toBe(EVENTS.length)
  })
  it('searches by number, words and category', () => {
    expect(search('4625')[0].id).toBe(4625)
    expect(search('locked out').map((e) => e.id)).toContain(4740)
    expect(search('', 'rdp').every((e) => e.tags.includes('rdp'))).toBe(true)
    expect(search('kerberoasting').map((e) => e.id)).toEqual([4769])
  })
  it('explains failure, Kerberos and logon type codes', () => {
    expect(explainCode('0xc000006a')).toBe('Wrong password')
    expect(explainCode('C0000234')).toBe('Account locked out')
    expect(explainCode('0x18')).toMatch(/Pre-authentication failed/)
    expect(explainCode('10')).toMatch(/Remote Desktop/)
    expect(explainCode('0xdeadbeef')).toBeNull()
  })
  it('builds PowerShell, XPath and KQL per log', () => {
    const sel = [ev(4625), ev(4740), ev(7045)]
    const ps = powershell(sel, o)
    expect(ps).toContain("LogName = 'Security'; Id = 4625, 4740")
    expect(ps).toContain("LogName = 'System'; Id = 7045")
    expect(ps).toContain('SubStatus')
    expect(xpath(sel, o)).toContain('(EventID=4625 or EventID=4740) and TimeCreated[timediff(@SystemTime) &lt;= 86400000]')
    const k = kql(sel, o)
    expect(k).toContain('SecurityEvent')
    expect(k).toContain('EventLog == "System" and EventID in (7045)')
  })
})
