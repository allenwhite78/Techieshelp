import { describe, expect, it } from 'vitest'
import { calc, parityLeftAfterOneFailure, rebuildReadTB, ureRisk } from './Raid.logic'

describe('RAID calculator', () => {
  it('computes usable capacity', () => {
    expect(calc('raid5', 4, 8).usableTB).toBe(24)
    expect(calc('raid6', 6, 10).usableTB).toBe(40)
    expect(calc('raid10', 8, 4).usableTB).toBe(16)
    expect(calc('raid1', 2, 4).usableTB).toBe(4)
    expect(calc('raid60', 8, 4, 2).usableTB).toBe(16)
    expect(calc('raidz2', 6, 12).usableTiB).toBeCloseTo((48e12) / 2 ** 40, 6)
  })
  it('rejects impossible layouts', () => {
    expect(calc('raid6', 3, 4).error).toMatch(/at least 4/)
    expect(calc('raid10', 5, 4).error).toMatch(/even/)
    expect(calc('raid50', 7, 4, 2).error).toMatch(/equal groups/)
  })
  it('estimates rebuild read and URE risk', () => {
    expect(rebuildReadTB('raid5', 4, 8)).toBe(24)
    expect(rebuildReadTB('raid10', 8, 8)).toBe(8)
    expect(ureRisk(24, 1e14)).toBeGreaterThan(0.8)
    expect(ureRisk(24, 1e15)).toBeCloseTo(1 - Math.exp(-0.192), 6)
  })
  it('counts parity in RAID 50 and 60 reads, and a third mirror as protection', () => {
    expect(calc('raid50', 6, 4, 2).read).toBe(4)
    expect(calc('raid60', 8, 4, 2).read).toBe(4)
    expect(calc('raidz2', 3, 4).usableTB).toBe(4)
    expect(parityLeftAfterOneFailure('raid1', 3)).toBe(1)
  })
})
