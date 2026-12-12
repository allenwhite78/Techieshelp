import { describe, expect, it } from 'vitest'
import { isDomainHealthBot, isEditor, isFreshnessBot, isPatchBot } from './index'

describe('one site bot (Chalks, 12 Dec 2026)', () => {
  it('lets the site freshness bot do the Hall of Fame job', () => {
    expect(isDomainHealthBot({ role: 'freshness-bot' })).toBe(true)
    expect(isFreshnessBot({ role: 'freshness-bot' })).toBe(true)
  })
  it('still accepts the retired domain-health-bot role, so an existing user keeps working', () => {
    expect(isDomainHealthBot({ role: 'domain-health-bot' })).toBe(true)
  })
  it('gives no other account the Hall of Fame bot path, and no bot editor rights', () => {
    expect(isDomainHealthBot({ role: 'patch-bot' })).toBe(false)
    expect(isDomainHealthBot({ role: 'admin' })).toBe(false)
    expect(isDomainHealthBot(null)).toBe(false)
    for (const role of ['freshness-bot', 'domain-health-bot', 'patch-bot']) expect(isEditor({ role })).toBe(false)
    expect(isPatchBot({ role: 'freshness-bot' })).toBe(false)
  })
})
