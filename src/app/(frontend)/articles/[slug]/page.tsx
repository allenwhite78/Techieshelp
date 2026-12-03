import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import AdSlot from '@/components/AdSlot'
import JsonLd from '@/components/JsonLd'
import RichText from '@/components/RichText'
import { AppCard, ArticleCard } from '@/components/Cards'
import { AuthorBox, Avatar, Faq, SponsorDisclosure } from '@/components/Blocks'
import { getArticle, getArticles } from '@/lib/data'
import { extractToc } from '@/lib/lexical'
import { articleLd, breadcrumbLd, faqLd, pageMeta } from '@/lib/seo'
import { formatDate } from '@/lib/site'
import type { App, Author, Category, Media } from '@/payload-types'

type P = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const a = await getArticle((await params).slug)
  if (!a) return {}
  const author = typeof a.author === 'object' ? (a.author as Author) : null
  return pageMeta({
    title: a.meta?.title || a.title,
    description: a.meta?.description || a.excerpt,
    path: `/articles/${a.slug}`,
    image: a.meta?.image || a.heroImage,
    kicker: 'Article',
    type: 'article',
    publishedTime: a.publishedAt,
    modifiedTime: a.updatedAt,
    authors: author ? [author.name] : undefined,
  })
}

export default async function ArticlePage({ params }: P) {
  const a = await getArticle((await params).slug)
  if (!a) notFound()
  const author = typeof a.author === 'object' ? (a.author as Author) : null
  const cats = (a.categories ?? []).filter((c): c is Category => typeof c === 'object')
  const catIds = cats.map((c) => c.id)
  const hero = typeof a.heroImage === 'object' ? (a.heroImage as Media | null) : null
  const apps = (a.relatedApps ?? []).filter((x): x is App => typeof x === 'object' && x?._status === 'published')
  const toc = extractToc(a.content)
  const more = await getArticles({ limit: 3, exclude: a.id, category: catIds[0] })
  const updated = a.updatedAt && a.publishedAt && new Date(a.updatedAt).getTime() - new Date(a.publishedAt).getTime() > 86400000

  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      articleLd(a),
      breadcrumbLd([{ name: 'Home', path: '/' }, { name: 'Articles', path: '/articles' }, { name: a.title, path: `/articles/${a.slug}` }]),
      faqLd(a.faqs),
    ].filter(Boolean),
  }

  return (
    <article className="wrap" data-accent={cats[0]?.accent ?? 'cyan'}>
      <JsonLd data={ld} />
      <header className="article-head">
        <nav className="crumbs" aria-label="Breadcrumb">
          <Link href="/">home</Link>/<Link href="/articles">articles</Link>
          {cats[0] && <>/<Link href={`/topics/${cats[0].slug}`}>{cats[0].slug}</Link></>}
        </nav>
        <h1>{a.title}</h1>
        <p className="excerpt">{a.excerpt}</p>
        <div className="byline">
          {author && <Avatar author={author} />}
          <span>
            {author && <>By <b><Link href="/about" rel="author">{author.name}</Link></b>{author.role ? ` · ${author.role}` : ''}<br /></>}
            <time dateTime={a.publishedAt ?? undefined}>{formatDate(a.publishedAt)}</time>
            {updated && <> · Updated <time dateTime={a.updatedAt}>{formatDate(a.updatedAt)}</time></>}
            {a.readingTime ? ` · ${a.readingTime} min read` : ''}
          </span>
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
          <AdSlot slot="article-top" categoryIds={catIds} className="slot-pad" />
          {!!a.keyTakeaways?.length && (
            <section className="tldr" aria-labelledby="tldr">
              <h2 id="tldr">Key takeaways</h2>
              <ul>{a.keyTakeaways.map((k) => <li key={k.id}>{k.point}</li>)}</ul>
            </section>
          )}
          <div className="prose">
            <RichText data={a.content} ctx={{ categoryIds: catIds }} />
          </div>
          {!!a.faqs?.length && (
            <>
              <h2 className="sub">FAQs</h2>
              <Faq items={a.faqs} />
            </>
          )}
          <AdSlot slot="article-end" categoryIds={catIds} className="slot-pad" />
          {author && <div style={{ marginTop: 40 }}><AuthorBox author={author} /></div>}
          {!!a.tags?.length && (
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 24 }}>
              {a.tags.map((t) => <span className="chip" key={t}>#{t}</span>)}
            </div>
          )}
        </div>
        <aside>
          {toc.length > 1 && (
            <nav className="toc" aria-label="On this page">
              <h2>On this page</h2>
              <ol>{toc.map((t) => <li key={t.id} className={t.level === 3 ? 'l3' : ''}><a href={`#${t.id}`}>{t.text}</a></li>)}</ol>
            </nav>
          )}
          {apps.map((app) => <AppCard key={app.id} app={app} />)}
          <AdSlot slot="article-sidebar" categoryIds={catIds} variant="sidebar" />
        </aside>
      </div>

      {more.docs.length > 0 && (
        <section className="section" style={{ paddingBottom: 0 }}>
          <div className="section-head"><h2>Keep reading</h2></div>
          <div className="grid">{more.docs.map((m) => <ArticleCard key={m.id} article={m} />)}</div>
        </section>
      )}
    </article>
  )
}
