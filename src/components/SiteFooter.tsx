import Link from 'next/link'
import type { App, Category, SiteSetting } from '@/payload-types'
import { CookieSettingsButton } from './Analytics'

type Props = { settings: SiteSetting; showCookieButton: boolean; topics: Category[]; tools: Pick<App, 'id' | 'name' | 'slug'>[] }

/** Site-wide footer. Lists every topic and live tool so each is linked from every page. */
export default function SiteFooter({ settings, showCookieButton, topics, tools }: Props) {
  const year = new Date().getFullYear()
  return (
    <footer className="site-footer">
      <div className="wrap">
        <div className="footer-grid five">
          <div>
            <Link href="/" className="logo">
              <span className="logo-mark" aria-hidden="true">th</span>
              <span>techies<span className="accent">_</span>help</span>
            </Link>
            <p className="muted" style={{ maxWidth: '38ch', marginTop: 14 }}>{settings.tagline}</p>
          </div>
          <nav aria-label="Tools">
            <h2>Tools</h2>
            <ul>
              {tools.slice(0, 6).map((t) => <li key={t.id}><Link href={`/apps/${t.slug}`}>{t.name}</Link></li>)}
              <li><Link href="/apps">All tools →</Link></li>
            </ul>
          </nav>
          <nav aria-label="Topics">
            <h2>Topics</h2>
            <ul>
              {topics.map((c) => <li key={c.id}><Link href={`/topics/${c.slug}`}>{c.name}</Link></li>)}
              <li><Link href="/tags">All tags →</Link></li>
            </ul>
          </nav>
          <nav aria-label="Site">
            <h2>Site</h2>
            <ul>
              <li><Link href="/articles">Articles</Link></li>
              <li><Link href="/walkthroughs">Walkthroughs</Link></li>
              <li><Link href="/reference">Reference: ArchiMate, C4, TOGAF</Link></li>
              <li><Link href="/patch-tuesday">Patch Tuesday</Link></li>
              <li><Link href="/cheat-sheets">Cheat sheets</Link></li>
              <li><Link href="/templates">Templates</Link></li>
              <li><Link href="/roadmap">Roadmap</Link></li>
              <li><Link href="/vision">The vision</Link></li>
              <li><Link href="/about">About</Link></li>
              <li><Link href="/advertise">Advertise &amp; sponsor</Link></li>
              <li><Link href="/search">Search</Link></li>
            </ul>
          </nav>
          <div>
            <h2>Elsewhere</h2>
            <ul>
              {(settings.socials ?? []).map((s) => (
                <li key={s.id ?? s.url}><a href={s.url} rel="me noopener" target="_blank">{s.platform}</a></li>
              ))}
              <li><Link href="/feed.xml">RSS feed</Link></li>
              <li><Link href="/privacy">Privacy &amp; cookies</Link></li>
            </ul>
          </div>
        </div>
        <div className="small">
          <span>© {year} {settings.siteName}. Independent and not affiliated with any vendor mentioned. Sponsored content is always labelled.</span>
          {showCookieButton && <CookieSettingsButton />}
        </div>
      </div>
    </footer>
  )
}
