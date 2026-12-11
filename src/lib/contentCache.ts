import { revalidateTag, unstable_cache } from 'next/cache'
import type { CollectionAfterChangeHook, CollectionAfterDeleteHook, GlobalAfterChangeHook } from 'payload'

/**
 * Shared list queries (settings, topics, tags, tool lists, footer links) run on every page through the layout.
 * Caching them for a few minutes saves a database round trip and hundreds of KB of allocation per request on the
 * 1 GB droplet. Any edit in the admin clears the tag at once; changes from seed scripts show within REVALIDATE.
 */
export const CONTENT_TAG = 'content'
export const REVALIDATE = 300

/**
 * One query at a time per key and arguments. unstable_cache doesn't share a miss between requests: when the
 * cache is empty (after a deploy, after an admin edit clears it, or when an entry expires), every request
 * arriving together ran the same queries. Twelve readers opening the home page at once ran 12 copies of ~13
 * list queries and the 192 MB heap ran out (11 Dec 2026). Now the first request runs the query and the rest
 * wait for its result.
 */
export function singleFlight<A extends unknown[], R>(key: string, fn: (...args: A) => Promise<R>): (...args: A) => Promise<R> {
  const inflight = new Map<string, Promise<R>>()
  return (...args: A) => {
    const k = `${key}:${JSON.stringify(args)}`
    let p = inflight.get(k)
    if (!p) {
      p = fn(...args).finally(() => inflight.delete(k))
      inflight.set(k, p)
    }
    return p
  }
}

export function cachedQuery<A extends unknown[], R>(key: string, fn: (...args: A) => Promise<R>): (...args: A) => Promise<R> {
  // Single-flight both sides: the query itself, and the cache read, so a cold cache is filled once.
  return singleFlight(key, unstable_cache(singleFlight(key, fn), [key], { tags: [CONTENT_TAG], revalidate: REVALIDATE }))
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
