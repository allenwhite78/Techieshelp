import { describe, expect, it } from 'vitest'
import { DEFAULTS, calc, commands, sqlCores, winCores } from './HybridBenefit.logic'

describe('Azure Hybrid Benefit', () => {
  it('licence minimums', () => {
    expect(winCores(2)).toBe(8)
    expect(winCores(12)).toBe(12)
    expect(winCores(13)).toBe(14)
    expect(sqlCores(2)).toBe(4)
    expect(sqlCores(16)).toBe(16)
  })
  it('counts licences needed for the sample', () => {
    const r = calc(DEFAULTS)
    // 6×8 + 4×8 + 2×8 + 1×16 + 10×8
    expect(r.winNeeded).toBe(48 + 32 + 16 + 16 + 80)
    expect(r.stdNeeded).toBe(16)
    expect(r.entNeeded).toBe(16)
    expect(r.winShort).toBe(192 - 96)
  })
  it('spare Enterprise cores cover Standard at 1:4', () => {
    const r = calc({ ...DEFAULTS, ownedSqlStd: 0, ownedSqlEnt: 20 })
    expect(r.stdShort).toBe(0)
    expect(calc({ ...DEFAULTS, ownedSqlStd: 0, ownedSqlEnt: 16 }).stdShort).toBe(16)
  })
  it('savings scale with coverage', () => {
    const full = calc({ ...DEFAULTS, ownedWin: 10000, ownedSqlStd: 1000, ownedSqlEnt: 1000 })
    expect(full.achievableMonthly).toBeCloseTo(full.maxMonthly)
    const none = calc({ ...DEFAULTS, ownedWin: 0, ownedSqlStd: 0, ownedSqlEnt: 0 })
    expect(none.achievableMonthly).toBe(0)
    expect(commands()).toContain('licenseType=Windows_Server')
  })
})
