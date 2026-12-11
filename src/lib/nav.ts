/**
 * Site navigation (claude/build-handoff-navigation.md): menus, footer and the rules that hide a link until its
 * section has published content. Pure data and functions; the Payload global `navigation` lets Chalks edit labels,
 * order, featured items and footer links, and these defaults fill anything left empty.
 */

/** What a link depends on. A link with a source shows only once that source has at least one published item. */
export const NAV_SOURCES = [
  'apps', 'walkthroughs', 'reference', 'cheatSheets', 'articles', 'topics', 'guides',
  'templates', 'templatesWord', 'templatesPowerpoint', 'patchTuesday', 'toolkit',
  'legalTerms', 'legalAccessibility', 'legalSecurity', 'legalLicences',
] as const
export type NavSource = (typeof NAV_SOURCES)[number]
export const NAV_SOURCE_LABELS: Record<NavSource, string> = {
  apps: 'Tools',
  walkthroughs: 'Walkthroughs',
  reference: 'Reference pages',
  cheatSheets: 'Cheat sheets',
  articles: 'Articles',
  topics: 'Topics',
  guides: 'Setup guides',
  templates: 'Templates (any)',
  templatesWord: 'Word templates',
  templatesPowerpoint: 'PowerPoint templates',
  patchTuesday: 'Patch Tuesday',
  legalTerms: 'Terms of use (once published)',
  legalAccessibility: 'Accessibility statement (once published)',
  legalSecurity: 'Security page (once published)',
  legalLicences: 'Licences page (once published)',
  toolkit: 'My toolkit',
}

export type NavLink = {
  label: string
  href: string
  description?: string | null
  /** Hide until this source has published items. */
  source?: NavSource | null
  /** Hide until this tool (slug) is live. */
  requiresTool?: string | null
  /** Show even when the source is empty (e.g. a section that should be visible before launch). */
  alwaysShow?: boolean | null
}
export type FooterColumn = { heading: string; links: NavLink[] }

export type NavConfig = {
  labels: { tools: string; studio: string; learn: string; read: string; guides: string }
  studioHref: string
  featured: NavLink[]
  quickLinks: NavLink[]
  learn: NavLink[]
  guideVendors: NavLink[]
  footer: FooterColumn[]
}

/** Counts of published items per source, and the bits of live data the menus show. */
export type NavData = {
  counts: Record<NavSource, number>
  liveTools: string[]
  categories: { slug: string; name: string; icon?: string | null; count: number }[]
  walkthroughCategories: { key: string; label: string; count: number }[]
  latestPatch: { slug: string; label: string } | null
  /** Template categories with live templates, in catalogue order. */
  templateCategories?: { key: string; label: string; count: number }[]
  /** Topics with published articles, most articles first. */
  articleTopics?: { slug: string; name: string; count: number }[]
  /** The newest published articles. */
  latestArticles?: { slug: string; title: string }[]
}

/** Role hubs (navigation handoff §5.2). */
export const ROLE_LINKS: NavLink[] = [
  { label: 'Architects', href: '/for/architects', source: 'apps' },
  { label: 'Administrators', href: '/for/administrators', source: 'apps' },
  { label: 'Engineers', href: '/for/engineers', source: 'apps' },
  { label: 'Security', href: '/for/security', source: 'apps' },
  { label: 'Developers', href: '/for/developers', source: 'apps' },
  { label: 'Managers', href: '/for/managers', source: 'apps' },
]

/** Where the Diagram Studio button pointed before /studio and /diagram-studio existed. */
const LEGACY_STUDIO_HREF = '/apps/architecture-diagram-generator'

