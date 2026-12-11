'use client'
import { useEffect, useState } from 'react'
import { bootScript, nextTheme, parseTheme, THEME_ICON, THEME_KEY, themeButtonLabel, type SiteTheme } from '@/lib/theme'

/** Runs before first paint (inlined in <head>) so the saved theme never flashes. Dark is the default. */
export const themeBootScript = bootScript()
/** Studio can't show glass yet, so a saved Frost choice shows Light there (the saved value is unchanged). */
export const studioThemeBootScript = bootScript('light')

/** One button in the header and the mobile menu: each click cycles Dark → Light → Frost, remembered in this browser. */
export default function ThemeToggle({ className = '' }: { className?: string }) {
  const [theme, setTheme] = useState<SiteTheme>('dark')
  useEffect(() => {
    const read = () => setTheme(parseTheme(document.documentElement.dataset.theme))
    read()
    // The header and the mobile menu each have a button; keep both showing the same theme.
    const mo = new MutationObserver(read)
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    return () => mo.disconnect()
  }, [])
  const label = themeButtonLabel(theme)
  return (
    <button
      type="button"
      className={`theme-toggle ${className}`}
      aria-label={label}
      title={label}
      data-current={theme}
      onClick={() => {
        const next = nextTheme(theme)
        document.documentElement.dataset.theme = next
        try {
          localStorage.setItem(THEME_KEY, next)
        } catch {}
        setTheme(next)
      }}
    >
      <span aria-hidden="true">{THEME_ICON[theme]}</span>
    </button>
  )
}
