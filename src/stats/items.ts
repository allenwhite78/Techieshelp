/**
 * Site stats → item stats (claude/proposal-site-stats.md S3): each day's page views, uses and completions for an
 * item (a tool, guide, walkthrough…) come from Site stats instead of a GA4 feed. Pure, so the mapping is tested.
 */
export const ITEM_BASES: Record<string, string> = {
  apps: 'app', articles: 'article', walkthroughs: 'walkthrough', templates: 'template', 'cheat-sheets': 'cheat-sheet',
  'patch-tuesday': 'patch-release', reference: 'reference', guides: 'guide',
}
/** Events that count as using an item, and as finishing one. */
export const USE_EVENTS = ['app_use', 'template_download'] as const
export const COMPLETE_EVENTS = ['guide_complete'] as const

/** The item a page is, from its path (`/apps/subnet-calculator` → app `subnet-calculator`), or null. */
export function itemFromPath(path: string): { type: string; slug: string } | null {
  const m = /^\/([a-z-]+)\/([a-z0-9][a-z0-9-]*)$/.exec(path)
  if (!m) return null
  const type = ITEM_BASES[m[1]]
  return type ? { type, slug: m[2] } : null
}

export type ItemDay = { type: string; slug: string; day: string; views: number; uses: number; completions: number }

/** One row per item per day from the daily page and event totals. */
export function itemDays(pages: { day: string; path: string; views: number }[], events: { day: string; path: string; event: string; count: number }[]): ItemDay[] {
  const out = new Map<string, ItemDay>()
  const row = (day: string, path: string) => {
    const it = itemFromPath(path)
    if (!it) return null
    const k = `${it.type}|${it.slug}|${day}`
    return out.get(k) ?? out.set(k, { ...it, day, views: 0, uses: 0, completions: 0 }).get(k)!
  }
  for (const p of pages) { const r = row(p.day, p.path); if (r) r.views += p.views }
  for (const e of events) {
    const use = (USE_EVENTS as readonly string[]).includes(e.event), done = (COMPLETE_EVENTS as readonly string[]).includes(e.event)
    if (!use && !done) continue
    const r = row(e.day, e.path)
    if (!r) continue
    if (use) r.uses += e.count; else r.completions += e.count
  }
  return [...out.values()]
}
