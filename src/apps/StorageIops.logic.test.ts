import { describe, expect, it } from 'vitest'
import { calculate, cloudOptions } from './StorageIops.logic'

const base = { iops: 2000, blockKb: 8, readPct: 70, raid: 'raid5', disk: 'hdd10', capacityTb: 4, diskTb: 1.2 }

describe('Storage IOPS calculator', () => {
  it('applies the RAID write penalty', () => {
    const r = calculate(base)
    expect(r.frontRead).toBe(1400)
    expect(r.frontWrite).toBeCloseTo(600)
    expect(r.backend).toBeCloseTo(1400 + 600 * 4)
    expect(r.disksForIops).toBe(Math.ceil(3800 / 140))
    expect(r.mbps).toBeCloseTo(15.625)
    expect(r.bottleneck).toBe('iops')
  })
  it('sizes for capacity when that needs more disks', () => {
    const r = calculate({ ...base, iops: 100, capacityTb: 20, diskTb: 2 })
    expect(r.disksForCapacity).toBe(11) // RAID 5: 10 usable + 1 parity
    expect(r.bottleneck).toBe('capacity')
  })
  it('keeps RAID 10 disk counts even', () => {
    expect(calculate({ ...base, raid: 'raid1', iops: 500, disk: 'hdd72', capacityTb: 1, diskTb: 4 }).disks % 2).toBe(0)
  })
  it('suggests cloud disks', () => {
    const o = cloudOptions(4000, 150)
    expect(o[0].name).toBe('Premium SSD P30 (1024 GiB)')
    expect(o.find((x) => x.name === 'EBS gp3')!.fits).toBe(true)
    expect(cloudOptions(100000, 500).find((x) => x.name === 'EBS gp3')!.fits).toBe(false)
  })
})
