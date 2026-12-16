import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { pageMeta } from '@/lib/seo'
import { getReference, publishedReferences } from '@/reference/engine/registry'
import DataReferencePage from '@/reference/engine/DataReferencePage'
import '@/reference/reference.css'

/** Data-driven reference pages (reference guides handoff §R0). ArchiMate, C4 and TOGAF keep their own folders. */
type P = { params: Promise<{ ref: string }> }

export const dynamicParams = false
export function generateStaticParams() {
  return publishedReferences().map((r) => ({ ref: r.id }))
}

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const r = getReference((await params).ref)
  if (!r) return {}
  return pageMeta({ title: r.title, description: r.description, path: `/reference/${r.id}`, kicker: 'Reference', type: 'article', modifiedTime: r.updated, markdown: true })
}

export default async function Page({ params }: P) {
  const r = getReference((await params).ref)
  if (!r) notFound()
  return <DataReferencePage r={r} />
}
