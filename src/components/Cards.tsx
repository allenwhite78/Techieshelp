import Link from './Link'
import ArticleArt from './ArticleArt'
import Image from 'next/image'
import type { App, Article, Category, Media, Tag } from '@/payload-types'
import { formatDate } from '@/lib/site'
import Badges, { isNew } from '@/components/engage/Badges'

const STATUS: Record<string, { cls: string; label: string }> = {
  live: { cls: 'live', label: 'Live' },
  beta: { cls: 'beta', label: 'Beta' },
  'coming-soon': { cls: 'soon', label: 'In development' },
  planned: { cls: 'soon', label: 'Planned' },
}

export function StatusChip({ status }: { status: App['status'] }) {
  const s = STATUS[status] ?? STATUS['coming-soon']
  return <span className={`chip ${s.cls}`}>{s.label}</span>
}

export function AppCard({ app, big }: { app: App; big?: boolean }) {
  const cat = (app.categories ?? []).find((c): c is Category => typeof c === 'object')
  const tags = (app.tags ?? []).filter((t): t is Tag => typeof t === 'object')
  return (
    <article className={`card app-card reveal ${big ? 'feature-big' : ''}`} data-accent={app.accent ?? 'cyan'}>
      <div className="top">
        <div className="app-glyph" aria-hidden="true">{app.icon || '⌘'}</div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'end' }}>
          {app.sponsorship?.isSponsored && <span className="chip sponsored">{app.sponsorship.label || 'Sponsored'}</span>}
          <Badges pick={app.editorsPick} note={app.editorsPickNote} isNew={isNew(app.liveAt)} />
          <StatusChip status={app.status} />
        </div>
      </div>
      <h3>
        <Link prefetch={false} href={`/apps/${app.slug}`} className="card-link">{app.name}</Link>
      </h3>
      <p>{app.tagline}</p>
      <div className="meta">
        {cat && <Link prefetch={false} href={`/topics/${cat.slug}`} className="chip topic" data-accent={cat.accent ?? 'cyan'}>{cat.name}</Link>}
        {tags.slice(0, 2).map((t) => <Link prefetch={false} key={t.id} href={`/tags/${t.slug}`} className="chip tag">#{t.slug}</Link>)}
      </div>
    </article>
  )
}

export function ArticleCard({ article }: { article: Article }) {
  const hero = typeof article.heroImage === 'object' ? (article.heroImage as Media | null) : null
  const cats = (article.categories ?? []).filter((c): c is Category => typeof c === 'object')
  const accent = cats[0]?.accent ?? 'violet'
  return (
    <article className="card article-card reveal" data-accent={accent}>
      <div className="thumb">
        {hero?.url ? (
          <Image src={hero.sizes?.card?.url || hero.url} alt={hero.alt} width={960} height={540} />
        ) : (
          // A generated picture per article (decorative, aria-hidden), in the topic's colour with its icon.
          <div className="thumb-gen"><ArticleArt seed={article.slug ?? String(article.id)} icon={cats[0]?.icon} /></div>
        )}
      </div>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {article.sponsorship?.isSponsored && <span className="chip sponsored">{article.sponsorship.label || 'Sponsored'}</span>}
        <Badges pick={article.editorsPick} note={article.editorsPickNote} isNew={isNew(article.publishedAt)} />
        {cats.slice(0, 2).map((c) => <Link prefetch={false} className="chip topic" data-accent={c.accent ?? 'cyan'} key={c.id} href={`/topics/${c.slug}`}>{c.name}</Link>)}
      </div>
      <h3>
        <Link prefetch={false} href={`/articles/${article.slug}`} className="card-link">{article.title}</Link>
      </h3>
      <p>{article.excerpt}</p>
      <div className="meta">
        <time dateTime={article.publishedAt ?? undefined}>{formatDate(article.publishedAt)}</time>
        {article.readingTime ? <span>· {article.readingTime} min read</span> : null}
      </div>
    </article>
  )
}
