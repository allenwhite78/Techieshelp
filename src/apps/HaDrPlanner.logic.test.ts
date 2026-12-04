import { describe, expect, it } from 'vitest'
import { componentAvailability, composite, downtime, fmtMinutes, nines, parseDuration, pickStrategy, whyNotCheaper } from './HaDrPlanner.logic'

describe('HA & DR planner', () => {
  it('parses durations', () => {
    expect(parseDuration('15m')).toBe(15)
    expect(parseDuration('4h')).toBe(240)
    expect(parseDuration('2d')).toBe(2880)
    expect(parseDuration('30s')).toBe(0.5)
    expect(parseDuration('0')).toBe(0)
    expect(parseDuration('soon')).toBeNull()
  })
  it('picks the cheapest strategy that meets both targets', () => {
    expect(pickStrategy({ name: 'a', rto: 2880, rpo: 1440 }).key).toBe('backup')
    expect(pickStrategy({ name: 'a', rto: 60, rpo: 15 }).key).toBe('pilot')
    expect(pickStrategy({ name: 'a', rto: 15, rpo: 1 }).key).toBe('warm')
    expect(pickStrategy({ name: 'a', rto: 15, rpo: 0 }).key).toBe('active')
    expect(pickStrategy({ name: 'a', rto: 600, rpo: 5 }).key).toBe('pilot') // RPO drives it
  })
  it('explains why the cheaper option fails', () => {
    expect(whyNotCheaper({ name: 'a', rto: 60, rpo: 120 })).toMatch(/Backup and restore isn’t enough: it takes about 4 h/)
    expect(whyNotCheaper({ name: 'a', rto: 9999, rpo: 9999 })).toBeNull()
  })
  it('computes composite availability', () => {
    expect(componentAvailability({ name: 'x', sla: 99.9, instances: 2 })).toBeCloseTo(0.999999, 9)
    expect(composite([{ name: 'a', sla: 99.9, instances: 1 }, { name: 'b', sla: 99.9, instances: 1 }, { name: 'c', sla: 99.9, instances: 1 }])).toBeCloseTo(0.997003, 6)
    expect(downtime(0.999).year).toBeCloseTo(525.6, 3)
    expect(nines(0.999)).toBe('3.0')
  })
  it('formats minutes', () => {
    expect(fmtMinutes(0)).toBe('zero')
    expect(fmtMinutes(0.25)).toBe('15 seconds')
    expect(fmtMinutes(90)).toBe('1.5 h')
    expect(fmtMinutes(2880)).toBe('2 days')
  })
})
