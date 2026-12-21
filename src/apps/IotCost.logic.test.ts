import { describe, expect, it } from 'vitest'
import { DEFAULTS, advice, aws, awsMessaging, azure, byFleet, compare } from './IotCost.logic'

const s = { ...DEFAULTS, devices: 1000, d2c: 100, sizeKb: 1, c2d: 0, twin: 0, rules: 100, actions: 1, minutes: 1440 }

describe('IoT platform cost', () => {
  it('counts IoT Hub messages in 4 KB blocks and picks the cheapest tier', () => {
    const a = azure(s)
    const b1 = a.rows.find((r) => r.key === 'B1')!
    expect(b1.perDayUsed).toBe(100_000)
    expect(b1.units).toBe(1)
    expect(a.best!.key).toBe('B1')
    expect(azure({ ...s, sizeKb: 9 }).rows.find((r) => r.key === 'S1')!.perDayUsed).toBe(300_000)
  })
  it('requires Standard for cloud-to-device and twins', () => {
    const a = azure({ ...s, c2d: 1 })
    expect(a.best!.standard).toBe(true)
    expect(a.rows.find((r) => r.key === 'B1')!.why).toMatch(/cloud-to-device/)
  })
  it('scales units and switches to a bigger tier when cheaper', () => {
    const a = azure({ ...s, devices: 50_000, d2c: 288, c2d: 1 })
    // 14.45M/day: S1 needs 37 units ($925) vs S2 3 units ($750)
    expect(a.best!.key).toBe('S2')
    expect(a.best!.units).toBe(3)
  })
  it('free tier only for tiny fleets', () => {
    expect(azure({ ...s, devices: 10, d2c: 100, sizeKb: 0.4, c2d: 1 }).best!.key).toBe('F1')
  })
  it('prices AWS connectivity, messaging and rules', () => {
    const w = aws(s)
    expect(w.conn).toBeCloseTo(1000 * 1440 * 30.44 / 1e6 * 0.08)
    expect(w.messaging).toBeCloseTo(1000 * 30.44 * 100 / 1e6)
    expect(w.rules).toBeCloseTo(1000 * 30.44 * 100 / 1e6 * 0.3)
    expect(aws({ ...s, basicIngest: true }).messaging).toBe(0)
    expect(aws({ ...s, sizeKb: 6 }).msgsMonth).toBeCloseTo(2 * 1000 * 30.44 * 100)
  })
  it('limits the Free tier to 500 devices', () => {
    const f1 = (devices: number) => azure({ ...s, devices, d2c: 4, sizeKb: 0.4 }).rows.find((r) => r.key === 'F1')!
    expect(f1(500).ok).toBe(true)
    expect(f1(501).ok).toBe(false)
    expect(f1(501).why).toMatch(/500 devices/)
  })
  it('applies the IoT Core volume discount', () => {
    expect(awsMessaging(1e9, 1)).toBeCloseTo(1000)
    expect(awsMessaging(5e9, 1)).toBeCloseTo(1000 + 3200)
    expect(awsMessaging(6e9, 1)).toBeCloseTo(1000 + 3200 + 700)
    expect(awsMessaging(0, 1)).toBe(0)
  })
  it('warns when a message is too big', () => {
    expect(advice({ ...s, sizeKb: 200 }).join(' ')).toMatch(/IoT Core doesn’t accept/)
    expect(advice({ ...s, sizeKb: 300 }).join(' ')).toMatch(/Neither platform/)
  })
  it('compares across fleet sizes and advises', () => {
    expect(byFleet(s)).toHaveLength(6)
    expect(compare(s).perDeviceAws).toBeGreaterThan(0)
    expect(advice({ ...s, sizeKb: 0.3, d2c: 288 }).join(' ')).toMatch(/Batching/)
    expect(advice({ ...s, basicIngest: false }).join(' ')).toMatch(/Basic Ingest/)
  })
})
