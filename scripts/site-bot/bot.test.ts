import { describe, expect, it } from 'vitest'
import { MUST_NOT, NEEDS, permissionReport, siteBotKey } from './bot'

describe('siteBotKey', () => {
  it('prefers PAYLOAD_SITE_BOT_KEY, then falls back to the old secret names', () => {
    expect(siteBotKey({ PAYLOAD_SITE_BOT_KEY: 'a', PAYLOAD_FRESHNESS_BOT_KEY: 'b' })).toEqual({ key: 'a', from: 'PAYLOAD_SITE_BOT_KEY' })
    expect(siteBotKey({ PAYLOAD_FRESHNESS_BOT_KEY: 'b', PAYLOAD_DOMAIN_HEALTH_BOT_KEY: 'c' })).toEqual({ key: 'b', from: 'PAYLOAD_FRESHNESS_BOT_KEY' })
    expect(siteBotKey({ PAYLOAD_SITE_BOT_KEY: '  ', PAYLOAD_DOMAIN_HEALTH_BOT_KEY: 'c' })).toEqual({ key: 'c', from: 'PAYLOAD_DOMAIN_HEALTH_BOT_KEY' })
    expect(siteBotKey({})).toEqual({ key: '', from: null })
  })
})

describe('permissionReport', () => {
  it('lists every needed and forbidden permission, and the admin panel', () => {
    expect(permissionReport({})).toHaveLength(NEEDS.length + MUST_NOT.length + 1)
    expect(permissionReport({ canAccessAdmin: true }).at(-1)).toMatch(/❌ CAN open the admin panel/)
  })
  it('never lists the same permission as both needed and forbidden', () => {
    const need = new Set(NEEDS.map(([c, op]) => `${c}:${op}`))
    for (const [c, op] of MUST_NOT) expect(need.has(`${c}:${op}`)).toBe(false)
  })
})
