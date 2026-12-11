import { getDownloadTotals } from '@/lib/itemStats'
import DownloadCount from '@/components/engage/DownloadCount'
import ItemEngage from '@/components/engage/ItemEngage'
import UsefulVote from '@/components/engage/UsefulVote'
import NewsletterSignup from '@/components/newsletter/NewsletterSignup'
import type { Metadata } from 'next'
import Link from '../../../../components/Link'
import { notFound } from 'next/navigation'
import Breadcrumbs from '@/components/Breadcrumbs'
import CopyButton from '@/components/CopyButton'
import JsonLd from '@/components/JsonLd'
import RichText from '@/components/RichText'
import ShareBar from '@/components/ShareBar'
import { Faq, InShort } from '@/components/Blocks'
import { EndAd } from '@/components/ads/PageAds'
import { getPatchRelease, getPatchReleaseList } from '@/lib/data'
import { faqLd, pageMeta, patchReleaseLd } from '@/lib/seo'
import { absoluteUrl, formatDate } from '@/lib/site'
import CveTable, { type Row } from '@/patch-tuesday/CveTable'
import { FAMILY_LABELS } from '@/patch-tuesday/families'
import { ROLLOUT_RINGS, TIER_LABELS, buildUbr } from '@/patch-tuesday/guidance'
import { MiniMarkdown } from '@/patch-tuesday/miniMarkdown'
import { playbookFor } from '@/patch-tuesday/playbooks'
import { DISCLAIMER, SOURCE_LINE, descriptionFor } from '@/patch-tuesday/text'
import { monthLabel, type Cve, type PatchRelease } from '@/patch-tuesday/types'
import { FILTER_DEFAULTS, cveTier, filterOptions, kbIndex, productName, updatesByFamily, verifySnippet } from '@/patch-tuesday/view'
import { BarList, SevChip, StatTiles, StatusChip } from '@/patch-tuesday/parts'
import { cabSummary } from '@/patch-tuesday/cab'
import AnnualReview, { reviewMetadata } from '@/patch-tuesday/AnnualReview'
import { REVIEW_RE } from '@/patch-tuesday/trends'

