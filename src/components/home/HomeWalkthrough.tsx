'use client'
import { useEffect, useRef, useState } from 'react'

/**
 * The walkthrough that plays on the home page (CIO home page note, 11 Dec 2026). It uses the existing embed
 * (/embed/walkthroughs/<slug>), loaded only when the frame scrolls into view, so the home page stays light.
 * The frame's height is reserved in CSS (.home-demo-frame), so nothing moves when it loads. The embed plays
 * once it's ready (?autoplay=1); for visitors who prefer reduced motion it shows step 1 with its Play button.
 */
export default function HomeWalkthrough({ slug, title }: { slug: string; title: string }) {
  const box = useRef<HTMLDivElement>(null)
  const [src, setSrc] = useState<string | null>(null)
  useEffect(() => {
    const el = box.current
    if (!el) return
    const load = () => {
      const t = document.documentElement.dataset.theme
      const theme = t === 'light' || t === 'frost' ? 'light' : 'dark'
      setSrc(`/embed/walkthroughs/${slug}?autoplay=1&theme=${theme}`)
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
    <div ref={box} className="home-demo-frame">
      {src ? (
        <iframe src={src} title={`${title}: animated walkthrough`} loading="lazy" allowFullScreen />
      ) : (
        <p className="muted home-demo-wait">The walkthrough starts when you scroll here.</p>
      )}
    </div>
  )
}
