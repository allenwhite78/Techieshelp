import { describe, expect, it } from 'vitest'
import { PHBS, fromDscp, marking, parseAny } from './Dscp.logic'

const ok = (s: string) => { const r = parseAny(s); if ('error' in r) throw new Error(r.error); return r }

describe('DSCP conversions', () => {
  it('EF is 46, ToS 184 (0xB8), precedence 5', () => {
    const r = ok('EF')
    expect(r.dscp).toBe(46)
    expect(r.tos).toBe(184)
    expect(r.tosHex).toBe('0xB8')
    expect(r.precedence).toBe(5)
    expect(r.bin).toBe('101110')
  })
  it('reads names, ToS bytes and precedence', () => {
    expect(ok('af41').dscp).toBe(34)
    expect(ok('tos 184').dscp).toBe(46)
    expect(ok('0xB8').dscp).toBe(46)
    expect(ok('precedence 3').dscp).toBe(24)
    expect(ok('DF').dscp).toBe(0)
    expect(ok('45').phb?.name).toBe('NQB')
  })
  it('AF code points follow class×8 + drop×2', () => {
    for (const p of PHBS.filter((x) => /^AF\d\d$/.test(x.name))) {
      const [c, d] = p.name.slice(2).split('').map(Number)
      expect(p.dscp).toBe(c * 8 + d * 2)
    }
  })
  it('puts signalling in CS5 and broadcast video in CS3, as RFC 4594 does', () => {
    expect(ok('CS5').phb?.cls).toBe('Signalling')
    expect(ok('CS3').phb?.cls).toBe('Broadcast video')
  })
  it('rejects out of range and junk', () => {
    expect('error' in fromDscp(64)).toBe(true)
    expect('error' in parseAny('tos 300')).toBe(true)
    expect('error' in parseAny('gold')).toBe(true)
  })
  it('marking examples use the right value', () => {
    const m = marking(46, 'EF')
    expect(m.windows).toContain('-DSCPAction 46')
    expect(m.cisco).toContain('set dscp ef')
    expect(m.linux).toContain("ip[1] & 0xfc == 184")
  })
})
