import Link from 'next/link'
import HeroCanvas from '@/components/HeroCanvas'
import Terminal from '@/components/Terminal'
import AdSlot from '@/components/AdSlot'
import { AppCard, ArticleCard } from '@/components/Cards'
import { getApps, getArticles, getSettings, getSupporters } from '@/lib/data'
import type { Media } from '@/payload-types'

export default async function HomePage() {
  const [settings, apps, articles, supporters] = await Promise.all([
    getSettings(),
    getApps({ featured: true, limit: 6 }),
    getArticles({ limit: 3 }),
    getSupporters(),
  ])
  const live = apps.filter((a) => a.status !== 'coming-soon').length

  return (
    <>
      <section className="hero">
        <HeroCanvas />
        <div className="wrap">
          <span className="eyebrow">{settings.heroEyebrow}</span>
          <h1>
            {settings.heroTitle?.split(' ').slice(0, -2).join(' ')}{' '}
            <span className="grad-text">{settings.heroTitle?.split(' ').slice(-2).join(' ')}</span>
          </h1>
          <p className="lede">{settings.heroSubtitle}</p>
          <div className="hero-ctas">
            <Link href="/apps" className="btn primary">Explore the tools <span className="arrow">→</span></Link>
            <Link href="/vision" className="btn ghost">Read the vision</Link>
          </div>
          <Terminal />
        </div>
      </section>

      <div className="wrap">
        <div className="stats reveal">
          <div><b className="grad-text">20 yrs</b><span>helping engineers online</span></div>
          <div><b>20–30k</b><span>readers a day at the blog’s peak</span></div>
          <div><b>{apps.length}</b><span>tools live &amp; in the works ({live} live)</span></div>
          <div><b>£0</b><span>to use. Always free at the core.</span></div>
        </div>
        <div style={{ marginTop: 32 }}><AdSlot slot="home-below-hero" /></div>
      </div>

      <section className="section">
        <div className="wrap">
          <div className="section-head">
            <div>
              <span className="eyebrow">Apps &amp; tools</span>
              <h2>Small tools. Real problems. Zero fluff.</h2>
              <p>Each tool does one job well, runs in your browser and gets its own guide written by someone who’s done the job.</p>
            </div>
            <Link href="/apps" className="link-arrow">All tools →</Link>
          </div>
          <div className="grid">
            {apps.map((a, i) => <AppCard key={a.id} app={a} big={i === 0 && apps.length > 2} />)}
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <div className="section-head">
            <div>
              <span className="eyebrow">What’s different now</span>
              <h2>From tutorials to tools.</h2>
            </div>
            <Link href="/vision" className="link-arrow">The full vision →</Link>
          </div>
          <div className="pillars">
            <div className="pillar reveal" data-accent="cyan"><span className="n">01 / tools</span><h3>Do it, don’t just read it</h3><p>The old blog told you how. The new site does it with you — calculators, builders and checkers you can use in seconds.</p></div>
            <div className="pillar reveal" data-accent="violet"><span className="n">02 / insight</span><h3>Analysis, not noise</h3><p>What this week’s cloud, Microsoft and infrastructure news actually means for the people running it — from a working architect.</p></div>
            <div className="pillar reveal" data-accent="lime"><span className="n">03 / trust</span><h3>Free, honest, labelled</h3><p>Every core tool is free. Sponsors keep it that way, and sponsored content is always clearly marked.</p></div>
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
