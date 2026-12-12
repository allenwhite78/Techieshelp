import { describe, expect, it } from 'vitest'
import { BOT_ROLES, isDomainHealthBot, isEditor, isFreshnessBot, isPatchBot, isSiteBot } from './index'

describe('one site bot (Chalks, 12 Dec 2026)', () => {
  it('lets the site bot run every scheduled job', () => {
    expect(isSiteBot({ role: 'site-bot' })).toBe(true)
    expect(isFreshnessBot({ role: 'site-bot' })).toBe(true)
    expect(isDomainHealthBot({ role: 'site-bot' })).toBe(true)
  })
  it('still accepts the two retired per-job roles until Chalks has switched over', () => {
    expect(isSiteBot({ role: 'freshness-bot' })).toBe(true)
    expect(isSiteBot({ role: 'domain-health-bot' })).toBe(true)
  })
  it('gives the site bot nothing else, and no bot editor rights or the admin UI', () => {
    expect(isSiteBot({ role: 'patch-bot' })).toBe(false)
    expect(isSiteBot({ role: 'admin' })).toBe(false)
    expect(isSiteBot(null)).toBe(false)
    expect(BOT_ROLES).toContain('site-bot')
    for (const role of BOT_ROLES) expect(isEditor({ role })).toBe(false)
    expect(isPatchBot({ role: 'site-bot' })).toBe(false)
  })
})
