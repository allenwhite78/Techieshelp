import Link from './Link'
import type { SiteSetting } from '@/payload-types'
import { buildFooter } from '@/lib/nav'
import { getNavConfig, getNavData } from '@/lib/navData'
import { CookieSettingsButton } from './Analytics'
import NewsletterSignup from '@/components/newsletter/NewsletterSignup'

type Props = { settings: SiteSetting; showCookieButton: boolean }

/**
 * Site-wide footer (navigation handoff §9): Explore · Learn · Techies Help · Follow, edited in Settings → Navigation.
 * Links to sections with nothing published yet are hidden, and so is a column that ends up empty.
 */
export default async function SiteFooter({ settings, showCookieButton }: Props) {
  const [cfg, data] = await Promise.all([getNavConfig(), getNavData()])
  const columns = buildFooter(cfg, data)
  const socials = settings.socials ?? []
  const year = new Date().getFullYear()
  return (
    <footer className="site-footer">
      <div className="wrap">
        <NewsletterSignup id="footer" />
        <div className="footer-grid five">
          <div>
            <Link href="/" className="logo">
              <span className="logo-mark" aria-hidden="true">th</span>
              <span>techies<span className="accent">_</span>help</span>
            </Link>
            <p className="muted" style={{ maxWidth: '38ch', marginTop: 14 }}>{settings.tagline}</p>
          </div>
          {columns.map((c, i) => (
            <nav key={c.heading} aria-label={c.heading}>
              <h2>{c.heading}</h2>
              <ul>
                {c.links.map((l) => <li key={`${l.label}|${l.href}`}><Link prefetch={false} href={l.href}>{l.label}</Link></li>)}
                {i === columns.length - 1 && socials.map((s) => (
                  <li key={s.id ?? s.url}><a href={s.url} rel="me noopener" target="_blank">{s.platform}</a></li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="small">
          <span>© {year} {settings.operatorName || settings.siteName}. Techies Help is independent and not affiliated with any vendor. Sponsored content is always labelled.</span>
          {showCookieButton && <CookieSettingsButton />}
        </div>
      </div>
    </footer>
  )
}
