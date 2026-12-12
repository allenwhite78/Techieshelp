'use client'

import { track } from '@/lib/track'

/** A feed's Subscribe link. Measures the category name only (handoff §9). */
export default function FeedLink({ href, feed }: { href: string; feed: string }) {
  return <a href={href} onClick={() => track('itcal_feed_subscribed', { feed })}>Subscribe</a>
}
