'use client'

import Link from '../components/Link'
import { track } from '@/lib/track'

/**
 * A link that opens Diagram Studio (or its landing page) and records where it was opened from: `studio_open`
 * with `source` = landing | header | generator | palette | footer (decision-studio-landing.md §5). Labels only.
 * A normal link, so Ctrl/⌘-click and middle-click open a new tab.
 */
export default function StudioLaunch({ href, source, className, children, newTab, ariaLabel }: { href: string; source: string; className?: string; children: React.ReactNode; newTab?: boolean; ariaLabel?: string }) {
  const onClick = () => { if (href.startsWith('/studio')) track('studio_open', { source }) }
  return newTab
    ? <a href={href} target="_blank" rel="noopener" className={className} aria-label={ariaLabel} onClick={onClick}>{children}</a>
    : <Link href={href} className={className} aria-label={ariaLabel} onClick={onClick}>{children}</Link>
}
