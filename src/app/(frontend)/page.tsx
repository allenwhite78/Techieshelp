import Link from '../../components/Link'
import Shelf from '@/components/engage/Shelf'
import BrowserShelves from '@/components/engage/BrowserShelves'
import { getEditorsPicks, getRecentlyAdded } from '@/lib/shelves'
import HeroCanvas from '@/components/HeroCanvas'
import AdSlot from '@/components/AdSlot'
import { AppCard, ArticleCard } from '@/components/Cards'
import { TagCloud, TopicGrid } from '@/components/Taxonomy'
import { getApps, getArticles, getCheatSheets, getPatchRelease, getPatchReleaseList, getSettings, getSupporters, getTemplates, getWalkthroughs } from '@/lib/data'
import WalkthroughCard from '@/walkthroughs/WalkthroughCard'
import { getScene } from '@/walkthroughs/scenes'
import { FORMAT_LABELS, TEMPLATES, getTemplatePage } from '@/templates'
import { getManifest } from '@/templates/files'
import { getSheet } from '@/cheatsheets'
import { hasThumb } from '@/cheatsheets/files'
import { StatTiles } from '@/patch-tuesday/parts'
import { TIER_LABELS } from '@/patch-tuesday/guidance'
import { monthLabel } from '@/patch-tuesday/types'
import { getTagsWithCounts, getTopicsWithCounts } from '@/lib/taxonomy'
import type { Media } from '@/payload-types'

