/**
 * The "techieshelp clean" house look (content expansion handoff §C.2). One place for colours, fonts and the
 * Office theme, shared by the Word and PowerPoint builders. Change a value here and every template follows.
 */

export const HOUSE = {
  ink: '0B1220',
  muted: '5F6B7D',
  paper: 'FFFFFF',
  panel: 'F6F8FB',
  line: 'D9DEE6',
  cyan: '0E7490',
  cyanTint: 'E6F3F6',
  blue: '1D4ED8',
  violet: '6D28D9',
  lime: '4D7C0F',
  amber: 'B45309',
  amberTint: 'FDF3E7',
  rose: 'BE123C',
  headFont: 'Aptos Display',
  bodyFont: 'Aptos',
  monoFont: 'Cascadia Mono',
  monoFallback: 'Consolas',
} as const

/** Office theme colour slots: change them in Design → Variants → Colors to re-brand in one click. */
export const THEME_COLOURS = {
  dk1: HOUSE.ink,
  lt1: HOUSE.paper,
  dk2: HOUSE.muted,
  lt2: HOUSE.panel,
  accent1: HOUSE.cyan,
  accent2: HOUSE.blue,
  accent3: HOUSE.violet,
  accent4: HOUSE.lime,
  accent5: HOUSE.amber,
  accent6: HOUSE.rose,
  hlink: HOUSE.cyan,
  folHlink: HOUSE.violet,
} as const

export const THEME_NAME = 'techieshelp clean'

/** Replace an Office theme part's colour and font schemes (and name) with the house ones. */
export function patchTheme(xml: string): string {
  // dk1/lt1 as explicit RGB so the house ink colour is used, not the system's window text colour.
  const scheme = `<a:clrScheme name="${THEME_NAME}">${Object.entries(THEME_COLOURS)
    .map(([k, v]) => `<a:${k}><a:srgbClr val="${v}"/></a:${k}>`)
    .join('')}</a:clrScheme>`
  const font = (tag: 'majorFont' | 'minorFont', face: string) => `<a:${tag}><a:latin typeface="${face}"/><a:ea typeface=""/><a:cs typeface=""/></a:${tag}>`
  const fonts = `<a:fontScheme name="${THEME_NAME}">${font('majorFont', HOUSE.headFont)}${font('minorFont', HOUSE.bodyFont)}</a:fontScheme>`
  let out = xml.replace(/<a:clrScheme[\s\S]*?<\/a:clrScheme>/, scheme).replace(/<a:fontScheme[\s\S]*?<\/a:fontScheme>/, fonts)
  out = out.replace(/(<a:theme[^>]*\bname=")[^"]*(")/, `$1${THEME_NAME}$2`)
  if (!out.includes(`name="${THEME_NAME}"`)) throw new Error('Theme patch failed')
  return out
}
