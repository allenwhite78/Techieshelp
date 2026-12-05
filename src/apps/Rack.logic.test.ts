import { describe, expect, it } from 'vitest'
import { SAMPLE, analyse, elevation, nextFree, toCsv } from './Rack.logic'

describe('rack elevation planner', () => {
  it('totals the sample and passes', () => {
    const a = analyse(SAMPLE)
    expect(a.usedU).toBe(19)
    expect(a.watts).toBe(4350)
    expect(a.btu).toBeCloseTo(14842.2, 1)
    expect(a.issues.filter((x) => x.level === 'error')).toEqual([])
    expect(a.failoverA).toBe(4350)
    expect(a.feedLimitW).toBeCloseTo(5888)
  })
  it('16 A feeds can’t carry the sample if one fails', () => {
    expect(analyse({ ...SAMPLE, feedAmps: 16 }).issues.some((x) => x.level === 'error' && /one feed fails/.test(x.msg))).toBe(true)
  })
  it('detects overlaps and out-of-range devices', () => {
    const r = { ...SAMPLE, devices: [{ name: 'A', u: 2, start: 10, watts: 0, kg: 1, feed: 'A' as const }, { name: 'B', u: 1, start: 11, watts: 0, kg: 1, feed: 'A' as const }, { name: 'C', u: 2, start: 42, watts: 0, kg: 1, feed: 'A' as const }] }
    const msgs = analyse(r).issues.map((x) => x.msg)
    expect(msgs).toContain('U11 is used by A and B.')
    expect(msgs.some((m) => m.startsWith('C: U42–U43 is outside'))).toBe(true)
  })
  it('finds free space and draws the elevation', () => {
    expect(nextFree(SAMPLE, 1)).toBe(1)
    expect(nextFree(SAMPLE, 4)).toBe(6)
    const e = elevation(SAMPLE)
    expect(e).toHaveLength(42)
    expect(e.find((x) => x.u === 31)!.device!.name).toBe('Hyper-V host 1')
    expect(e.find((x) => x.u === 30)!.covered).toBe(true)
    expect(toCsv(SAMPLE).split('\n')[1]).toBe('Patch panel 1,42,42,1,0,1,A')
  })
})
