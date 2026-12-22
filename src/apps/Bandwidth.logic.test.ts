import { describe, expect, it } from 'vitest'
import { formatBps, formatBytes, formatDuration, solve } from './Bandwidth.logic'

const base = { size: 1, sizeUnit: 'TB', speed: 1, speedUnit: 'Gbit/s', hours: 8, overhead: 0, utilisation: 100 }

describe('Bandwidth & transfer time', () => {
  it('1 TB at 1 Gbit/s takes 8000 seconds with no overhead', () => {
    expect(solve({ ...base, solve: 'time' }).seconds).toBeCloseTo(8000)
    expect(formatDuration(8000)).toBe('2 h 13 min')
  })
  it('applies overhead and utilisation', () => {
    expect(solve({ ...base, solve: 'time', overhead: 10, utilisation: 50 }).seconds).toBeCloseTo(8000 / 0.45)
  })
  it('solves for speed and size, decimal and binary', () => {
    expect(solve({ ...base, solve: 'speed', hours: 8000 / 3600 }).bitsPerSecond).toBeCloseTo(1e9)
    expect(solve({ ...base, solve: 'size', hours: 1 }).bytes).toBeCloseTo(450e9)
    expect(solve({ ...base, sizeUnit: 'TiB', solve: 'time' }).seconds).toBeCloseTo((2 ** 40 * 8) / 1e9)
    expect(solve({ ...base, speedUnit: 'MB/s', speed: 125, solve: 'time' }).seconds).toBeCloseTo(8000)
  })
  it('reports missing input instead of dividing by zero', () => {
    expect(solve({ ...base, solve: 'time', speed: 0 }).error).toMatch(/speed/)
    expect(solve({ ...base, solve: 'time', utilisation: 0 }).error).toMatch(/Utilisation/)
  })
  it('formats', () => {
    expect(formatBps(1.25e9)).toBe('1.25 Gbit/s')
    expect(formatBytes(2 ** 41, true)).toBe('2.00 TiB')
    expect(formatDuration(0.25)).toBe('250 ms')
  })
  it('never shows 60 seconds', () => {
    expect(formatDuration(119.7)).toBe('2 min')
    expect(formatDuration(3599.6)).toBe('1 h')
  })
})
