import { describe, expect, it } from 'vitest'
import { keywordRegex, matchReason, slugClash, topicMembers, type TopicCandidate } from './match'
import { STARTER_TOPICS } from './starter'

const c = (over: Partial<TopicCandidate>): TopicCandidate => ({ collection: 'apps', id: 1, title: 'Something', ...over })

describe('keywordRegex', () => {
  it('matches whole words and phrases, ignoring case', () => {
    const r = keywordRegex(['AWS', 'C4', 'CI/CD', 'Patch Tuesday'])!
    expect(r.test('AWS IAM policy explainer')).toBe(true)
    expect(r.test('aws vpc')).toBe(true)
    expect(r.test('Laws of networking')).toBe(false)
    expect(r.test('C4 model in five minutes')).toBe(true)
    expect(r.test('C40 cities')).toBe(false)
    expect(r.test('A CI/CD pipeline')).toBe(true)
    expect(r.test('December Patch Tuesday')).toBe(true)
    expect(r.test('Microsoft Entra (Azure AD)')).toBe(false)
  })
  it('is null with no keywords', () => {
    expect(keywordRegex([])).toBeNull()
    expect(keywordRegex(['  '])).toBeNull()
  })
})

describe('matchReason', () => {
  it('uses each rule only for the types it applies to', () => {
    expect(matchReason({ tags: [5] }, c({ tags: [5] }))).toBe('tag')
    expect(matchReason({ tags: [5] }, c({ collection: 'walkthroughs', tags: [5] }))).toBeNull()
    expect(matchReason({ categories: [2] }, c({ collection: 'articles', categories: [2] }))).toBe('category')
    expect(matchReason({ walkthroughCategories: ['email'] }, c({ collection: 'walkthroughs', walkthroughCategory: 'email' }))).toBe('walkthrough category')
    expect(matchReason({ walkthroughNotations: ['c4'] }, c({ collection: 'walkthroughs', notation: 'c4' }))).toBe('walkthrough notation')
    expect(matchReason({ walkthroughNotations: ['c4'] }, c({ collection: 'apps', notation: 'c4' }))).toBeNull()
    expect(matchReason({ cheatSheetAreas: ['data'] }, c({ collection: 'cheat-sheets', area: 'data' }))).toBe('cheat-sheet area')
    expect(matchReason({ vendors: [9] }, c({ collection: 'guides', vendors: [9] }))).toBe('vendor')
    expect(matchReason({ keywords: ['DNS'] }, c({ collection: 'templates', title: 'DNS change runbook' }))).toBe('keyword')
  })
  it('compares ids as strings', () => {
    expect(matchReason({ tags: ['5'] }, c({ tags: [5] }))).toBe('tag')
  })
  it('lets hand-picked items in and exclusions win over everything', () => {
    expect(matchReason({ include: [{ relationTo: 'guides', value: 3 }] }, c({ collection: 'guides', id: 3 }))).toBe('added by hand')
    expect(matchReason({ keywords: ['DNS'], include: [{ relationTo: 'apps', value: 1 }], exclude: [{ relationTo: 'apps', value: 1 }] }, c({ title: 'DNS lookup' }))).toBeNull()
    expect(matchReason({ exclude: [{ relationTo: 'articles', value: 1 }], keywords: ['DNS'] }, c({ title: 'DNS lookup' }))).toBe('keyword')
  })
  it('filters a list with topicMembers', () => {
    const list = [c({ id: 1, title: 'Kubernetes resource limits' }), c({ id: 2, title: 'Subnet calculator' })]
    expect(topicMembers({ keywords: ['Kubernetes'] }, list).map((x) => x.id)).toEqual([1])
  })
})

describe('starter topics', () => {
  const CATEGORY_SLUGS = ['ai', 'architecture', 'cloud-finops', 'data', 'dev-utilities', 'infrastructure', 'iot', 'itsm', 'leadership', 'microsoft-365', 'networking', 'security', 'sre', 'sysadmin']
  it('never take a tool category’s /topics/ address', () => {
    for (const t of STARTER_TOPICS) expect(slugClash(t.slug, CATEGORY_SLUGS), t.slug).toBe(false)
    expect(slugClash('Networking ', CATEGORY_SLUGS)).toBe(true)
  })
  it('have unique slugs, curated copy within limits and related topics that exist', () => {
    const slugs = STARTER_TOPICS.map((t) => t.slug)
    expect(new Set(slugs).size).toBe(slugs.length)
    for (const t of STARTER_TOPICS) {
      expect(t.slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/)
      expect(t.description.length, t.slug).toBeLessThanOrEqual(155)
      const sentences = t.inShort.split(/(?<=\.)\s+/).length
      expect(sentences, t.slug).toBeGreaterThanOrEqual(2)
      expect(sentences, t.slug).toBeLessThanOrEqual(3)
      for (const r of t.related ?? []) expect(slugs, `${t.slug} → ${r}`).toContain(r)
      for (const l of t.links ?? []) expect(l.href).toMatch(/^\/[a-z0-9\-/]*$/)
      expect((t.keywords?.length ?? 0) + (t.tags?.length ?? 0), t.slug).toBeGreaterThan(0)
    }
  })
})
