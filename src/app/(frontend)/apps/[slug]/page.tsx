import AboutPanel from '@/apps/about/AboutPanel'
import { aboutTool } from '@/apps/about'
import { isNew } from '@/components/engage/Badges'
import ItemEngage from '@/components/engage/ItemEngage'
import UsefulVote from '@/components/engage/UsefulVote'
import { audienceChip } from '@/lib/audiences'
import type { Metadata } from 'next'
import SubnetReference from '@/apps/CidrPlanner.reference'
import StudioHero from '@/itcal/landing/StudioHero'
import ItCalendarFeeds from '@/itcal/landing/Feeds'
import HomeAssistantReference from '@/apps/HomeAssistant.reference'
import HomebridgeReference from '@/apps/Homebridge.reference'
import Link from '../../../../components/Link'
import { notFound } from 'next/navigation'
import AdSlot from '@/components/AdSlot'
import { AD_FREE_TOOLS } from '@/lib/adSlots'
import TrademarkNotice, { TOOL_NOTICES } from '@/components/TrademarkNotice'
import Breadcrumbs from '@/components/Breadcrumbs'
import JsonLd from '@/components/JsonLd'
import RichText from '@/components/RichText'
import { AppCard, ArticleCard, StatusChip } from '@/components/Cards'
import CrossLinks from '@/components/CrossLinks'
import { Faq, InShort, SponsorDisclosure } from '@/components/Blocks'
import { TagChips } from '@/components/Taxonomy'
import TrustBadge from '@/components/TrustBadge'
import ShareBar from '@/components/ShareBar'
import { absoluteUrl, siteUrl } from '@/lib/site'
import { isEmbeddable } from '@/apps/embeddable'
import EmbedToolButton from '@/apps/EmbedToolButton'
import { appRegistry } from '@/apps/registry'
import { MCP_SLUGS } from '@/mcp/tools'
import { MCP_RELEASED } from '@/mcp/meta'
import { getApp, getCheatSheetsForApp, getNotations, getWalkthroughsForApp } from '@/lib/data'
import WalkthroughCard from '@/walkthroughs/WalkthroughCard'
import { getAppsWhere, getArticlesWhere, ids, objs, relatedApps, relatedArticles } from '@/lib/taxonomy'
import { appLd, faqLd, howToLd, pageMeta } from '@/lib/seo'
import { formatDate } from '@/lib/site'
import { contentDate } from '@/lib/contentDate'
import { slugify } from '@/lib/slug'
import type { App, Category, Tag } from '@/payload-types'

type P = { params: Promise<{ slug: string }>; searchParams?: Promise<Record<string, string | string[] | undefined>> }

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const app = await getApp((await params).slug)
  if (!app) return {}
  return pageMeta({
    title: `${app.name}: ${app.tagline}`,
    fullTitle: app.meta?.title,
    description: app.meta?.description || app.summary,
    path: `/apps/${app.slug}`,
    image: app.meta?.image,
    kicker: 'Free tool',
    // Only finished tools are indexed; roadmap / in-development pages would be thin content
    noindex: app.status !== 'live' && app.status !== 'beta',
    markdown: true,
  })
}

/** Server-rendered reference sections for tools that have one (SEO quick wins), shown after "How to use it". */
const TOOL_REFERENCE: Record<string, () => React.ReactElement> = { 'cidr-subnet-planner': SubnetReference, 'it-deadline-calendar': ItCalendarFeeds, 'home-assistant-yaml': HomeAssistantReference, 'homebridge-config-builder': HomebridgeReference }

