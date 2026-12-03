import Link from 'next/link'
import type { SiteSetting } from '@/payload-types'
import { CookieSettingsButton } from './Analytics'

export default function SiteFooter({ settings, showCookieButton }: { settings: SiteSetting; showCookieButton: boolean }) {
  const year = new Date().getFullYear()
  return (
    <footer className="site-footer">
      <div className="wrap">
        <div className="footer-grid">
          <div>
            <Link href="/" className="logo">
              <span className="logo-mark" aria-hidden="true">th</span>
              <span>techies<span className="accent">_</span>help</span>
            </Link>
            <p className="muted" style={{ maxWidth: '38ch', marginTop: 14 }}>{settings.tagline}</p>
          </div>
          <div>
            <h4>Explore</h4>
            <ul>
              <li><Link href="/apps">Apps &amp; tools</Link></li>
              <li><Link href="/articles">Articles</Link></li>
              <li><Link href="/search">Search</Link></li>
              <li><Link href="/feed.xml">RSS feed</Link></li>
            </ul>
          </div>
          <div>
            <h4>About</h4>
            <ul>
              <li><Link href="/vision">The vision</Link></li>
              <li><Link href="/about">Who’s behind it</Link></li>
              <li><Link href="/advertise">Advertise &amp; sponsor</Link></li>
            </ul>
          </div>
          <div>
            <h4>Elsewhere</h4>
            <ul>
              {(settings.socials ?? []).map((s) => (
                <li key={s.id ?? s.url}><a href={s.url} rel="me noopener" target="_blank">{s.platform}</a></li>
              ))}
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
