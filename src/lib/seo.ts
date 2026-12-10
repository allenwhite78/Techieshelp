import type { Metadata } from 'next'
import type { App, Article, Author, Media } from '@/payload-types'
import { absoluteUrl, siteUrl } from './site'
import { contentDate } from './contentDate'
import { slugify } from './slug'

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
  /** Advertise the page's Markdown twin (`<path>.md`). */
  markdown?: boolean
  /** Other machine-readable alternates, e.g. { 'application/json': '/patch-tuesday/2027-jan.json' }. */
  alternateTypes?: Record<string, string>
}): Metadata {
  const img = mediaUrl(opts.image) ?? ogImage(opts.title, opts.kicker)
  const full = opts.fullTitle?.trim()
  return {
    title: full ? { absolute: full } : opts.title,
    description: opts.description,
    alternates: {
      canonical: absoluteUrl(opts.path),
      ...((opts.markdown || opts.alternateTypes) && !opts.noindex
        ? {
            types: {
              ...(opts.markdown ? { 'text/markdown': absoluteUrl(`${opts.path}.md`) } : {}),
              ...Object.fromEntries(Object.entries(opts.alternateTypes ?? {}).map(([t, p]) => [t, absoluteUrl(p)])),
            },
          }
        : {}),
    },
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

/** FAQPage for questions shown on the page. With `url`, each question links to its #faq-… anchor. */
export const faqLd = (faqs?: { question: string; answer: string }[] | null, url?: string) =>
  faqs?.length
    ? {
        '@type': 'FAQPage',
        ...(url ? { '@id': `${url}#faqs`, url } : {}),
        mainEntity: faqs.map((f) => ({
          '@type': 'Question',
          name: f.question,
          ...(url ? { url: `${url}#${faqAnchor(f.question)}` } : {}),
          acceptedAnswer: { '@type': 'Answer', text: f.answer },
        })),
      }
    : null

/** Stable anchor for an FAQ item (also used by the Faq component). */
export const faqAnchor = (q: string) => {
  const s = slugify(q)
  return `faq-${s.length <= 60 ? s : s.slice(0, 61).replace(/-[^-]*$/, '')}`
}

/** CollectionPage + ItemList for an index, topic or tag page. */
export function collectionLd(opts: { path: string; name: string; description?: string | null; items: { name: string; path: string }[] }) {
  const url = absoluteUrl(opts.path)
  return {
    '@type': 'CollectionPage',
    '@id': `${url}#collection`,
    url,
    name: opts.name,
    description: opts.description ?? undefined,
    inLanguage: 'en-GB',
    isPartOf: { '@id': siteId },
    publisher: { '@id': orgId },
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: opts.items.length,
      itemListElement: opts.items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, url: absoluteUrl(it.path), name: it.name })),
    },
  }
}

export function articleLd(a: Article) {
  const author = typeof a.author === 'object' ? (a.author as Author) : null
  return {
    '@type': 'TechArticle',
    '@id': `${absoluteUrl(`/articles/${a.slug}`)}#article`,
    headline: a.title,
    description: a.meta?.description || a.excerpt,
    image: mediaUrl(a.meta?.image) ?? mediaUrl(a.heroImage) ?? ogImage(a.title),
    datePublished: a.publishedAt ?? a.createdAt,
    dateModified: contentDate(a),
    author: author ? { '@type': 'Person', '@id': personId, name: author.name, url: absoluteUrl('/about') } : undefined,
    publisher: { '@id': orgId },
    mainEntityOfPage: absoluteUrl(`/articles/${a.slug}`),
    keywords: a.tags?.join(', '),
    abstract: a.keyTakeaways?.map((k) => k.point).join(' '),
    isAccessibleForFree: true,
    inLanguage: 'en-GB',
    isPartOf: { '@id': siteId },
    ...(a.layout === 'explainer' && a.citations?.length
      ? { citation: a.citations.map((c) => ({ '@type': 'CreativeWork', name: c.title, url: c.url, ...(c.publisher ? { publisher: { '@type': 'Organization', name: c.publisher } } : {}) })) }
      : {}),
    ...(a.sponsorship?.isSponsored ? { sponsor: { '@type': 'Organization', name: typeof a.sponsorship.sponsor === 'object' ? a.sponsorship.sponsor?.name : undefined } } : {}),
  }
}

/** schema.org applicationCategory from the tool's primary topic. */
const APP_CATEGORY: Record<string, string> = {
  security: 'SecurityApplication',
  'dev-utilities': 'DeveloperApplication',
  data: 'DeveloperApplication',
  ai: 'DeveloperApplication',
  sre: 'DeveloperApplication',
  iot: 'DeveloperApplication',
  architecture: 'BusinessApplication',
  leadership: 'BusinessApplication',
  itsm: 'BusinessApplication',
  'cloud-finops': 'BusinessApplication',
}

