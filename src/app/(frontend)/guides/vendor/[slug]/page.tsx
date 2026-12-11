import type { Metadata } from 'next'
import Link from '../../../../../components/Link'
import { notFound } from 'next/navigation'
import Breadcrumbs from '@/components/Breadcrumbs'
import JsonLd from '@/components/JsonLd'
import { AppCard } from '@/components/Cards'
import { InShort } from '@/components/Blocks'
import { collectionLd, pageMeta } from '@/lib/seo'
import { objs } from '@/lib/taxonomy'
import WalkthroughCard from '@/walkthroughs/WalkthroughCard'
import type { App, Guide, Walkthrough } from '@/payload-types'
import { HUB_MIN_GUIDES, getGuides, getVendor, vendorsOf } from '@/guides/data'
import { trademarkLine } from '@/guides/vendors'
import GuideCard from '@/guides/components/GuideCard'
import { TopAd, WithListingAds } from '@/components/ads/PageAds'
import '@/guides/guides.css'

export const dynamic = 'force-dynamic'
type P = { params: Promise<{ slug: string }> }

async function load(slug: string) {
  const v = await getVendor(slug)
  if (!v) return null
  const guides = (await getGuides({ includePlanned: true })).filter((g) => vendorsOf(g).some((x) => x.slug === slug))
  const live = guides.filter((g) => g.status === 'published')
  return { v, guides, live, indexable: live.length >= HUB_MIN_GUIDES }
}

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const d = await load((await params).slug)
  if (!d) return {}
  return pageMeta({
    title: d.v.meta?.title ? d.v.meta.title : `${d.v.name} setup guides`,
    fullTitle: d.v.meta?.title,
    description: d.v.meta?.description || d.v.summary.slice(0, 158),
    path: `/guides/vendor/${d.v.slug}`,
    kicker: 'Setup guides',
    noindex: !d.indexable,
  })
}

export default async function VendorHub({ params }: P) {
  const d = await load((await params).slug)
  if (!d) notFound()
  const { v, guides, live } = d
  // Group by product, in the vendor's own product order; anything else under "Other".
  const order = (v.products ?? []).map((p) => p.name)
  const groups = new Map<string, Guide[]>()
  for (const g of guides) {
    const key = g.product && order.includes(g.product) ? g.product : 'Other'
    groups.set(key, [...(groups.get(key) ?? []), g])
  }
  const sorted = [...groups.entries()].sort((a, b) => (a[0] === 'Other' ? 1 : b[0] === 'Other' ? -1 : order.indexOf(a[0]) - order.indexOf(b[0])))
  const uniq = <T extends { id: number }>(xs: T[]) => [...new Map(xs.map((x) => [x.id, x])).values()]
  const tools = uniq(live.flatMap((g) => objs<App>(g.relatedApps))).filter((a) => a.status === 'live' || a.status === 'beta').slice(0, 6)
  const walks = uniq(live.flatMap((g) => objs<Walkthrough>(g.relatedWalkthroughs))).filter((w) => w.status !== 'planned').slice(0, 6)
  const sheets = [...new Set(live.flatMap((g) => g.relatedCheatSheets ?? []))].slice(0, 8)

  return (
    <div className="wrap">
      <JsonLd data={{ '@context': 'https://schema.org', ...collectionLd({ path: `/guides/vendor/${v.slug}`, name: `${v.name} setup guides`, description: v.summary, items: live.map((g) => ({ name: g.title, path: `/guides/${g.slug}` })) }) }} />
      <header className="page-head">
        <Breadcrumbs items={[{ name: 'Guides', href: '/guides' }, { name: v.name, href: `/guides/vendor/${v.slug}` }]} />
        <span className="eyebrow">Setup guides</span>
        <h1>{v.name} setup guides</h1>
      </header>
      <InShort text={v.summary} />
      <TopAd pageType="vendorHub" />
      {live.length === 0 && <p className="muted">No {v.name} guides are published yet. Here’s what’s on the way.</p>}
      {sorted.map(([product, list]) => (
        <section key={product} aria-labelledby={`p-${product}`}>
          <h2 className="sub" id={`p-${product}`}>{product}</h2>
          <div className="grid"><WithListingAds pageType="vendorHub" items={list} render={(g) => <GuideCard key={g.id} g={g} />} /></div>
        </section>
      ))}
      {tools.length > 0 && <section aria-labelledby="tools"><h2 className="sub" id="tools">Related tools</h2><div className="grid">{tools.map((a) => <AppCard key={a.id} app={a} />)}</div></section>}
      {walks.length > 0 && <section aria-labelledby="walks"><h2 className="sub" id="walks">Related walkthroughs</h2><div className="wt-grid">{walks.map((w) => <WalkthroughCard key={w.id} w={w} />)}</div></section>}
      {sheets.length > 0 && <section aria-labelledby="sheets"><h2 className="sub" id="sheets">Cheat sheets</h2><ul>{sheets.map((s) => <li key={s}><Link href={`/cheat-sheets/${s}`}>{s.replace(/-/g, ' ')}</Link></li>)}</ul></section>}
      <p className="muted gd-trademark">{v.trademarkNote || trademarkLine(v.name, (v.products ?? []).map((p) => p.name))}</p>
      <p><Link href="/guides/vendors">All vendors →</Link></p>
    </div>
  )
}
