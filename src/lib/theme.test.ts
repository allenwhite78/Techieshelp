import { describe, expect, it } from 'vitest'
import { bootScript, isLightFamily, nextTheme, parseTheme, themeButtonLabel } from './theme'

/** Runs a boot script against a fake document and storage, returning the theme it applied. */
function boot(script: string, saved: string | null, throws = false): string | undefined {
  const document = { documentElement: { dataset: {} as Record<string, string> } }
  const localStorage = {
    getItem: () => {
      if (throws) throw new Error('blocked')
      return saved
    },
  }
  new Function('document', 'localStorage', script)(document, localStorage)
  return document.documentElement.dataset.theme
}

describe('site themes', () => {
  it('cycles Dark → Light → Frost → Dark', () => {
    expect(nextTheme('dark')).toBe('light')
    expect(nextTheme('light')).toBe('frost')
    expect(nextTheme('frost')).toBe('dark')
  })

  it('falls back to dark for unknown values', () => {
    expect(parseTheme('frost')).toBe('frost')
    expect(parseTheme('night')).toBe('dark')
    expect(parseTheme(undefined)).toBe('dark')
  })

  it('treats Frost as a light theme for canvases and stages', () => {
    expect(isLightFamily('frost')).toBe(true)
    expect(isLightFamily('light')).toBe(true)
    expect(isLightFamily('dark')).toBe(false)
  })

  it('labels the button with the current and next theme', () => {
    expect(themeButtonLabel('frost')).toBe('Theme: Frost. Switch to Dark')
    expect(themeButtonLabel('dark')).toBe('Theme: Dark. Switch to Light')
  })

  it('applies the saved theme before first paint', () => {
    const s = bootScript()
    expect(boot(s, 'frost')).toBe('frost')
    expect(boot(s, 'light')).toBe('light')
    expect(boot(s, 'dark')).toBe('dark')
    expect(boot(s, null)).toBe('dark')
    expect(boot(s, 'night')).toBe('dark')
    expect(boot(s, 'frost', true)).toBe('dark')
  })

  it('lets Studio show Light for a saved Frost choice', () => {
    const s = bootScript('light')
    expect(boot(s, 'frost')).toBe('light')
    expect(boot(s, 'dark')).toBe('dark')
  })
})
