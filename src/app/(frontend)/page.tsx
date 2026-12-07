import Link from 'next/link'
import HeroCanvas from '@/components/HeroCanvas'
import Terminal, { type TermLine } from '@/components/Terminal'
import AdSlot from '@/components/AdSlot'
import { AppCard, ArticleCard } from '@/components/Cards'
import { TagCloud, TopicGrid } from '@/components/Taxonomy'
import { getApps, getArticles, getSettings, getSupporters, getWalkthroughs } from '@/lib/data'
import { getTagsWithCounts, getTopicsWithCounts } from '@/lib/taxonomy'
import type { Media } from '@/payload-types'

export default async function HomePage() {
  const [settings, apps, allApps, articles, supporters, topics, tags, walks] = await Promise.all([
    getSettings(),
    getApps({ featured: true, limit: 6 }),
    getApps({ includePlanned: true, limit: 500 }),
    getArticles({ limit: 3 }),
    getSupporters(),
    getTopicsWithCounts(),
    getTagsWithCounts(),
    getWalkthroughs(),
  ])
  // Counts come from the whole catalogue (not the 6 featured cards), so they update with every release.
  const live = allApps.filter((a) => a.status === 'live' || a.status === 'beta')
  const soon = allApps.filter((a) => a.status === 'coming-soon')
  const roadmapCount = allApps.length - live.length

  // The hero terminal reflects the real catalogue, so it stays current as tools ship.
  const term: TermLine[] = [
    { k: 'p', t: '$ techieshelp tools --live' },
    ...(live.length ? live.slice(0, 3).map((a) => ({ k: 'h' as const, t: `✓ ${a.name}` })) : [{ k: 'o' as const, t: '  first tools shipping soon' }]),
    ...(soon.length ? [{ k: 'p' as const, t: '$ techieshelp tools --next' }, ...soon.slice(0, 3).map((a) => ({ k: 'o' as const, t: `○ ${a.name}` }))] : []),
  ]
  const words = (settings.heroTitle ?? '').split(' ')

  // "New on Techies Help": the latest of each content type. Patch Tuesday, templates and cheat sheets join as they ship.
  const latestWalk = [...walks].sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0]
  const latestTool = [...live].sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0]
  const newest: NewItem[] = [
    ...(latestWalk ? [{ kind: 'Walkthrough', title: latestWalk.title, href: `/walkthroughs/${latestWalk.slug}`, more: '/walkthroughs' }] : []),
    ...(articles.docs[0] ? [{ kind: 'Article', title: articles.docs[0].title, href: `/articles/${articles.docs[0].slug}`, more: '/articles' }] : []),
    ...(latestTool ? [{ kind: 'Tool', title: latestTool.name, href: `/apps/${latestTool.slug}`, more: '/apps' }] : []),
  ]

  return (
    <>
      <section className="hero">
        <HeroCanvas />
        <div className="wrap">
          <span className="eyebrow">{settings.heroEyebrow}</span>
          <h1>
            {words.slice(0, -2).join(' ')} <span className="grad-text">{words.slice(-2).join(' ')}</span>
          </h1>
          <p className="lede">{settings.heroSubtitle}</p>
          <div className="hero-ctas">
            <Link href="/apps" className="btn primary">Explore the tools <span className="arrow">→</span></Link>
            <Link href="/topics" className="btn ghost">Browse topics</Link>
          </div>
          <Terminal lines={term} />
        </div>
      </section>

      <div className="wrap">
        <div className="stats reveal">
          <div><b className="grad-text">Free</b><span>no sign-up, no paywall</span></div>
          <div><b>In-browser</b><span>your data stays on your machine</span></div>
          <div><b>{live.length}</b><span>tools live{roadmapCount > 0 ? `, ${roadmapCount} more on the roadmap` : ''}</span></div>
          <div><b>{topics.length}</b><span>topics across cloud, Microsoft, data &amp; more</span></div>
        </div>
        <div style={{ marginTop: 32 }}><AdSlot slot="home-below-hero" /></div>
        <NewStrip items={newest} />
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

      <div className="wrap"><AdSlot slot="home-mid" /></div>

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

type NewItem = { kind: string; title: string; href: string; more: string }
function NewStrip({ items }: { items: NewItem[] }) {
  if (!items.length) return null
  return (
    <section style={{ marginTop: 32 }} aria-labelledby="new-on">
      <h2 className="eyebrow" id="new-on" style={{ margin: '0 0 12px' }}>New on Techies Help</h2>
      <div className="new-strip">
        {items.map((i) => (
          <Link key={i.href} href={i.href}><span className="eyebrow">{i.kind}</span><b>{i.title}</b></Link>
        ))}
      </div>
    </section>
  )
}
