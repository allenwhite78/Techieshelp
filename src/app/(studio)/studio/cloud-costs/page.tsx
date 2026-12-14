import type { Metadata } from 'next'
import CostExplorerApp from '@/cost/ui/CostExplorerApp'

/** Cloud Cost Explorer (Beta). Not linked or indexed until its launch (premium studios handoff §4, C4). */
export const metadata: Metadata = {
  title: 'Cloud Cost Explorer',
  description: 'Explore AWS and Azure bills in your browser, month after month. Your bills are never uploaded.',
  robots: { index: false, follow: false },
}

export default function CloudCostsPage() {
  return (
    <main>
      <h1 className="sr-only">Cloud Cost Explorer</h1>
      <CostExplorerApp />
    </main>
  )
}
