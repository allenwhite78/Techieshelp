import NextLink from 'next/link'
import type { ComponentProps } from 'react'

/**
 * The site's link. Same as next/link, but **prefetching is off unless a link asks for it**.
 *
 * Why: next/link prefetches every link that scrolls into view, and each prefetch renders that page on the
 * server. A list page with 40 links meant 40 page renders per visitor, and a handful of visitors at once ran
 * the 192 MB heap out of memory: the container restarted and readers and admin users got 502s and "This page
 * couldn't load" (11 Dec 2026). Clicking a link still navigates client-side, without a full reload.
 * Import this, never next/link directly (ESLint enforces it).
 */
export default function Link({ prefetch = false, ...props }: ComponentProps<typeof NextLink>) {
  return <NextLink prefetch={prefetch} {...props} />
}