type P = { params: Promise<{ month: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }

const filtered = (q: Record<string, unknown>) => Object.keys(FILTER_DEFAULTS).some((k) => k !== 'sort' && q[k])

export async function generateMetadata({ params, searchParams }: P): Promise<Metadata> {
  const { month } = await params
  const review = month.match(REVIEW_RE)
  if (review) return reviewMetadata(Number(review[1]))
  const doc = await getPatchRelease(month)
  if (!doc) return {}
  const r = doc.data
  const modified = doc.contentUpdatedAt ?? doc.updatedAt
  return pageMeta({
    // Searches for this month's KB numbers land here (Search Console week 1, B.3), so the title says it has them.
    title: doc.title.replace(/: what to patch first$/, ': KB numbers, what to patch first'),
    fullTitle: doc.meta?.title,
    description: doc.meta?.description || descriptionFor(r),
    path: `/patch-tuesday/${doc.slug}`,
    image: doc.meta?.image,
    kicker: 'Patch Tuesday',
    type: 'article',
    publishedTime: doc.createdAt,
    modifiedTime: modified,
    noindex: filtered(await searchParams),
    markdown: true,
    alternateTypes: { 'application/json': `/patch-tuesday/${doc.slug}.json`, 'text/csv': `/patch-tuesday/${doc.slug}.csv` },
  })
}

function CveLink({ c }: { c: Cve }) {
  return (
    <a href={c.url} rel="noopener" target="_blank">
      {c.id}
    </a>
  )
}

export default async function PatchMonthPage({ params, searchParams }: P) {
  const { month } = await params
  // /patch-tuesday/<year>-review shares this route segment with the month pages.
  const review = month.match(REVIEW_RE)
  if (review) return <AnnualReview year={Number(review[1])} />
  const doc = await getPatchRelease(month)
  if (!doc) notFound()
  const r: PatchRelease = doc.data
  const query = await searchParams
  const label = monthLabel(r.slug)
  const url = absoluteUrl(`/patch-tuesday/${r.slug}`)
  const modified = doc.contentUpdatedAt ?? doc.updatedAt
  const byId = new Map(r.cves.map((c) => [c.id, c]))
  const tier = (t: 1 | 2) => r.priorities.filter((p) => p.tier === t)
  const manual = r.cves.filter((c) => c.manualSteps && c.customerAction !== 'not-required')
  const opts = filterOptions(r)
  const priorityIndex = new Map(r.priorities.map((p, i) => [p.cve, i]))
  const ranked = [...r.cves].sort((a, b) => (cveTier(a) || 4) - (cveTier(b) || 4) || (priorityIndex.get(a.id) ?? 1e9) - (priorityIndex.get(b.id) ?? 1e9) || (b.cvss ?? 0) - (a.cvss ?? 0) || a.id.localeCompare(b.id, 'en', { numeric: true }))
  const tableRows: Row[] = ranked.map((c, k) => [
    c.id,
    c.title,
    FAMILY_LABELS[c.family],
    c.families.join(' '),
    c.severity ?? '',
    c.impact ?? '',
    c.cvss,
    [c.exploited && 'exploited', c.disclosed && 'disclosed', c.kev && 'kev', /More Likely/i.test(c.exploitability ?? '') && 'more-likely', c.customerAction === 'not-required' && 'no-action'].filter(Boolean).join(' '),
    c.kbs.slice(0, 3).join(' ') + (c.kbs.length > 3 ? ' …' : ''),
    c.kev?.dueDate ?? '',
    k,
    c.url,
  ])
  const issuesById = new Map(r.knownIssues.map((k) => [k.id, k]))
  const kbs = kbIndex(r)
  const list = await getPatchReleaseList()
  const i = list.findIndex((x) => x.slug === r.slug)
  const newer = i > 0 ? list[i - 1] : null
  const older = i >= 0 ? list[i + 1] : null
  const errors = r.problems.filter((p) => p.level === 'error')

  const ld = { '@context': 'https://schema.org', '@graph': [...patchReleaseLd({ slug: r.slug, title: doc.title, description: doc.meta?.description || descriptionFor(r), datePublished: doc.createdAt, dateModified: modified, monthLabel: label, total: r.stats.total, releaseDate: r.releaseDate }), faqLd(r.faqs, url)].filter(Boolean) }

  return (
    <div className="wrap pt">
      <JsonLd data={ld} />
      <div className="head-split">
        <header className="page-head">
          <Breadcrumbs items={[{ name: 'Patch Tuesday', href: '/patch-tuesday' }, { name: label, href: `/patch-tuesday/${r.slug}` }]} />
          <span className="eyebrow">Patch Tuesday · Microsoft · Released {formatDate(r.releaseDate)}</span>
          <h1>{doc.title}</h1>
          <p className="lede">What Microsoft fixed in {label}, what to patch first, and how to install and check each update. Built from Microsoft&rsquo;s own data and refreshed every day.</p>
          <p className="muted updated-line">
            Updated <time dateTime={modified}>{formatDate(modified)}</time> · Last checked <time dateTime={r.lastSyncedAt}>{r.lastSyncedAt.slice(0, 16).replace('T', ' ')} UTC</time>
          </p>
          <div className="item-actions"><ItemEngage itemType="patch-release" slug={r.slug} title={doc.title} /></div>
        </header>

        <InShort text={r.inShort} />
      </div>
      <div className="pt-cab">
        <CopyButton text={cabSummary(r, url)} label="Copy CAB / Teams summary" className="btn primary sm" />
        <span className="muted">Plain text with the numbers, Patch now and Patch this week lists, KBs, known issues and rollout rings, ready for a change ticket.</span>
      </div>

      {doc.editorNote ? (
        <aside className="callout info" aria-label="Editor note">
          <strong>Editor note</strong>
          <RichText data={doc.editorNote} />
        </aside>
      ) : null}

      {errors.length > 0 && (
        <aside className="callout warning" aria-label="Data problems">
          <strong>Some of Microsoft&rsquo;s pages couldn&rsquo;t be read automatically</strong>
          <ul>
            {errors.map((p, k) => (
              <li key={k}>
                {p.source}: {p.message} {p.url && <a href={p.url} rel="noopener" target="_blank">Check the linked page</a>}
              </li>
            ))}
          </ul>
        </aside>
      )}

      <section aria-labelledby="numbers">
        <h2 className="sub" id="numbers">Headline numbers</h2>
        <StatTiles stats={r.stats} />
        <div className="pt-charts">
          <BarList title="By product" items={r.stats.byFamily.map((x) => ({ label: FAMILY_LABELS[x.key], count: x.count }))} />
          <BarList title="By severity" items={r.stats.bySeverity.map((x) => ({ label: x.key, count: x.count }))} />
          <BarList title="By impact" items={r.stats.byImpact.map((x) => ({ label: x.key, count: x.count }))} />
        </div>
        {r.stats.edgeChromium > 0 && <p className="muted">Microsoft also listed {r.stats.edgeChromium.toLocaleString('en-GB')} Chromium fixes for Edge. Edge updates on its own schedule; see <a href="#family-edge">Edge</a> below.</p>}
      </section>

      {kbs.length > 0 && (
        <nav className="pt-kb-index" aria-labelledby="kb-index">
          <h2 className="sub" id="kb-index">KB numbers this month</h2>
          <ul>
            {kbs.map((k) => (
              <li key={k.kb}>
                <a href={`#${k.id}`}><b className="mono">{k.kb}</b> <span className="muted">{k.products.map(productName).slice(0, 2).join(', ')}{k.products.length > 2 ? ` +${k.products.length - 2}` : ''}</span></a>
              </li>
            ))}
          </ul>
        </nav>
      )}

      <section aria-labelledby="patch-first" className="pt-first">
        <h2 className="sub" id="patch-first">Patch first</h2>
        {([1, 2] as const).map((t) => (
          <div key={t} className={`pt-tier t${t}`}>
            <h3>
              {TIER_LABELS[t]} <span className="muted">({tier(t).length})</span>
            </h3>
            {tier(t).length === 0 ? (
              <p className="muted">{t === 1 ? 'Nothing is reported as exploited in the wild.' : 'Nothing extra this week.'}</p>
            ) : (
              <ol>
                {tier(t).slice(0, 40).map((p) => {
                  const c = byId.get(p.cve)!
                  return (
                    <li key={p.cve}>
                      <CveLink c={c} /> <span>{c.title}</span> <SevChip s={c.severity} />
                      {p.exposure && <span className="chip">{p.exposure}</span>}
                      <span className="muted pt-why">{p.reasons.join(' · ')}</span>
                    </li>
                  )
                })}
              </ol>
            )}
            {tier(t).length > 40 && <p className="muted">And {tier(t).length - 40} more: filter the table below by priority.</p>}
          </div>
        ))}
        <p className="muted">
          {TIER_LABELS[3]}: the other {r.cves.filter((c) => cveTier(c) === 3).length.toLocaleString('en-GB')} CVEs. {r.stats.customerActionNotRequired > 0 && `${r.stats.customerActionNotRequired} cloud-service CVEs need no action: Microsoft has fixed them in the service.`}
        </p>
      </section>

      {manual.length > 0 && (
        <section aria-labelledby="customer-action">
          <h2 className="sub" id="customer-action">Customer action required</h2>
          <p>These fixes need more than installing the update, such as a registry setting or an enforcement phase. Follow Microsoft&rsquo;s steps on each CVE page.</p>
          {manual.map((c) => (
            <aside key={c.id} className="callout warning">
              <strong>
                <CveLink c={c} />: {c.title}
              </strong>
              Microsoft&rsquo;s guidance for this CVE includes steps beyond installing {c.kbs.length ? c.kbs.join(', ') : 'the update'}. <a href={c.url} rel="noopener" target="_blank">Read the steps on Microsoft&rsquo;s page</a>.
            </aside>
          ))}
        </section>
      )}

      {kbs.length > 0 && (
        <section aria-labelledby="kbs" className="pt-kbs">
          <h2 className="sub" id="kbs">Each KB: what it covers and how to install it</h2>
          {kbs.map((k) => (
            <article key={k.kb} className="pt-kb" aria-labelledby={k.id}>
              <h3 id={k.id}>
                {k.kb}: {productName(k.products[0]!)}
                {k.products.length > 1 ? ` and ${k.products.length - 1} more` : ''} <span className="muted">({k.kind.toLowerCase()})</span>
              </h3>
              <ul>
                <li>
                  <b>Covers:</b> {k.products.map((p) => `${productName(p)}${p.build ? ` (build ${buildUbr(p.build) ?? p.build})` : ''}`).join('; ')}
                </li>
                <li>
                  <b>Fixes:</b> {k.cveCount} CVE{k.cveCount === 1 ? '' : 's'}
                  {k.exploitedCount > 0 && <span className="chip pt-bad">{k.exploitedCount} exploited</span>}
                  {k.restart ? <> · <b>Restart:</b> {k.restart}</> : null}
                </li>
                <li>
                  <b>How to install:</b>{' '}
                  {k.channels.length ? `${k.channels.join(', ')}. ` : ''}
                  {k.prerequisites.length > 0 && <>Before you install: {k.prerequisites.join(' ')} </>}
                  {k.catalogUrl && <a href={k.catalogUrl} rel="noopener" target="_blank">Catalog</a>}
                  {k.catalogUrl && k.kbUrl && ' · '}
                  {k.kbUrl && <a href={k.kbUrl} rel="noopener" target="_blank">Microsoft&rsquo;s KB article</a>}
                </li>
                <li>
                  <b>Known issues:</b>{' '}
                  {k.knownIssueIds.length
                    ? k.knownIssueIds.map((id, j) => {
                        const ki = issuesById.get(id)
                        return ki ? (
                          <span key={id}>
                            {j > 0 && ', '}
                            <a href={`#issue-${id}`}>{ki.title}</a>
                          </span>
                        ) : null
                      })
                    : <span className="muted">none listed for this KB yet</span>}
                </li>
              </ul>
            </article>
          ))}
        </section>
      )}

      <section aria-labelledby="updates">
        <h2 className="sub" id="updates">Updates by product</h2>
        <p className="muted">{DISCLAIMER}</p>
        {updatesByFamily(r).map((g) => (
          <details key={g.family} className="pt-family" id={`family-${g.family}`} open={g.family === 'windows-11' || g.family === 'windows-server'}>
            <summary>
              <h3>{g.label}</h3>
              <span className="muted">{g.rows.length} update{g.rows.length === 1 ? '' : 's'}</span>
            </summary>
            <div className="table-wrap" tabIndex={0} role="region" aria-label={`${g.label} updates`}>
              <table className="pt-table">
                <thead>
                  <tr>
                    <th scope="col">Version</th>
                    <th scope="col">Update</th>
                    <th scope="col">KB</th>
                    <th scope="col">Build after install</th>
                    <th scope="col">Restart</th>
                    <th scope="col">CVEs</th>
                    <th scope="col">Download</th>
                  </tr>
                </thead>
                <tbody>
                  {g.rows.map((u, k) => (
                    <tr key={k}>
                      <th scope="row">
                        {u.version}
                        {u.lifecycle && (
                          <small className="muted pt-life">
                            <a href={u.lifecycle.url} rel="noopener" target="_blank">{u.lifecycle.label}</a>
                          </small>
                        )}
                      </th>
                      <td>{u.kind}</td>
                      <td>{u.kb ? <a href={u.kbUrl ?? '#'} rel="noopener" target="_blank">{u.kb}</a> : <span className="muted">See Microsoft&rsquo;s KB</span>}</td>
                      <td className="mono">{buildUbr(u.build) ?? u.build ?? <span className="muted">See Microsoft&rsquo;s KB</span>}</td>
                      <td>{u.restart ?? <span className="muted">See Microsoft&rsquo;s KB</span>}</td>
                      <td>
                        {u.cveCount}
                        {u.exploitedCount > 0 && <span className="chip pt-bad">{u.exploitedCount} exploited</span>}
                      </td>
                      <td>{u.catalogUrl ? <a href={u.catalogUrl} rel="noopener" target="_blank">Catalog</a> : u.kbUrl ? <a href={u.kbUrl} rel="noopener" target="_blank">Release notes</a> : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {g.rows.some((u) => u.prerequisites.length || u.knownIssueIds.length || verifySnippet(u)) && (
              <div className="pt-details">
                {g.rows
                  .filter((u) => u.prerequisites.length || u.knownIssueIds.length || verifySnippet(u))
                  .map((u, k) => {
                    const snippet = verifySnippet(u)
                    return (
                      <div key={k} className="pt-detail">
                        <h4>
                          {u.version}
                          {u.kb ? ` · ${u.kb}` : ''}
                          {u.kind === 'Hotpatch' ? ' (hotpatch)' : ''}
                        </h4>
                        {u.prerequisites.length > 0 && (
                          <ul>
                            {u.prerequisites.map((p, j) => (
                              <li key={j}>{p.text}</li>
                            ))}
                          </ul>
                        )}
                        {u.channels.length > 0 && <p className="muted">Microsoft lists these ways to get it: {u.channels.join(', ')}.</p>}
                        {u.knownIssueIds.length > 0 && (
                          <p>
                            Known issues:{' '}
                            {u.knownIssueIds.map((id, j) => {
                              const ki = issuesById.get(id)
                              return ki ? (
                                <span key={id}>
                                  {j > 0 && ', '}
                                  <a href={`#issue-${id}`}>{ki.title}</a>
                                </span>
                              ) : null
                            })}
                          </p>
                        )}
                        {snippet && (
                          <figure className="codeblock">
                            <div className="codeblock-bar">
                              <span>PowerShell: check it worked</span>
                              <CopyButton text={snippet} />
                            </div>
                            <pre tabIndex={0}>
                              <code data-lang="powershell">{snippet}</code>
                            </pre>
                          </figure>
                        )}
                      </div>
                    )
                  })}
              </div>
            )}
            <div className="pt-playbook prose">
              <MiniMarkdown md={playbookFor(g.family)} />
            </div>
          </details>
        ))}
        <div className="pt-rings">
          <h3>A general rollout pattern</h3>
          <p className="muted">The usual ring pattern, not advice for this month in particular.</p>
          <ol>
            {ROLLOUT_RINGS.map((x) => (
              <li key={x.ring}>
                <b>{x.ring}</b> <span className="muted">{x.offset}</span>: {x.who}
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section aria-labelledby="all-cves">
        <h2 className="sub" id="all-cves">All CVEs</h2>
        <CveTable slug={r.slug} query={query} rows={tableRows} {...opts} />
      </section>

      <section aria-labelledby="known-issues">
        <h2 className="sub" id="known-issues">Known issues</h2>
        {r.knownIssues.length === 0 ? (
          <p>Microsoft lists no known issues for these updates at the time of the last check.</p>
        ) : (
          <ul className="pt-issues">
            {r.knownIssues.map((k) => (
              <li key={k.id} id={`issue-${k.id}`}>
                <div>
                  <StatusChip status={k.status} /> {k.carriedFrom && <span className="chip">Still open from {k.carriedFrom}</span>}
                </div>
                <h3>{k.title}</h3>
                <p>{k.summary}</p>
                <p className="muted">
                  {k.versions.join(', ')}
                  {k.lastUpdated ? ` · Microsoft updated ${k.lastUpdated}` : ''} · <a href={k.url} rel="noopener" target="_blank">Microsoft&rsquo;s page</a>
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      {r.changelog.length > 0 && (
        <section aria-labelledby="changes">
          <h2 className="sub" id="changes">What changed since release</h2>
          <ul className="pt-changes">
            {[...r.changelog].reverse().map((ch) =>
              ch.changes.map((line, k) => (
                <li key={`${ch.at}-${k}`}>
                  <time dateTime={ch.at}>{ch.at.slice(0, 10)}</time> {line}
                </li>
              )),
            )}
          </ul>
        </section>
      )}

      <section aria-labelledby="faqs">
        <h2 className="sub" id="faqs">Questions people ask</h2>
        <Faq items={r.faqs} />
      </section>

      <EndAd pageType="patchTuesday" nearDownloads />

      <section aria-labelledby="sources" className="pt-sources">
        <h2 className="sub" id="sources">Sources</h2>
        <p>
          {SOURCE_LINE} Last checked {r.lastSyncedAt.slice(0, 16).replace('T', ' ')} UTC. {DISCLAIMER}
        </p>
        <ul>
          <li><a href="https://msrc.microsoft.com/update-guide" rel="noopener" target="_blank">Microsoft Security Update Guide</a> (MSRC CVRF document {r.documents.map((d) => d.id).join(', ')})</li>
          <li><a href="https://www.cisa.gov/known-exploited-vulnerabilities-catalog" rel="noopener" target="_blank">CISA Known Exploited Vulnerabilities catalogue</a></li>
          <li><a href="https://learn.microsoft.com/windows/release-health/" rel="noopener" target="_blank">Windows release health</a> and each update&rsquo;s KB article</li>
        </ul>
        <p>
          Data: <a href={`/dl/patch-release/${r.slug}/${r.slug}.csv`}>CSV</a> · <a href={`/dl/patch-release/${r.slug}/${r.slug}.json`}>JSON</a> · <a href={`/patch-tuesday/${r.slug}.md`}>Markdown</a> · <Link href="/patch-tuesday/about">How this page is made</Link> <DownloadCount n={(await getDownloadTotals('patch-release'))[r.slug]} />
        </p>
        <nav className="pt-prevnext" aria-label="Other months">
          {older ? <Link href={`/patch-tuesday/${older.slug}`}>← {monthLabel(older.slug)}</Link> : <span />}
          <Link href="/patch-tuesday">All months</Link>
          {newer ? <Link href={`/patch-tuesday/${newer.slug}`}>{monthLabel(newer.slug)} →</Link> : <span />}
        </nav>
      </section>

      <UsefulVote itemType="patch-release" itemId={r.slug} />
      <NewsletterSignup id="patch-tuesday-end" />
      <div className="share-block">
        <p>Share this month&rsquo;s summary</p>
        <ShareBar title={doc.title} url={url} />
      </div>
    </div>
  )
}
