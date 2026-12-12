/**
 * The studios, in one place (premium studios handoff §0.7–0.8; CIO direction §4).
 *
 * Everything that lists studios reads this: the header's "Studios" menu, the `/studios` hub, the project
 * library's type filter, ⌘K search and the default for each studio's "Store data in this browser" switch.
 *
 * Public wording is "Studios", never "Premium" (CIO direction §4.1). Only `live` studios are linked. At most one
 * `next` studio is shown, greyed, as "In development", and only one that's already on the public roadmap.
 * The header keeps its single "Diagram Studio" button until a second studio is live; then it becomes "Studios ▾".
 */

export type StudioId = 'diagram' | 'it-calendar' | 'cloud-costs'
export type StudioStatus = 'live' | 'next' | 'planned'

export type StudioInfo = {
  id: StudioId
  name: string
  /** One line: the job it does (and, where fair, what it replaces). */
  tagline: string
  /** A short glyph for menus and cards (decorative; the name carries the meaning). */
  icon: string
  /** The app (noindex, no ads). */
  app: string
  /** The landing page (indexed; holds the SEO). */
  landing: string
  status: StudioStatus
  /**
   * Default for the per-project "Store data in this browser" switch (handoff §0.4): on where the project *is* the
   * data the reader made (diagrams, stacks), off where it holds a reader's own export (bills, tenant data).
   */
  storeDataByDefault: boolean
}

export const STUDIOS: StudioInfo[] = [
  {
    id: 'diagram',
    name: 'Diagram Studio',
    tagline: 'Architecture diagrams in C4, ArchiMate and cloud icons, with Word and PowerPoint export',
    icon: '◇',
    app: '/studio',
    landing: '/diagram-studio',
    status: 'live',
    storeDataByDefault: true,
  },
  {
    id: 'it-calendar',
    name: 'IT Calendar',
    tagline: 'End-of-support, release and compliance dates for the products you run, on one timeline',
    icon: '▦',
    app: '/studio/it-calendar',
    landing: '/apps/it-deadline-calendar',
    status: 'next',
    storeDataByDefault: true,
  },
  {
    id: 'cloud-costs',
    name: 'Cloud Cost Explorer',
    tagline: 'Explore AWS and Azure bills in your browser, month after month',
    icon: '£',
    app: '/studio/cloud-costs',
    landing: '/apps/cloud-cost-explorer',
    status: 'planned',
    storeDataByDefault: false,
  },
]

export const studioById = (id: StudioId, list: StudioInfo[] = STUDIOS): StudioInfo | undefined => list.find((s) => s.id === id)
export const liveStudios = (list: StudioInfo[] = STUDIOS) => list.filter((s) => s.status === 'live')
/** The one studio shown as "In development", if any. */
export const nextStudio = (list: StudioInfo[] = STUDIOS) => list.find((s) => s.status === 'next')
/** The header menu and the `/studios` hub appear once a second studio is live (handoff §0.8). */
export const showStudiosMenu = (list: StudioInfo[] = STUDIOS) => liveStudios(list).length >= 2
