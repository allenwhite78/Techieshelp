import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getApp } from '@/lib/data'
import { absoluteUrl } from '@/lib/site'
import { appRegistry } from '@/apps/registry'
import { isEmbeddable } from '@/apps/embeddable'

export const dynamic = 'force-dynamic'
type P = { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const slug = (await params).slug
  const app = await getApp(slug)
  return {
    title: app ? `${app.name} · Techies Help` : 'Techies Help',
    alternates: { canonical: absoluteUrl(`/apps/${slug}`) },
    robots: { index: false, follow: true },
  }
}

/** Chrome-less tool for other sites to frame (competitive §6): the tool only, no ads, and a link back to the full page. */
export default async function EmbedTool({ params, searchParams }: P) {
  const slug = (await params).slug
  const [app, query] = await Promise.all([getApp(slug), searchParams])
  if (!app || !isEmbeddable(app)) notFound()
  const Tool = appRegistry[app.component!]
  if (!Tool) notFound()
  const full = absoluteUrl(`/apps/${slug}`)
  return (
    <main className="embed-main embed-tool">
      <h1 className="sr-only">{app.name}</h1>
      <div className="app-stage-body">
        <Tool query={query} slug={slug} />
      </div>
      <p className="embed-credit">
        Powered by <a href={absoluteUrl('/')} target="_blank" rel="noopener">Techies Help</a> · <a href={full} target="_blank" rel="noopener">Open the full {app.name} →</a>
      </p>
    </main>
  )
}
