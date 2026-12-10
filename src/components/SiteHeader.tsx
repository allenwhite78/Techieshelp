import Link from 'next/link'
import type { SiteSetting } from '@/payload-types'
import { announcementActive, announcementId, buildFooter, buildMenus } from '@/lib/nav'
import { getNavConfig, getNavData } from '@/lib/navData'
import ThemeToggle from './ThemeToggle'
import AnnouncementBar from './nav/AnnouncementBar'
import MegaMenus from './nav/MegaMenus'
import MobileSheet from './nav/MobileSheet'
import ToolkitLink from './nav/ToolkitLink'

/**
 * Site header (navigation handoff §3): Tools ▾ · Diagram Studio · Learn ▾ · Guides & templates ▾, then Search,
 * My toolkit and the theme toggle. Menus and their items hide until their sections have published content.
 */
export default async function SiteHeader({ settings }: { settings: SiteSetting }) {
  const [cfg, data] = await Promise.all([getNavConfig(), getNavData()])
  const menus = buildMenus(cfg, data)
  const footerLinks = buildFooter(cfg, data).flatMap((c) => c.links).filter((l) => ['/roadmap', '/vision', '/about', '/advertise', '/privacy'].includes(l.href))
  const showAnnounce = announcementActive(settings)
  return (
    <>
      <a href="#main" className="skip">Skip to content</a>
      {showAnnounce && <AnnouncementBar id={announcementId(settings.announcementText!, settings.announcementLink)} text={settings.announcementText!} link={settings.announcementLink} />}
      <header className="site-header">
        <div className="wrap">
          <Link href="/" className="logo" aria-label={`${settings.siteName} home`}>
            <span className="logo-mark" aria-hidden="true">th</span>
            <span>
              techies<span className="accent">_</span>help<span className="cursor" aria-hidden="true" />
            </span>
          </Link>
          <nav className="nav" aria-label="Main">
            <MegaMenus menus={menus} afterFirst={<Link prefetch={false} href={cfg.studioHref} className="studio-btn">{cfg.labels.studio}</Link>} />
          </nav>
          <div className="header-utils">
            <Link href="/search" className="btn ghost sm header-cta search-btn" aria-label="Search">⌕ <span className="search-label">Search</span></Link>
            <ToolkitLink />
            <ThemeToggle />
            <MobileSheet menus={menus} studio={{ label: cfg.labels.studio, href: cfg.studioHref }} footer={footerLinks} />
          </div>
        </div>
      </header>
    </>
  )
}
