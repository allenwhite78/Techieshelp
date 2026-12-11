import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * Advertising v2 §1–§2.2 for chat 2's pages: ads sit above, beside or after the content, never between guide
 * steps or inside a cheat sheet's printable area.
 */
const root = process.cwd()
const read = (p: string) => readFileSync(join(root, p), 'utf8')
const AD = /\b(AdSlot|TopAd|SidebarAd|EndAd|WithListingAds)\b/

describe('ad placement on guides, vendor hubs and cheat sheets', () => {
  it('no guide component (the steps, the player) renders an ad', () => {
    const dir = 'src/guides/components'
    for (const f of readdirSync(join(root, dir)).filter((f) => /\.tsx?$/.test(f))) {
      expect(read(join(dir, f)), f).not.toMatch(AD)
    }
  })

  it('the guide page puts the top ad before the steps and the end ad after them', () => {
    const s = read('src/app/(frontend)/guides/[slug]/page.tsx')
    const top = s.indexOf('<TopAd pageType="guide"')
    const before = s.indexOf('id="before-you-start"')
    const steps = s.indexOf('<GuideClient')
    const end = s.indexOf('<EndAd pageType="guide"')
    const related = s.indexOf('id="tools"')
    expect(top).toBeGreaterThan(s.indexOf('<InShort'))
    expect(top).toBeLessThan(before)
    expect(end).toBeGreaterThan(steps)
    expect(end).toBeGreaterThan(s.indexOf('id="undo-lockout"'))
    expect(end).toBeLessThan(related)
    expect(s.indexOf('<SidebarAd pageType="guide"')).toBeGreaterThan(s.indexOf('aria-label="On this page"'))
  })

  it('the cheat sheet ad sits after the printable sheet, not inside it', () => {
    const s = read('src/app/(frontend)/cheat-sheets/[slug]/page.tsx')
    const printableEnd = s.indexOf('cs-print-foot')
    const ad = s.indexOf('<EndAd pageType="cheatSheet"')
    expect(ad).toBeGreaterThan(printableEnd)
    expect(s.indexOf('<SidebarAd')).toBe(-1)
  })

  it('the vendor hub ad comes after "In short"', () => {
    const s = read('src/app/(frontend)/guides/vendor/[slug]/page.tsx')
    expect(s.indexOf('<TopAd pageType="vendorHub"')).toBeGreaterThan(s.indexOf('<InShort'))
  })
})
