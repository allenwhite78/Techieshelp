import { describe, expect, it } from 'vitest'
import { SAMPLE_DOCS, bm25, chunk, cosine, pca2, rank, terms } from './SemanticSearch.logic'

describe('semantic search playground', () => {
  it('chunks by paragraph, sentence and fixed size', () => {
    const p = chunk(SAMPLE_DOCS, 'paragraph', 200, 0)
    expect(p.length).toBe(5)
    const p2 = chunk(SAMPLE_DOCS, 'paragraph', 40, 0)
    expect(p2.length).toBeGreaterThan(5)
    expect(p2.every((c) => c.words <= 60)).toBe(true)
    const f = chunk([{ title: 'x', text: Array.from({ length: 100 }, (_, i) => `w${i}`).join(' ') }], 'fixed', 30, 10)
    expect(f[0].words).toBe(30)
    expect(f[1].text.startsWith('w20 ')).toBe(true)
    const s = chunk([{ title: 'x', text: 'One. Two two. Three three three.' }], 'sentence', 10, 0)
    expect(s[0].text).toBe('One. Two two. Three three three.')
    expect(chunk([{ title: 'x', text: '' }], 'paragraph', 50, 0)).toEqual([])
  })
  it('computes cosine similarity and ranks', () => {
    expect(cosine([1, 0], [1, 0])).toBe(1)
    expect(cosine([1, 0], [0, 1])).toBe(0)
    expect(rank([1, 0], [[0, 1], [1, 0.1], [0.5, 0.5]]).map((r) => r.id)).toEqual([1, 2, 0])
  })
  it('ranks keywords with BM25', () => {
    expect(terms('How do I reset the VPN?')).toEqual(['do', 'reset', 'vpn'])
    const texts = SAMPLE_DOCS.map((d) => d.text)
    expect(bm25('vpn disconnecting', texts)[0].id).toBe(0)
    expect(bm25('colour printer', texts)[0].id).toBe(3)
    expect(bm25('zebra', texts)[0].score).toBe(0)
  })
  it('projects to 2D preserving the main spread', () => {
    const pts = pca2([[0, 0, 0], [10, 0, 0], [0, 1, 0], [10, 1, 0]])
    const xs = pts.map((p) => Math.abs(p[0]))
    expect(Math.max(...xs)).toBeCloseTo(5, 1)
    expect(pca2([])).toEqual([])
  })
})
