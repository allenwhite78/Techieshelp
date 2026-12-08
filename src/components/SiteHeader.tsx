import Link from 'next/link'
import type { SiteSetting } from '@/payload-types'
import ThemeToggle from './ThemeToggle'

const NAV = [
  { href: '/apps', label: 'Tools' },
  { href: '/articles', label: 'Articles' },
  { href: '/walkthroughs', label: 'Walkthroughs' },
  { href: '/patch-tuesday', label: 'Patch Tuesday' },
  { href: '/cheat-sheets', label: 'Cheat sheets' },
  { href: '/templates', label: 'Templates' },
  { href: '/topics', label: 'Topics' },
  { href: '/reference', label: 'Reference' },
]

export default function SiteHeader({ settings }: { settings: SiteSetting }) {
  return (
    <>
      <a href="#main" className="skip">Skip to content</a>
      {settings.announcementEnabled && settings.announcementText && (
        <div className="announce">
          {settings.announcementLink ? <Link href={settings.announcementLink}>{settings.announcementText}</Link> : settings.announcementText}
        </div>
      )}
      <header className="site-header">
        <div className="wrap">
          <Link href="/" className="logo" aria-label={`${settings.siteName} home`}>
            <span className="logo-mark" aria-hidden="true">th</span>
            <span>
              techies<span className="accent">_</span>help<span className="cursor" aria-hidden="true" />
            </span>
          </Link>
          <nav className="nav" aria-label="Main">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href}>{n.label}</Link>
            ))}
          </nav>
          <Link href="/search" className="btn ghost sm header-cta" aria-label="Search">⌕ Search</Link>
          <ThemeToggle />
          <details className="mobile-nav">
            <summary aria-label="Menu">menu</summary>
            <nav className="mobile-panel" aria-label="Mobile">
              {NAV.map((n) => (
                <Link key={n.href} href={n.href}>{n.label}</Link>
              ))}
              <Link href="/search">Search</Link>
            </nav>
          </details>
        </div>
      </header>
    </>
  )
}
