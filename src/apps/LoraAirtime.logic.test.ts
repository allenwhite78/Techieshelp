import { describe, expect, it } from 'vitest'
import { DEFAULT_RADIO, LORAWAN_OVERHEAD, REGIONS, advice, airtime, bestRate, bitRate, table } from './LoraAirtime.logic'

const r = (sf: number, bw = 125) => ({ ...DEFAULT_RADIO, sf, bw })
const eu = REGIONS.find((x) => x.key === 'eu868')!
const us = REGIONS.find((x) => x.key === 'us915')!

describe('LoRa time on air', () => {
  it('matches reference values for a 10-byte LoRaWAN payload', () => {
    const phy = 10 + LORAWAN_OVERHEAD
    expect(airtime(phy, r(7)).ms).toBeCloseTo(61.7, 1)
    expect(airtime(phy, r(9)).ms).toBeCloseTo(205.8, 1)
    expect(airtime(phy, r(12)).ms).toBeCloseTo(1482.8, 1)
    expect(airtime(phy, r(7, 250)).ms).toBeCloseTo(30.8, 1)
  })
  it('turns on low data rate optimisation for SF11 and SF12 at 125 kHz', () => {
    expect(airtime(23, r(11)).ldro).toBe(true)
    expect(airtime(23, r(10)).ldro).toBe(false)
    expect(airtime(23, r(12, 500)).ldro).toBe(false)
  })
  it('gives LoRa bit rates', () => {
    expect(bitRate(7, 125, 1)).toBeCloseTo(5468.75, 1)
    expect(bitRate(12, 125, 1)).toBeCloseTo(292.97, 1)
  })
})

describe('limits', () => {
  it('applies the EU868 duty cycle and TTN fair use', () => {
    const rows = table(eu, { payload: 10, fopts: 0, intervalMin: 5, confirmed: false, ttn: true }, DEFAULT_RADIO)
    const sf12 = rows.find((x) => x.sf === 12)!
    expect(sf12.minGapS).toBeCloseTo(148.3, 0)
    expect(sf12.perDayTtn).toBe(20)
    expect(sf12.ttnOk).toBe(false) // 288 a day
    const sf7 = rows.find((x) => x.sf === 7 && x.bw === 125)!
    expect(sf7.perDayTtn).toBe(486)
    expect(sf7.ok).toBe(true)
    expect(bestRate(rows)).toMatchObject({ sf: 7, bw: 125 }) // SF8 would use 32.5 s a day
  })
  it('enforces US915 dwell time and payload limits', () => {
    const rows = table(us, { payload: 20, fopts: 0, intervalMin: 60, confirmed: false, ttn: false }, DEFAULT_RADIO)
    expect(rows.find((x) => x.dr === 0)!.tooBig).toBe(true) // 11 bytes max at DR0
    expect(rows.find((x) => x.dr === 0)!.dwellOk).toBe(false) // 452 ms
    expect(rows.find((x) => x.dr === 1)!.dwellOk).toBe(true)
    expect(bestRate(rows)!.dr).toBe(1)
    const big = table(us, { payload: 200, fopts: 0, intervalMin: 60, confirmed: false, ttn: false }, DEFAULT_RADIO)
    expect(bestRate(big)!.dr).toBe(3)
  })
  it('explains what is holding the plan back', () => {
    const plan = { payload: 60, fopts: 0, intervalMin: 5, confirmed: true, ttn: true }
    const a = advice(table(eu, plan, DEFAULT_RADIO), plan, eu).join(' ')
    expect(a).toMatch(/Confirmed uplinks/)
    expect(a).toMatch(/at most 51 bytes/)
    const none = { payload: 10, fopts: 0, intervalMin: 0.05, confirmed: false, ttn: true }
    expect(bestRate(table(eu, none, DEFAULT_RADIO))).toBeUndefined()
  })
})
