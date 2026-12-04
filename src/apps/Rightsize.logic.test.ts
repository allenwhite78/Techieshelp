import { describe, expect, it } from 'vitest'
import { DEFAULTS, size } from './Rightsize.logic'

describe('VM right-sizing', () => {
  it('sizes on whichever of CPU or RAM binds', () => {
    const r = size({ ...DEFAULTS, rightsize: false, vcpus: 640, ramGB: 3200, sockets: 2, coresPerSocket: 32, ratio: 4, headroom: 20, hostRamGB: 1024, spares: 1 })
    expect(r.byCpu).toBe(Math.ceil(640 / (64 * 4 * 0.8)))
    expect(r.byRam).toBe(Math.ceil(3200 / (1024 * 0.8 * 0.95)))
    expect(r.bound).toBe('RAM')
    expect(r.total).toBe(r.hosts + 1)
  })
  it('right-sizes from utilisation', () => {
    const r = size({ ...DEFAULTS, vcpus: 700, cpuUtil: 35, ramGB: 1000, ramUtil: 85 })
    expect(r.vcpus).toBe(350)
    expect(r.ramGB).toBe(1000)
  })
  it('counts licensing cores with minimums', () => {
    const r = size({ ...DEFAULTS, rightsize: false, sockets: 2, coresPerSocket: 12, spares: 0, vcpus: 10, ramGB: 10 })
    expect(r.total).toBe(1)
    expect(r.vmwareCores).toBe(32)
    expect(r.windowsCores).toBe(24)
  })
})
