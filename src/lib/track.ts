'use client'
type Gtag = (...args: unknown[]) => void

/** Send a GA4 event if analytics is loaded and consented. Safe to call anywhere on the client. */
export function track(event: string, params: Record<string, unknown> = {}) {
  if (typeof window === 'undefined') return
  const w = window as unknown as { gtag?: Gtag; __thTrack?: boolean }
  if (w.__thTrack === false) return
  w.gtag?.('event', event, params)
}
