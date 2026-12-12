'use client'
import { useEffect, useRef, useState } from 'react'

/**
 * The walkthrough preview in the home page hero (Chalks, 12 Dec 2026: lead with something visual, and the full
 * player further down was taller than a screen). It uses the embed in preview mode
 * (/embed/walkthroughs/<slug>?preview=1): the animated diagram only, looping, with no captions or controls.
 * The frame keeps the drawing's own aspect ratio, so its space is reserved and nothing moves when it loads.
 * Visitors who prefer reduced motion see step 1, still. The caption under it links to the full walkthrough.
 */
export default function HomeWalkthrough({ slug, title, ratio }: { slug: string; title: string; ratio: number }) {
  const box = useRef<HTMLDivElement>(null)
  const [src, setSrc] = useState<string | null>(null)
  useEffect(() => {
    const el = box.current
    if (!el) return
    const load = () => {
      const t = document.documentElement.dataset.theme
      const theme = t === 'light' || t === 'frost' ? 'light' : 'dark'
      setSrc(`/embed/walkthroughs/${slug}?preview=1&theme=${theme}`)
    }
    if (!('IntersectionObserver' in window)) return load()
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        io.disconnect()
        load()
      }
    }, { rootMargin: '200px 0px' })
    io.observe(el)
    return () => io.disconnect()
  }, [slug])
  return (
    <div ref={box} className="home-demo-frame" style={{ aspectRatio: String(ratio) }}>
      {src && <iframe src={src} title={`${title}: animated preview`} loading="lazy" />}
    </div>
  )
}
