import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import Breadcrumbs from '@/components/Breadcrumbs'
import JsonLd from '@/components/JsonLd'
import ShareBar from '@/components/ShareBar'
import { AppCard, ArticleCard } from '@/components/Cards'
import { getWalkthrough } from '@/lib/data'
import { objs } from '@/lib/taxonomy'
import { breadcrumbLd, orgId, pageMeta } from '@/lib/seo'
import { absoluteUrl, siteUrl } from '@/lib/site'
import EmbedButton from '@/walkthroughs/EmbedButton'
import WalkthroughCard from '@/walkthroughs/WalkthroughCard'
import WalkthroughPlayer from '@/walkthroughs/Player'
import { legend } from '@/walkthroughs/render'
import { getScene } from '@/walkthroughs/scenes'
import { CATEGORY_LABELS, type WalkthroughCategory } from '@/walkthroughs/types'
import type { App, Article, Walkthrough } from '@/payload-types'

type P = { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const w = await getWalkthrough((await params).slug)
  if (!w) return {}
  const scene = getScene(w.slug)
  return pageMeta({
    title: w.title,
    fullTitle: w.meta?.title,
    description: w.meta?.description || w.summary || scene?.summary || `An animated walkthrough: ${w.title}.`,
    path: `/walkthroughs/${w.slug}`,
    image: w.meta?.image,
    kicker: 'Walkthrough',
    noindex: w.status === 'planned' || !scene,
  })
}

export default async function WalkthroughPage({ params, searchParams }: P) {
  const w = await getWalkthrough((await params).slug)
  if (!w) notFound()
  const scene = getScene(w.slug)
  const cat = CATEGORY_LABELS[w.category as WalkthroughCategory]
  const crumbs = [{ name: 'Walkthroughs', href: '/walkthroughs' }, { name: w.title, href: `/walkthroughs/${w.slug}` }]

  if (w.status === 'planned' || !scene) {
    return (
      <div className="wrap">
        <header className="page-head">
          <Breadcrumbs items={crumbs} />
          <span className="eyebrow">{cat} · Coming soon</span>
          <h1>{w.title}</h1>
          <p className="lede">This animated walkthrough is on the way. In the meantime, see the walkthroughs that are ready.</p>
          <p><Link href="/walkthroughs" className="btn ghost sm">All walkthroughs →</Link></p>
        </header>
      </div>
    )
  }

  const query = await searchParams
  const tools = objs<App>(w.relatedApps).filter((a) => a.status === 'live' || a.status === 'beta')
  const articles = objs<Article>(w.relatedArticles)
  const more = objs<Walkthrough>(w.relatedWalkthroughs)
  const url = absoluteUrl(`/walkthroughs/${w.slug}`)
  const keys = legend(scene)
  const notation = { archimate: 'ArchiMate 3.2', c4: 'C4', network: 'Network', sequence: 'Sequence diagram' }[scene.notation]

  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': ['HowTo', 'LearningResource'],
        '@id': `${url}#walkthrough`,
        name: w.title,
        description: w.summary || scene.summary,
        url,
        inLanguage: 'en-GB',
        learningResourceType: 'Animated walkthrough',
        educationalLevel: 'Intermediate',
        isAccessibleForFree: true,
        publisher: { '@id': orgId },
        dateModified: w.updatedAt,
        step: scene.steps.map((s, i) => ({ '@type': 'HowToStep', position: i + 1, name: s.title, text: s.caption, url: `${url}?step=${i + 1}` })),
      },
      breadcrumbLd(crumbs.map((c) => ({ name: c.name, path: c.href }))),
    ],
  }

  return (
    <div className="wrap">
      <JsonLd data={ld} />
      <header className="page-head">
        <Breadcrumbs items={crumbs} />
        <span className="eyebrow">{cat} · {notation} walkthrough{w.status === 'beta' ? ' · Beta' : ''}</span>
        <h1>{w.title}</h1>
        <p className="lede">{w.summary || scene.summary}</p>
      </header>

      <WalkthroughPlayer scene={scene} query={query} />

      <ul className="wt-legend" aria-label="Notation used">
        <li><b>Key</b></li>
        {keys.map((k) => (
          <li key={k.key} className={k.kind === 'relationship' ? 'rel' : ''}><span dangerouslySetInnerHTML={{ __html: k.svg }} />{k.label}</li>
        ))}
      </ul>

      <div className="with-aside" style={{ marginTop: 32 }}>
        <div>
          {w.intro && <div className="prose"><p>{w.intro}</p></div>}
          <section className="wt-transcript prose" aria-labelledby="transcript">
            <h2 id="transcript">Step by step</h2>
            <ol>
              {scene.steps.map((s, i) => (
                <li key={s.id}><strong><Link href={`/walkthroughs/${w.slug}?step=${i + 1}`}>{s.title}</Link></strong>{s.caption}</li>
              ))}
            </ol>
            {scene.transcript && <p>{scene.transcript}</p>}
          </section>

          {tools.length > 0 && (
            <section aria-labelledby="try">
              <h2 className="sub" id="try">Try it yourself</h2>
              <div className="grid">{tools.map((a) => <AppCard key={a.id} app={a} />)}</div>
            </section>
          )}
          {articles.length > 0 && (
            <section aria-labelledby="reading">
              <h2 className="sub" id="reading">Related reading</h2>
              <div className="grid">{articles.map((a) => <ArticleCard key={a.id} article={a} />)}</div>
            </section>
          )}
          {more.length > 0 && (
            <section aria-labelledby="more">
              <h2 className="sub" id="more">More walkthroughs</h2>
              <div className="wt-grid">{more.map((m) => <WalkthroughCard key={m.id} w={m} />)}</div>
            </section>
          )}
        </div>
        <aside>
          <div className="share-block" style={{ marginTop: 0 }}>
            <p>Share or embed this walkthrough</p>
            <ShareBar title={w.title} url={url} />
            <div style={{ marginTop: 12 }}><EmbedButton slug={w.slug} title={w.title} origin={siteUrl} /></div>
            <p className="muted" style={{ fontSize: 13, marginTop: 12 }}>Links open on the step you’re viewing. Use ← and → to step through, and Space to play or pause.</p>
          </div>
        </aside>
      </div>
    </div>
  )
}
