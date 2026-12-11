import type { Metadata } from 'next'
import Link from '../../../../components/Link'
import Breadcrumbs from '@/components/Breadcrumbs'
import { getHallOfFame } from '@/lib/hallOfFameData'
import { PENDING_DAYS, RECHECK_DAYS, TOKEN_PREFIX } from '@/lib/hallOfFame'
import { pageMeta } from '@/lib/seo'
import JsonLd from '@/components/JsonLd'
import { siteUrl } from '@/lib/site'

export const dynamic = 'force-dynamic'

const PATH = '/domain-health/hall-of-fame'
const DESCRIPTION = 'Domains that scored an A on the Domain Health Check and proved they own the domain with a DNS record. Re-checked every week, so every listing is current.'

/** Indexable once it lists a domain; an empty list is a thin page. */
export async function generateMetadata(): Promise<Metadata> {
  const list = await getHallOfFame()
  return pageMeta({ title: 'Domain Health Hall of Fame', description: DESCRIPTION, path: PATH, kicker: 'Domain Health', noindex: list.length === 0 })
}

const fmt = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }) : '–')
const check = (d: string) => `/apps/domain-health-check?d=${encodeURIComponent(d)}`

/** /domain-health/hall-of-fame: opt-in list of verified grade-A domains (competitive improvements §3). */
export default async function HallOfFamePage() {
  const list = await getHallOfFame()
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Domain Health Hall of Fame',
    description: DESCRIPTION,
    url: `${siteUrl}${PATH}`,
    numberOfItems: list.length,
    itemListElement: list.slice(0, 100).map((d, i) => ({ '@type': 'ListItem', position: i + 1, name: d.domain, url: `${siteUrl}${check(d.domain)}` })),
  }
  return (
    <div className="wrap">
      <JsonLd data={ld} />
      <header className="page-head">
        <Breadcrumbs items={[{ name: 'Tools', href: '/apps' }, { name: 'Domain Health Check', href: '/apps/domain-health-check' }, { name: 'Hall of Fame', href: PATH }]} />
        <span className="eyebrow">Domain Health</span>
        <h1>Domain Health Hall of Fame</h1>
        <p>{DESCRIPTION}</p>
      </header>

      <section className="section" aria-labelledby="hof-list">
        <h2 id="hof-list">{list.length ? `${list.length} domain${list.length === 1 ? '' : 's'} with an A` : 'No domains yet'}</h2>
        {list.length ? (
          <div className="table-wrap">
            <table className="result dh-table dh-stack">
              <thead><tr><th>Domain</th><th>Score</th><th>Listed</th><th>Last checked</th><th>Live check</th></tr></thead>
              <tbody>
                {list.map((d) => (
                  <tr key={d.domain}>
                    <td data-label="Domain" className="mono"><strong>{d.domain}</strong></td>
                    <td data-label="Score" className="mono">{d.score ?? '–'}</td>
                    <td data-label="Listed">{fmt(d.verifiedAt)}</td>
                    <td data-label="Last checked">{fmt(d.lastCheckedAt)}</td>
                    <td data-label="Live check"><Link href={check(d.domain)}>Check it now</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p>Be the first: check your domain, fix what it finds, and join once it scores an A.</p>
        )}
      </section>

      <section className="section" aria-labelledby="hof-join">
        <h2 id="hof-join">How to join</h2>
        <ol>
          <li>Run the <Link href="/apps/domain-health-check">Domain Health Check</Link> on your domain and get it to an A.</li>
          <li>Press <b>Join the Hall of Fame</b> under your grade. You get a TXT record: <span className="mono">{TOKEN_PREFIX}…</span></li>
          <li>Add that TXT record to the domain itself (not a subdomain) at your DNS host.</li>
          <li>A daily check confirms the record and grades the domain again. If it’s still an A, it’s listed, usually within a day. Claims not verified within {PENDING_DAYS} days expire.</li>
        </ol>
        <p>The record proves you control the domain, so nobody can list a domain that isn’t theirs.</p>
      </section>

      <section className="section" aria-labelledby="hof-rules">
        <h2 id="hof-rules">Staying listed, and leaving</h2>
        <ul>
          <li>Listed domains are checked again every {RECHECK_DAYS} days. A domain drops off if its grade falls below A or the TXT record is removed.</li>
          <li>To leave, delete the TXT record: the domain drops off at its next weekly check. Or email <a href="mailto:contact@techieshelp.com">contact@techieshelp.com</a> to have it removed straight away.</li>
          <li>The checks run on GitHub Actions, not on our web server, using public DNS, RIPEstat and your domain’s own security.txt. Because they run outside a browser, the security.txt check always runs, so the grade can differ slightly from what your browser showed.</li>
          <li>We store only the domain, its grade, dates and the verification code. No names, email addresses or IP addresses. See the <Link href="/privacy">privacy notice</Link>.</li>
        </ul>
        <p className="muted">The grade is Techies Help’s own, from public DNS and web checks. It isn’t a certification, and a listing isn’t an endorsement of the organisation.</p>
      </section>
    </div>
  )
}
