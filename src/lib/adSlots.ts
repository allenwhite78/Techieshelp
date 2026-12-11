/**
 * Ad slots v2 (claude/build-handoff-advertising-v2.md §2): a page-type × position matrix. Slot ids are
 * `<pageType>-<position>`. The old flat ids stay valid as aliases, so ads booked before v2 keep showing.
 */

export const PAGE_TYPES = ['home', 'listing', 'app', 'article', 'walkthrough', 'guide', 'vendorHub', 'patchTuesday', 'template', 'cheatSheet', 'reference', 'topicHub', 'roleHub', 'siteWide'] as const
export type PageType = (typeof PAGE_TYPES)[number]
export const POSITIONS = ['top', 'sidebar', 'inline', 'end', 'listingCard', 'banner'] as const
export type Position = (typeof POSITIONS)[number]

const PAGE_LABELS: Record<PageType, string> = {
  home: 'Home',
  listing: 'Index pages and hubs',
  app: 'Tool page',
  article: 'Article',
  walkthrough: 'Walkthrough',
  guide: 'Setup guide',
  vendorHub: 'Vendor hub',
  patchTuesday: 'Patch Tuesday month',
  template: 'Template',
  cheatSheet: 'Cheat sheet',
  reference: 'Reference page',
  topicHub: 'Topic hub',
  roleHub: 'Role hub',
  siteWide: 'Site-wide',
}
const POSITION_LABELS: Record<Position, string> = {
  top: 'top (below the heading)',
  sidebar: 'sidebar',
  inline: 'inline',
  end: 'end (after the content)',
  listingCard: 'card in the list',
  banner: 'banner above the footer',
}

/**
 * Where each page type may carry an ad (§2.2). Never inside a tool, between guide steps, over the walkthrough
 * player, in Patch Tuesday tables, cheat-sheet blocks or reference cards: those positions simply don't exist.
 */
export const ALLOWED: Record<PageType, Position[]> = {
  home: ['top', 'inline'],
  listing: ['listingCard'],
  app: ['top', 'sidebar', 'end'],
  article: ['top', 'sidebar', 'inline', 'end'],
  walkthrough: ['sidebar', 'end'],
  guide: ['top', 'sidebar', 'end'],
  vendorHub: ['top', 'sidebar', 'listingCard'],
  patchTuesday: ['sidebar', 'end'],
  template: ['sidebar', 'end'],
  cheatSheet: ['sidebar', 'end'],
  reference: ['sidebar', 'end'],
  topicHub: ['top', 'listingCard'],
  roleHub: ['top', 'listingCard'],
  siteWide: ['banner'],
}

export const slotId = (pageType: PageType, position: Position) => `${pageType}-${position}`
export const isAllowed = (pageType: PageType, position: Position) => ALLOWED[pageType].includes(position)

/** Old v1 ids → their v2 slot. Ads saved with an old id keep matching the new slot. */
export const SLOT_ALIASES: Record<string, string> = {
  'home-below-hero': 'home-top',
  'home-mid': 'home-inline',
  'listing-inline': 'listing-listingCard',
  'app-below': 'app-end',
  'footer-banner': 'siteWide-banner',
}

const V1_LABELS: Record<string, string> = {
  'home-below-hero': 'Old: Home · below hero',
  'home-mid': 'Old: Home · between sections',
  'listing-inline': 'Old: Listing · inline card',
  'app-below': 'Old: App page · below the tool',
  'footer-banner': 'Old: Site-wide · above footer',
}

/** Every value the `ads.slots` field accepts: the matrix, plus the old ids so existing rows stay valid. */
export const AD_SLOTS: { value: string; label: string }[] = [
  ...PAGE_TYPES.flatMap((pt) => ALLOWED[pt].map((pos) => ({ value: slotId(pt, pos), label: `${PAGE_LABELS[pt]} · ${POSITION_LABELS[pos]}` }))),
  ...Object.keys(SLOT_ALIASES).map((v) => ({ value: v, label: V1_LABELS[v] })),
]

export type AdSlotName = string

/** The stored values that should match a slot: the slot itself plus any old id that maps to it. */
export function slotKeys(slot: string): string[] {
  const canonical = SLOT_ALIASES[slot] ?? slot
  return [canonical, ...Object.entries(SLOT_ALIASES).filter(([, v]) => v === canonical).map(([k]) => k)]
}

/**
 * Tools that never show ads. The C4 & ArchiMate Diagram Generator is ad-free at Chalks' request (11 Dec 2026),
 * which keeps the ArchiMate tooling clearly non-commercial alongside the ad-free Studio.
 */
export const AD_FREE_TOOLS = ['architecture-diagram-generator']

/** Routes that never show ads (§1.3). Prefix match on path segments. */
export const AD_FREE_ROUTES = [...AD_FREE_TOOLS.map((s) => `/apps/${s}`), '/studio', '/diagram-studio', '/embed', '/my-toolkit', '/search', '/privacy', '/terms', '/accessibility', '/advertise/policy', '/security', '/licences']

export function isAdFreeRoute(pathname: string | null | undefined): boolean {
  if (!pathname) return false
  const p = pathname.replace(/\/+$/, '') || '/'
  if (p.endsWith('.md') || p.endsWith('.txt') || p.endsWith('.xml')) return true
  return AD_FREE_ROUTES.some((r) => p === r || p.startsWith(`${r}/`))
}

/** Listing pages show a native card after every 12 items, at most 3 per page (§2.2). */
export const LISTING_EVERY = 12
export const LISTING_MAX = 3
export function listingAdPositions(count: number): number[] {
  const out: number[] = []
  for (let i = LISTING_EVERY; i <= count && out.length < LISTING_MAX; i += LISTING_EVERY) out.push(i)
  return out
}

/** True when a grid of this many cards carries at least one in-grid listing card, so a trailing one isn't needed. */
export const gridHasAds = (count: number) => listingAdPositions(count).some((p) => p < count)
