import Link from 'next/link'
import type { Category, Tag } from '@/payload-types'

/** Category chips (link to /topics/<slug>). */
export function TopicChips({ items, label = false }: { items: Category[]; label?: boolean }) {
  if (!items.length) return null
  return (
    <div className="chips">
      {label && <span className="chips-label">Topics</span>}
      {items.map((c) => (
        <Link key={c.id} href={`/topics/${c.slug}`} className="chip topic" data-accent={c.accent ?? 'cyan'}>
          {c.icon ? <span aria-hidden="true">{c.icon}</span> : null}
          {c.name}
        </Link>
      ))}
    </div>
  )
}

/** Tag chips (link to /tags/<slug>). */
export function TagChips({ items, label = false }: { items: Tag[]; label?: boolean }) {
  if (!items.length) return null
  return (
    <div className="chips">
      {label && <span className="chips-label">Tags</span>}
      {items.map((t) => (
        <Link key={t.id} href={`/tags/${t.slug}`} className="chip tag" rel="tag">
          #{t.slug}
        </Link>
      ))}
    </div>
  )
}

/** Grid of topic tiles with counts — used on /topics and the homepage. */
export function TopicGrid({ topics }: { topics: (Category & { apps: number; articles: number })[] }) {
  return (
    <div className="topic-grid">
      {topics.map((t) => (
        <Link key={t.id} href={`/topics/${t.slug}`} className="topic-tile" data-accent={t.accent ?? 'cyan'}>
          <span className="topic-icon" aria-hidden="true">{t.icon || '◆'}</span>
          <span className="topic-name">{t.name}</span>
          <span className="topic-count">
            {t.apps > 0 && `${t.apps} tool${t.apps === 1 ? '' : 's'}`}
            {t.apps > 0 && t.articles > 0 && ' · '}
            {t.articles > 0 && `${t.articles} article${t.articles === 1 ? '' : 's'}`}
          </span>
        </Link>
      ))}
    </div>
  )
}

/** Weighted tag cloud — used on /tags, topic pages and listings. */
export function TagCloud({ tags }: { tags: (Tag & { apps: number; articles: number })[] }) {
  if (!tags.length) return null
  const max = Math.max(...tags.map((t) => t.apps + t.articles))
  return (
    <div className="tag-cloud">
      {tags.map((t) => {
        const n = t.apps + t.articles
        return (
          <Link key={t.id} href={`/tags/${t.slug}`} className="chip tag" style={{ fontSize: `${12 + Math.round((n / max) * 4)}px` }}>
            #{t.slug} <span className="muted">{n}</span>
          </Link>
        )
      })}
    </div>
  )
}
