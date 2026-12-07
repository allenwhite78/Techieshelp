import { describe, expect, it } from 'vitest'
import { assign, channelPlan, channels20, checks, layout, neighbours, plan, sizing, toCsv, toMarkdown, type Spec } from './WifiPlanner.logic'

const base: Spec = { region: 'uk', gen: 'wifi6e', env: 'open', floors: 2, areaPerFloor: 1200, coverageM2: 0, users: 220, devicesPerUser: 2, concurrency: 60, mbpsPerDevice: 4, clientsPerRadio: 40, band24: true, band5: true, band6: true, width5: 40, width6: 80, dfs: true, share6: 40 }

describe('Wi-Fi planner: channels', () => {
  it('knows each region’s channels', () => {
    expect(channels20('us', '2.4')).toHaveLength(11)
    expect(channels20('eu', '5')).not.toContain(149)
    expect(channels20('uk', '5')).toContain(165)
    expect(channels20('us', '5')).toContain(144)
    expect(channels20('uk', '6')).toHaveLength(24)
    expect(channels20('us', '6')).toHaveLength(59)
  })
  it('builds non-overlapping channels at each width', () => {
    expect(plan('uk', '2.4', 20, false).map((c) => c.primary)).toEqual([1, 6, 11])
    expect(plan('eu', '5', 20, false).map((c) => c.primary)).toEqual([36, 40, 44, 48])
    expect(plan('eu', '5', 80, true)).toHaveLength(4)
    expect(plan('us', '5', 80, true)).toHaveLength(6)
    expect(plan('uk', '5', 80, true)).toHaveLength(5)
    expect(plan('eu', '5', 160, true)).toHaveLength(2)
    expect(plan('uk', '5', 20, true).find((c) => c.primary === 124)?.note).toMatch(/weather radar/)
    expect(plan('uk', '6', 80, false).map((c) => c.primary)).toEqual([5, 21, 37, 53, 69, 85])
    expect(plan('us', '6', 80, false)).toHaveLength(14)
    expect(plan('us', '6', 320, false)).toHaveLength(3)
    expect(plan('uk', '6', 320, false)).toHaveLength(1)
    expect(plan('uk', '6', 20, false)[0].primary).toBe(5)
  })
})

describe('Wi-Fi planner: sizing', () => {
  it('takes the largest of coverage, capacity and client count', () => {
    const z = sizing(base)
    expect(z.coverage).toBe(10)
    expect(z.active).toBe(264)
    expect(z.demand).toBe(1056)
    expect(z.total).toBeGreaterThanOrEqual(10)
    expect(z.total % 2).toBe(0)
    const busy = sizing({ ...base, users: 2000 })
    expect(busy.driver).not.toBe('coverage')
    expect(sizing({ ...base, coverageM2: 100 }).coverage).toBe(24)
  })
})

describe('Wi-Fi planner: channel assignment', () => {
  it('lays out a grid and finds neighbours across floors', () => {
    const l = layout(4, 2)
    expect([l.rows, l.cols]).toEqual([2, 2])
    const nb = neighbours(l.aps)
    expect(nb[0].sort()).toEqual([1, 2, 3, 4])
  })
  it('colours without conflicts when there are enough channels', () => {
    const l = layout(9, 1)
    expect(assign(neighbours(l.aps), 9).conflicts).toBe(0)
    expect(assign(neighbours(l.aps), 4).conflicts).toBe(0) // a king's-move grid needs 4 colours
    expect(assign(neighbours(l.aps), 3).conflicts).toBeGreaterThan(0)
  })
  it('turns some 2.4 GHz radios off in dense layouts and plans every band', () => {
    const p = channelPlan(base, 6)
    expect(p.aps).toHaveLength(12)
    expect(p.off24).toBeGreaterThan(0)
    expect(p.conflicts['5']).toBe(0)
    expect(p.aps.every((a) => a.ch['6'])).toBe(true)
    expect(toCsv(p).split('\r\n')[0]).toBe('AP,Floor,Grid row,Grid column,2.4 GHz channel,5 GHz channel,5 GHz DFS,6 GHz channel')
    expect(toMarkdown(base, sizing(base), p)).toContain('**6 GHz channels:** 5 (1–13, 80 MHz)')
  })
})

describe('Wi-Fi planner: checks', () => {
  const run = (s: Spec) => checks(s, channelPlan(s, sizing(s).perFloor), sizing(s)).map((f) => `${f.level}:${f.msg}`).join('\n')
  it('flags impossible and poor choices', () => {
    expect(run({ ...base, gen: 'wifi6' })).toMatch(/error:Wi-Fi 6 access points don’t have a 6 GHz radio/)
    expect(run({ ...base, gen: 'wifi6e', width6: 320 })).toMatch(/error:320 MHz channels need Wi-Fi 7/)
    expect(run({ ...base, width5: 80, dfs: false })).toMatch(/warn:Only 2 non-overlapping 80 MHz channels without DFS/)
    expect(run({ ...base, gen: 'wifi7', width6: 320 })).toMatch(/single 320 MHz channel/)
    expect(run(base)).toMatch(/WPA3/)
    expect(run({ ...base, band24: false, band5: false, band6: false })).toMatch(/error:Turn on at least one band/)
  })
})
