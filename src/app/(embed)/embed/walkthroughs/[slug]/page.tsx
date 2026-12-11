import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getNotations, getWalkthrough } from '@/lib/data'
import { absoluteUrl } from '@/lib/site'
import WalkthroughPlayer from '@/walkthroughs/Player'
import { getScene } from '@/walkthroughs/scenes'

export const dynamic = 'force-dynamic'
type P = { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const slug = (await params).slug
  const scene = getScene(slug)
  return { title: scene ? `${scene.title} · Techies Help` : 'Techies Help', alternates: { canonical: absoluteUrl(`/walkthroughs/${slug}`) }, robots: { index: false, follow: true } }
}

export default async function EmbedWalkthrough({ params, searchParams }: P) {
  const slug = (await params).slug
  const [w, query] = await Promise.all([getWalkthrough(slug), searchParams])
  const scene = getScene(slug)
  if (!w || !scene || w.status === 'planned') notFound()
  return (
    <main className="embed-main">
      <h1 className="sr-only">{scene.title}</h1>
      <WalkthroughPlayer scene={scene} query={query} archimate4={(await getNotations()).archimate4} embed />
      <p className="embed-credit">
        <a href={absoluteUrl(`/walkthroughs/${slug}`)} target="_blank" rel="noopener">{scene.title}</a> · <a href={absoluteUrl('/')} target="_blank" rel="noopener">techieshelp.com</a>
      </p>
    </main>
  )
}
