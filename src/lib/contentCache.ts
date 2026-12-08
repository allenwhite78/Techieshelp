import { revalidateTag, unstable_cache } from 'next/cache'
import type { CollectionAfterChangeHook, CollectionAfterDeleteHook, GlobalAfterChangeHook } from 'payload'

/**
 * Shared list queries (settings, topics, tags, tool lists, footer links) run on every page through the layout.
 * Caching them for a few minutes saves a database round trip and hundreds of KB of allocation per request on the
 * 1 GB droplet. Any edit in the admin clears the tag at once; changes from seed scripts show within REVALIDATE.
 */
export const CONTENT_TAG = 'content'
export const REVALIDATE = 300

export function cachedQuery<A extends unknown[], R>(key: string, fn: (...args: A) => Promise<R>): (...args: A) => Promise<R> {
  return unstable_cache(fn, [key], { tags: [CONTENT_TAG], revalidate: REVALIDATE })
}

const clear = () => {
  try {
    revalidateTag(CONTENT_TAG, { expire: 0 })
  } catch {
    // Outside a Next.js request (seed scripts, migrations) there's no cache to clear.
  }
}
export const refreshContent: CollectionAfterChangeHook = ({ doc }) => (clear(), doc)
export const refreshContentOnDelete: CollectionAfterDeleteHook = ({ doc }) => (clear(), doc)
export const refreshContentGlobal: GlobalAfterChangeHook = ({ doc }) => (clear(), doc)
