import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { pageMeta } from '@/lib/seo'
import { getLegalPage } from '@/legal/data'
import LegalPageView from '@/legal/LegalPageView'

const KEY = 'accessibility' as const

export async function generateMetadata(): Promise<Metadata> {
  const r = await getLegalPage(KEY)
  if (!r) return { title: 'Not found', robots: { index: false } }
  const meta = pageMeta({ title: r.doc.title, description: r.doc.intro ?? r.doc.title, path: '/accessibility' })
  return r.preview ? { ...meta, robots: { index: false, follow: false } } : meta
}

export default async function Page() {
  const r = await getLegalPage(KEY)
  if (!r) notFound()
  return <LegalPageView doc={r.doc} preview={r.preview} />
}
