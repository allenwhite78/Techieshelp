import type { Metadata } from 'next'
import Link from 'next/link'
import Breadcrumbs from '@/components/Breadcrumbs'
import JsonLd from '@/components/JsonLd'
import { InShort } from '@/components/Blocks'
import { getPatchRelease, getPatchReleaseList } from '@/lib/data'
import { collectionLd, pageMeta } from '@/lib/seo'
import { formatDate } from '@/lib/site'
import { TIER_LABELS } from '@/patch-tuesday/guidance'
import { SevChip, StatTiles, StatusChip } from '@/patch-tuesday/parts'
import { DISCLAIMER, SOURCE_LINE } from '@/patch-tuesday/text'
import { monthLabel } from '@/patch-tuesday/types'

// Reads the database on every request (cached by tag), never at build time.
export const dynamic = 'force-dynamic'

export const metadata: Metadata = pageMeta({
  title: 'Patch Tuesday: Microsoft updates, what to patch first',
  description: "Every month's Microsoft security updates in one place: what's exploited, what to patch first, how to install and check each update, and known issues. Updated daily.",
  path: '/patch-tuesday',
  kicker: 'Patch Tuesday',
})

/** The second Tuesday of a month, in UTC. */
function secondTuesday(year: number, month: number) {
  const first = new Date(Date.UTC(year, month, 1))
  const offset = (2 - first.getUTCDay() + 7) % 7
  return new Date(Date.UTC(year, month, 1 + offset + 7, 18))
}

export default async function PatchTuesdayHub() {
  const list = await getPatchReleaseList()
  const latest = list[0] ? await getPatchRelease(list[0].slug) : null
  const r = latest?.data
  const now = new Date()
  let next = secondTuesday(now.getUTCFullYear(), now.getUTCMonth())
  if (next.getTime() < now.getTime()) next = secondTuesday(now.getUTCFullYear(), now.getUTCMonth() + 1)
  const byId = new Map(r?.cves.map((c) => [c.id, c]) ?? [])
  const first = r?.priorities.filter((p) => p.tier === 1) ?? []
  const week = r?.priorities.filter((p) => p.tier === 2) ?? []
  const open = r?.knownIssues.filter((k) => !/^resolved/i.test(k.status)) ?? []
  const years = [...new Set(list.map((x) => x.slug.slice(0, 4)))]

  return (
    <div className="wrap pt">
      <JsonLd data={{ '@context': 'https://schema.org', ...collectionLd({ path: '/patch-tuesday', name: 'Patch Tuesday releases', description: 'Monthly Microsoft security update summaries', items: list.map((x) => ({ name: x.title, path: `/patch-tuesday/${x.slug}` })) }) }} />
      <header className="page-head">
        <Breadcrumbs items={[{ name: 'Patch Tuesday', href: '/patch-tuesday' }]} />
        <span className="eyebrow">Patch Tuesday · Microsoft only</span>
        <h1>Patch Tuesday, sorted.</h1>
        <p className="lede">Microsoft releases security updates on the second Tuesday of every month at 18:00 UK time. This page turns Microsoft&rsquo;s own data into what to patch first, how to install each update and how to check it worked. It refreshes itself every day.</p>
        <p className="muted">
          Next release: <time dateTime={next.toISOString()}>{formatDate(next.toISOString())}</time>, 18:00 UK · <a href="/patch-tuesday/feed.xml">RSS feed</a> · <Link href="/patch-tuesday/about">How it works</Link>
        </p>
      </header>

      {r && latest ? (
        <section aria-labelledby="latest" className="pt-hero">
          <h2 className="sub" id="latest">
            Latest: <Link href={`/patch-tuesday/${r.slug}`}>{monthLabel(r.slug)}</Link>
          </h2>
          <InShort text={r.inShort} id="latest-in-short" />
          <StatTiles stats={r.stats} />
          <div className="pt-hero-cols">
            <div className="pt-tier t1">
              <h3>{TIER_LABELS[1]} <span className="muted">({first.length})</span></h3>
              {first.length ? (
                <ul>
                  {first.slice(0, 6).map((p) => {
                    const c = byId.get(p.cve)!
                    return (
                      <li key={p.cve}>
                        <a href={c.url} rel="noopener" target="_blank">{c.id}</a> {c.title} <SevChip s={c.severity} />
                      </li>
                    )
                  })}
                </ul>
              ) : (
                <p className="muted">Nothing reported as exploited in the wild.</p>
              )}
              <p className="muted">{TIER_LABELS[2]}: {week.length} more.</p>
            </div>
            <div>
              <h3>Known issues <span className="muted">({open.length} open)</span></h3>
              {open.length ? (
                <ul className="pt-issue-list">
                  {open.slice(0, 5).map((k) => (
                    <li key={k.id}>
                      <StatusChip status={k.status} /> <Link href={`/patch-tuesday/${r.slug}#issue-${k.id}`}>{k.title}</Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="muted">None open at the last check.</p>
              )}
            </div>
          </div>
          <p>
            <Link className="btn" href={`/patch-tuesday/${r.slug}`}>
              Full {monthLabel(r.slug)} breakdown →
            </Link>
          </p>
        </section>
      ) : (
        <p>The first months are being loaded. Check back shortly.</p>
      )}

      {list.length > 0 && (
        <section aria-labelledby="archive">
          <h2 className="sub" id="archive">Every month</h2>
          {years.map((y) => (
            <div key={y} className="pt-archive">
              <h3>{y}</h3>
              <ul>
                {list
                  .filter((x) => x.slug.startsWith(y))
                  .map((x) => (
                    <li key={x.slug}>
                      <Link href={`/patch-tuesday/${x.slug}`}>{monthLabel(x.slug)}</Link>
                      <span className="muted">
                        {x.stats.total.toLocaleString('en-GB')} fixes · {x.stats.critical} critical · {x.stats.exploited} exploited
                      </span>
                    </li>
                  ))}
              </ul>
            </div>
          ))}
        </section>
      )}

      <p className="muted pt-sources">
        {SOURCE_LINE} {DISCLAIMER} Microsoft only: other vendors&rsquo; updates aren&rsquo;t covered.
      </p>
    </div>
  )
}
