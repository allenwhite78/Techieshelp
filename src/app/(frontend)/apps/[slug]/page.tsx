import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import AdSlot from '@/components/AdSlot'
import JsonLd from '@/components/JsonLd'
import RichText from '@/components/RichText'
import { ArticleCard, StatusChip } from '@/components/Cards'
import { Faq, SponsorDisclosure } from '@/components/Blocks'
import { appRegistry } from '@/apps/registry'
import { getApp, getClient } from '@/lib/data'
import { appLd, breadcrumbLd, faqLd, howToLd, pageMeta } from '@/lib/seo'
import { formatDate } from '@/lib/site'
import type { Category } from '@/payload-types'

type P = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const app = await getApp((await params).slug)
  if (!app) return {}
  return pageMeta({
    title: app.meta?.title || `${app.name} — ${app.tagline}`,
    description: app.meta?.description || app.summary,
    path: `/apps/${app.slug}`,
    image: app.meta?.image,
    kicker: 'Free tool',
  })
}

export default async function AppPage({ params }: P) {
  const app = await getApp((await params).slug)
  if (!app) notFound()

  const cat = typeof app.category === 'object' ? (app.category as Category | null) : null
  const catIds = cat ? [cat.id] : []
  const Tool = app.appType === 'internal' && app.component ? appRegistry[app.component] : null
  const p = await getClient()
  const related = await p.find({
    collection: 'articles',
    where: { and: [{ _status: { equals: 'published' } }, { relatedApps: { contains: app.id } }] },
    limit: 3,
    depth: 1,
  })
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      appLd(app),
      breadcrumbLd([{ name: 'Home', path: '/' }, { name: 'Apps', path: '/apps' }, { name: app.name, path: `/apps/${app.slug}` }]),
      faqLd(app.faqs),
      howToLd(app),
    ].filter(Boolean),
  }
  const isSoon = app.status === 'coming-soon'

  return (
    <div className="wrap" data-accent={app.accent ?? 'cyan'}>
      <JsonLd data={ld} />
      <header style={{ paddingTop: 40 }}>
        <nav className="crumbs" aria-label="Breadcrumb">
          <Link href="/">home</Link>/<Link href="/apps">apps</Link>/<span>{app.slug}</span>
        </nav>
        <div className="app-hero">
          <div className="app-glyph" aria-hidden="true">{app.icon || '⌘'}</div>
          <div>
            <div style={{ display: 'flex', gap: 8, marginBottom: 10, flexWrap: 'wrap' }}>
              <StatusChip status={app.status} />
              {cat && <Link className="chip" href={`/topics/${cat.slug}`}>{cat.name}</Link>}
              {app.audience && <span className="chip">For {app.audience}</span>}
            </div>
            <h1>{app.name}</h1>
          </div>
        </div>
        <p style={{ fontSize: 20, color: 'var(--text-2)', maxWidth: '62ch', margin: '0 0 8px' }}>{app.summary}</p>
      </header>

      <div style={{ marginTop: 24 }}>
        <SponsorDisclosure s={app.sponsorship} />
        <AdSlot slot="app-top" appId={app.id} categoryIds={catIds} />
      </div>

      <section className="app-stage" aria-label={`${app.name} tool`}>
        <div className="app-stage-bar">
          <span>~/apps/{app.slug}</span>
          <span>{isSoon ? 'in development' : 'runs in your browser · nothing uploaded'}</span>
        </div>
        {isSoon ? (
          <div className="coming-soon">
            <div className="big" aria-hidden="true">{app.icon}</div>
            <h2>Coming soon</h2>
            <p>{app.tagline}. This tool is being built now — the guide below explains what it will do.</p>
            <Link href="/apps?status=live" className="btn ghost sm">Try a live tool</Link>
          </div>
        ) : app.appType === 'embed' && app.embedUrl ? (
          <iframe className="app-frame" src={app.embedUrl} title={app.name} style={{ height: app.embedHeight ?? 720 }} loading="lazy" allow="clipboard-write" />
        ) : app.appType === 'external' && app.externalUrl ? (
          <div className="coming-soon">
            <h2>Opens in a new tab</h2>
            <p>{app.tagline}</p>
            <a href={app.externalUrl} target="_blank" rel="noopener" className="btn primary">Launch {app.name} →</a>
          </div>
        ) : Tool ? (
          <div className="app-stage-body"><Tool /></div>
        ) : (
          <div className="coming-soon"><p>Tool not configured.</p></div>
        )}
      </section>

      <div className="with-aside">
        <div>
          <AdSlot slot="app-below" appId={app.id} categoryIds={catIds} />
          {!!app.features?.length && (
            <>
              <h2 className="sub">What it does</h2>
              <ul className="features">
                {app.features.map((f) => (
                  <li key={f.id}><b>{f.title}</b><span>{f.description}</span></li>
                ))}
              </ul>
            </>
          )}
          {!!app.howTo?.length && (
            <>
              <h2 className="sub">How to use it</h2>
              <ol className="steps">
                {app.howTo.map((s) => (
                  <li key={s.id}><div><b>{s.step}</b>{s.detail && <p>{s.detail}</p>}</div></li>
                ))}
              </ol>
            </>
          )}
          {app.body && (
            <>
              <h2 className="sub">The guide</h2>
              <div className="prose"><RichText data={app.body} ctx={{ appId: app.id, categoryIds: catIds }} /></div>
            </>
          )}
          {!!app.faqs?.length && (
            <>
              <h2 className="sub">Questions people ask</h2>
              <Faq items={app.faqs} />
            </>
          )}
          <p className="muted" style={{ marginTop: 32, fontSize: 14 }}>Last updated {formatDate(app.updatedAt)}</p>
        </div>
        <aside>
          <AdSlot slot="app-sidebar" appId={app.id} categoryIds={catIds} variant="sidebar" />
        </aside>
      </div>

      {related.docs.length > 0 && (
        <section className="section" style={{ paddingBottom: 0 }}>
          <div className="section-head"><h2>Related reading</h2></div>
          <div className="grid">{related.docs.map((a) => <ArticleCard key={a.id} article={a} />)}</div>
        </section>
      )}
    </div>
  )
}