export default async function AppPage({ params, searchParams }: P) {
  const app = await getApp((await params).slug)
  if (!app) notFound()
  const query = (await searchParams) ?? {}
  const isSoon = app.status === 'coming-soon' || app.status === 'planned'

  const cats = objs<Category>(app.categories)
  const tags = objs<Tag>(app.tags)
  const catIds = ids(app.categories)
  const adFree = AD_FREE_TOOLS.includes(app.slug ?? '')
  const notations = await getNotations()
  const tagIds = ids(app.tags)
  const primary = cats[0]
  const Tool = app.appType === 'internal' && app.component ? appRegistry[app.component] : null

  const pinnedArticles = await getArticlesWhere({ relatedApps: { contains: app.id } }, 3)
  const [reading, similar, moreInCat, walks, sheets] = await Promise.all([
    relatedArticles({ tagIds, catIds, pinned: pinnedArticles, limit: 3 }),
    relatedApps({ excludeId: app.id, tagIds, catIds, pinned: objs<App>(app.relatedApps), limit: 3 }),
    primary ? getAppsWhere({ and: [{ categories: { contains: primary.id } }, { id: { not_equals: app.id } }] }, 6) : Promise.resolve([] as App[]),
    getWalkthroughsForApp(app.id),
    getCheatSheetsForApp(app.id),
  ])
  const similarIds = similar.map((s) => s.id)
  const moreOnly = moreInCat.filter((m) => !similarIds.includes(m.id))

  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      { ...appLd(app), keywords: tags.map((t) => t.name).join(', ') || undefined, about: cats.map((c) => ({ '@type': 'Thing', name: c.name, url: absoluteUrl(`/topics/${c.slug}`) })) },
      faqLd(app.faqs, absoluteUrl(`/apps/${app.slug}`)),
      howToLd(app),
    ].filter(Boolean),
  }

  return (
    <div className="wrap" data-accent={app.accent ?? 'cyan'}>
      <JsonLd data={ld} />
      <header style={{ paddingTop: 40 }}>
        <Breadcrumbs
          items={[
            { name: 'Tools', href: '/apps' },
            ...(primary ? [{ name: primary.name, href: `/topics/${primary.slug}` }] : []),
            { name: app.name, href: `/apps/${app.slug}` },
          ]}
        />
        <div className="app-hero">
          <div className="app-glyph" aria-hidden="true">{app.icon || '⌘'}</div>
          <div>
            {app.status !== 'live' && <div style={{ marginBottom: 10 }}><StatusChip status={app.status} /></div>}
            <h1>{app.name}</h1>
          </div>
        </div>
        <p className="app-summary">{isSoon ? app.summary : app.tagline}</p>
        {/* One quiet line of facts instead of a row of pills: who it's for, where it lives, pick and New. */}
        <p className="app-meta">
          {(() => {
            const who = audienceChip(app.audiences) || (app.audience ? `For ${app.audience}` : '')
            const parts: React.ReactNode[] = []
            if (who) parts.push(<span key="who">{who}</span>)
            if (cats.length) parts.push(<span key="cats">in {cats.map((c, i) => <span key={c.id}>{i ? ', ' : ''}<Link href={`/topics/${c.slug}`}>{c.name}</Link></span>)}</span>)
            if (!isSoon && isNew(app.liveAt)) parts.push(<span key="new" className="app-meta-new">New</span>)
            return parts.map((part, i) => <span key={i}>{i ? <span className="app-meta-sep" aria-hidden="true"> · </span> : null}{part}</span>)
          })()}
        </p>
        {app.editorsPick && app.editorsPickNote && <p className="pick-note"><span aria-hidden="true">✦</span> <b>Editor’s pick:</b> {app.editorsPickNote}</p>}
        {!isSoon && (
          <div className="item-actions" style={{ marginBottom: 4 }}>
            <TrustBadge processing={app.processing} slug={app.slug} />
            <ItemEngage itemType="app" slug={app.slug ?? ''} title={app.name} />
          </div>
        )}
      </header>

      <div style={{ marginTop: 24 }}>
        <SponsorDisclosure s={app.sponsorship} />
        {!adFree && <AdSlot pageType="app" position="top" appId={app.id} categoryIds={catIds} />}
      </div>

      {!isSoon && <StudioHero slug={app.slug ?? ''} />}

      <section className="app-stage" aria-label={`${app.name} tool`}>
        <div className="app-stage-bar">
          <span>~/apps/{app.slug}</span>
          <span>{app.status === 'planned' ? `on the roadmap · wave ${app.wave}` : isSoon ? 'in development' : app.processing === 'ai' ? 'uses a server-side AI service' : app.processing === 'local-ai' ? 'AI model runs on your device · nothing uploaded' : app.processing === 'lookup' ? 'lookups go from your browser to public services' : app.processing === 'echo' ? 'reads your IP from this connection · nothing logged' : 'runs in your browser · nothing uploaded'}</span>
        </div>
        {isSoon ? (
          <div className="coming-soon">
            <div className="big" aria-hidden="true">{app.icon}</div>
            <h2>{app.status === 'planned' ? 'On the roadmap' : 'In development'}</h2>
            <p>{app.tagline}. {app.status === 'planned' ? 'This tool is planned. See where it sits on the roadmap.' : 'This tool is being built now.'}</p>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
              <Link href="/roadmap" className="btn ghost sm">View the roadmap</Link>
              <Link href="/apps?status=live" className="btn ghost sm">Try a live tool</Link>
            </div>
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
          <div className="app-stage-body"><h2 className="sr-only">Use the tool</h2><Tool query={query} slug={app.slug ?? ''} notations={notations} /></div>
        ) : (
          <div className="coming-soon"><p>Tool not configured.</p></div>
        )}
      </section>
      {!isSoon && TOOL_NOTICES[app.slug ?? ''] && <TrademarkNotice notations={TOOL_NOTICES[app.slug ?? '']!.filter((n) => n !== 'archimate' || notations.archimate)} />}

      <div className="with-aside">
        <div>
          {!adFree && <AdSlot pageType="app" position="end" appId={app.id} categoryIds={catIds} />}
          {!isSoon && <InShort text={app.summary} />}
          {!isSoon && <CrossLinks label="Background reading" items={pinnedArticles.slice(0, 2).map((a) => ({ href: `/articles/${a.slug}`, title: a.title }))} />}
          {!!app.features?.length && (
            <>
              <h2 className="sub" id="what-it-does">What it does</h2>
              <ul className="features">
                {app.features.map((f) => <li key={f.id} id={`feature-${slugify(f.title)}`}><b>{f.title}</b><span>{f.description}</span></li>)}
              </ul>
            </>
          )}
          {!!app.howTo?.length && (
            <>
              <h2 className="sub" id="how-to-use">How to use it</h2>
              <ol className="steps">
                {app.howTo.map((s, i) => <li key={s.id} id={`step-${i + 1}`}><div><b>{s.step}</b>{s.detail && <p>{s.detail}</p>}</div></li>)}
              </ol>
            </>
          )}
          {!isSoon && TOOL_REFERENCE[app.slug ?? ''] && (() => { const Ref = TOOL_REFERENCE[app.slug ?? '']!; return <Ref /> })()}
          {app.body && (
            <>
              <h2 className="sub" id="the-guide">The guide</h2>
              <div className="prose"><RichText data={app.body} ctx={{ appId: app.id, categoryIds: catIds, selfHref: `/apps/${app.slug}` }} /></div>
            </>
          )}
          {!!app.faqs?.length && (
            <>
              <h2 className="sub" id="faqs">Questions people ask</h2>
              <Faq items={app.faqs} />
            </>
          )}
          {!isSoon && <UsefulVote itemType="app" itemId={app.slug ?? ''} />}
          {!isSoon && (
            <div className="share-block">
              <p>Found this useful? Share it with your team. The link includes your current result.</p>
              <ShareBar title={`${app.name}: ${app.tagline}`} url={absoluteUrl(`/apps/${app.slug}`)} useCurrentUrl />
              {isEmbeddable(app) && <EmbedToolButton slug={app.slug ?? ''} name={app.name} origin={siteUrl} />}
              {MCP_SLUGS.has(app.slug ?? '') && (
                <p className="mcp-line">
                  {MCP_RELEASED ? 'Use this tool from your AI assistant' : 'Coming soon: use this tool from your AI assistant'} (Claude, Copilot, Grok Build). <Link href="/mcp">Set up the Techies Help MCP server →</Link>
                </p>
              )}
            </div>
          )}
          {!isSoon && <AboutPanel about={aboutTool(app.component)} heading={app.slug === 'it-deadline-calendar' ? 'About this studio' : undefined} reportHref="#report-a-problem" />}
          <p className="muted" style={{ marginTop: 32, fontSize: 14 }}>
            Last updated <time dateTime={contentDate(app)}>{formatDate(contentDate(app))}</time>
            {primary && <> · More in <Link className="accent" href={`/topics/${primary.slug}`}>{primary.name}</Link></>}
          </p>
          {tags.length > 0 && <div style={{ marginTop: 12 }}><TagChips items={tags} label /></div>}
        </div>
        <aside>
          {similar.length > 0 && (
            <nav className="toc" aria-label="Similar tools">
              <h2>Similar tools</h2>
              <ol>{similar.map((s) => <li key={s.id}><Link href={`/apps/${s.slug}`}>{s.icon} {s.name}</Link></li>)}</ol>
            </nav>
          )}
          {!adFree && <AdSlot pageType="app" position="sidebar" appId={app.id} categoryIds={catIds} />}
        </aside>
      </div>

      {walks.length > 0 && (
        <section className="section" style={{ paddingBottom: 0 }}>
          <div className="section-head"><h2>See how it works</h2><Link href="/walkthroughs" className="link-arrow">All walkthroughs →</Link></div>
          <div className="wt-grid">{walks.map((w) => <WalkthroughCard key={w.id} w={w} />)}</div>
        </section>
      )}
      {sheets.length > 0 && (
        <section className="section" style={{ paddingBottom: 0 }}>
          <div className="section-head"><h2>Cheat sheets</h2><Link href="/cheat-sheets" className="link-arrow">All cheat sheets →</Link></div>
          <ul className="sheet-links">{sheets.map((c) => <li key={c.id}><Link href={`/cheat-sheets/${c.slug}`}>{c.title} cheat sheet</Link></li>)}</ul>
        </section>
      )}
      {reading.length > 0 && (
        <section className="section" style={{ paddingBottom: 0 }}>
          <div className="section-head"><h2>Related reading</h2>{primary && <Link href={`/topics/${primary.slug}`} className="link-arrow">More on {primary.name} →</Link>}</div>
          <div className="grid">{reading.map((a) => <ArticleCard key={a.id} article={a} />)}</div>
        </section>
      )}
      {moreOnly.length > 0 && primary && (
        <section className="section" style={{ paddingBottom: 0 }}>
          <div className="section-head"><h2>More {primary.name} tools</h2><Link href={`/apps?category=${primary.slug}`} className="link-arrow">See all →</Link></div>
          <div className="grid">{moreOnly.slice(0, 3).map((a) => <AppCard key={a.id} app={a} />)}</div>
        </section>
      )}
    </div>
  )
}
