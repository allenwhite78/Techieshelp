import Badges, { isNew } from '@/components/engage/Badges'
import ItemEngage from '@/components/engage/ItemEngage'
import UsefulVote from '@/components/engage/UsefulVote'
import NewsletterSignup from '@/components/newsletter/NewsletterSignup'
import type { Metadata } from 'next'
import Link from '../../../../components/Link'
import { notFound } from 'next/navigation'
import Breadcrumbs from '@/components/Breadcrumbs'
import JsonLd from '@/components/JsonLd'
import ShareBar from '@/components/ShareBar'
import { AppCard, ArticleCard } from '@/components/Cards'
import { getWalkthrough } from '@/lib/data'
import { objs } from '@/lib/taxonomy'
import { faqLd, pageMeta, walkthroughLd } from '@/lib/seo'
import { Faq, InShort, KeyPoints } from '@/components/Blocks'
import { EndAd, SidebarAd } from '@/components/ads/PageAds'
import { contentDate } from '@/lib/contentDate'
import { formatDate } from '@/lib/site'
import { defaultTitle, getContent } from '@/walkthroughs/content'
import { stepDuration } from '@/walkthroughs/state'
import { absoluteUrl, siteUrl } from '@/lib/site'
import EmbedButton from '@/walkthroughs/EmbedButton'
import WalkthroughCard from '@/walkthroughs/WalkthroughCard'
import { kindHelp } from '@/reference/kinds'
import WalkthroughPlayer from '@/walkthroughs/Player'
import { legend } from '@/walkthroughs/render'
import { getScene } from '@/walkthroughs/scenes'
import { NEW_CATEGORIES, isNewCategory } from '@/lib/newCategories'
import { CATEGORY_LABELS, type WalkthroughCategory } from '@/walkthroughs/types'
import type { App, Article, Walkthrough } from '@/payload-types'

type P = { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const w = await getWalkthrough((await params).slug)
  if (!w) return {}
  const scene = getScene(w.slug)
  const c = getContent(w.slug)
  return pageMeta({
    title: c ? defaultTitle(c) : w.title,
    fullTitle: w.meta?.title,
    description: w.meta?.description || c?.description || w.summary || scene?.summary || `An animated walkthrough: ${w.title}.`,
    path: `/walkthroughs/${w.slug}`,
    image: w.meta?.image,
    kicker: 'Walkthrough',
    type: 'article',
    publishedTime: w.createdAt,
    modifiedTime: contentDate(w),
    noindex: w.status === 'planned' || !scene,
    markdown: true,
  })
}