export function appLd(app: App) {
  const primary = (app.categories ?? []).find((c) => typeof c === 'object') as { slug?: string | null } | undefined
  return {
    '@type': 'WebApplication',
    '@id': `${absoluteUrl(`/apps/${app.slug}`)}#app`,
    name: app.name,
    description: app.summary,
    url: absoluteUrl(`/apps/${app.slug}`),
    applicationCategory: APP_CATEGORY[primary?.slug ?? ''] ?? 'UtilitiesApplication',
    operatingSystem: 'Any (runs in your browser)',
    browserRequirements: 'Requires JavaScript and a modern web browser',
    isAccessibleForFree: true,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'GBP' },
    featureList: app.features?.map((f) => f.title),
    audience: app.audience ? { '@type': 'Audience', audienceType: app.audience } : undefined,
    publisher: { '@id': orgId },
    isPartOf: { '@id': siteId },
    inLanguage: 'en-GB',
    datePublished: app.createdAt,
    dateModified: contentDate(app),
  }
}

export const howToLd = (app: App) =>
  app.howTo?.length
    ? {
        '@type': 'HowTo',
        name: `How to use ${app.name}`,
        step: app.howTo.map((s, i) => ({ '@type': 'HowToStep', position: i + 1, name: s.step, text: s.detail || s.step, url: `${absoluteUrl(`/apps/${app.slug}`)}#step-${i + 1}` })),
      }
    : null

/** ISO 8601 duration from milliseconds, e.g. PT1M25S. */
export const isoDuration = (ms: number) => {
  const s = Math.max(1, Math.round(ms / 1000))
  const m = Math.floor(s / 60)
  return `PT${m ? `${m}M` : ''}${s % 60 ? `${s % 60}S` : ''}`
}

/** TechArticle + LearningResource for a walkthrough page (standard §2). The transcript is the article body. */
export function walkthroughLd(w: {
  slug: string; title: string; description: string; image?: string; datePublished: string; dateModified: string
  transcript: string; teaches: string[]; level: string; timeRequiredMs: number; topic: string; category: string
}) {
  const url = absoluteUrl(`/walkthroughs/${w.slug}`)
  return {
    '@type': ['TechArticle', 'LearningResource'],
    '@id': `${url}#walkthrough`,
    headline: w.title,
    name: w.title,
    description: w.description,
    url,
    mainEntityOfPage: url,
    image: w.image ?? ogImage(w.title, 'Walkthrough'),
    articleBody: w.transcript,
    articleSection: w.category,
    learningResourceType: 'Animated walkthrough',
    teaches: w.teaches,
    educationalLevel: w.level,
    timeRequired: isoDuration(w.timeRequiredMs),
    about: { '@type': 'Thing', name: w.topic },
    inLanguage: 'en-GB',
    isAccessibleForFree: true,
    datePublished: w.datePublished,
    dateModified: w.dateModified,
    author: { '@id': orgId },
    publisher: { '@id': orgId },
    isPartOf: { '@id': siteId },
  }
}

/** Patch Tuesday month: TechArticle (author = organisation, dateModified = last real change) + Dataset for the CVE table. */
export function patchReleaseLd(r: {
  slug: string; title: string; description: string; datePublished: string; dateModified: string
  monthLabel: string; total: number; releaseDate: string
}) {
  const url = absoluteUrl(`/patch-tuesday/${r.slug}`)
  return [
    {
      '@type': 'TechArticle',
      '@id': `${url}#article`,
      headline: r.title,
      name: r.title,
      description: r.description,
      url,
      mainEntityOfPage: url,
      image: ogImage(r.title, 'Patch Tuesday'),
      articleSection: 'Patch Tuesday',
      about: [{ '@type': 'Thing', name: 'Patch Tuesday' }, { '@type': 'Thing', name: 'Microsoft security updates' }],
      inLanguage: 'en-GB',
      isAccessibleForFree: true,
      datePublished: r.datePublished,
      dateModified: r.dateModified,
      author: { '@id': orgId },
      publisher: { '@id': orgId },
      isPartOf: { '@id': siteId },
    },
    {
      '@type': 'Dataset',
      '@id': `${url}#dataset`,
      name: `Microsoft security updates, ${r.monthLabel}`,
      description: `The ${r.total.toLocaleString('en-GB')} Microsoft vulnerabilities fixed in the ${r.monthLabel} Patch Tuesday release, with severity, impact, CVSS score, exploitation status, CISA KEV listing and the KB that fixes each one.`,
      url,
      license: absoluteUrl('/patch-tuesday/about#licence'),
      isAccessibleForFree: true,
      creator: { '@id': orgId },
      publisher: { '@id': orgId },
      isBasedOn: 'https://msrc.microsoft.com/update-guide',
      temporalCoverage: r.releaseDate.slice(0, 7),
      dateModified: r.dateModified,
      inLanguage: 'en-GB',
      distribution: [
        { '@type': 'DataDownload', encodingFormat: 'text/csv', contentUrl: absoluteUrl(`/patch-tuesday/${r.slug}.csv`) },
        { '@type': 'DataDownload', encodingFormat: 'application/json', contentUrl: absoluteUrl(`/patch-tuesday/${r.slug}.json`) },
      ],
    },
  ]
}

