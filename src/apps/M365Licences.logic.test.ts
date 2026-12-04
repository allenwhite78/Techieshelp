import { describe, expect, it } from 'vitest'
import { ADDONS, PLANS, cheapestAddOns, compare, planPrice } from './M365Licences.logic'

const plan = (k: string) => PLANS.find((p) => p.key === k)!

describe('M365 licence comparison', () => {
  it('picks Business Basic for mail only', () => {
    expect(compare({ required: ['mailbox'], users: 10, teams: true, frontline: false })[0].plan.key).toBe('bb')
  })
  it('picks Business Premium for apps + Intune + Conditional Access', () => {
    const best = compare({ required: ['desktopApps', 'intune', 'entraP1'], users: 50, teams: true, frontline: false })[0]
    expect(best.plan.key).toBe('bp')
    expect(best.perUser).toBe(22)
    expect(best.annual).toBe(22 * 50 * 12)
  })
  it('drops Business plans above 300 users', () => {
    const opts = compare({ required: ['desktopApps', 'intune'], users: 301, teams: true, frontline: false })
    expect(opts.some((o) => o.plan.family === 'business')).toBe(false)
    expect(opts[0].plan.key).toBe('m3')
  })
  it('uses no-Teams prices when Teams is excluded', () => {
    expect(planPrice(plan('m3'), false)).toBe(30.45)
    expect(planPrice(plan('afb'), false)).toBe(10)
  })
  it('only lists frontline plans when asked', () => {
    expect(compare({ required: [], users: 5, teams: true, frontline: false }).some((o) => o.plan.family === 'frontline')).toBe(false)
    expect(compare({ required: ['intune'], users: 5, teams: true, frontline: true })[0].plan.key).toBe('f1')
  })
  it('finds the cheapest add-on to fill a gap', () => {
    const r = cheapestAddOns(plan('bp'), ['entraP2'])
    expect(r.addOns.map((a) => a.key)).toEqual(['entraP2'])
    expect(r.cost).toBe(10)
  })
  it('prefers one bundle over two cheaper-looking add-ons when it costs less', () => {
    const r = cheapestAddOns(plan('o3'), ['intune', 'entraP2'])
    expect(r.addOns.map((a) => a.key)).toEqual(['emsE5'])
  })
  it('flags what can’t be provided', () => {
    const f1 = compare({ required: ['mailbox'], users: 5, teams: true, frontline: true }).find((o) => o.plan.key === 'f1')!
    expect(f1.missing).toEqual(['mailbox'])
  })
  it('restricts add-ons to eligible plans', () => {
    expect(cheapestAddOns(plan('m3'), ['advCompliance']).missing).toEqual(['advCompliance'])
    expect(ADDONS.find((a) => a.key === 'bpSuite')!.onlyFor).toEqual(['bp'])
  })
  it('puts E5 below E3 + add-ons when E5 is cheaper', () => {
    const best = compare({ required: ['desktopApps', 'endpointP2', 'entraP2', 'defenderO365P2', 'teamsPhone', 'advCompliance', 'intune'], users: 500, teams: true, frontline: false })[0]
    expect(best.plan.key).toBe('m5')
  })
})
