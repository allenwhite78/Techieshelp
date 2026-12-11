/**
 * Site themes. Dark is the default; the header button cycles Dark → Light → Frost → Dark,
 * and the choice is kept in this browser only (see the storage registry).
 *
 * Frost is a light theme with frosted-glass surfaces. Anything that only knows light and dark
 * (diagram canvases, walkthrough stages, Studio, embeds) treats Frost as Light.
 */
export type SiteTheme = 'dark' | 'light' | 'frost'

export const THEME_ORDER: readonly SiteTheme[] = ['dark', 'light', 'frost']
export const THEME_KEY = 'th-theme'

export const THEME_LABEL: Record<SiteTheme, string> = { dark: 'Dark', light: 'Light', frost: 'Frost' }
/** Shown on the button: the theme you are on now. */
export const THEME_ICON: Record<SiteTheme, string> = { dark: '☾', light: '☀', frost: '❄' }

export const isTheme = (v: unknown): v is SiteTheme => v === 'dark' || v === 'light' || v === 'frost'

/** Unknown or missing values fall back to dark. */
export const parseTheme = (v: unknown): SiteTheme => (isTheme(v) ? v : 'dark')

export const nextTheme = (t: SiteTheme): SiteTheme => THEME_ORDER[(THEME_ORDER.indexOf(t) + 1) % THEME_ORDER.length]

/** True for the themes drawn on a pale background (Light and Frost). */
export const isLightFamily = (t: string | undefined): boolean => t === 'light' || t === 'frost'

export const themeButtonLabel = (t: SiteTheme): string => `Theme: ${THEME_LABEL[t]}. Switch to ${THEME_LABEL[nextTheme(t)]}`

/**
 * Inline script that runs before first paint, so the saved theme never flashes.
 * `frostAs` lets a layout that can't show glass yet (Studio) show Light instead, without changing what's saved.
 */
export const bootScript = (frostAs: SiteTheme = 'frost'): string =>
  `try{var t=localStorage.getItem('${THEME_KEY}');if(t==='frost')t='${frostAs}';document.documentElement.dataset.theme=(t==='light'||t==='dark'||t==='frost')?t:'dark'}catch(e){document.documentElement.dataset.theme='dark'}`
