import { describe, expect, it } from 'vitest'
import { CONTENT_BATCHES, forcedFrom } from './content-batches'
import { TOOLS } from './roadmap'
import { TOOL_SEO } from './tool-seo'

describe('content batches', () => {
  it('only lists live or beta tools, once each', () => {
    const live = new Set(TOOLS.filter((t) => t.status === 'live' || t.status === 'beta').map((t) => t.slug))
    const all = Object.values(CONTENT_BATCHES).flat()
    expect(new Set(all).size).toBe(all.length)
    for (const s of all) expect(live.has(s), s).toBe(true)
  })
  it('expands batch names, slugs and 1', () => {
    expect(forcedFrom('batch:r3-1')('adr-generator')).toBe(true)
    expect(forcedFrom('batch:r3-1')('port-lookup')).toBe(false)
    expect(forcedFrom('port-lookup, batch:r3-1')('port-lookup')).toBe(true)
    expect(forcedFrom('1')('anything')).toBe(true)
    expect(forcedFrom('')('anything')).toBe(false)
  })
  it('gives every live or beta tool an answer-first summary and a 140–160 character description', () => {
    for (const t of TOOLS.filter((x) => x.status === 'live' || x.status === 'beta')) {
      expect(t.summary.length, t.slug).toBeGreaterThanOrEqual(120)
      expect(t.summary.length, t.slug).toBeLessThanOrEqual(400)
      const d = TOOL_SEO[t.slug]?.description ?? ''
      expect(d.length, t.slug).toBeGreaterThanOrEqual(140)
      expect(d.length, t.slug).toBeLessThanOrEqual(160)
    }
  })
})
