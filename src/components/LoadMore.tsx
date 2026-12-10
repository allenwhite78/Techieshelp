'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef } from 'react'

/**
 * "Load more" for long index pages. It's a real link (`?show=48`), so it works without JS and for crawlers;
 * with JS it also loads the next batch automatically as the visitor scrolls near the end of the list.
 */
export default function LoadMore({ href, next, remaining }: { href: string; next: number; remaining: number }) {
  const router = useRouter()
  const sentinel = useRef<HTMLDivElement>(null)
  const fired = useRef(false)
  useEffect(() => {
    fired.current = false
    const el = sentinel.current
    if (!el || !('IntersectionObserver' in window)) return
    const startY = window.scrollY
    const io = new IntersectionObserver(
      (entries) => {
        // Only after the visitor has scrolled, so a short page doesn't load everything on its own.
        if (entries.some((e) => e.isIntersecting) && !fired.current && window.scrollY > startY + 50) {
          fired.current = true
          router.replace(href, { scroll: false })
        }
      },
      { rootMargin: '600px 0px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [href, router])
  return (
    <div className="load-more" ref={sentinel}>
      <Link href={href} scroll={false} prefetch={false} replace className="btn ghost" rel="nofollow">
        Load {Math.min(next, remaining)} more <span className="muted">({remaining} left)</span>
      </Link>
    </div>
  )
}
