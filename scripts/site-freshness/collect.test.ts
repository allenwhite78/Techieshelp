import { describe, expect, it } from 'vitest'
import { dedupeKey, extractUrls, parseChecked, planSiteTasks, reviewFinding, type Finding } from './collect'

describe('extractUrls', () => {
  it('takes whole-URL values only, and skips our own site, examples and private addresses', () => {
    const doc = {
      title: 'Read https://learn.microsoft.com/a in the prose', // prose: not a whole URL
      sources: [{ url: 'https://learn.microsoft.com/en-us/entra/' }, { url: 'https://www.rfc-editor.org/rfc/rfc7208' }],
      content: { root: { children: [{ type: 'link', fields: { url: 'https://docs.aws.amazon.com/iam/' } }] } },
      code: 'curl https://example.com/x',
      examples: ['https://app.contoso.com/api', 'http://backend:8080', 'http://192.168.1.10/', 'https://www.example.org/', 'https://techieshelp.com/apps/x', 'https://{{host}}/x', 'https://${host}/'],
    }
    expect(extractUrls(doc)).toEqual(['https://docs.aws.amazon.com/iam/', 'https://learn.microsoft.com/en-us/entra/', 'https://www.rfc-editor.org/rfc/rfc7208'])
  })
})

describe('parseChecked and reviewFinding', () => {
  const now = new Date('2027-04-15T00:00:00Z')
  it('reads "Month YYYY" as the end of the month, and ISO dates as they are', () => {
    expect(parseChecked('December 2026')?.toISOString().slice(0, 10)).toBe('2026-12-31')
    expect(parseChecked('2026-12-08')?.toISOString().slice(0, 10)).toBe('2026-12-08')
    expect(parseChecked('soon')).toBeNull()
    expect(parseChecked(undefined)).toBeNull()
  })
  it('flags content older than 90 days, and nothing newer', () => {
    expect(reviewFinding('app', 'x', 'X', parseChecked('December 2026'), now, 'Last checked')?.detail).toMatch(/104 days ago/) // end of 31 Dec → 15 Apr
    expect(reviewFinding('app', 'x', 'X', parseChecked('March 2027'), now, 'Last checked')).toBeNull()
    expect(reviewFinding('article', 'a', 'A', new Date('2027-01-20T00:00:00Z'), now, 'Updated')).toBeNull()
    const f = reviewFinding('cheat-sheet', 's', 'S', new Date('2026-12-08T00:00:00Z'), now, 'Checked')
    expect(f?.severity).toBe('low')
    expect(f?.detail).toMatch(/128 days ago \(2026-12-08\): due a 90-day review/)
  })
})

describe('planSiteTasks', () => {
  const f = (over: Partial<Finding>): Finding => ({ itemType: 'article', itemId: 'a', title: 'A', signal: 'brokenLink', severity: 'high', url: 'https://x.org/1', detail: 'HTTP 404', ...over })
  it('creates new tasks, refreshes ones still found and closes ones that went away', () => {
    const keep = f({})
    const gone = f({ url: 'https://x.org/2' })
    const fresh = f({ itemId: 'b' })
    const open = [
      { id: 1, itemType: 'article', itemId: 'a', source: 'freshnessBot', dedupeKey: dedupeKey(keep) },
      { id: 2, itemType: 'article', itemId: 'a', source: 'freshnessBot', dedupeKey: dedupeKey(gone) },
      { id: 3, itemType: 'article', itemId: 'a', source: 'readerVote', dedupeKey: null },
      { id: 4, itemType: 'guide', itemId: 'g', source: 'freshnessBot', dedupeKey: 'guide-key' },
    ]
    const p = planSiteTasks([keep, fresh, keep], open)
    expect(p.create.map((c) => c.itemId)).toEqual(['b'])
    expect(p.update.map((u) => u.id)).toEqual([1])
    expect(p.close).toEqual([2]) // never a reader's task (3) or a guide task (4)
  })
})

describe('toolFacts (read from the real tool files)', async () => {
  const { toolFacts } = await import('./collect')
  const facts = toolFacts()
  it('finds the "last checked" dates and official sources the tools declare', () => {
    expect([...facts.values()].filter((f) => f.checked).length).toBeGreaterThanOrEqual(30)
    const withSources = [...facts.values()].filter((f) => f.sources.length)
    expect(withSources.length).toBeGreaterThanOrEqual(7)
    for (const f of withSources) for (const u of f.sources) expect(u).toMatch(/^https:\/\//)
  })
})