export const DEFAULT_NAV: NavConfig = {
  labels: { tools: 'Tools', studio: 'Diagram Studio', learn: 'Learn', read: 'Read', guides: 'Guides & templates' },
  // The app itself: returning users open their last project, new ones get the template picker, which links to
  // the landing page (decision-studio-landing.md §2). Editable in Navigation → Diagram Studio link.
  studioHref: '/studio',
  featured: [
    { label: 'Network & DNS lookups', href: '/topics/networking', description: 'Look up DNS, mail and domain records from your browser', requiresTool: 'dns-lookup' },
    { label: 'Domain Health Check', href: '/apps/domain-health-check', description: 'DNS, mail and certificate checks for a domain in one go', requiresTool: 'domain-health-check' },
    { label: 'Diagram Studio', href: '/diagram-studio', description: 'Draw architecture diagrams in your browser, from ready-made templates' },
  ],
  quickLinks: [
    { label: 'Editor’s picks', href: '/#shelf-picks', source: 'apps' },
    { label: 'New tools', href: '/apps?sort=newest', source: 'apps' },
    { label: 'All tools', href: '/apps', source: 'apps' },
    { label: 'Use with AI assistants (MCP)', href: '/mcp', source: 'apps' },
  ],
  learn: [
    { label: 'Reference: ArchiMate', href: '/reference/archimate', source: 'reference' },
    { label: 'Reference: C4', href: '/reference/c4', source: 'reference' },
    { label: 'Reference: TOGAF', href: '/reference/togaf', source: 'reference' },
    { label: 'Cheat sheets', href: '/cheat-sheets', source: 'cheatSheets' },
    { label: 'Browse by topic', href: '/topics', source: 'topics' },
  ],
  guideVendors: [
    { label: 'Microsoft Entra', href: '/guides?vendor=microsoft-entra', source: 'guides' },
    { label: 'Microsoft 365', href: '/guides?vendor=microsoft-365', source: 'guides' },
    { label: 'Azure', href: '/guides?vendor=azure', source: 'guides' },
    { label: 'AWS', href: '/guides?vendor=aws', source: 'guides' },
    { label: 'Firewalls', href: '/guides?vendor=firewalls', source: 'guides' },
  ],
  footer: [
    {
      heading: 'Explore',
      links: [
        { label: 'Tools', href: '/apps', source: 'apps' },
        { label: 'Diagram Studio', href: '/diagram-studio' },
        { label: 'Walkthroughs', href: '/walkthroughs', source: 'walkthroughs' },
        { label: 'Setup guides', href: '/guides', source: 'guides' },
        { label: 'Templates', href: '/templates', source: 'templates' },
        { label: 'Cheat sheets', href: '/cheat-sheets', source: 'cheatSheets' },
        { label: 'Patch Tuesday', href: '/patch-tuesday', source: 'patchTuesday' },
        { label: 'AI assistants (MCP)', href: '/mcp', source: 'apps' },
      ],
    },
    {
      heading: 'Learn',
      links: [
        { label: 'Reference: ArchiMate', href: '/reference/archimate', source: 'reference' },
        { label: 'Reference: C4', href: '/reference/c4', source: 'reference' },
        { label: 'Reference: TOGAF', href: '/reference/togaf', source: 'reference' },
        { label: 'Articles', href: '/articles', source: 'articles' },
        { label: 'Topics', href: '/topics', source: 'topics' },
        { label: 'Tags', href: '/tags', source: 'topics' },
        { label: 'Roles', href: '/for', source: 'apps' },
      ],
    },
    {
      heading: 'Techies Help',
      links: [
        { label: 'Roadmap', href: '/roadmap' },
        { label: 'Vision', href: '/vision' },
        { label: 'About', href: '/about' },
        { label: 'Advertise', href: '/advertise' },
        { label: 'Terms', href: '/terms', source: 'legalTerms' },
        { label: 'Privacy & cookies', href: '/privacy' },
        { label: 'Accessibility', href: '/accessibility', source: 'legalAccessibility' },
        { label: 'Security', href: '/security', source: 'legalSecurity' },
        { label: 'Licences', href: '/licences', source: 'legalLicences' },
      ],
    },
    {
      heading: 'Follow',
      links: [
        { label: 'RSS feed', href: '/feed.xml' },
        { label: 'Patch Tuesday RSS', href: '/patch-tuesday/feed.xml', source: 'patchTuesday' },
        { label: 'llms.txt', href: '/llms.txt' },
      ],
    },
  ],
}

/** Shown when its source has published items (or it's marked always-show) and any tool it needs is live. */
export function isVisible(link: NavLink, data: Pick<NavData, 'counts' | 'liveTools'>): boolean {
  if (link.requiresTool && !data.liveTools.includes(link.requiresTool)) return false
  if (link.alwaysShow) return true
  return !link.source || (data.counts[link.source] ?? 0) > 0
}
export const visibleLinks = (links: NavLink[], data: Pick<NavData, 'counts' | 'liveTools'>) => links.filter((l) => isVisible(l, data))

