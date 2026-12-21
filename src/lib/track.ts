'use client'
type Gtag = (...args: unknown[]) => void

/** Send a GA4 event if analytics is loaded and consented, and count it in Site stats. Safe to call anywhere on the client. */
export function track(event: string, params: Record<string, unknown> = {}) {
  if (typeof window === 'undefined') return
  const w = window as unknown as { gtag?: Gtag; __thTrack?: boolean; __thStats?: (e: string) => void }
  // Site stats (cookieless counts, no consent needed): the event name only, never its parameters.
  try { w.__thStats?.(event) } catch { /* never affects the page */ }
  if (w.__thTrack === false) return
  w.gtag?.('event', event, params)
}
