import { describe, expect, it } from 'vitest'
import { guideMetaDescription } from './public'
import { GUIDE_SEEDS } from '../seed/guides'

describe('guideMetaDescription', () => {
  it('keeps every seeded guide within the SEO standard (140–160 characters), ending on a full stop', () => {
    for (const g of GUIDE_SEEDS) {
      const d = guideMetaDescription(g.title, g.timeMinutes)
      expect(d.length, `${g.slug}: ${d}`).toBeGreaterThanOrEqual(140)
      expect(d.length, `${g.slug}: ${d}`).toBeLessThanOrEqual(160)
      expect(d.endsWith('.'), g.slug).toBe(true)
    }
  })
  it('doesn’t put "Set up" in front of a title that already starts with a verb', () => {
    expect(guideMetaDescription('Upgrade domain controllers to a newer Windows Server', 120)).toMatch(/^Upgrade domain controllers/)
    expect(guideMetaDescription('Azure Bastion', 30)).toMatch(/^Set up Azure Bastion/)
  })
})
