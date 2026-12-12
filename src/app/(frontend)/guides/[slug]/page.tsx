import type { Metadata } from 'next'
import Link from '../../../../components/Link'
import { notFound } from 'next/navigation'
import Breadcrumbs from '@/components/Breadcrumbs'
import JsonLd from '@/components/JsonLd'
import { AppCard, ArticleCard } from '@/components/Cards'
import ShareBar from '@/components/ShareBar'
import { CHEATSHEETS } from '@/cheatsheets/catalogue'
import { Faq, InShort, KeyPoints } from '@/components/Blocks'
import { objs } from '@/lib/taxonomy'
import { pageMeta } from '@/lib/seo'
import { absoluteUrl, formatDate } from '@/lib/site'
import WalkthroughCard from '@/walkthroughs/WalkthroughCard'
import type { App, Article, Guide, Walkthrough } from '@/payload-types'
import { asGuideData, getGuide, getGuides, vendorsOf } from '@/guides/data'
import { guideMetaDescription, guideSeoTitle, reachableNextSteps, toPublicGuide, updatedDate } from '@/guides/public'
import { guideLd } from '@/guides/ld'
import { fill } from '@/guides/template'
import { getGuideScene } from '@/guides/scenes'
import { trademarkLine } from '@/guides/vendors'
import { NEW_CATEGORIES, isNewCategory } from '@/lib/newCategories'
import { DIFFICULTY_LABELS, GUIDE_CATEGORIES, GUIDE_TYPE_LABELS, type GuideCategory } from '@/guides/types'
import GuideClient from '@/guides/components/GuideClient'
import { TopAd, SidebarAd, EndAd } from '@/components/ads/PageAds'
import GuideCard from '@/guides/components/GuideCard'
import UsefulVote from '@/components/engage/UsefulVote'
import NewsletterSignup from '@/components/newsletter/NewsletterSignup'
import ItemEngage from '@/components/engage/ItemEngage'
import Badges, { isNew } from '@/components/engage/Badges'
import Inline from '@/guides/components/Inline'
import '@/guides/guides.css'

type P = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const g = await getGuide((await params).slug)
  if (!g) return {}
  const planned = g.status !== 'published'
  return pageMeta({
    title: guideSeoTitle(g.title),
    fullTitle: g.meta?.title,
    description: g.meta?.description || (planned ? `A step-by-step setup guide for ${g.title} is on the way.` : guideMetaDescription(g.title, g.timeMinutes)),
    path: `/guides/${g.slug}`,
    image: g.meta?.image,
    kicker: 'Setup guide',
    type: 'article',
    publishedTime: g.publishedAt ?? g.createdAt,
    modifiedTime: updatedDate(asGuideData(g)),
    noindex: planned,
    markdown: !planned,
  })
}