export default async function HomePage() {
  const [settings, apps, allApps, articles, supporters, topics, tags, walks, sheets, templates, patchList, picks, recent] = await Promise.all([
    getSettings(),
    getApps({ featured: true, limit: 5 }), // 5: the first card spans two columns, so rows stay full at 3 and 2 columns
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
  const patch = patchList[0] ? (await getPatchRelease(patchList[0].slug))?.data ?? null : null
  // Counts come from the whole catalogue (not the 6 featured cards), so they update with every release.
  const live = allApps.filter((a) => a.status === 'live' || a.status === 'beta')
  const roadmapCount = allApps.length - live.length

  // Popular jobs under the hero search: the first Editor's picks that are tools, by their short tagline-free names.
  const jobs = picks.filter((p) => p.type === 'app').slice(0, 5).map((p) => ({ label: p.title, href: p.href }))
  const newestTool = [...live].sort((a, b) => (b.liveAt ?? b.createdAt).localeCompare(a.liveAt ?? a.createdAt))[0]
  // Built walkthroughs, newest first; the home page shows three.
  const builtWalks = walks.filter((w) => w.status !== 'planned' && getScene(w.slug)).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const newestWalk = builtWalks[0]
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
  const patchNow = patch ? patch.priorities.filter((p) => p.tier === 1) : []
  const cveById = new Map(patch?.cves.map((c) => [c.id, c]) ?? [])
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
          <aside className="hero-side" aria-label="This month on Techies Help">
            {patchList[0] && (
              <Link prefetch={false} href={`/patch-tuesday/${patchList[0].slug}`} className="hero-card hero-pt">
                <span className="eyebrow">Patch Tuesday · {monthLabel(patchList[0].slug)}</span>
                <b>{patchList[0].stats.exploited > 0 ? `${patchList[0].stats.exploited} exploited zero-day${patchList[0].stats.exploited === 1 ? '' : 's'}` : `${patchList[0].stats.critical} critical fixes`}</b>
                <span className="hero-card-sub">{patchList[0].stats.total} fixes in total. See what to patch first →</span>
              </Link>
            )}
            {newestTool && (
              <Link prefetch={false} href={`/apps/${newestTool.slug}`} className="hero-card">
                <span className="eyebrow">New tool</span>
                <b>{newestTool.name}</b>
                <span className="hero-card-sub">{newestTool.tagline}</span>
              </Link>
            )}
            {newestWalk && (
              <Link prefetch={false} href={`/walkthroughs/${newestWalk.slug}`} className="hero-card">
                <span className="eyebrow">New walkthrough</span>
                <b>{newestWalk.title}</b>
                <span className="hero-card-sub">Step through it, then export it as a GIF or MP4.</span>
              </Link>
            )}
          </aside>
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

      <section className="section">
        <div className="wrap">
          <div className="section-head">
            <div>
              <span className="eyebrow">Tools</span>
              <h2>Small tools. Real problems. Zero fluff.</h2>
              <p>Each tool does one job well, runs in your browser and comes with a guide written by someone who’s done the job.</p>
            </div>
            <Link href="/apps" className="link-arrow">All {live.length} tools →</Link>
          </div>
          <div className="grid">
            {apps.map((a, i) => <AppCard key={a.id} app={a} big={i === 0 && apps.length > 2} />)}
          </div>
        </div>
      </section>

      {builtWalks.length > 0 && (
        <section className="section" style={{ paddingTop: 0 }}>
          <div className="wrap">
            <div className="section-head">
              <div>
                <span className="eyebrow">Walkthroughs</span>
                <h2>See how it fits together.</h2>
                <p>Step-by-step animated diagrams of real architectures and flows, from Entra sign-in to Oracle Fusion. Play, pause, export.</p>
              </div>
              <Link href="/walkthroughs" className="link-arrow">All {builtWalks.length} walkthroughs →</Link>
            </div>
            <div className="wt-grid home-wt">{builtWalks.slice(0, 4).map((w) => <WalkthroughCard key={w.id} w={w} />)}</div>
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

      {patch && (
        <section className="section" style={{ paddingTop: 0 }} aria-labelledby="home-pt">
          <div className="wrap">
            <div className="section-head">
              <div>
                <span className="eyebrow">Patch Tuesday</span>
                <h2 id="home-pt">{monthLabel(patch.slug)}: what to patch first.</h2>
                <p>Microsoft&rsquo;s monthly security updates, sorted into what to patch now, with KBs, known issues and a summary you can paste into a change ticket.</p>
              </div>
              <Link href="/patch-tuesday" className="link-arrow">All months →</Link>
            </div>
            <div className="home-pt">
              <StatTiles stats={patch.stats} />
              <div className="home-pt-now">
                <h3>{TIER_LABELS[1]} <span className="muted">({patchNow.length})</span></h3>
                {patchNow.length ? (
                  <ul>
                    {patchNow.slice(0, 4).map((p) => {
                      const c = cveById.get(p.cve)
                      return c ? <li key={p.cve}><b>{c.id}</b> {c.title}</li> : null
                    })}
                  </ul>
                ) : (
                  <p className="muted">Nothing reported as exploited in the wild.</p>
                )}
                <Link href={`/patch-tuesday/${patch.slug}`} className="btn primary sm">Read {monthLabel(patch.slug)} <span className="arrow">→</span></Link>
              </div>
            </div>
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
      <section className="section" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <div className="section-head">
            <div>
              <span className="eyebrow">Why Techies Help</span>
              <h2>Tools first. Insight second. Trust always.</h2>
            </div>
            <Link href="/vision" className="link-arrow">The vision →</Link>
          </div>
          <div className="pillars">
            <div className="pillar reveal" data-accent="cyan"><span className="n">01 / tools</span><h3>Do it, don’t just read it</h3><p>Calculators, builders and checkers that finish the job in seconds, with the reasoning shown so you can trust the answer.</p></div>
            <div className="pillar reveal" data-accent="violet"><span className="n">02 / insight</span><h3>Analysis, not noise</h3><p>What cloud, Microsoft, infrastructure and data news actually means for the people running it, from a working architect.</p></div>
            <div className="pillar reveal" data-accent="lime"><span className="n">03 / trust</span><h3>Free, honest, labelled</h3><p>Every core tool is free. Sponsors help keep it that way, and sponsored content is always clearly marked.</p></div>
          </div>
        </div>
      </section>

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

      <section className="section">
        <div className="wrap">
          <div className="cta-band reveal">
            <h2>Put your product in front of people who run IT.</h2>
            <p>Sponsor a tool, publish a clearly-labelled partner article, or book a placement. Small, relevant, respected audience.</p>
            <Link href="/advertise" className="btn primary">Sponsorship options <span className="arrow">→</span></Link>
          </div>
        </div>
      </section>
    </>
  )
}
