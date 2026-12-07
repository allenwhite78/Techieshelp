import { describe, expect, it } from 'vitest'
import { SAMPLE, align, combine, group, modelOnly, patternFindings, redactText, splitForModel, toCsv, type NerToken } from './PiiDetector.logic'

const ALL = { kinds: ['PER', 'ORG', 'LOC', 'EMAIL', 'PHONE', 'IP', 'ID', 'SECRET', 'HOST', 'POSTCODE'] as const, minScore: 0.6, allow: [], always: [] }

describe('local PII detector', () => {
  const text = 'Megan Okafor from Fabrikam met Tomasz Nowak in Leeds.'
  const tokens: NerToken[] = [
    { entity: 'B-PER', score: 0.99, index: 1, word: 'Megan' },
    { entity: 'I-PER', score: 0.98, index: 2, word: 'Ok' },
    { entity: 'I-PER', score: 0.97, index: 3, word: '##af' },
    { entity: 'I-PER', score: 0.96, index: 4, word: '##or' },
    { entity: 'B-ORG', score: 0.95, index: 6, word: 'Fabrikam' },
    { entity: 'B-PER', score: 0.99, index: 8, word: 'Tomasz' },
    { entity: 'I-PER', score: 0.99, index: 9, word: 'Nowak' },
    { entity: 'B-LOC', score: 0.5, index: 11, word: 'Leeds' },
  ]

  it('aligns word pieces to positions and merges them into entities', () => {
    const g = group(text, align(text, tokens))
    expect(g.map((f) => [f.kind, f.text])).toEqual([['PER', 'Megan Okafor'], ['ORG', 'Fabrikam'], ['PER', 'Tomasz Nowak'], ['LOC', 'Leeds']])
    expect(g[0].start).toBe(0)
    expect(text.slice(g[2].start, g[2].end)).toBe('Tomasz Nowak')
  })

  it('applies offsets for split text and splits long text at breaks', () => {
    const a = align('Leeds', [{ entity: 'B-LOC', score: 0.9, index: 1, word: 'Leeds' }], 100)
    expect(a[0].start).toBe(100)
    const long = Array.from({ length: 60 }, (_, i) => `Line ${i} has some words in it.`).join('\n')
    const parts = splitForModel(long, 300)
    expect(parts.length).toBeGreaterThan(5)
    expect(parts.map((p) => p.text).join('')).toBe(long)
    for (const p of parts) expect(long.slice(p.start, p.start + p.text.length)).toBe(p.text)
  })

  it('combines with patterns, honours confidence and allow list, and redacts consistently', () => {
    const model = group(text, align(text, tokens))
    const found = combine(text, model, patternFindings(text), { ...ALL, kinds: [...ALL.kinds], allow: ['fabrikam'] })
    expect(found.map((f) => f.text)).toEqual(['Megan Okafor', 'Tomasz Nowak'])
    const r = redactText('Megan met Megan', [{ start: 0, end: 5, text: 'Megan', kind: 'PER', score: 1, source: 'model' }, { start: 10, end: 15, text: 'Megan', kind: 'PER', score: 1, source: 'model' }])
    expect(r.text).toBe('[PERSON_1] met [PERSON_1]')
    expect(r.mapping[0].count).toBe(2)
    expect(toCsv(found).split('\n')[1]).toContain('Megan Okafor')
    expect(modelOnly(found).length).toBe(2)
  })

  it('finds structured identifiers in the sample without the model', () => {
    const p = combine(SAMPLE, [], patternFindings(SAMPLE), { ...ALL, kinds: [...ALL.kinds] })
    const kinds = new Set(p.map((f) => f.kind))
    expect(kinds.has('EMAIL')).toBe(true)
    expect(kinds.has('IP')).toBe(true)
    expect(kinds.has('PHONE')).toBe(true)
    expect(p.some((f) => f.text === 'LS1 4AP')).toBe(true)
    const always = combine(SAMPLE, [], [], { ...ALL, kinds: [...ALL.kinds], always: ['Owen Price'] })
    expect(always[0].text).toBe('Owen Price')
  })
})
