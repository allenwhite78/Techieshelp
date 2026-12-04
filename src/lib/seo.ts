import type { Metadata } from 'next'
import type { App, Article, Author, Media } from '@/payload-types'
import { absoluteUrl, siteUrl } from './site'

const mediaUrl = (m: unknown): string | undefined => {
  if (!m || typeof m !== 'object') return undefined
  const media = m as Media
  const u = media.sizes?.og?.url || media.url
  return u ? (u.startsWith('http') ? u : absoluteUrl(u)) : undefined
}

export const ogImage = (title: string, kicker?: string) =>
  absoluteUrl(`/og?title=${encodeURIComponent(title)}${kicker ? `&kicker=${encodeURIComponent(kicker)}` : ''}`)

export function pageMeta(opts: {
  title: string
  /** A full title from the SEO tab: used as-is, without the site-name suffix added again. */
  fullTitle?: string | null
  description: string
  path: string
  image?: unknown
  kicker?: string
  type?: 'website' | 'article'
  publishedTime?: string | null
  modifiedTime?: string | null
  authors?: string[]
  noindex?: boolean
}): Metadata {
  const img = mediaUrl(opts.image) ?? ogImage(opts.title, opts.kicker)
  const full = opts.fullTitle?.trim()
  return {
    title: full ? { absolute: full } : opts.title,
    description: opts.description,
    alternates: { canonical: absoluteUrl(opts.path) },
    robots: opts.noindex ? { index: false, follow: true } : undefined,
    openGraph: {
      type: opts.type ?? 'website',
      url: absoluteUrl(opts.path),
      title: opts.title,
      description: opts.description,
      siteName: 'Techies Help',
      images: [{ url: img, width: 1200, height: 630 }],
      locale: 'en_GB',
      ...(opts.type === 'article'
        ? { publishedTime: opts.publishedTime ?? undefined, modifiedTime: opts.modifiedTime ?? undefined, authors: opts.authors }
        : {}),
    },
    twitter: { card: 'summary_large_image', title: opts.title, description: opts.description, images: [img] },
  }
}

export const orgId = `${siteUrl}/#organization`
export const siteId = `${siteUrl}/#website`
export const personId = `${siteUrl}/about#person`

export function personLd(a: Author) {
  return {
    '@type': 'Person',
    '@id': personId,
    name: a.name,
    jobTitle: a.role ?? undefined,
    description: a.bio || a.shortBio || undefined,
    url: absoluteUrl('/about'),
    image: mediaUrl(a.avatar),
    knowsAbout: a.expertise ?? undefined,
    sameAs: (a.links ?? []).map((l) => l.url),
  }
}

export function siteLd(name: string, description: string) {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': orgId,
        name,
        url: siteUrl,
        logo: absoluteUrl('/icon.svg'),
        description,
      },
      {
        '@type': 'WebSite',
        '@id': siteId,
        url: siteUrl,
        name,
        description,
        publisher: { '@id': orgId },
        inLanguage: 'en-GB',
        potentialAction: {
          '@type': 'SearchAction',
          target: { '@type': 'EntryPoint', urlTemplate: `${siteUrl}/search?q={search_term_string}` },
          'query-input': 'required name=search_term_string',
        },
      },
    ],
  }
}

export const breadcrumbLd = (items: { name: string; path: string }[]) => ({
  '@type': 'BreadcrumbList',
  itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, item: absoluteUrl(it.path) })),
})

export const faqLd = (faqs?: { question: string; answer: string }[] | null) =>
  faqs?.length
    ? {
        '@type': 'FAQPage',
        mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.question, acceptedAnswer: { '@type': 'Answer', text: f.answer } })),
      }
    : null

export function articleLd(a: Article) {
  const author = typeof a.author === 'object' ? (a.author as Author) : null
  return {
    '@type': 'TechArticle',
    '@id': `${absoluteUrl(`/articles/${a.slug}`)}#article`,
    headline: a.title,
    description: a.meta?.description || a.excerpt,
    image: mediaUrl(a.meta?.image) ?? mediaUrl(a.heroImage) ?? ogImage(a.title),
    datePublished: a.publishedAt ?? a.createdAt,
    dateModified: a.updatedAt,
    author: author ? { '@type': 'Person', '@id': personId, name: author.name, url: absoluteUrl('/about') } : undefined,
    publisher: { '@id': orgId },
    mainEntityOfPage: absoluteUrl(`/articles/${a.slug}`),
    keywords: a.tags?.join(', '),
    abstract: a.keyTakeaways?.map((k) => k.point).join(' '),
    isAccessibleForFree: true,
    ...(a.sponsorship?.isSponsored ? { sponsor: { '@type': 'Organization', name: typeof a.sponsorship.sponsor === 'object' ? a.sponsorship.sponsor?.name : undefined } } : {}),
  }
}

export function appLd(app: App) {
  return {
    '@type': 'WebApplication',
    '@id': `${absoluteUrl(`/apps/${app.slug}`)}#app`,
    name: app.name,
    description: app.summary,
    url: absoluteUrl(`/apps/${app.slug}`),
    applicationCategory: 'DeveloperApplication',
    operatingSystem: 'Any (web browser)',
    isAccessibleForFree: true,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'GBP' },
    featureList: app.features?.map((f) => f.title),
    audience: app.audience ? { '@type': 'Audience', audienceType: app.audience } : undefined,
    publisher: { '@id': orgId },
    dateModified: app.updatedAt,
  }
}

export const howToLd = (app: App) =>
  app.howTo?.length
    ? {
        '@type': 'HowTo',
        name: `How to use ${app.name}`,
        step: app.howTo.map((s, i) => ({ '@type': 'HowToStep', position: i + 1, name: s.step, text: s.detail || s.step })),
      }
    : null
