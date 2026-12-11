import { Fragment } from 'react'
import Badges, { isNew } from '@/components/engage/Badges'
import ItemEngage from '@/components/engage/ItemEngage'
import UsefulVote from '@/components/engage/UsefulVote'
import type { Metadata } from 'next'
import Image from 'next/image'
import Link from '../../../../components/Link'
import { notFound } from 'next/navigation'
import AdSlot from '@/components/AdSlot'
import Breadcrumbs from '@/components/Breadcrumbs'
import JsonLd from '@/components/JsonLd'
import RichText from '@/components/RichText'
import { AppCard, ArticleCard } from '@/components/Cards'
import CrossLinks from '@/components/CrossLinks'
import { AuthorBox, Avatar, Faq, InShort, SponsorDisclosure } from '@/components/Blocks'
import { TagChips, TopicChips } from '@/components/Taxonomy'
import ShareBar from '@/components/ShareBar'
import { absoluteUrl } from '@/lib/site'
import { getArticle } from '@/lib/data'
import { extractToc, headingIds, splitByH2 } from '@/lib/lexical'
import { adjacentArticles, ids, objs, relatedApps, relatedArticles } from '@/lib/taxonomy'
import { pinsFor } from '@/lib/articlePins'
import { articleLd, faqLd, pageMeta } from '@/lib/seo'
import { formatDate } from '@/lib/site'
import { contentDate } from '@/lib/contentDate'
import type { App, Author, Category, Media, Tag } from '@/payload-types'

type P = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const a = await getArticle((await params).slug)
  if (!a) return {}
  const author = typeof a.author === 'object' ? (a.author as Author) : null
  return pageMeta({
    title: a.title,
    fullTitle: a.meta?.title,
    description: a.meta?.description || a.excerpt,
    path: `/articles/${a.slug}`,
    image: a.meta?.image || a.heroImage,
    kicker: 'Article',
    type: 'article',
    publishedTime: a.publishedAt,
    modifiedTime: contentDate(a),
    authors: author ? [author.name] : undefined,
    markdown: true,
  })
}