/** Merge the editable global over the defaults: empty arrays and blank labels fall back to the code. */
export function mergeNav(g: Partial<{
  labels: Partial<NavConfig['labels']> | null
  studioHref: string | null
  featured: NavLink[] | null
  quickLinks: NavLink[] | null
  learn: NavLink[] | null
  guideVendors: NavLink[] | null
  footer: FooterColumn[] | null
}> | null | undefined): NavConfig {
  // Lists saved before Diagram Studio had its own landing page still point "Diagram Studio" at the generator.
  const fixStudio = <T extends { label?: string | null; href: string }>(x: T): T => (x.href === LEGACY_STUDIO_HREF && /diagram studio/i.test(x.label ?? '') ? { ...x, href: '/diagram-studio', requiresTool: undefined } : x)
  const pick = <T extends { label?: string | null; href: string }>(v: T[] | null | undefined, d: T[]) => (Array.isArray(v) && v.length ? v : d).map(fixStudio)
  const l = g?.labels ?? {}
  return {
    labels: {
      tools: l.tools?.trim() || DEFAULT_NAV.labels.tools,
      studio: l.studio?.trim() || DEFAULT_NAV.labels.studio,
      learn: l.learn?.trim() || DEFAULT_NAV.labels.learn,
      read: l.read?.trim() || DEFAULT_NAV.labels.read,
      guides: l.guides?.trim() || DEFAULT_NAV.labels.guides,
    },
    // The old default (the generator) counts as unset, so the button follows the new default without an admin edit.
    studioHref: (g?.studioHref?.trim() !== LEGACY_STUDIO_HREF && g?.studioHref?.trim()) || DEFAULT_NAV.studioHref,
    featured: pick(g?.featured, DEFAULT_NAV.featured),
    quickLinks: pick(g?.quickLinks, DEFAULT_NAV.quickLinks),
    // Articles moved to the Read menu: drop them from a Learn list saved before it existed.
    learn: pick(g?.learn, DEFAULT_NAV.learn).filter((x) => x.href !== '/articles'),
    guideVendors: pick(g?.guideVendors, DEFAULT_NAV.guideVendors),
    footer: (Array.isArray(g?.footer) && g.footer.length ? g.footer : DEFAULT_NAV.footer).map((c) => ({ heading: c.heading, links: (c.links ?? []).map(fixStudio) })),
  }
}

/** Text for the Patch Tuesday announcement bar, by rule from the month's data (navigation handoff §6). */
export function patchAnnouncement(monthLabel: string, stats: { total: number; critical: number; exploited: number }): string {
  const lead = `${monthLabel} Patch Tuesday:`
  if (stats.exploited > 0) return `${lead} ${stats.exploited} exploited zero-day${stats.exploited === 1 ? '' : 's'}. See what to patch first →`
  return `${lead} ${stats.total} fix${stats.total === 1 ? '' : 'es'}, ${stats.critical} critical. See what to patch first →`
}

/** Whether the announcement bar shows now: switched on, has text, and hasn't expired. */
export function announcementActive(s: { announcementEnabled?: boolean | null; announcementText?: string | null; announcementExpiresAt?: string | null }, now = Date.now()): boolean {
  if (!s.announcementEnabled || !s.announcementText?.trim()) return false
  const exp = s.announcementExpiresAt ? Date.parse(s.announcementExpiresAt) : NaN
  return !Number.isFinite(exp) || exp > now
}

/** A stable id for "dismiss this announcement" in the visitor's browser: changes whenever the text or link does. */
export function announcementId(text: string, link?: string | null): string {
  let h = 2166136261
  for (const ch of `${text}|${link ?? ''}`) h = Math.imul(h ^ ch.charCodeAt(0), 16777619)
  return (h >>> 0).toString(36)
}

/* ---------------------------------------------------------------- Menus as plain data for the header and sheet */

