import type { Metadata } from 'next'
import ItCalendarApp from '@/itcal/ui/ItCalendarApp'

/** The IT Calendar studio app (handoff §1: noindex, no ads; its landing page holds the SEO). */
export const metadata: Metadata = {
  title: 'IT Calendar',
  description: 'End-of-support, release and compliance dates for the products you run. Runs in your browser; your stack stays on your device.',
  robots: { index: false, follow: true },
}

export default function ItCalendarPage() {
  return (
    <main>
      <h1 className="sr-only">IT Calendar</h1>
      <ItCalendarApp />
    </main>
  )
}