export default async function GuidePage({ params }: P) {
  const doc = await getGuide((await params).slug)
  if (!doc) notFound()
  const vendors = vendorsOf(doc)
  const primary = vendors[0]
  const crumbs = [{ name: 'Guides', href: '/guides' }, ...(primary ? [{ name: primary.name, href: `/guides/vendor/${primary.slug}` }] : []), { name: doc.title, href: `/guides/${doc.slug}` }]
  const cat = GUIDE_CATEGORIES[doc.category as GuideCategory]

  if (doc.status !== 'published') {
    return (
      <div className="wrap">
        <header className="page-head">
          <Breadcrumbs items={crumbs} />
          <span className="eyebrow">{cat} · Coming soon</span>
          <h1>{doc.title}</h1>
          <p className="lede">This setup guide is on the way. In the meantime, see the guides that are ready.</p>
          <p><Link href="/guides" className="btn ghost sm">All setup guides →</Link></p>
        </header>
      </div>
    )
  }

  const reachable = new Set((await getGuides({ includePlanned: true })).map((x) => x.slug))
  const pub = toPublicGuide(asGuideData(doc))
  const g = { ...pub, nextSteps: reachableNextSteps(pub.nextSteps, reachable) }
  const scene = getGuideScene(doc.sceneSlug)
  const url = absoluteUrl(`/guides/${g.slug}`)
  const vars = g.variables ?? []
  const modified = updatedDate(g)
  const vendorNames = vendors.map((v) => v.name)
  const tools = objs<App>(doc.relatedApps).filter((a) => a.status === 'live' || a.status === 'beta')
  const walks = objs<Walkthrough>(doc.relatedWalkthroughs).filter((w) => w.status !== 'planned')
  const articles = objs<Article>(doc.relatedArticles).filter((a) => a._status === 'published')
  const sheets = (doc.relatedCheatSheets ?? []).map((slug) => ({ slug, title: CHEATSHEETS.find((c) => c.slug === slug)?.title ?? slug.replace(/-/g, ' ') }))
  const more = objs<Guide>(doc.relatedGuides).filter((x) => x.status === 'published' || x.status === 'planned')
  const sources = [...new Map(g.steps.flatMap((s) => s.sources ?? []).map((s) => [s.url, s])).values()]

  const toc = [
    { id: 'before-you-start', text: 'Before you start' },
    ...(scene ? [{ id: 'what-youll-build', text: 'What you’ll build' }] : []),
    ...(vars.length ? [{ id: 'your-values', text: 'Your values' }] : []),
    { id: 'steps', text: `Steps (${g.steps.length})` },
    ...(g.finalChecks ? [{ id: 'final-checks', text: 'Final checks' }] : []),
    ...(g.goodLooksLike?.length ? [{ id: 'what-good-looks-like', text: 'What good looks like' }] : []),
    ...(g.lockout?.undo ? [{ id: 'undo-lockout', text: 'Undo a lock-out' }] : []),
    ...(g.teardown ? [{ id: 'tidy-up', text: 'Tidy up and costs' }] : []),
    ...(g.faqs?.length ? [{ id: 'faqs', text: 'Questions people ask' }] : []),
    ...(sources.length ? [{ id: 'sources', text: 'Sources' }] : []),
  ]

  return (
    <div className="wrap gd-page">
      <JsonLd data={{ '@context': 'https://schema.org', '@graph': guideLd(g, { vendorNames }) }} />
      <header className="page-head">
        <Breadcrumbs items={crumbs} />
        <span className="eyebrow">{cat}</span>
        <h1>{g.title}</h1>
        <p className="lede">{g.outcome}</p>
        <ul className="gd-meta" aria-label="About this guide">
          <li><b>{DIFFICULTY_LABELS[g.difficulty]}</b></li>
          <li>About {g.timeMinutes} minutes</li>
          <li>{g.costNote}</li>
          {g.worksWith && <li>Works with {g.worksWith}</li>}
          <li className="muted">{GUIDE_TYPE_LABELS[g.guideType]}</li>
        </ul>
        <p className="updated-line"><span className="updated-pill">Updated <time dateTime={modified}>{formatDate(modified)}</time></span></p>
        <div className="item-actions"><Badges pick={doc.editorsPick} note={doc.editorsPickNote} isNew={isNew(doc.publishedAt ?? doc.createdAt)} /><ItemEngage itemType="guide" slug={doc.slug} title={doc.title} /></div>
        {isNewCategory(doc.category) && <p className="muted"><Link href={NEW_CATEGORIES[doc.category].hub}>{NEW_CATEGORIES[doc.category].hubText} →</Link></p>}
      </header>

      <div className="with-aside gd-layout">
      <div className="gd-content">
      <InShort text={g.inShort} />
      <KeyPoints items={g.keyPoints} />
      <TopAd pageType="guide" />

      <section className="gd-before" aria-labelledby="before-you-start">
        <h2 className="sub" id="before-you-start">Before you start</h2>
        {!!g.prerequisites?.length && <ul>{g.prerequisites.map((p, i) => <li key={i}><Inline text={fill(p.item, vars)} /></li>)}</ul>}
        <dl className="gd-facts">
          {g.licences && <><dt>Licences</dt><dd>{fill(g.licences, vars)}</dd></>}
          {!!g.roles?.length && <><dt>Roles (least privilege)</dt><dd>{g.roles.map((r) => fill(r.role, vars)).join(', ')}</dd></>}
          {g.blastRadius && <><dt>What it changes</dt><dd>{fill(g.blastRadius, vars)}</dd></>}
        </dl>
        {g.productionWarning && <p className="callout warning"><strong>If this is production</strong><Inline text={fill(g.productionWarning, vars)} /></p>}
        {g.lockout?.beforeYouStart && <p className="callout warning"><strong>Before you start: don’t lock yourself out</strong><Inline text={fill(g.lockout.beforeYouStart, vars)} /> <a href="#undo-lockout">How to undo a lock-out ↓</a></p>}
      </section>

      <GuideClient guide={g} scene={scene} url={url} />

      <div className="gd-after">
        {g.finalChecks && (
          <section aria-labelledby="final-checks"><h2 className="sub" id="final-checks">Final checks</h2><p><Inline text={fill(g.finalChecks, vars)} /></p></section>
        )}
        {!!g.goodLooksLike?.length && (
          <section aria-labelledby="what-good-looks-like"><h2 className="sub" id="what-good-looks-like">What good looks like</h2><ul className="gd-good">{g.goodLooksLike.map((x, i) => <li key={i}><Inline text={fill(x.item, vars)} /></li>)}</ul></section>
        )}
        {g.lockout?.undo && (
          <section aria-labelledby="undo-lockout"><h2 className="sub" id="undo-lockout">How to undo if you lock yourself out</h2><p className="callout warning"><Inline text={fill(g.lockout.undo, vars)} /></p></section>
        )}
        {g.teardown && (
          <section aria-labelledby="tidy-up"><h2 className="sub" id="tidy-up">Tidy up and costs</h2><p><Inline text={fill(g.teardown, vars)} /></p></section>
        )}
        {!!g.nextSteps?.length && (
          <section aria-labelledby="next-steps"><h2 className="sub" id="next-steps">Next steps</h2><ul>{g.nextSteps.map((n, i) => <li key={i}><Link href={n.href}>{n.label}</Link></li>)}</ul></section>
        )}
        {!!g.faqs?.length && (
          <section aria-labelledby="faqs"><h2 className="sub" id="faqs">Questions people ask</h2><Faq items={g.faqs} /></section>
        )}
        {sources.length > 0 && (
          <section aria-labelledby="sources"><h2 className="sub" id="sources">Sources</h2><ul className="gd-source-list">{sources.map((s) => <li key={s.url}><a href={s.url} rel="noopener" target="_blank">{s.title}</a></li>)}</ul></section>
        )}
        <UsefulVote itemType="guide" itemId={doc.slug} />
        <NewsletterSignup id="guide-end" />
        <EndAd pageType="guide" />
        {tools.length > 0 && (
          <section aria-labelledby="tools"><h2 className="sub" id="tools">Tools for this</h2><div className="grid">{tools.map((a) => <AppCard key={a.id} app={a} />)}</div></section>
        )}
        {walks.length > 0 && (
          <section aria-labelledby="walkthroughs"><h2 className="sub" id="walkthroughs">See how it works</h2><div className="wt-grid">{walks.map((w) => <WalkthroughCard key={w.id} w={w} />)}</div></section>
        )}
        {articles.length > 0 && (
          <section aria-labelledby="reading"><h2 className="sub" id="reading">Related reading</h2><div className="grid">{articles.map((a) => <ArticleCard key={a.id} article={a} />)}</div></section>
        )}
        {more.length > 0 && (
          <section aria-labelledby="more-guides"><h2 className="sub" id="more-guides">Related guides</h2><div className="grid">{more.map((m) => <GuideCard key={m.id} g={m} />)}</div></section>
        )}
        {vendors.length > 0 && <p className="muted gd-trademark">{vendors.map((v) => v.trademarkNote || trademarkLine(v.name, doc.product && (v.products ?? []).some((p) => p.name === doc.product) ? [doc.product] : [])).join(' ')}</p>}
      </div>
      </div>
      <aside className="gd-side" aria-label="About this guide">
        <nav className="toc" aria-label="On this page">
          <h2>On this page</h2>
          <ol>{toc.map((t) => <li key={t.id}><a href={`#${t.id}`}>{t.text}</a></li>)}</ol>
        </nav>
        <SidebarAd pageType="guide" />
        {tools.length > 0 && (
          <nav className="toc gd-side-tools" aria-labelledby="side-tools"><h2 id="side-tools">Free tools for this</h2>
            <ul>{tools.map((a) => <li key={a.id}><Link prefetch={false} href={`/apps/${a.slug}`}><span className="gd-glyph" aria-hidden="true">{a.icon || '⌘'}</span><span><b>{a.name}</b><small>{a.tagline}</small></span></Link></li>)}</ul>
          </nav>
        )}
        {sheets.length > 0 && (
          <section className="toc" aria-labelledby="cheat-sheets"><h2 id="cheat-sheets">Cheat sheets</h2><ul>{sheets.map((c) => <li key={c.slug}><Link href={`/cheat-sheets/${c.slug}`}>{c.title}</Link></li>)}</ul></section>
        )}
        <div className="share-block" style={{ marginTop: 0 }}>
          <p>Share this guide</p>
          <ShareBar title={g.title} url={url} compact />
        </div>
      </aside>
      </div>
    </div>
  )
}
