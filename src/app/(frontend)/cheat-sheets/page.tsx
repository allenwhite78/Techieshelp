import type { Metadata } from 'next'
import Link from '../../../components/Link'
import Breadcrumbs from '@/components/Breadcrumbs'
import JsonLd from '@/components/JsonLd'
import { getCheatSheets } from '@/lib/data'
import { collectionLd, pageMeta } from '@/lib/seo'
import { AREA_LABELS, getSheet, type SheetArea } from '@/cheatsheets'
import { hasThumb } from '@/cheatsheets/files'
import '@/cheatsheets/sheet.css'
import Badges, { isNew } from '@/components/engage/Badges'
import DownloadCount from '@/components/engage/DownloadCount'
import ListControls from '@/components/engage/ListControls'
import { getDownloadTotals } from '@/lib/itemStats'
import { applyList, readListParams } from '@/lib/listing'
import { WithListingAds } from '@/components/ads/PageAds'

export const dynamic = 'force-dynamic'

type SP = Promise<{ sort?: string; for?: string }>
const SORTS = ['recommended', 'newest', 'downloads'] as const

export async function generateMetadata({ searchParams }: { searchParams: SP }): Promise<Metadata> {
  const sp = await searchParams
  return pageMeta({
    title: 'IT cheat sheets: print, pin and share',
    description: 'Free one- and two-page IT cheat sheets for networking, Windows, Linux, cloud, data and architecture. Search them online, print them, or download the PDF.',
    path: '/cheat-sheets',
    kicker: 'Cheat sheets',
    noindex: Boolean(sp.sort || sp.for),
  })
}

export default async function CheatSheetsIndex({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams
  const lp = readListParams(sp, SORTS)
  const [all, totals] = await Promise.all([getCheatSheets({ includePlanned: true }), getDownloadTotals('cheat-sheet')])
  const live = all.filter((c) => c.status === 'live' && getSheet(c.slug))
  const areas = (Object.keys(AREA_LABELS) as SheetArea[]).filter((a) => all.some((c) => c.area === a))
  const card = (c: (typeof all)[number]) => {
    const sheet = getSheet(c.slug)
    const ready = c.status === 'live' && sheet
    if (!ready)
      return (
        <div key={c.slug} className="cs-card soon">
          <span className="chip soon">Coming soon</span>
          <h3>{c.title}</h3>
        </div>
      )
    return (
      <Link key={c.slug} href={`/cheat-sheets/${c.slug}`} className="cs-card">
        {hasThumb(c.slug) && (
          // eslint-disable-next-line @next/next/no-img-element -- pre-rendered print preview
          <img src={`/cheat-sheets/thumbs/${c.slug}.png`} alt="" loading="lazy" width={594} height={420} />
        )}
        <span className="tpl-chips"><Badges pick={c.editorsPick} note={c.editorsPickNote} isNew={isNew(c.createdAt)} /></span>
        <h3>{sheet.title.replace(/ cheat sheet$/, '')}</h3>
        <p>{c.summary || sheet.summary}</p>
        <DownloadCount n={totals[c.slug]} />
      </Link>
    )
  }
  const flat = applyList(live, lp, { date: (c) => c.createdAt, downloads: (c) => totals[c.slug] ?? 0 })
  return (
    <div className="wrap">
      <JsonLd data={{ '@context': 'https://schema.org', ...collectionLd({ path: '/cheat-sheets', name: 'Techies Help cheat sheets', items: live.map((c) => ({ name: `${c.title} cheat sheet`, path: `/cheat-sheets/${c.slug}` })) }) }} />
      <header className="page-head">
        <Breadcrumbs items={[{ name: 'Cheat sheets', href: '/cheat-sheets' }]} />
        <span className="eyebrow">Cheat sheets</span>
        <h1>The reference you keep next to the keyboard.</h1>
        <p className="lede">Dense one- and two-page references, checked against the official docs. Search them here, copy any command, or print them: each has an A4 and a US Letter PDF. And each links to the tool that does the job for you.</p>
      </header>
      <ListControls base="/cheat-sheets" current={{ sort: sp.sort, for: sp.for }} params={lp} sorts={SORTS} />
      {!lp.isDefault ? (
        <section className="cs-index-area" aria-label="Cheat sheets">
          <div className="cs-cards"><WithListingAds items={flat} render={(c) => card(c)} /></div>
          {!flat.length && <p className="muted">No cheat sheets match that filter yet.</p>}
        </section>
      ) : areas.map((a) => {
        const items = all.filter((c) => c.area === a)
        return (
          <section key={a} id={a} className="cs-index-area" aria-labelledby={`h-${a}`}>
            <h2 className="sub" id={`h-${a}`}>{AREA_LABELS[a]}</h2>
            <div className="cs-cards">
              {items.map(card)}
            </div>
          </section>
        )
      })}
    </div>
  )
}
