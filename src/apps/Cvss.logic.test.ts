import { describe, expect, it } from 'vitest'
import { V31_DEFAULT, V40_DEFAULT, parse31, roundup, score31, severity, vector31, vector40 } from './Cvss.logic'

const s = (vec: string) => score31(parse31(vec)!)

describe('CVSS calculator', () => {
  it('rounds up per the spec', () => {
    expect(roundup(4.02)).toBe(4.1)
    expect(roundup(4.0)).toBe(4.0)
    expect(roundup(4.000001)).toBe(4.0)
  })
  it('matches known v3.1 base scores', () => {
    expect(s('CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H').base).toBe(9.8)
    expect(s('CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:C/C:H/I:H/A:H').base).toBe(10)
    expect(s('CVSS:3.1/AV:N/AC:L/PR:N/UI:R/S:C/C:L/I:L/A:N').base).toBe(6.1) // typical reflected XSS
    expect(s('CVSS:3.1/AV:L/AC:L/PR:L/UI:N/S:U/C:H/I:H/A:H').base).toBe(7.8)
    expect(s('CVSS:3.1/AV:N/AC:H/PR:N/UI:N/S:U/C:H/I:N/A:N').base).toBe(5.9)
    expect(s('CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:N/I:N/A:N').base).toBe(0)
  })
  it('applies temporal metrics', () => {
    expect(s('CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H/E:P/RL:O/RC:C').temporal).toBe(8.8)
  })
  it('round-trips vectors and rejects bad ones', () => {
    expect(vector31(V31_DEFAULT)).toBe('CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H')
    expect(parse31('CVSS:3.1/AV:N/AC:L')).toBeNull()
    expect(parse31('CVSS:3.1/AV:Q/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H')).toBeNull()
    expect(vector40(V40_DEFAULT)).toBe('CVSS:4.0/AV:N/AC:L/AT:N/PR:N/UI:N/VC:H/VI:H/VA:H/SC:N/SI:N/SA:N')
  })
  it('labels severity', () => {
    expect([0, 3.9, 4, 6.9, 7, 8.9, 9].map(severity)).toEqual(['None', 'Low', 'Medium', 'Medium', 'High', 'High', 'Critical'])
  })
})
