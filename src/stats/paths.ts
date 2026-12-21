import 'server-only'
/**
 * Paths Site stats counts by name (§3: "path checked against known site routes or the 404 bucket, so junk can't
 * create rows"): every URL in the sitemap, plus the studio apps and a few pages the sitemap leaves out. Built in
 * the background and refreshed every 30 minutes; never on a page request.
 */
import { SITEMAP_SECTIONS } from '../lib/sitemap/sections'
import { STUDIOS } from '../studio/platform/studios'
import { normalisePath } from './classify'

const EXTRA = ['/', '/search', '/studio', '/studio/projects', '/saved', '/privacy', '/cookies', '/terms', '/advertise', '/mcp']
const REFRESH_MS = 30 * 60_000

let known: Set<string> | null = null
let loadedAt = 0
let loading: Promise<void> | null = null

async function load(): Promise<void> {
  const set = new Set<string>(EXTRA)
  for (const s of STUDIOS) { if (s.app) set.add(s.app); if (s.landing) set.add(s.landing) }
  for (const section of Object.values(SITEMAP_SECTIONS)) {
    try {
      for (const e of await section()) { const p = normalisePath(new URL(e.url).pathname); if (p) set.add(p) }
    } catch {
      // A section that fails to load leaves its paths out until the next refresh; they count as "(other)" meanwhile.
    }
  }
  known = set
  loadedAt = Date.now()
}

/** The known paths, loading or refreshing them first if needed. */
export async function knownPaths(): Promise<Set<string>> {
  if (!known || Date.now() - loadedAt > REFRESH_MS) {
    loading ??= load().finally(() => { loading = null })
    await loading
  }
  return known!
}

/** For tests and after a deploy: forget the list. */
export function resetKnownPaths() { known = null; loadedAt = 0 }
