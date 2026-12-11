import type { Metadata } from 'next'
import Link from '../../../components/Link'
import Breadcrumbs from '@/components/Breadcrumbs'
import JsonLd from '@/components/JsonLd'
import { getTemplates, isPublicTemplate } from '@/lib/data'
import { collectionLd, pageMeta } from '@/lib/seo'
import { CATEGORY_LABELS, FORMAT_LABELS, TEMPLATES, getTemplatePage, type TemplateCategory } from '@/templates'
import { getManifest } from '@/templates/files'
import TemplateFilter from '@/templates/TemplateFilter'
import '@/templates/template.css'
import Badges, { isNew } from '@/components/engage/Badges'
import DownloadCount from '@/components/engage/DownloadCount'
import ListControls from '@/components/engage/ListControls'
import { getDownloadTotals } from '@/lib/itemStats'
import { applyList, readListParams } from '@/lib/listing'
import { WithListingAds } from '@/components/ads/PageAds'

export const dynamic = 'force-dynamic'

type SP = Promise<{ sort?: string; for?: string; format?: string; category?: string }>
const SORTS = ['recommended', 'newest', 'downloads'] as const

export async function generateMetadata({ searchParams }: { searchParams: SP }): Promise<Metadata> {
  const sp = await searchParams
  return pageMeta({
    title: 'Free IT templates for Word and PowerPoint',
    description: 'Free, clean Word and PowerPoint templates for IT teams: solution architecture, review board packs, post-incident reviews and more. Re-brand in one click.',
    path: '/templates',
    kicker: 'Templates',
    noindex: Boolean(sp.sort || sp.for || sp.format || sp.category),
  })
}

export default async function TemplatesIndex({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams
  const format = sp.format === 'word' || sp.format === 'powerpoint' ? sp.format : null
  const category = sp.category && sp.category in CATEGORY_LABELS ? (sp.category as TemplateCategory) : null
  const lp = readListParams(sp, SORTS)
  const flatView = !lp.isDefault || Boolean(format) || Boolean(category)
  const totals = await getDownloadTotals('template')
  const docs = await getTemplates({ includeUnpublished: true })
  const byslug = new Map(docs.map((d) => [d.slug, d]))
  const ready = (slug: string) => {
    const d = byslug.get(slug)
    return Boolean(d && isPublicTemplate(d) && getTemplatePage(slug) && getManifest(slug))
  }
  const live = TEMPLATES.filter((t) => ready(t.slug))
  const cats = (Object.keys(CATEGORY_LABELS) as TemplateCategory[]).filter((c) => TEMPLATES.some((t) => t.category === c))
  const card = (t: (typeof TEMPLATES)[number]) => {
    const attrs = { 'data-tpl': '', 'data-format': t.format, 'data-category': t.category }
    const d = byslug.get(t.slug)
    if (!ready(t.slug))
      return (
        <div key={t.slug} className="tpl-card soon" {...attrs}>
          <span className="chip soon">Coming soon</span>
          <h3>{t.title}</h3>
          <p>{FORMAT_LABELS[t.format]}</p>
        </div>
      )
    const m = getManifest(t.slug)!
    // Decks open on a "How to use" slide: show the title slide instead.
    const thumb = t.format === 'powerpoint' ? (m.previews[1] ?? m.previews[0]) : m.previews[0]
    return (
      <Link key={t.slug} href={`/templates/${t.slug}`} className="tpl-card" {...attrs}>
        {thumb && (
          // eslint-disable-next-line @next/next/no-img-element -- pre-rendered preview
          <img className={t.format} src={`/templates/${t.slug}/${thumb}`} alt="" loading="lazy" />
        )}
        <span className="tpl-chips"><span className="chip">{FORMAT_LABELS[t.format]}</span><Badges pick={d?.editorsPick} note={d?.editorsPickNote} isNew={isNew(d?.createdAt)} /></span>
        <h3>{t.title}</h3>
        <p>{d?.summary || t.summary}</p>
        <DownloadCount n={totals[t.slug]} />
      </Link>
    )
  }
  const flat = applyList(
    live.filter((t) => (!format || t.format === format) && (!category || t.category === category)).map((t) => ({ t, ...byslug.get(t.slug)! })),
    lp,
    { date: (x) => x.createdAt, downloads: (x) => totals[x.t.slug] ?? 0 },
  ).map((x) => x.t)
  return (
    <div className="wrap">
      <JsonLd data={{ '@context': 'https://schema.org', ...collectionLd({ path: '/templates', name: 'Techies Help templates', items: live.map((t) => ({ name: `${t.title} template`, path: `/templates/${t.slug}` })) }) }} />
      <header className="page-head">
        <Breadcrumbs items={[{ name: 'Templates', href: '/templates' }]} />
        <span className="eyebrow">Templates</span>
        <h1>Documents and decks that look finished before you start.</h1>
        <p className="lede">
          Free Word and PowerPoint templates for the documents IT teams write again and again. One clean house style, built on real styles, layouts and placeholders, with guidance in every section. Use them at work under CC BY 4.0, and switch them to your company colours in one click with Design → Colors.
        </p>
      </header>
      <ListControls base="/templates" current={{ sort: sp.sort, for: sp.for, format: format ?? undefined, category: category ?? undefined }} params={lp} sorts={SORTS} />
      {(format || category) && <p className="muted">Showing {[category && CATEGORY_LABELS[category].toLowerCase(), format && FORMAT_LABELS[format]].filter(Boolean).join(' ')} templates. <Link href="/templates">All templates →</Link></p>}
      {flatView ? (
        <section className="tpl-group" aria-label="Templates">
          <div className="tpl-cards"><WithListingAds items={flat} render={(t) => card(t)} /></div>
          {!flat.length && <p className="muted">No templates match that filter yet.</p>}
        </section>
      ) : (<>
      <TemplateFilter formats={Object.entries(FORMAT_LABELS)} categories={cats.map((c) => [c, CATEGORY_LABELS[c]])} />
      {cats.map((c) => (
        <section key={c} id={c} className="tpl-group" data-tpl-group aria-labelledby={`h-${c}`}>
          <h2 className="sub" id={`h-${c}`}>{CATEGORY_LABELS[c]}</h2>
          <div className="tpl-cards">
            {TEMPLATES.filter((t) => t.category === c).sort((a, b) => Number(ready(b.slug)) - Number(ready(a.slug))).map(card)}
          </div>
        </section>
      ))}
      </>)}
    </div>
  )
}
