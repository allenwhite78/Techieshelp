import type { Metadata } from 'next'
import ProjectsLibrary from '@/studio/ProjectsLibrary'
import { getNotations } from '@/lib/data'

export const metadata: Metadata = { title: 'Projects', robots: { index: false, follow: false } }
export const dynamic = 'force-dynamic'

export default async function ProjectsPage() {
  const n = await getNotations()
  return <ProjectsLibrary enabled={{ c4: true, archimate: n.archimate, aws: n.aws, azure: n.azure }} />
}
