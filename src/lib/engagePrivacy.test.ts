import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

/**
 * Engagement handoff DoD: the vote and download routes write no IP or user agent anywhere. Only rateLimit.ts may
 * read the IP (to hash it in memory); nothing that writes to the database may mention either.
 */
const WRITERS = [
  'src/lib/itemStats.ts',
  'src/app/api/engage/vote/route.ts',
  'src/app/api/engage/download/route.ts',
  'src/app/dl/[type]/[slug]/[file]/route.ts',
  'src/collections/ItemStats.ts',
  'src/collections/ImprovementTasks.ts',
  'src/app/api/guide-report/route.ts',
  'src/guides/report.ts',
]

describe('engagement privacy', () => {
  for (const f of WRITERS) {
    it(`${f} stores no IP or user agent`, () => {
      const src = readFileSync(f, 'utf8')
      expect(src).not.toMatch(/x-forwarded-for|x-real-ip|remoteAddress|\bip_address\b|\bipAddress\b/i)
      // The user agent may be read to skip bots, never stored: it only ever appears inside isBot(...).
      for (const m of src.matchAll(/user-agent/gi)) expect(src.slice(Math.max(0, m.index! - 40), m.index!)).toMatch(/isBot\(req\.headers\.get\('$/)
      expect(src).not.toMatch(/console\.(log|info|warn)\(/)
    })
  }
  it('only the in-memory limiter reads the IP, and it hashes it', () => {
    const src = readFileSync('src/lib/rateLimit.ts', 'utf8')
    expect(src).toMatch(/createHash\('sha256'\)/)
    expect(src).not.toMatch(/getClient|payload|drizzle|console\./)
  })
})
