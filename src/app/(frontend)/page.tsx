import Link from '../../components/Link'
import Shelf from '@/components/engage/Shelf'
import BrowserShelves from '@/components/engage/BrowserShelves'
import { getEditorsPicks, getRecentlyAdded } from '@/lib/shelves'
import HeroCanvas from '@/components/HeroCanvas'
import AdSlot from '@/components/AdSlot'
import { ArticleCard } from '@/components/Cards'
import { TagCloud, TopicGrid } from '@/components/Taxonomy'
import { getApps, getArticles, getCheatSheets, getPatchReleaseList, getSettings, getSupporters, getTemplates, getWalkthroughs } from '@/lib/data'
import HomeWalkthrough from '@/components/home/HomeWalkthrough'
import { getScene } from '@/walkthroughs/scenes'
import { FORMAT_LABELS, TEMPLATES, getTemplatePage } from '@/templates'
import { getManifest } from '@/templates/files'
import { getSheet } from '@/cheatsheets'
import { hasThumb } from '@/cheatsheets/files'
import { monthLabel } from '@/patch-tuesday/types'
import { getTagsWithCounts, getTopicsWithCounts } from '@/lib/taxonomy'
import type { Media } from '@/payload-types'
import type { Metadata } from 'next'
import { pageMeta } from '@/lib/seo'

/** The home page's own title, description, canonical and Open Graph/Twitter tags (Search Console week 1, B.2). */
export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings()
  const tagline = (s.tagline || s.heroTitle || '').replace(/\.$/, '')
  return pageMeta({
    title: s.siteName,
    fullTitle: tagline ? `${s.siteName}: ${tagline}` : s.siteName,
    description: s.description || s.heroSubtitle || '',
    path: '/',
    kicker: tagline || undefined,
  })
}

