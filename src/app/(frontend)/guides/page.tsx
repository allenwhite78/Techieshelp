import { Fragment } from 'react'
import type { Metadata } from 'next'
import Link from '../../../components/Link'
import Breadcrumbs from '@/components/Breadcrumbs'
import JsonLd from '@/components/JsonLd'
import { collectionLd, pageMeta } from '@/lib/seo'
import { HUB_MIN_GUIDES, getGuides, getVendors, vendorCounts } from '@/guides/data'
import { GUIDE_CATEGORIES, type GuideCategory } from '@/guides/types'
import GuideCard from '@/guides/components/GuideCard'
import AdSlot from '@/components/AdSlot'
import { LISTING_EVERY, LISTING_MAX } from '@/lib/adSlots'
import GuideFilter from '@/guides/components/GuideFilter'
import { guideSection } from '@/lib/newCategories'
import '@/guides/guides.css'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const live = (await getGuides()).length
  return pageMeta({
    title: 'Step-by-step IT setup guides',
    description: 'Free setup guides for Microsoft Entra ID, Azure, AWS, firewalls and more: portal, CLI and IaC steps, checks, rollback and an animated diagram.',
    path: '/guides',
    kicker: 'Setup guides',
    noindex: live === 0,
  })
}

export default async function GuidesIndex() {
  const [all, vendors] = await Promise.all([getGuides({ includePlanned: true }), getVendors()])
  const live = all.filter((g) => g.status === 'published')
  const counts = vendorCounts(all)
  const start = live.filter((g) => g.startHere).slice(0, 3)
  // A new category (Windows and endpoints, Linux, MCP) gets its own section once it holds 3 published guides;
  // until then its guides are listed under the fallback section (src/lib/newCategories.ts).
  const published = new Map<string, number>()
  for (const g of live) published.set(String(g.category), (published.get(String(g.category)) ?? 0) + 1)
  const sectionOf = (g: { category?: unknown }) => guideSection(String(g.category), published.get(String(g.category)) ?? 0)
  const cats = (Object.keys(GUIDE_CATEGORIES) as GuideCategory[]).filter((c) => all.some((g) => sectionOf(g) === c))
  const byCat = (c: GuideCategory) => all.filter((g) => sectionOf(g) === c).sort((a, b) => Number(b.status === 'published') - Number(a.status === 'published') || a.title.localeCompare(b.title))
  // Listing cards between category sections (advertising v2 §2.2): one per 12 cards in total, at most 3,
  // never after the last section. Only the first may show the house promo. Categories are short, so a
  // per-grid card would never appear.
  const adAfter = new Map<number, boolean>()
  {
    let seen = 0
    let next = LISTING_EVERY
    cats.forEach((c, i) => {
      seen += byCat(c).length
      if (seen >= next && i < cats.length - 1 && adAfter.size < LISTING_MAX) {
        adAfter.set(i, adAfter.size === 0)
        while (next <= seen) next += LISTING_EVERY
      }
    })
  }
  const topVendors = vendors.filter((v) => (counts.get(v.slug) ?? 0) >= HUB_MIN_GUIDES).sort((a, b) => (counts.get(b.slug) ?? 0) - (counts.get(a.slug) ?? 0))

  return (
    <div className="wrap">
      <JsonLd data={{ '@context': 'https://schema.org', ...collectionLd({ path: '/guides', name: 'Techies Help setup guides', items: live.map((g) => ({ name: g.title, path: `/guides/${g.slug}` })) }) }} />
      <header className="page-head">
        <Breadcrumbs items={[{ name: 'Guides', href: '/guides' }]} />
        <h1>Set it up once, set it up right.</h1>
        <p className="lede">
          Step-by-step guides that take you from nothing to a working, secure setup, and explain why at every step. Portal, CLI, PowerShell and infrastructure-as-code tabs, your own values filled in, a check and a way back for every step, and a runbook to download.
        </p>
        <p className="muted gd-count">
          {live.length} published guide{live.length === 1 ? '' : 's'}{all.length > live.length ? `, ${all.length - live.length} more on the way` : ''}. Vendor counts are published guides; a guide can cover more than one vendor.
        </p>
        {topVendors.length > 0 && (
          <p className="gd-vendor-links">
            {topVendors.slice(0, 8).map((v) => <Link key={v.slug} className="chip" href={`/guides/vendor/${v.slug}`}>{v.name} · {counts.get(v.slug)}</Link>)}
            <Link href="/guides/vendors">All vendors →</Link>
          </p>
        )}
      </header>

      {live.length === 0 && (
        <p className="callout info"><strong>Coming soon</strong>The first guides are being written and checked against the vendors’ own documentation. Here’s what’s on the way.</p>
      )}

      {start.length > 0 && (
        <section aria-labelledby="start-here" className="gd-start">
          <h2 className="sub" id="start-here">Start here</h2>
          <div className="grid">{start.map((g) => <GuideCard key={g.id} g={g} />)}</div>
        </section>
      )}

      <GuideFilter vendors={vendors.filter((v) => counts.get(v.slug)).map((v) => [v.slug, v.name])} categories={cats.map((c) => [c, GUIDE_CATEGORIES[c]])} />
      {cats.map((c, i) => (
        <Fragment key={c}>
          <section id={c} className="gd-group" data-guide-group aria-labelledby={`h-${c}`}>
            <h2 className="sub" id={`h-${c}`}>{GUIDE_CATEGORIES[c]}</h2>
            <div className="grid">{byCat(c).map((g) => <GuideCard key={g.id} g={g} />)}</div>
          </section>
          {adAfter.has(i) && <AdSlot pageType="listing" position="listingCard" className="ad-row" house={adAfter.get(i)} />}
        </Fragment>
      ))}
    </div>
  )
}
