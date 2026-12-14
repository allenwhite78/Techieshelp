import Link from './Link'
import type { SiteSetting } from '@/payload-types'
import { announcementActive, announcementId, buildFooter, buildMenus } from '@/lib/nav'
import { getNavConfig, getNavData } from '@/lib/navData'
import ThemeToggle from './ThemeToggle'
import AnnouncementBar from './nav/AnnouncementBar'
import MegaMenus from './nav/MegaMenus'
import MobileSheet from './nav/MobileSheet'
import ToolkitLink from './nav/ToolkitLink'
import CommandPalette from './nav/CommandPalette'
import SearchButton from './nav/SearchButton'
import StudioLaunch from '@/studio/StudioLaunch'
import StudiosMenu from './nav/StudiosMenu'
import { liveStudios, showStudiosMenu } from '@/studio/platform/studios'

/**
 * Site header (navigation handoff §3): Tools ▾ · Diagram Studio · Learn ▾ · Guides & templates ▾, then Search,
 * My toolkit and the theme toggle. Menus and their items hide until their sections have published content.
 * The Diagram Studio button becomes a "Studios ▾" menu once a second studio is live (studio platform registry).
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
          <Link href="/" className="logo">
            <span className="sr-only">{settings.siteName} home</span>
            <span className="logo-mark" aria-hidden="true">th</span>
            <span aria-hidden="true">
              techies<span className="accent">_</span>help<span className="cursor" aria-hidden="true" />
            </span>
          </Link>
          <nav className="nav" aria-label="Main">
            <MegaMenus menus={menus} afterFirst={showStudiosMenu() ? <StudiosMenu /> : <StudioLaunch href={cfg.studioHref} source="header" className="studio-btn">{cfg.labels.studio}</StudioLaunch>} />
          </nav>
          <div className="header-utils">
            <SearchButton />
            <ToolkitLink />
            <ThemeToggle />
            <MobileSheet menus={menus} studio={{ label: cfg.labels.studio, href: cfg.studioHref }} studios={showStudiosMenu() ? liveStudios().map((s) => ({ label: s.name, href: s.landing, icon: s.icon })) : undefined} footer={footerLinks} />
          </div>
        </div>
      </header>
      <CommandPalette studioHref={cfg.studioHref} />
    </>
  )
}
