import type { Metadata } from 'next'
import Link from '../components/Link'
import { notFound } from 'next/navigation'
import Breadcrumbs from '@/components/Breadcrumbs'
import JsonLd from '@/components/JsonLd'
import ShareBar from '@/components/ShareBar'
import { InShort } from '@/components/Blocks'
import { EndAd } from '@/components/ads/PageAds'
import { getPatchReleaseList, getPatchReleasesForYear, getPatchReviewLessons } from '@/lib/data'
import { ogImage, orgId, pageMeta, siteId } from '@/lib/seo'
import { absoluteUrl, formatDate } from '@/lib/site'
import { FAMILY_LABELS } from './families'
import { MiniMarkdown } from './miniMarkdown'
import { BarList, StatusChip } from './parts'
import { DISCLAIMER, SOURCE_LINE } from './text'
import TrendChart, { TrendTable } from './TrendChart'
import { familyTotals, longestKnownIssues, monthlyTrend, monthsInYear, peaks, reviewSlug, reviewState, totals, uniqueCves, zeroDaysByMonth } from './trends'
import { monthLabel } from './types'

/**
 * `/patch-tuesday/<year>-review`: the year in numbers, computed from the stored monthly releases.
 * The only hand-written part is "Lessons for next year" (Admin → Patch Tuesday reviews).
 */

const n = (v: number) => v.toLocaleString('en-GB')
const plural = (v: number, one: string, many = `${one}s`) => `${n(v)} ${v === 1 ? one : many}`

async function load(year: number) {
  const list = await getPatchReleaseList()
  const state = reviewState(list, year)
  if (!state.exists) return null
  const inYear = monthsInYear(list, year)
  const rows = monthlyTrend(inYear, 12)
  const t = totals(inYear)
  const fams = familyTotals(inYear)
  const releases = await getPatchReleasesForYear(year)
  const data = releases.map((r) => r.data)
  const u = {
    total: uniqueCves(data, () => true),
    critical: uniqueCves(data, (c) => c.severity === 'Critical'),
    exploited: uniqueCves(data, (c) => c.exploited || Boolean(c.kev)),
    disclosed: uniqueCves(data, (c) => c.disclosed),
    kev: uniqueCves(data, (c) => Boolean(c.kev)),
  }
  return { list, state, inYear, rows, t, u, fams, releases, data, first: rows[0]!, last: rows[rows.length - 1]! }
}

function inShortFor(year: number, d: NonNullable<Awaited<ReturnType<typeof load>>>) {
  const span = d.state.months === 12 ? `in ${year}` : `from ${d.first.label} to ${d.last.label}`
  const top = d.fams.find((f) => f.id !== 'other')
  return [
    `Microsoft's Patch Tuesday releases ${span} fixed ${plural(d.u.total, 'vulnerability', 'vulnerabilities')}, ${n(d.u.critical)} of them rated Critical.`,
    `${n(d.u.exploited)} ${d.u.exploited === 1 ? 'was' : 'were'} already being exploited in the wild when the fix came out.`,
    top ? `${top.label} received the most fixes (${n(top.count)}).` : '',
    d.state.months < 12 ? `This review covers the ${d.state.months} months published on this site.` : '',
  ]
    .filter(Boolean)
    .join(' ')
}

export async function reviewMetadata(year: number): Promise<Metadata> {
  const d = await load(year)
  if (!d) return {}
  const title = `Patch Tuesday ${year} in review`
  return pageMeta({
    title,
    description: `${year} in Microsoft security updates: ${n(d.u.total)} fixes, ${n(d.u.critical)} critical and ${n(d.u.exploited)} exploited in the wild, zero-days by month, the most-fixed products and the longest-running known issues.`.slice(0, 160),
    path: `/patch-tuesday/${reviewSlug(year)}`,
    kicker: 'Patch Tuesday',
    type: 'article',
    modifiedTime: d.list.find((x) => x.slug === d.last.slug)?.contentUpdatedAt ?? undefined,
    noindex: !d.state.indexable,
  })
}

