'use client'
import { useEffect, useRef } from 'react'
import { track } from '@/lib/track'

/** Counts an impression once the ad is 50% visible for the first time, and tracks clicks in GA4. */
export function AdView(props: { id: number; slot: string; className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          navigator.sendBeacon?.(`/ad/${props.id}/view`)
          io.disconnect()
        }
      },
      { threshold: 0.5 },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [props.id])
  return (
    <div
      ref={ref}
      className={props.className}
      data-slot={props.slot}
      onClick={(e) => {
        if ((e.target as Element).closest('a[rel~="sponsored"]')) track('sponsor_click', { ad_id: props.id, slot: props.slot })
      }}
    >
      {props.children}
    </div>
  )
}

/** An AdSense unit. Waits until the AdSense script has loaded (i.e. after consent). */
export function AdSenseUnit(p: { client: string; slot: string; format: string; layoutKey?: string }) {
  const pushed = useRef(false)
  useEffect(() => {
    const push = () => {
      if (pushed.current) return
      pushed.current = true
      try {
        const w = window as unknown as { adsbygoogle: unknown[] }
        ;(w.adsbygoogle = w.adsbygoogle || []).push({})
      } catch {}
    }
    if ((window as unknown as { __thAdsReady?: boolean }).__thAdsReady) push()
    window.addEventListener('th:ads-ready', push)
    return () => window.removeEventListener('th:ads-ready', push)
  }, [])
  return (
    <ins
      className="adsbygoogle"
      style={{ display: 'block' }}
      data-ad-client={p.client}
      data-ad-slot={p.slot}
      data-ad-format={p.format}
      data-full-width-responsive="true"
      {...(p.layoutKey ? { 'data-ad-layout-key': p.layoutKey } : {})}
    />
  )
}
