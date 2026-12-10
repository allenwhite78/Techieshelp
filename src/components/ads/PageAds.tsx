import { Fragment, type ReactNode } from 'react'
import AdSlot from '@/components/AdSlot'
import { listingAdPositions, type PageType } from '@/lib/adSlots'

/**
 * Layout helpers for ad placements (advertising v2 §2.3). Pages use these rather than placing
 * <AdSlot> by hand, so spacing, separation from downloads and mobile behaviour stay consistent.
 * Each renders nothing when the slot is empty.
 */

type Target = { appId?: number; categoryIds?: number[] }

/** Below the page heading / "In short". */
export function TopAd({ pageType, ...t }: { pageType: PageType } & Target) {
  return <AdSlot pageType={pageType} position="top" className="slot-pad" {...t} />
}

/** In the sidebar, under "On this page". Sticky on wide screens, hidden on mobile (the end slot covers it). */
export function SidebarAd({ pageType, ...t }: { pageType: PageType } & Target) {
  return (
    <div className="ad-place-side">
      <AdSlot pageType={pageType} position="sidebar" {...t} />
    </div>
  )
}

/**
 * After the main content, before Related. Set `nearDownloads` on pages with download buttons
 * (templates, cheat sheets, Patch Tuesday data) for the 48px gap and divider (§1.4).
 */
export function EndAd({ pageType, nearDownloads, ...t }: { pageType: PageType; nearDownloads?: boolean } & Target) {
  return (
    <div className="ad-place-end">
      <AdSlot pageType={pageType} position="end" className={nearDownloads ? 'ad-apart' : undefined} {...t} />
    </div>
  )
}

/**
 * Renders a grid's items with a full-row native card after every 12 (max 3, §2.2).
 * Only the first card may show the house "Advertise" promo, so short pages don't fill with it.
 */
export function WithListingAds<T>({
  items,
  render,
  pageType = 'listing',
  categoryIds,
}: {
  items: T[]
  render: (item: T, index: number) => ReactNode
  pageType?: PageType
  categoryIds?: number[]
}) {
  const after = new Set(listingAdPositions(items.length))
  let n = 0
  return (
    <>
      {items.map((item, i) => {
        const showAd = after.has(i + 1) && i + 1 < items.length
        const first = showAd && n++ === 0
        return (
          <Fragment key={i}>
            {render(item, i)}
            {showAd && <AdSlot pageType={pageType} position="listingCard" className="ad-row" categoryIds={categoryIds} house={first} />}
          </Fragment>
        )
      })}
    </>
  )
}
