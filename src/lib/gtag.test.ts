import { describe, expect, it } from 'vitest'
import { gtagInlineScript, validGa4Id } from './gtag'

describe('gtag', () => {
  it('accepts only real GA4 IDs (so nothing can be injected)', () => {
    expect(validGa4Id(' g-p9dehfqqng ')).toBe('G-P9DEHFQQNG')
    expect(validGa4Id("G-ABC');alert(1)//")).toBeNull()
    expect(validGa4Id('GTM-ABC123')).toBeNull()
    expect(validGa4Id('')).toBeNull()
  })
  it('defaults consent to denied with the built-in banner and configures the ID', () => {
    const s = gtagInlineScript('G-P9DEHFQQNG', 'builtin')
    expect(s).toContain("analytics_storage:'denied'")
    expect(s).toContain("th-consent-v1")
    expect(s).toContain("gtag('config','G-P9DEHFQQNG'")
  })
  it('grants when there is no consent banner', () => {
    expect(gtagInlineScript('G-ABCDEF', 'none')).toContain("analytics_storage:'granted'")
  })
})
