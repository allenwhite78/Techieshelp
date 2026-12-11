import type { Metadata } from 'next'
import StudioApp from '@/studio/StudioApp'
import { getNotations } from '@/lib/data'

export const metadata: Metadata = { title: 'Diagram Studio', robots: { index: false, follow: false } }
export const dynamic = 'force-dynamic'

export default async function StudioPage() {
  const n = await getNotations()
  return <StudioApp enabled={{ c4: true, archimate: n.archimate, aws: n.aws, azure: n.azure }} />
}
