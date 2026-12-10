import { describe, expect, it } from 'vitest'
import { CONTENT_BATCHES, forcedFrom } from './content-batches'
import { TOOLS } from './roadmap'

describe('content batches', () => {
  it('only lists live tools, once each', () => {
    const live = new Set(TOOLS.filter((t) => t.status === 'live').map((t) => t.slug))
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
})