/** Cheat sheet: TechArticle with the PDF as associatedMedia (standard §2). */
export function cheatSheetLd(c: { slug: string; title: string; description: string; datePublished: string; dateModified: string; area: string; version: string; pdf?: boolean; body: string }) {
  const url = absoluteUrl(`/cheat-sheets/${c.slug}`)
  return {
    '@type': 'TechArticle',
    '@id': `${url}#sheet`,
    headline: c.title,
    name: c.title,
    description: c.description,
    url,
    mainEntityOfPage: url,
    image: ogImage(c.title, 'Cheat sheet'),
    articleSection: c.area,
    articleBody: c.body,
    version: c.version,
    inLanguage: 'en-GB',
    isAccessibleForFree: true,
    datePublished: c.datePublished,
    dateModified: c.dateModified,
    author: { '@id': orgId },
    publisher: { '@id': orgId },
    isPartOf: { '@id': siteId },
    ...(c.pdf
      ? {
          associatedMedia: [
            { '@type': 'MediaObject', name: `${c.title} (A4 PDF)`, contentUrl: absoluteUrl(`/cheat-sheets/pdf/${c.slug}.pdf`), encodingFormat: 'application/pdf' },
            { '@type': 'MediaObject', name: `${c.title} (US Letter PDF)`, contentUrl: absoluteUrl(`/cheat-sheets/pdf/${c.slug}-letter.pdf`), encodingFormat: 'application/pdf' },
          ],
        }
      : {}),
  }
}

/** Template: CreativeWork with the licence and one MediaObject per downloadable file (standard §2). */
export function templateLd(t: {
  slug: string
  title: string
  description: string
  datePublished: string
  dateModified: string
  category: string
  version: string
  licenceUrl: string
  files: { name: string; path: string; mime: string; bytes: number }[]
  images: string[]
}) {
  const url = absoluteUrl(`/templates/${t.slug}`)
  return {
    '@type': 'CreativeWork',
    '@id': `${url}#template`,
    name: t.title,
    headline: t.title,
    description: t.description,
    url,
    mainEntityOfPage: url,
    genre: t.category,
    version: t.version,
    license: t.licenceUrl,
    isAccessibleForFree: true,
    inLanguage: 'en-GB',
    datePublished: t.datePublished,
    dateModified: t.dateModified,
    creator: { '@id': orgId },
    publisher: { '@id': orgId },
    isPartOf: { '@id': siteId },
    encodingFormat: [...new Set(t.files.map((f) => f.mime))],
    image: t.images.length ? t.images.map((p) => absoluteUrl(p)) : ogImage(t.title, 'Template'),
    associatedMedia: t.files.map((f) => ({ '@type': 'MediaObject', name: f.name, contentUrl: absoluteUrl(f.path), encodingFormat: f.mime, contentSize: `${f.bytes} B` })),
  }
}

/** Reference page: TechArticle with a DefinedTermSet of its elements or phases (standard §2). */
export function referenceLd(r: { path: string; title: string; description: string; dateModified: string; setName: string; terms: { name: string; description: string; anchor: string }[]; body: string }) {
  const url = absoluteUrl(r.path)
  const setId = `${url}#terms`
  return [
    {
      '@type': 'TechArticle',
      '@id': `${url}#article`,
      headline: r.title,
      name: r.title,
      description: r.description,
      url,
      mainEntityOfPage: url,
      image: ogImage(r.title, 'Reference'),
      articleBody: r.body,
      inLanguage: 'en-GB',
      isAccessibleForFree: true,
      dateModified: r.dateModified,
      author: { '@id': orgId },
      publisher: { '@id': orgId },
      isPartOf: { '@id': siteId },
      about: { '@id': setId },
    },
    {
      '@type': 'DefinedTermSet',
      '@id': setId,
      name: r.setName,
      url,
      hasDefinedTerm: r.terms.map((t) => ({ '@type': 'DefinedTerm', name: t.name, description: t.description, termCode: t.anchor, url: `${url}#${t.anchor}`, inDefinedTermSet: { '@id': setId } })),
    },
  ]
}
