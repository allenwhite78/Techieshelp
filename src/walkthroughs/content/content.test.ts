import { describe, expect, it } from 'vitest'
import { CONTENT, defaultTitle } from './index'
import { TITLE_SUFFIX } from '../../lib/titles'
import { shipped } from '../catalogue'

describe('walkthrough page content', () => {
  it('exists for every shipped walkthrough', () => {
    for (const w of shipped()) expect(CONTENT[w.slug], w.slug).toBeDefined()
  })
  for (const [slug, c] of Object.entries(CONTENT)) {
    it(`${slug} meets the SEO/AI standard`, () => {
      const t = defaultTitle(c)
      // With " | Techies Help" added, within 60, unless even "<topic> explained" is longer (listed in the PR).
      if ((t + TITLE_SUFFIX).length > 60) expect(t, 'title').toBe(`${c.topic} explained`)
      expect(c.description.length, 'description').toBeGreaterThanOrEqual(140)
      expect(c.description.length, 'description').toBeLessThanOrEqual(160)
      expect(c.inShort.length, 'inShort').toBeGreaterThanOrEqual(120)
      expect(c.inShort.length, 'inShort').toBeLessThanOrEqual(400)
      expect(c.keyPoints.length).toBeGreaterThanOrEqual(3)
      expect(c.keyPoints.length).toBeLessThanOrEqual(5)
      expect(c.faqs.length).toBeGreaterThanOrEqual(3)
      expect(c.faqs.length).toBeLessThanOrEqual(6)
      for (const f of c.faqs) expect(f.question.endsWith('?'), f.question).toBe(true)
      expect(c.teaches.length).toBeGreaterThan(0)
    })
  }
})
