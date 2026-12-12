/**
 * The three categories added on 12 Dec 2026 (master roadmap, C1 item 1): Windows and endpoints, Linux and MCP.
 * They exist for guides and walkthroughs. Until one holds MIN_ITEMS published items it stays out of menus and
 * filter chips (the same auto-hide idea as vendor hubs), and a guide in it is listed under its fallback section
 * on /guides, so nothing published ever disappears from a listing.
 *
 * The cross-type landing pages for these subjects already exist (/topics/windows, /topics/linux and /mcp). They
 * link to the category listings rather than competing with them, so the categories add no new URLs.
 */

export const NEW_CATEGORIES = {
  windows: { label: 'Windows and endpoints', hub: '/topics/windows', hubText: 'More Windows tools, guides and walkthroughs', fallbackGuideCategory: 'endpoint' },
  linux: { label: 'Linux', hub: '/topics/linux', hubText: 'More Linux tools, cheat sheets and walkthroughs', fallbackGuideCategory: 'linux-devops' },
  mcp: { label: 'MCP', hub: '/mcp', hubText: 'Use our tools from your AI assistant with the free MCP server', fallbackGuideCategory: 'self-hosting' },
} as const

export type NewCategory = keyof typeof NEW_CATEGORIES
export const MIN_ITEMS = 3

export const isNewCategory = (c: string | null | undefined): c is NewCategory => typeof c === 'string' && c in NEW_CATEGORIES

/** Whether a category shows in menus, filter chips and as its own section. Older categories always do. */
export function categoryShown(category: string, publishedCount: number): boolean {
  return !isNewCategory(category) || publishedCount >= MIN_ITEMS
}

/** The /guides section a guide is listed under: its own category, or the fallback while a new one is hidden. */
export function guideSection(category: string, publishedInCategory: number): string {
  return isNewCategory(category) && !categoryShown(category, publishedInCategory) ? NEW_CATEGORIES[category].fallbackGuideCategory : category
}

/** Which new category a topic hub or page links to. */
export const CATEGORY_FOR_HUB: Record<string, NewCategory> = { windows: 'windows', linux: 'linux', mcp: 'mcp' }