export default async function HomePage() {
  const [settings, allApps, articles, supporters, topics, tags, walks, sheets, templates, patchList, picks, recent] = await Promise.all([
    getSettings(),
    getApps({ includePlanned: true, limit: 500 }),
    getArticles({ limit: 3 }),
    getSupporters(),
    getTopicsWithCounts(),
    getTagsWithCounts(),
    getWalkthroughs(),
    getCheatSheets(),
    getTemplates(),
    getPatchReleaseList(),
    getEditorsPicks(),
    getRecentlyAdded(12),
  ])
  // Counts come from the whole catalogue (not the 6 featured cards), so they update with every release.
  const live = allApps.filter((a) => a.status === 'live' || a.status === 'beta')
  const roadmapCount = allApps.length - live.length

  // Popular jobs under the hero search: the first Editor's picks that are tools, by their short tagline-free names.
  const jobs = picks.filter((p) => p.type === 'app').slice(0, 5).map((p) => ({ label: p.title, href: p.href }))
  // Built walkthroughs, newest first; the home page shows three.
  const builtWalks = walks.filter((w) => w.status !== 'planned' && getScene(w.slug)).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const demoSlug = (settings.homeWalkthrough ?? '').trim()
  const demoWalk = demoSlug ? builtWalks.find((w) => w.slug === demoSlug) : undefined
  // Ready-made: published templates (with previews) and live cheat sheets, newest first, mixed.
  const tplItems = templates
    .map((d) => ({ d, t: TEMPLATES.find((t) => t.slug === d.slug), m: getManifest(d.slug) }))
    .filter((x) => x.t && x.m && getTemplatePage(x.d.slug))
    .map(({ d, t, m }) => ({
      kind: FORMAT_LABELS[t!.format],
      title: t!.title,
      summary: d.summary || t!.summary,
      href: `/templates/${d.slug}`,
      img: `/templates/${d.slug}/${t!.format === 'powerpoint' ? (m!.previews[1] ?? m!.previews[0]) : m!.previews[0]}`,
      at: d.createdAt,
    }))
  const sheetItems = sheets
    .filter((c) => c.status === 'live' && getSheet(c.slug))
    .map((c) => ({
      kind: 'Cheat sheet',
      title: getSheet(c.slug)!.title.replace(/ cheat sheet$/, ''),
      summary: c.summary || getSheet(c.slug)!.summary,
      href: `/cheat-sheets/${c.slug}`,
      img: hasThumb(c.slug) ? `/cheat-sheets/thumbs/${c.slug}.png` : null,
      at: c.createdAt,
    }))
  const byNew = (a: { at: string }, b: { at: string }) => b.at.localeCompare(a.at)
  const readyMade = [...tplItems.sort(byNew).slice(0, 2), ...sheetItems.sort(byNew).slice(0, 2)]
  const words = (settings.heroTitle ?? '').split(' ')


  return (
    <>
      <section className="hero">
        <HeroCanvas />
        <div className="wrap hero-grid">
          <div className="hero-main">
            <span className="eyebrow">{settings.heroEyebrow}</span>
            <h1>
              {words.slice(0, -2).join(' ')} <span className="grad-text">{words.slice(-2).join(' ')}</span>
            </h1>
            <p className="lede">{settings.heroSubtitle}</p>
            <form action="/search" method="get" role="search" className="hero-search">
              <label htmlFor="hero-q" className="sr-only">Search Techies Help</label>
              <span className="hero-search-icon" aria-hidden="true">⌕</span>
              <input id="hero-q" name="q" type="search" autoComplete="off" placeholder="Search tools and walkthroughs" />
              <button type="submit" className="btn primary sm">Search</button>
            </form>
            {jobs.length > 0 && (
              <nav className="hero-jobs" aria-label="Popular jobs">
                <span className="muted">Popular:</span>
                {jobs.map((j) => <Link key={j.href} prefetch={false} href={j.href}>{j.label}</Link>)}
                <Link prefetch={false} href="/apps" className="hero-all">All tools →</Link>
              </nav>
            )}
          </div>
          <div className="hero-side home-flagships" role="list" aria-label="Start here">
            <Link prefetch={false} href="/studio" className="hero-card flagship flagship-studio" role="listitem">
              <span className="eyebrow">Diagram Studio</span>
              <b>Draw AWS, Azure, C4 and ArchiMate diagrams in your browser.</b>
              <span className="flagship-cta">Open Diagram Studio <span aria-hidden="true">→</span></span>
            </Link>
            <Link prefetch={false} href="/apps/domain-health-check" className="hero-card flagship" role="listitem">
              <span className="eyebrow">Domain Health Check</span>
              <b>Grade a domain’s DNS, email and security setup, A to F.</b>
              <span className="flagship-cta">Check a domain <span aria-hidden="true">→</span></span>
            </Link>
            {patchList[0] && (
              <Link prefetch={false} href={`/patch-tuesday/${patchList[0].slug}`} className="hero-card flagship hero-pt" role="listitem">
                <span className="eyebrow">Patch Tuesday · {monthLabel(patchList[0].slug)}</span>
                <b>{patchList[0].stats.exploited > 0 ? `${patchList[0].stats.exploited} exploited zero-day${patchList[0].stats.exploited === 1 ? '' : 's'}` : `${patchList[0].stats.critical} critical fixes`}, sorted into what to patch first.</b>
                <span className="flagship-cta">See what to patch first <span aria-hidden="true">→</span></span>
              </Link>
            )}
          </div>
        </div>
      </section>

      <div className="wrap">
        <div className="stats reveal">
          <div><b className="grad-text">Free</b><span>no sign-up, and your data stays in your browser</span></div>
          <div><b>{live.length}</b><span>tools live{roadmapCount > 0 ? `, ${roadmapCount} more on the roadmap` : ''}</span></div>
          <div><b>{builtWalks.length}</b><span>animated walkthroughs</span></div>
          <div><b>{tplItems.length + sheetItems.length}</b><span>templates &amp; cheat sheets</span></div>
        </div>
        <div style={{ marginTop: 32 }}><AdSlot pageType="home" position="top" /></div>
        <div className="shelves">
          <Shelf id="shelf-picks" title="Editor’s picks" items={picks.slice(0, 12)} showPickNote />
          <BrowserShelves />
          <Shelf id="shelf-new" title="Recently added" items={recent} more={{ href: '/apps?sort=newest', label: 'Newest tools' }} />
        </div>
      </div>


      {demoWalk && (
        <section className="section home-demo" style={{ paddingTop: 0 }} aria-labelledby="home-demo-h">
          <div className="wrap">
            <div className="section-head">
              <div>
                <span className="eyebrow">Walkthroughs</span>
                <h2 id="home-demo-h">See how it fits together.</h2>
                <p>Animated diagrams of real architectures and flows. This one follows {demoWalk.title.replace(/^One /, 'one ')}. Play, pause, step through, export.</p>
              </div>
              <div className="home-links">
                <Link href={`/walkthroughs/${demoWalk.slug}`} className="link-arrow">Open this walkthrough →</Link>
                <Link href="/walkthroughs" className="link-arrow">All {builtWalks.length} walkthroughs →</Link>
              </div>
            </div>
            <HomeWalkthrough slug={demoWalk.slug} title={demoWalk.title} />
          </div>
        </section>
      )}
      {topics.length > 0 && (
        <section className="section" style={{ paddingTop: 0 }}>
          <div className="wrap">
            <div className="section-head">
              <div>
                <span className="eyebrow">Browse by topic</span>
                <h2>Find what you’re working on.</h2>
              </div>
              <Link href="/topics" className="link-arrow">All topics →</Link>
            </div>
            <TopicGrid topics={topics} />
          </div>
        </section>
      )}

      {readyMade.length > 0 && (
        <section className="section" style={{ paddingTop: 0 }}>
          <div className="wrap">
            <div className="section-head">
              <div>
                <span className="eyebrow">Ready-made</span>
                <h2>Templates and cheat sheets.</h2>
                <p>Word and PowerPoint templates for the documents IT teams write again and again, and printable references for the keyboard.</p>
              </div>
              <div className="home-links">
                <Link href="/templates" className="link-arrow">Templates →</Link>
                <Link href="/cheat-sheets" className="link-arrow">Cheat sheets →</Link>
              </div>
            </div>
            <div className="home-ready">
              {readyMade.map((r) => (
                <Link key={r.href} href={r.href} className="home-ready-card">
                  {/* eslint-disable-next-line @next/next/no-img-element -- pre-rendered preview */}
                  {r.img ? <img src={r.img} alt="" loading="lazy" /> : <div className="ph" />}
                  <span className="chip">{r.kind}</span>
                  <h3>{r.title}</h3>
                  <p>{r.summary}</p>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      <div className="wrap"><AdSlot pageType="home" position="inline" /></div>

      {articles.docs.length > 0 && (
        <section className="section">
          <div className="wrap">
            <div className="section-head">
              <div>
                <span className="eyebrow">Latest insight</span>
                <h2>Written by a practitioner.</h2>
              </div>
              <Link href="/articles" className="link-arrow">All articles →</Link>
            </div>
            <div className="grid">{articles.docs.map((a) => <ArticleCard key={a.id} article={a} />)}</div>
            {tags.length > 0 && (
              <div style={{ marginTop: 28 }}>
                <TagCloud tags={tags.slice(0, 24)} />
              </div>
            )}
          </div>
        </section>
      )}

      {supporters.length > 0 && (
        <div className="wrap">
          <div className="supporters">
            <span className="label">Supported by</span>
            {supporters.map((s) => {
              const logo = typeof s.logo === 'object' ? (s.logo as Media | null) : null
              return (
                <a key={s.id} href={s.url} target="_blank" rel="sponsored noopener">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {logo?.url ? <img src={logo.url} alt={s.name} /> : s.name}
                </a>
              )
            })}
          </div>
        </div>
      )}

    </>
  )
}
