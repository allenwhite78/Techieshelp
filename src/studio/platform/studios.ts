/**
 * The studios, in one place (premium studios handoff §0.7–0.8; CIO direction §4).
 *
 * Everything that lists studios reads this: the header's "Studios" menu, the `/studios` hub, the project
 * library's type filter, ⌘K search and the default for each studio's "Store data in this browser" switch.
 * Patch Tuesday is listed here too (`projects: false`): its pages are the studio, and it keeps no projects.
 *
 * Public wording is "Studios", never "Premium" (CIO direction §4.1). Only `live` studios are linked. At most one
 * `next` studio is shown, greyed, as "In development", and only one that's already on the public roadmap.
 * The header keeps its single "Diagram Studio" button until a second studio is live; then it becomes "Studios ▾".
 */

export type StudioId = 'diagram' | 'it-calendar' | 'patch-tuesday' | 'cloud-costs' | 'documents'
export type StudioStatus = 'live' | 'next' | 'planned'

export type StudioInfo = {
  id: StudioId
  name: string
  /** One line: what you get from it (the home page cards, the menu and `/studios` all show this). */
  tagline: string
  /** A short glyph for menus and cards (decorative; the name carries the meaning). */
  icon: string
  /** The app (noindex, no ads). */
  app: string
  /** The landing page (indexed; holds the SEO). */
  landing: string
  status: StudioStatus
  /** Shown as a "Beta" label beside the name. */
  beta?: boolean
  /**
   * Default for the per-project "Store data in this browser" switch (handoff §0.4): on where the project *is* the
   * data the reader made (diagrams, stacks), off where it holds a reader's own export (bills, tenant data).
   */
  storeDataByDefault: boolean
  /**
   * False for a studio that is listed but keeps no projects (Patch Tuesday, master roadmap C1 item 1.5): the project
   * library's type filter and the "Store data in this browser" switch skip it. Absent means true.
   */
  projects?: boolean
}

export const STUDIOS: StudioInfo[] = [
  {
    id: 'diagram',
    name: 'Diagram Studio',
    tagline: 'Go from a blank page to an AWS, Azure, C4 or ArchiMate diagram, ready for Word and PowerPoint',
    icon: '◇',
    app: '/studio',
    landing: '/diagram-studio',
    status: 'live',
    storeDataByDefault: true,
  },
  {
    id: 'it-calendar',
    name: 'IT Calendar',
    tagline: 'Know what loses support and when, for the products you run, on one timeline',
    icon: '▦',
    app: '/studio/it-calendar',
    landing: '/apps/it-deadline-calendar',
    status: 'live',
    storeDataByDefault: true,
  },
  {
    // Listed in the Studios section only: its app and landing are the existing, indexed `/patch-tuesday` (same URLs,
    // ads, feed and JSON/CSV). It keeps no projects.
    id: 'patch-tuesday',
    name: 'Patch Tuesday',
    tagline: 'Microsoft’s monthly security updates: what to patch first, a CAB summary, trends and a feed',
    icon: '⚑',
    app: '/patch-tuesday',
    landing: '/patch-tuesday',
    status: 'live',
    storeDataByDefault: false,
    projects: false,
  },
  {
    id: 'cloud-costs',
    name: 'Cloud Cost Explorer',
    tagline: 'See why your AWS, Azure, Google Cloud or Oracle bill changed, month after month, without uploading it',
    icon: '£',
    app: '/studio/cloud-costs',
    landing: '/apps/cloud-cost-explorer',
    // Launched as Beta on Chalks' visual review (15 Dec 2026, 15:31 UK: "they look great"). Beta until a real bill of
    // each supported format has reconciled (premium studios handoff, amendment C).
    status: 'live',
    beta: true,
    storeDataByDefault: false,
  },
  {
    // Studio 3 (Document Studio handoff, Chalks 18 Dec). Launched in DS5c after Chalks reviewed the screenshots
    // (19 Dec 2026, 10:20 UK: "The launch document studio is done").
    id: 'documents',
    name: 'Document Studio',
    tagline: 'Redact, clean, combine and compare documents without uploading them, and with no AI',
    icon: '▤',
    app: '/studio/documents',
    landing: '/document-studio',
    status: 'live',
    storeDataByDefault: false,
  },
]

/** Studios that keep projects (the library's type filter and the store-data switch only consider these). */
export const projectStudios = (list: StudioInfo[] = STUDIOS) => list.filter((s) => s.projects !== false)
/** The app studios shown as large cards on the home page: every live one except listings such as Patch Tuesday. */
export const appStudios = (list: StudioInfo[] = STUDIOS) => liveStudios(list).filter((s) => !isListingOnly(s))
/** A studio whose app is its own landing page (only a listing, so menus show one link, not "Open" and "About"). */
export const isListingOnly = (s: StudioInfo) => s.app === s.landing
export const studioById = (id: StudioId, list: StudioInfo[] = STUDIOS): StudioInfo | undefined => list.find((s) => s.id === id)
export const liveStudios = (list: StudioInfo[] = STUDIOS) => list.filter((s) => s.status === 'live')
/** The one studio shown as "In development", if any. */
export const nextStudio = (list: StudioInfo[] = STUDIOS) => list.find((s) => s.status === 'next')
/** The header menu and the `/studios` hub appear once a second studio is live (handoff §0.8). */
export const showStudiosMenu = (list: StudioInfo[] = STUDIOS) => liveStudios(list).length >= 2
