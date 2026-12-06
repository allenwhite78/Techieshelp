import { describe, expect, it } from 'vitest'
import { DEFAULTS, advice, big, plan, usd } from './RagPlanner.logic'

describe('RAG planner', () => {
  it('chunks with overlap', () => {
    const p = plan(DEFAULTS) // 4,000-token docs, 512 chunks, 64 overlap → step 448
    expect(p.tokensPerDoc).toBe(4000)
    expect(p.chunksPerDoc).toBe(9) // ceil((4000 − 64) / 448) = 9
    expect(p.chunks).toBe(180000)
    expect(p.overlapWaste).toBeCloseTo((9 * 512) / 4000 - 1, 6)
    expect(plan({ ...DEFAULTS, pagesPerDoc: 0.5 }).chunksPerDoc).toBe(1)
  })
  it('sizes storage from dimensions, precision, metadata and text', () => {
    const p = plan({ ...DEFAULTS, indexOverhead: 0, storeText: false, metaBytes: 0 })
    expect(p.storageGb).toBeCloseTo((180000 * 1536 * 4) / 1e9, 6)
    expect(plan({ ...DEFAULTS, bytesPerDim: 1, indexOverhead: 0, storeText: false, metaBytes: 0 }).storageGb).toBeCloseTo(p.storageGb / 4, 6)
  })
  it('prices embedding and generation', () => {
    const p = plan(DEFAULTS)
    expect(p.embedOnce).toBeCloseTo((180000 * 512 / 1e6) * 0.02, 6)
    expect(p.inputPerQuery).toBe(400 + 40 + 5 * 512)
    expect(p.llmMonthly).toBeCloseTo(50000 * 3000 / 1e6 * 0.15 + 50000 * 350 / 1e6 * 0.6, 6)
    expect(p.perQuery).toBeCloseTo(p.monthly / 50000, 9)
  })
  it('gives advice', () => {
    expect(advice({ ...DEFAULTS, embedder: 'cohere-v3', chunk: 1024 }, plan({ ...DEFAULTS, chunk: 1024 })).join(' ')).toMatch(/at most 512 tokens/)
    expect(advice({ ...DEFAULTS, overlap: 300 }, plan({ ...DEFAULTS, overlap: 300 })).join(' ')).toMatch(/embedded twice/)
    const big2 = { ...DEFAULTS, topK: 40, chunk: 1024, context: 32768 }
    expect(advice(big2, plan(big2)).join(' ')).toMatch(/context window/)
  })
  it('formats', () => {
    expect(usd(1234.5)).toBe('$1,235'); expect(usd(0.004)).toBe('$0.0040'); expect(big(180000)).toBe('180.0K')
  })
})