export default async function ArticlePage({ params }: P) {
  const a = await getArticle((await params).slug)
  if (!a) notFound()
  const author = typeof a.author === 'object' ? (a.author as Author) : null
  const cats = objs<Category>(a.categories)
  const tags = objs<Tag>(a.tags)
  const catIds = ids(a.categories)
  const tagIds = ids(a.tags)
  const primary = cats[0]
  const hero = typeof a.heroImage === 'object' ? (a.heroImage as Media | null) : null
  const toc = extractToc(a.content)
  const explainer = a.layout === 'explainer'
  const cites = explainer ? (a.citations ?? []) : []
  // An ad break that ends a panel is shown between panels, never inside one.
  const parts = explainer ? splitByH2(a.content) : { intro: null, panels: [] }
  const panelsOut = parts.panels.map((d) => {
    const kids = (d as { root: { children: { type?: string; fields?: { blockType?: string } }[] } }).root.children
    const last = kids[kids.length - 1]
    const adAfter = last?.type === 'block' && last.fields?.blockType === 'adBreak'
    return { body: adAfter ? { root: { ...(d as { root: object }).root, children: kids.slice(0, -1) } } : d, adAfter }
  })
  const headingMap = explainer ? (headingIds(a.content) as Map<unknown, string>) : undefined

  const [tools, more, adj, pins] = await Promise.all([
    relatedApps({ tagIds, catIds, pinned: objs<App>(a.relatedApps), limit: 2 }),
    relatedArticles({ excludeId: a.id, tagIds, catIds, limit: 3 }),
    adjacentArticles(a),
    pinsFor(a.id, a.title),
  ])
  const modified = contentDate(a)

  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      { ...articleLd(a), keywords: tags.map((t) => t.name).join(', ') || undefined, articleSection: primary?.name, about: cats.map((c) => ({ '@type': 'Thing', name: c.name, url: absoluteUrl(`/topics/${c.slug}`) })), mentions: tags.length ? tags.map((t) => ({ '@type': 'Thing', name: t.name })) : undefined },
      faqLd(a.faqs, absoluteUrl(`/articles/${a.slug}`)),
    ].filter(Boolean),
  }

  return (
    <article className="wrap" data-accent={primary?.accent ?? 'cyan'}>
      <JsonLd data={ld} />
      <header className="article-head">
        <Breadcrumbs
          items={[
            { name: 'Articles', href: '/articles' },
            ...(primary ? [{ name: primary.name, href: `/topics/${primary.slug}` }] : []),
            { name: a.title, href: `/articles/${a.slug}` },
          ]}
        />
        {(a.editorsPick || isNew(a.publishedAt)) && <div className="badge-row"><Badges pick={a.editorsPick} note={a.editorsPickNote} isNew={isNew(a.publishedAt)} /></div>}
        <h1>{a.title}</h1>
        {a.inShort && <p className="excerpt">{a.excerpt}</p>}
        <div className="byline">
          {author && <Avatar author={author} />}
          <span>
            {author && <>By <b><Link href="/about" rel="author">{author.name}</Link></b>{author.role ? ` · ${author.role}` : ''}<br /></>}
            <time dateTime={a.publishedAt ?? undefined}>{formatDate(a.publishedAt)}</time>
             · Updated <time dateTime={modified}>{formatDate(modified)}</time>
            {a.readingTime ? ` · ${a.readingTime} min read` : ''}
          </span>
        </div>
        <div style={{ marginTop: 16, display: 'grid', gap: 12 }}>
          <TopicChips items={cats} />
          <div className="item-actions">
            <ShareBar title={a.title} url={absoluteUrl(`/articles/${a.slug}`)} compact />
            <ItemEngage itemType="article" slug={a.slug ?? ''} title={a.title} />
          </div>
        </div>
      </header>

      <SponsorDisclosure s={a.sponsorship} />
      {hero?.url && (
        <figure className="hero-img">
          <Image src={hero.url} alt={hero.alt} width={hero.width ?? 1600} height={hero.height ?? 900} priority sizes="(max-width: 1200px) 100vw, 1200px" />
        </figure>
      )}

      <div className="with-aside">
        <div>
          <AdSlot pageType="article" position="top" categoryIds={catIds} className="slot-pad" />
          <InShort text={a.inShort || a.excerpt} />
          <CrossLinks label="Try it" items={objs<App>(a.relatedApps).filter((t) => t.status === 'live' || t.status === 'beta').slice(0, 2).map((t) => ({ href: `/apps/${t.slug}`, title: t.name, note: t.tagline }))} />
          <CrossLinks label="Step-by-step guide" items={pins.guides.slice(0, 2)} />
          <CrossLinks label="Cheat sheet" items={pins.sheets.slice(0, 2)} />
          {!!a.keyTakeaways?.length && (
            <section className="tldr" aria-labelledby="tldr">
              <h2 id="tldr">Key takeaways</h2>
              <ul>{a.keyTakeaways.map((k) => <li key={k.id}>{k.point}</li>)}</ul>
            </section>
          )}
          {explainer ? (
            <div className="prose explainer">
              {parts.intro ? <RichText data={parts.intro} ctx={{ categoryIds: catIds, citations: cites.length }} ids={headingMap} /> : null}
              {panelsOut.map((p, i) => (
                <Fragment key={i}>
                  <section className="xp-panel">
                    <RichText data={p.body} ctx={{ categoryIds: catIds, citations: cites.length }} ids={headingMap} />
                  </section>
                  {p.adAfter && <AdSlot pageType="article" position="inline" categoryIds={catIds} className="slot-pad" />}
                </Fragment>
              ))}
            </div>
          ) : (
            <div className="prose">
              <RichText data={a.content} ctx={{ categoryIds: catIds }} />
            </div>
          )}
          {explainer && cites.length > 0 && (
            <section className="xp-sources" aria-labelledby="sources">
              <h2 className="sub" id="sources">Sources</h2>
              <ol>
                {cites.map((c, i) => (
                  <li key={i} id={`cite-${i + 1}`}>
                    <a href={c.url} rel="noopener" target="_blank">{c.title}</a>
                    {c.publisher && <span className="muted"> · {c.publisher}</span>}
                  </li>
                ))}
              </ol>
            </section>
          )}
          {!!a.faqs?.length && (
            <>
              <h2 className="sub" id="faqs">FAQs</h2>
              <Faq items={a.faqs} />
            </>
          )}
          <UsefulVote itemType="article" itemId={a.slug ?? ''} />
          <div style={{ marginTop: 32 }}><TagChips items={tags} label /></div>
          <div className="share-block">
            <p>Know someone who’d find this useful?</p>
            <ShareBar title={a.title} url={absoluteUrl(`/articles/${a.slug}`)} />
          </div>
          <AdSlot pageType="article" position="end" categoryIds={catIds} className="slot-pad" />
          {author && <div style={{ marginTop: 32 }}><AuthorBox author={author} /></div>}
          {(adj.prev || adj.next) && (
            <nav className="prevnext" aria-label="More articles">
              {adj.prev && <Link href={`/articles/${adj.prev.slug}`} rel="prev"><small>← Previous</small>{adj.prev.title}</Link>}
              {adj.next && <Link href={`/articles/${adj.next.slug}`} rel="next" className="next"><small>Next →</small>{adj.next.title}</Link>}
            </nav>
          )}
        </div>
        <aside>
          {toc.length > 1 && (
            <nav className="toc" aria-label="On this page">
              <h2>On this page</h2>
              <ol>{toc.map((t) => <li key={t.id} className={t.level === 3 ? 'l3' : ''}><a href={`#${t.id}`}>{t.text}</a></li>)}</ol>
            </nav>
          )}
          {tools.map((app) => <AppCard key={app.id} app={app} />)}
          <AdSlot pageType="article" position="sidebar" categoryIds={catIds} />
        </aside>
      </div>

      {more.length > 0 && (
        <section className="section" style={{ paddingBottom: 0 }}>
          <div className="section-head"><h2>Keep reading</h2>{primary && <Link href={`/topics/${primary.slug}`} className="link-arrow">More on {primary.name} →</Link>}</div>
          <div className="grid">{more.map((m) => <ArticleCard key={m.id} article={m} />)}</div>
        </section>
      )}
    </article>
  )
}