export default async function AnnualReview({ year }: { year: number }) {
  const d = await load(year)
  if (!d) notFound()
  const lessons = await getPatchReviewLessons(year)
  const { releases, data } = d
  const zero = zeroDaysByMonth(data)
  const zeroCount = zero.reduce((a, m) => a + m.cves.length, 0)
  const issues = longestKnownIssues(data, 5)
  const { busiest, mostExploited } = peaks(d.rows)
  const title = `Patch Tuesday ${year} in review`
  const path = `/patch-tuesday/${reviewSlug(year)}`
  const url = absoluteUrl(path)
  const inShort = inShortFor(year, d)
  const modified = releases.map((r) => r.contentUpdatedAt ?? r.updatedAt).sort().at(-1) ?? new Date().toISOString()
  const otherYears = [...new Set(d.list.map((x) => Number(x.slug.slice(0, 4))))].filter((y) => y !== year && reviewState(d.list, y).exists)

  return (
    <div className="wrap pt">
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'TechArticle',
          '@id': `${url}#article`,
          headline: title,
          name: title,
          description: inShort,
          url,
          mainEntityOfPage: url,
          image: ogImage(title, 'Patch Tuesday'),
          articleSection: 'Patch Tuesday',
          about: [{ '@type': 'Thing', name: 'Patch Tuesday' }, { '@type': 'Thing', name: 'Microsoft security updates' }],
          inLanguage: 'en-GB',
          isAccessibleForFree: true,
          dateModified: modified,
          temporalCoverage: String(year),
          author: { '@id': orgId },
          publisher: { '@id': orgId },
          isPartOf: { '@id': siteId },
          hasPart: d.rows.map((r) => ({ '@type': 'TechArticle', name: `Patch Tuesday ${r.label}`, url: absoluteUrl(`/patch-tuesday/${r.slug}`) })),
        }}
      />
      <div className="head-split">
        <header className="page-head">
          <Breadcrumbs items={[{ name: 'Patch Tuesday', href: '/patch-tuesday' }, { name: `${year} in review`, href: path }]} />
          <span className="eyebrow">Patch Tuesday · annual review</span>
          <h1>{title}</h1>
          <p className="lede">The year in Microsoft security updates, worked out from the {plural(d.state.months, 'monthly release')} on this site. Every number links back to its month.</p>
          <p className="muted">
            Covers {d.first.label} to {d.last.label} · Updated {formatDate(modified)}
          </p>
        </header>
        <InShort text={inShort} />
      </div>

      <section aria-labelledby="totals">
        <h2 className="sub" id="totals">The year in numbers</h2>
        <div className="stats pt-stats">
          <div><b>{n(d.u.total)}</b><span>CVEs fixed</span></div>
          <div className={d.u.critical ? 'pt-warn' : undefined}><b>{n(d.u.critical)}</b><span>Critical</span></div>
          <div className={d.u.exploited ? 'pt-bad' : undefined}><b>{n(d.u.exploited)}</b><span>Exploited</span></div>
          <div><b>{n(d.u.kev)}</b><span>In CISA KEV</span></div>
        </div>
        <p className="muted">Each CVE counts once, even when Microsoft lists it again in a later month, so these can be lower than the monthly totals added up ({n(d.t.total)}).</p>
        <p>
          {busiest && <>The busiest month was <Link href={`/patch-tuesday/${busiest.slug}`}>{busiest.label}</Link>, with {plural(busiest.total, 'fix', 'fixes')}. </>}
          {mostExploited && <><Link href={`/patch-tuesday/${mostExploited.slug}`}>{mostExploited.label}</Link> had the most CVEs exploited in the wild ({n(mostExploited.exploited)}). </>}
          {n(d.u.disclosed)} {d.u.disclosed === 1 ? 'was' : 'were'} publicly disclosed before a fix was available.
        </p>
        <div className="pt-trend-grid">
          <TrendChart rows={d.rows} k="total" title={`Fixes per month, ${year}`} unit="fixes" />
          <TrendChart rows={d.rows} k="exploited" title={`Exploited in the wild per month, ${year}`} unit="exploited" />
        </div>
        <details className="pt-trend-details">
          <summary>Show the numbers as a table</summary>
          <TrendTable rows={d.rows} caption={`Patch Tuesday numbers by month, ${year}`} />
        </details>
      </section>

      <section aria-labelledby="zero-days">
        <h2 className="sub" id="zero-days">Zero-days by month</h2>
        <p className="muted">CVEs exploited in the wild in each release: Microsoft marked them exploited, or CISA added them to its Known Exploited Vulnerabilities catalogue. A CVE listed again in a later month is counted once, in its first month. {plural(zeroCount, 'CVE')} in total.</p>
        <ol className="pt-review-months">
          {zero.map((m) => (
            <li key={m.slug}>
              <h3><Link href={`/patch-tuesday/${m.slug}`}>{m.label}</Link> <span className="muted">({m.cves.length})</span></h3>
              {m.cves.length ? (
                <ul>
                  {m.cves.map((c) => (
                    <li key={c.id}>
                      <a href={c.url} rel="noopener" target="_blank">{c.id}</a> {c.title} <span className="muted">· {FAMILY_LABELS[c.family]}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="muted">None reported as exploited.</p>
              )}
            </li>
          ))}
        </ol>
      </section>

      {d.fams.length > 0 && (
        <section aria-labelledby="families">
          <h2 className="sub" id="families">Most-fixed products</h2>
          <BarList title={`Fixes by product family, ${year}`} items={d.fams.map((f) => ({ label: f.label, count: f.count }))} />
          <p className="muted">A CVE that affects several families is counted under its main family.</p>
        </section>
      )}

      <section aria-labelledby="known-issues">
        <h2 className="sub" id="known-issues">Longest-running known issues</h2>
        {issues.length ? (
          <ul className="pt-issues">
            {issues.map((k) => (
              <li key={k.id}>
                <div><StatusChip status={k.status} /></div>
                <h3>{k.title}</h3>
                <p className="muted">
                  Listed in {plural(k.monthsListed, 'monthly release')}, from {monthLabel(k.firstSlug)} to <Link href={`/patch-tuesday/${k.lastSlug}#issue-${k.id}`}>{monthLabel(k.lastSlug)}</Link>
                  {k.resolved ? ', then resolved' : ', still open at the last check'} · <a href={k.url} rel="noopener" target="_blank">Microsoft&rsquo;s page</a>
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p>No known issue stayed open across more than one release this year.</p>
        )}
      </section>

      {lessons && (
        <section aria-labelledby="lessons" className="prose">
          <h2 className="sub" id="lessons">Lessons for next year</h2>
          <MiniMarkdown md={lessons} />
        </section>
      )}

      <section aria-labelledby="sources" className="pt-sources">
        <h2 className="sub" id="sources">Sources</h2>
        <p>{SOURCE_LINE} {DISCLAIMER}</p>
        <p>
          Each month: {d.rows.map((r, i) => <span key={r.slug}>{i ? ' · ' : ''}<Link href={`/patch-tuesday/${r.slug}`}>{r.label}</Link></span>)}
          {otherYears.length > 0 && <> · Other years: {otherYears.map((y, i) => <span key={y}>{i ? ', ' : ''}<Link href={`/patch-tuesday/${reviewSlug(y)}`}>{y}</Link></span>)}</>}
        </p>
      </section>

      <div className="share-block">
        <p>Share this review</p>
        <ShareBar title={title} url={url} />
      </div>
      <EndAd pageType="patchTuesday" />
    </div>
  )
}
