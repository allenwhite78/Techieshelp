import localFont from 'next/font/local'

/**
 * The site's two typefaces (brand pass, `claude/planning-handoff-brand-pass.md` §3, §8): Atkinson Hyperlegible Next
 * for text and Atkinson Hyperlegible Mono for code, small capitals labels and the wordmark. Both are variable fonts
 * (one file covers 400–700), Latin subset, served from our own origin (no requests to Google), licence in
 * ./OFL.txt. `next/font/local` rather than `next/font/google` so builds don't depend on reaching Google Fonts; the
 * files are the Google Fonts distribution. No italic files: italics are synthesised, as they were with Geist.
 * `adjustFontFallback` (on by default) size-matches the fallback so the swap doesn't shift the layout.
 */
export const atkinsonNext = localFont({
  src: './atkinson-hyperlegible-next-latin-wght-normal.woff2',
  weight: '200 800',
  style: 'normal',
  display: 'swap',
  variable: '--font-sans',
  fallback: ['ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
})

export const atkinsonMono = localFont({
  src: './atkinson-hyperlegible-mono-latin-wght-normal.woff2',
  weight: '200 800',
  style: 'normal',
  display: 'swap',
  variable: '--font-mono',
  adjustFontFallback: false,
  fallback: ['ui-monospace', 'SF Mono', 'Menlo', 'Consolas', 'monospace'],
})

/** For each layout's <html> element. */
export const fontVariables = `${atkinsonNext.variable} ${atkinsonMono.variable}`
