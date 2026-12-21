import type { Metadata } from 'next'
import CostExplorerApp from '@/cost/ui/CostExplorerApp'

/** Cloud Cost Explorer (Beta). The app is never indexed, like the other studios' apps; its landing page is /apps/cloud-cost-explorer. */
export const metadata: Metadata = {
  title: 'Cloud Cost Explorer',
  description: 'Explore AWS, Azure, Google Cloud and Oracle (OCI) bills, or any FOCUS export, in your browser, month after month. Your bills are never uploaded.',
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
