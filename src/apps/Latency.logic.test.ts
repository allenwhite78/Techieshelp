import { describe, expect, it } from 'vitest'
import { DEFAULTS, bdpBytes, calc, check, lossLimitMbps, rttFromDistance, windowLimitMbps } from './Latency.logic'

describe('latency and TCP throughput', () => {
  it('distance to RTT', () => {
    expect(rttFromDistance(1000, 1)).toBeCloseTo(11, 5) // 10 ms there and back + 1 ms
  })
  it('a 64 KB window over 100 ms tops out around 5 Mbps', () => {
    expect(windowLimitMbps(65536, 100)).toBeCloseTo(5.24, 2)
  })
  it('bandwidth-delay product of 1 Gbps at 80 ms is 10 MB', () => {
    expect(bdpBytes(1000, 80)).toBe(10_000_000)
  })
  it('Mathis formula and zero loss', () => {
    expect(lossLimitMbps(1460, 100, 0)).toBe(Infinity)
    expect(lossLimitMbps(1460, 100, 1)).toBeCloseTo(1.425, 2)
  })
  it('London to New York with a 64 KB window is window-limited', () => {
    const r = calc(DEFAULTS)
    expect(r.limitedBy).toBe('window')
    expect(r.streams).toBeGreaterThan(50)
    expect(r.singleStreamSeconds).toBeGreaterThan(r.fullLinkSeconds)
  })
  it('a big window on a short path fills the link', () => {
    const r = calc({ ...DEFAULTS, distanceKm: 50, windowKB: 16384, lossPct: 0 })
    expect(r.limitedBy).toBe('link')
    expect(r.streams).toBe(1)
  })
  it('validates', () => {
    expect(check({ ...DEFAULTS, lossPct: -1 }).map((x) => x.field)).toEqual(['lossPct'])
    expect(check(DEFAULTS)).toEqual([])
  })
})