export default async function WalkthroughPage({ params, searchParams }: P) {
  const w = await getWalkthrough((await params).slug)
  if (!w) notFound()
  const scene = getScene(w.slug)
  const cat = CATEGORY_LABELS[w.category as WalkthroughCategory]
  const crumbs = [
    { name: 'Walkthroughs', href: '/walkthroughs' },
    ...(cat ? [{ name: cat, href: `/walkthroughs?category=${w.category}` }] : []),
    { name: w.title, href: `/walkthroughs/${w.slug}` },
  ]

  if (w.status === 'planned' || !scene) {
    return (
      <div className="wrap">
        <header className="page-head">
          <Breadcrumbs items={crumbs} />
          <span className="eyebrow">Coming soon</span>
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
  const notation = { archimate: 'ArchiMate 3.2', c4: 'C4', network: 'Network', sequence: 'Sequence diagram', togaf: 'TOGAF ADM', decision: 'Decision tree', aws: 'AWS architecture icons', azure: 'Azure architecture icons' }[scene.notation]

  const c = getContent(w.slug)
  const modified = contentDate(w)
  const inShort = w.inShort || c?.inShort
  const keyPoints = w.keyPoints?.length ? w.keyPoints : c?.keyPoints
  const faqs = w.faqs?.length ? w.faqs : c?.faqs
  const transcript = scene.steps.map((s, i) => `${i + 1}. ${s.title}. ${s.caption}`).join('\n')
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      walkthroughLd({
        slug: w.slug,
        title: w.title,
        description: w.meta?.description || c?.description || w.summary || scene.summary,
        datePublished: w.createdAt,
        dateModified: modified,
        transcript,
        teaches: c?.teaches ?? [w.title],
        level: c?.level ?? 'Intermediate',
        timeRequiredMs: scene.steps.reduce((t, s) => t + stepDuration(s), 0),
        topic: c?.topic ?? w.title,
        category: cat,
      }),
      faqLd(faqs, url),
    ].filter(Boolean),
  }

  return (
    <div className="wrap wt-page">
      <JsonLd data={ld} />
      <div className="head-split">
        <header className="page-head">
          <Breadcrumbs items={crumbs} />
          <span className="eyebrow">{notation}</span>
          <h1>{w.title}</h1>
          <p className="lede">{w.summary || scene.summary}</p>
          <div className="item-actions"><Badges pick={w.editorsPick} note={w.editorsPickNote} isNew={isNew(w.createdAt)} /><ItemEngage itemType="walkthrough" slug={w.slug} title={w.title} /></div>
          <p className="muted updated-line">Updated <time dateTime={modified}>{formatDate(modified)}</time></p>
          {isNewCategory(w.category) && <p className="muted"><Link href={NEW_CATEGORIES[w.category].hub}>{NEW_CATEGORIES[w.category].hubText} →</Link></p>}
          {w.notation === 'togaf' && <p className="muted"><Link href="/reference/togaf">TOGAF ADM: every phase explained, with inputs, outputs and artifacts →</Link></p>}
        </header>

        <InShort text={inShort} />
      </div>

      <WalkthroughPlayer scene={scene} query={query} />

      <ul className="wt-legend" aria-label="Notation used">
        <li><b>Key</b></li>
        {keys.map((k) => {
          const href = kindHelp(k.key)?.href
          // Vendor product pages stay in the tooltip; the key links only to our own reference cards.
          const own = href?.startsWith('/') ? href : undefined
          return (
            <li key={k.key} className={k.kind === 'relationship' ? 'rel' : ''}>
              <span dangerouslySetInnerHTML={{ __html: k.svg }} />
              {own ? <Link href={own} title={`What is ${k.label}?`}>{k.label}</Link> : k.label}
            </li>
          )
        })}
      </ul>

      <div className="with-aside" style={{ marginTop: 32 }}>
        <div>
          {w.intro && <div className="prose"><p>{w.intro}</p></div>}
          <KeyPoints items={keyPoints} />
          <section className="wt-transcript prose" aria-labelledby="transcript">
            <h2 id="transcript">Step by step</h2>
            {scene.comparison ? (
              <div className="table-wrap" tabIndex={0} role="region" aria-label="Steps compared across clouds">
                <table>
                  <thead><tr><th scope="col">Step</th>{scene.comparison.panes.map((p) => <th key={p.id} scope="col">{p.label}</th>)}</tr></thead>
                  <tbody>
                    {scene.steps.map((s, i) => (
                      <tr key={s.id} id={`step-${i + 1}`}>
                        <th scope="row"><Link href={`/walkthroughs/${w.slug}?step=${i + 1}`}>{i + 1}. {s.title}</Link><br /><span className="muted">{s.caption}</span><DepthNotes s={s} /></th>
                        {scene.comparison!.panes.map((p) => <td key={p.id}>{scene.comparison!.lines[s.id]?.[p.id]}</td>)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : scene.decision ? (
              <>
                {scene.decision.scenarios.map((sc) => (
                  <div key={sc.id}>
                    <h3>{sc.title} <span className="muted">({sc.outcome === 'allow' ? 'allowed' : 'denied'})</span></h3>
                    <ol>
                      {scene.steps.slice(sc.first, sc.first + sc.count).map((s, i) => (
                        <li key={s.id} id={`step-${sc.first + i + 1}`}><strong><Link href={`/walkthroughs/${w.slug}?step=${sc.first + i + 1}`}>{s.title}</Link></strong>{s.caption}<DepthNotes s={s} /></li>
                      ))}
                    </ol>
                  </div>
                ))}
                <p>Evaluation logic: <a href={scene.decision.source.url} rel="noopener" target="_blank">{scene.decision.source.title}</a></p>
              </>
            ) : (
              <ol>
                {scene.steps.map((s, i) => (
                  <li key={s.id} id={`step-${i + 1}`}><strong><Link href={`/walkthroughs/${w.slug}?step=${i + 1}`}>{s.title}</Link></strong>{s.caption}<DepthNotes s={s} /></li>
                ))}
              </ol>
            )}
            {scene.transcript && <p>{scene.transcript}</p>}
          </section>

          {!!faqs?.length && (
            <section aria-labelledby="faqs">
              <h2 className="sub" id="faqs">Questions people ask</h2>
              <Faq items={faqs} />
            </section>
          )}

          <EndAd pageType="walkthrough" />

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
          <UsefulVote itemType="walkthrough" itemId={w.slug} />
          <NewsletterSignup id="walkthrough-end" />
          <div className="share-block" style={{ marginTop: 0 }}>
            <p>Share or embed this walkthrough</p>
            <ShareBar title={w.title} url={url} />
            <div style={{ marginTop: 12 }}><EmbedButton slug={w.slug} title={w.title} origin={siteUrl} /></div>
            <p className="muted" style={{ fontSize: 13, marginTop: 12 }}>Links open on the step you’re viewing. Use ← and → to step through, and Space to play or pause.</p>
          </div>
          <SidebarAd pageType="walkthrough" />
        </aside>
      </div>
    </div>
  )
}

/** Beginner and Expert captions, folded away under the default (Practitioner) one. */
function DepthNotes({ s }: { s: { depths?: { beginner?: string; expert?: string } } }) {
  if (!s.depths?.beginner && !s.depths?.expert) return null
  return (
    <details className="wt-depths">
      <summary>Beginner and Expert versions</summary>
      {s.depths.beginner && <p><b>Beginner:</b> {s.depths.beginner}</p>}
      {s.depths.expert && <p><b>Expert:</b> {s.depths.expert}</p>}
    </details>
  )
}
