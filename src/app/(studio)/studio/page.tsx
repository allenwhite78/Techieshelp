import type { Metadata } from 'next'
import JsonLd from '@/components/JsonLd'
import StudioApp from '@/studio/StudioApp'
import { getNotations } from '@/lib/data'
import { orgId, pageMeta } from '@/lib/seo'
import { absoluteUrl } from '@/lib/site'

const TITLE = 'Diagram Studio: free architecture diagrams in your browser'
const DESCRIPTION = 'Draw architecture diagrams in your browser, starting from ready-made C4 and ArchiMate templates. Free, with no sign-up, and your projects stay on your device.'

export const metadata: Metadata = pageMeta({ title: TITLE, description: DESCRIPTION, path: '/studio', kicker: 'Diagram Studio' })
export const dynamic = 'force-dynamic'

export default async function StudioPage() {
  const n = await getNotations()
  return (
    <>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'WebApplication',
          name: 'Diagram Studio',
          url: absoluteUrl('/studio'),
          description: DESCRIPTION,
          applicationCategory: 'DesignApplication',
          operatingSystem: 'Any modern web browser',
          isAccessibleForFree: true,
          publisher: { '@id': orgId },
        }}
      />
      <h1 className="sr-only">Diagram Studio</h1>
      <StudioApp enabled={{ c4: true, archimate: n.archimate, archimate4: n.archimate4, aws: n.aws, azure: n.azure }} />
    </>
  )
}
