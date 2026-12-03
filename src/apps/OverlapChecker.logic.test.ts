import { describe, expect, it } from 'vitest'
import { DEFAULTS, SAMPLE, findConflicts, parseRanges, suggestFree } from './OverlapChecker.logic'

describe('parseRanges', () => {
  it('reads names in any position and reports bad lines', () => {
    const { ranges, errors } = parseRanges('hub 10.0.0.0/16\n172.16.0.0/12 corp\nlab: 10.0.5.0/24\nnonsense\n10.0.0.0/40')
    expect(ranges.map((r) => [r.name, r.cidr])).toEqual([['hub', '10.0.0.0/16'], ['corp', '172.16.0.0/12'], ['lab', '10.0.5.0/24']])
    expect(errors.map((e) => e.line)).toEqual([4, 5])
  })
  it('normalises host addresses to networks', () => {
    expect(parseRanges('x 10.1.2.3/16').ranges[0].cidr).toBe('10.1.0.0/16')
  })
})

describe('findConflicts', () => {
  it('finds overlaps in the sample', () => {
    const { ranges } = parseRanges(SAMPLE)
    const c = findConflicts(ranges).map((x) => `${x.a.name}|${x.b.name}|${x.kind}`)
    expect(c).toContain('spoke-prod|spoke-dev|contains')
    expect(c).toContain('on-prem-london|on-prem-leeds|contains')
    expect(c).toHaveLength(2)
  })
  it('flags identical ranges and checks against defaults', () => {
    const { ranges } = parseRanges('a 10.0.0.0/16\nb 10.0.0.0/16')
    expect(findConflicts(ranges)[0].kind).toBe('identical')
    const withDefaults = [...parseRanges('aks 172.17.0.0/20').ranges, ...parseRanges(DEFAULTS.map((d) => `${d.name} ${d.cidr}`).join('\n')).ranges.map((r) => ({ ...r, isDefault: true }))]
    expect(findConflicts(withDefaults).some((x) => x.a.name.includes('Docker') || x.b.name.includes('Docker'))).toBe(true)
  })
})

describe('suggestFree', () => {
  it('skips used space', () => {
    const { ranges } = parseRanges('a 10.0.0.0/16\nb 10.1.0.0/16')
    expect(suggestFree(ranges, 16)).toBe('10.2.0.0/16')
    expect(suggestFree(ranges, 24)).toBe('10.2.0.0/24')
  })
  it('moves to the next pool when one is full', () => {
    const { ranges } = parseRanges('all 10.0.0.0/8')
    expect(suggestFree(ranges, 16)).toBe('172.16.0.0/16')
  })
})
