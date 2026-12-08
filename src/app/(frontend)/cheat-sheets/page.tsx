import type { Metadata } from 'next'
import Link from 'next/link'
import Breadcrumbs from '@/components/Breadcrumbs'
import JsonLd from '@/components/JsonLd'
import { getCheatSheets } from '@/lib/data'
import { collectionLd, pageMeta } from '@/lib/seo'
import { AREA_LABELS, getSheet, type SheetArea } from '@/cheatsheets'
import { hasThumb } from '@/cheatsheets/files'
import '@/cheatsheets/sheet.css'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = pageMeta({
  title: 'IT cheat sheets: print, pin and share',
  description: 'Free one- and two-page IT cheat sheets for networking, Windows, Linux, cloud, data and architecture. Search them online, print them, or download the PDF.',
  path: '/cheat-sheets',
  kicker: 'Cheat sheets',
})

export default async function CheatSheetsIndex() {
  const all = await getCheatSheets({ includePlanned: true })
  const live = all.filter((c) => c.status === 'live' && getSheet(c.slug))
  const areas = (Object.keys(AREA_LABELS) as SheetArea[]).filter((a) => all.some((c) => c.area === a))
  return (
    <div className="wrap">
      <JsonLd data={{ '@context': 'https://schema.org', ...collectionLd({ path: '/cheat-sheets', name: 'Techies Help cheat sheets', items: live.map((c) => ({ name: `${c.title} cheat sheet`, path: `/cheat-sheets/${c.slug}` })) }) }} />
      <header className="page-head">
        <Breadcrumbs items={[{ name: 'Cheat sheets', href: '/cheat-sheets' }]} />
        <span className="eyebrow">Cheat sheets</span>
        <h1>The reference you keep next to the keyboard.</h1>
        <p className="lede">Dense one- and two-page references, checked against the official docs. Search them here, copy any command, or print them: each has an A4 and a US Letter PDF. And each links to the tool that does the job for you.</p>
      </header>
      {areas.map((a) => {
        const items = all.filter((c) => c.area === a)
        return (
          <section key={a} id={a} className="cs-index-area" aria-labelledby={`h-${a}`}>
            <h2 className="sub" id={`h-${a}`}>{AREA_LABELS[a]}</h2>
            <div className="cs-cards">
              {items.map((c) => {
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
                    <h3>{sheet.title.replace(/ cheat sheet$/, '')}</h3>
                    <p>{c.summary || sheet.summary}</p>
                  </Link>
                )
              })}
            </div>
          </section>
        )
      })}
    </div>
  )
}
