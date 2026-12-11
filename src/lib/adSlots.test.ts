import { describe, expect, it } from 'vitest'
import { AD_SLOTS, ALLOWED, PAGE_TYPES, SLOT_ALIASES, gridHasAds, isAdFreeRoute, isAllowed, listingAdPositions, slotId, slotKeys } from './adSlots'

describe('slot matrix', () => {
  it('builds ids as pageType-position', () => {
    expect(slotId('walkthrough', 'sidebar')).toBe('walkthrough-sidebar')
  })
  it('keeps every v1 slot value selectable, so saved ads stay valid', () => {
    const values = AD_SLOTS.map((s) => s.value)
    for (const v of ['home-below-hero', 'home-mid', 'listing-inline', 'article-top', 'article-inline', 'article-sidebar', 'article-end', 'app-top', 'app-sidebar', 'app-below', 'footer-banner']) {
      expect(values).toContain(v)
    }
  })
  it('has no duplicate values', () => {
    const values = AD_SLOTS.map((s) => s.value)
    expect(new Set(values).size).toBe(values.length)
  })
  it('never allows the forbidden placements', () => {
    expect(isAllowed('guide', 'inline')).toBe(false) // never between guide steps
    expect(isAllowed('walkthrough', 'top')).toBe(false) // never above the player
    expect(isAllowed('walkthrough', 'inline')).toBe(false)
    expect(isAllowed('patchTuesday', 'top')).toBe(false) // never above "Patch first"
    expect(isAllowed('patchTuesday', 'inline')).toBe(false)
    expect(isAllowed('cheatSheet', 'inline')).toBe(false)
    expect(isAllowed('reference', 'inline')).toBe(false)
    expect(isAllowed('template', 'top')).toBe(false)
    expect(ALLOWED.siteWide).toEqual(['banner'])
  })
  it('only lists positions that exist for each page type', () => {
    for (const pt of PAGE_TYPES) expect(ALLOWED[pt].length).toBeGreaterThan(0)
  })
})

describe('aliases', () => {
  it('maps old ids to their v2 slot', () => {
    expect(slotKeys('home-top').sort()).toEqual(['home-below-hero', 'home-top'])
    expect(slotKeys('app-end').sort()).toEqual(['app-below', 'app-end'])
    expect(slotKeys('siteWide-banner')).toContain('footer-banner')
    expect(slotKeys('listing-listingCard')).toContain('listing-inline')
  })
  it('resolves an old id to the same keys as its new one', () => {
    for (const [old, now] of Object.entries(SLOT_ALIASES)) expect(slotKeys(old).sort()).toEqual(slotKeys(now).sort())
  })
  it('leaves unaliased slots alone', () => {
    expect(slotKeys('article-top')).toEqual(['article-top'])
  })
})

describe('ad-free routes', () => {
  it.each(['/apps/architecture-diagram-generator', '/studio', '/studio/diagram', '/embed/x', '/my-toolkit', '/search', '/privacy', '/terms/', '/accessibility', '/advertise/policy', '/security', '/licences', '/llms.txt', '/sitemap.xml', '/walkthroughs/x.md'])('blocks %s', (p) => {
    expect(isAdFreeRoute(p)).toBe(true)
  })
  it.each(['/', '/apps', '/apps/subnet-calculator', '/advertise', '/walkthroughs/x', '/searching', '/studios'])('allows %s', (p) => {
    expect(isAdFreeRoute(p)).toBe(false)
  })
})

describe('listing cards', () => {
  it('places one after every 12, at most 3', () => {
    expect(listingAdPositions(11)).toEqual([])
    expect(listingAdPositions(12)).toEqual([12])
    expect(listingAdPositions(30)).toEqual([12, 24])
    expect(listingAdPositions(100)).toEqual([12, 24, 36])
  })
  it('does not count a card after the last item as in-grid', () => {
    expect(gridHasAds(12)).toBe(false)
    expect(gridHasAds(13)).toBe(true)
  })
})