export type MenuLink = { label: string; href: string; description?: string | null; count?: number }
export type MenuSection = { heading: string; href?: string; links: MenuLink[]; more?: MenuLink }
export type Menu = { key: 'tools' | 'learn' | 'read' | 'guides'; label: string; href: string; columns: MenuSection[] }

const asMenuLinks = (links: NavLink[]): MenuLink[] => links.map(({ label, href, description }) => ({ label, href, description: description ?? null }))

/** The drop-down menus, with anything empty already removed (navigation handoff §3). */
export function buildMenus(cfg: NavConfig, data: NavData): Menu[] {
  const show = (l: NavLink[]) => asMenuLinks(visibleLinks(l, data))
  const menus: Menu[] = []

  if (data.counts.apps > 0) {
    const cols: MenuSection[] = [
      { heading: 'Categories', href: '/topics', links: data.categories.map((c) => ({ label: c.name, href: `/topics/${c.slug}`, count: c.count })) },
      { heading: 'Featured', links: show(cfg.featured) },
      { heading: 'Browse by role', links: show(ROLE_LINKS) },
      { heading: 'Quick lists', links: show(cfg.quickLinks) },
    ]
    menus.push({ key: 'tools', label: cfg.labels.tools, href: '/apps', columns: cols.filter((c) => c.links.length) })
  }

  const learn: MenuSection[] = []
  if (data.counts.walkthroughs > 0)
    learn.push({
      heading: 'Walkthroughs',
      href: '/walkthroughs',
      links: data.walkthroughCategories.map((c) => ({ label: c.label, href: `/walkthroughs?category=${c.key}`, count: c.count })),
      more: { label: 'All walkthroughs', href: '/walkthroughs' },
    })
  const learnLinks = show(cfg.learn)
  if (learnLinks.length) learn.push({ heading: 'Reference and reading', links: learnLinks })
  if (learn.length) menus.push({ key: 'learn', label: cfg.labels.learn, href: data.counts.walkthroughs > 0 ? '/walkthroughs' : '/articles', columns: learn })

  const read: MenuSection[] = []
  if (data.counts.articles > 0) {
    read.push({
      heading: 'Articles by topic',
      href: '/articles',
      links: (data.articleTopics ?? []).slice(0, 8).map((t) => ({ label: t.name, href: `/topics/${t.slug}#articles`, count: t.count })),
      more: { label: `All ${data.counts.articles} articles`, href: '/articles' },
    })
    if (data.latestArticles?.length) read.push({ heading: 'Latest', href: '/articles', links: data.latestArticles.slice(0, 5).map((a) => ({ label: a.title, href: `/articles/${a.slug}` })) })
  }
  if (data.latestPatch)
    read.push({
      heading: 'Patch Tuesday',
      href: '/patch-tuesday',
      links: [{ label: `Latest: ${data.latestPatch.label}`, href: `/patch-tuesday/${data.latestPatch.slug}` }],
      more: { label: 'All months', href: '/patch-tuesday' },
    })
  if (read.length) menus.push({ key: 'read', label: cfg.labels.read || DEFAULT_NAV.labels.read, href: data.counts.articles > 0 ? '/articles' : '/patch-tuesday', columns: read })

  const guides: MenuSection[] = []
  if (data.counts.guides > 0) guides.push({ heading: 'Setup guides', href: '/guides', links: show(cfg.guideVendors), more: { label: 'All guides', href: '/guides' } })
  if (data.counts.templates > 0)
    guides.push({
      heading: 'Templates',
      href: '/templates',
      links: (data.templateCategories ?? []).map((c) => ({ label: c.label, href: `/templates?category=${c.key}`, count: c.count })),
      more: { label: 'All templates', href: '/templates' },
    })
  if (guides.length) menus.push({ key: 'guides', label: cfg.labels.guides, href: data.counts.guides > 0 ? '/guides' : guides[0].href ?? '/templates', columns: guides })

  return menus
}

/** Footer columns with hidden links removed and empty columns dropped. */
export function buildFooter(cfg: NavConfig, data: NavData): { heading: string; links: MenuLink[] }[] {
  return cfg.footer.map((c) => ({ heading: c.heading, links: asMenuLinks(visibleLinks(c.links, data)) })).filter((c) => c.links.length)
}
