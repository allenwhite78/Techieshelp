import Link from '@/components/Link'
import Breadcrumbs from '@/components/Breadcrumbs'
import JsonLd from '@/components/JsonLd'
import { Faq, InShort } from '@/components/Blocks'
import ItemEngage from '@/components/engage/ItemEngage'
import UsefulVote from '@/components/engage/UsefulVote'
import { EndAd } from '@/components/ads/PageAds'
import { faqLd, referenceLd } from '@/lib/seo'
import { absoluteUrl, formatDate } from '@/lib/site'
import { HashOpen } from '../RefTools'
import CatalogueView, { type CatRow } from './CatalogueView'
import FrameworkSearch from './FrameworkSearch'
import { frameworkHtml } from './frameworkHtml'
import { itemSourceKeys, ldSummary, usedSourceKeys } from './registry'
import { linkKindLabel, resolveLinks } from './links'
import type { CatalogueRef, ReferenceData } from './types'

const GROUP_CRUMB: Record<ReferenceData['group'], string> = { architecture: 'Architecture', cloud: 'Cloud', microsoft: 'Microsoft', security: 'Security' }

function catalogueRows(r: CatalogueRef): CatRow[] {
  return r.items.map((i) => {
    const cells = r.providers.map((p) => {
      const c = i.equivalents?.[p.id]
      return c ? { provider: p.id, name: c.name, status: c.status, statusNote: c.statusNote, none: c.none, icon: c.icon } : { provider: p.id, name: '', empty: true }
    })
    const links = resolveLinks(i.links).map((l) => ({ href: l.href, title: l.title, kind: l.kind }))
    return {
      id: i.id, name: i.name, category: i.category, summary: i.summary, icon: i.icon, cells, note: i.note, details: i.details, links,
      sources: itemSourceKeys(i).map((k) => r.sources[k]!).filter(Boolean),
      text: [i.name, i.summary, i.note ?? '', ...cells.map((c) => c.name), ...(i.details ?? []).map((d) => d.text)].join(' ').toLowerCase(),
    }
  })
}

/** /reference/<id> for any data reference: header, In short, the catalogue or framework, then the shared furniture. */
export default function DataReferencePage({ r }: { r: ReferenceData }) {
  const path = `/reference/${r.id}`
  const url = absoluteUrl(path)
  const lds = ldSummary(r)
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      ...referenceLd({ path, title: r.title, description: r.description, dateModified: r.updated, setName: r.termSetName, terms: lds.terms.map((t) => ({ name: t.name, description: t.summary, anchor: t.id })), body: lds.body }),
      faqLd(r.faqs, url),
    ].filter(Boolean),
  }
  const related = resolveLinks(r.related)
  const sourceKeys = usedSourceKeys(r)
  const main = new Set(r.mainSources)
  return (
    <div className="wrap">
      <JsonLd data={ld} />
      <HashOpen />
      <div className="head-split">
        <header className="page-head">
          <Breadcrumbs items={[{ name: 'Reference', href: '/reference' }, { name: r.shortName, href: path }]} />
          <h1>{r.title}</h1>
          <p className="lede">{r.tagline}</p>
          <p className="muted updated-line">Covers {r.version} · Checked <time dateTime={r.updated}>{formatDate(r.updated)}</time> · {GROUP_CRUMB[r.group]}</p>
          <div className="item-actions"><ItemEngage itemType="reference" slug={r.id} title={r.title} /></div>
        </header>
        <InShort text={r.inShort} />
      </div>

      <section aria-labelledby="reference-list" id="items">
        <h2 className="sub" id="reference-list">{r.kind === 'catalogue' ? `All ${r.items.length} ${r.itemNoun.many}` : `The ${r.levels[0]!.toLowerCase()}s and everything under them`}</h2>
        {r.kind === 'catalogue' ? (
          <CatalogueView rows={catalogueRows(r)} providers={r.providers} categories={r.categories} noun={r.itemNoun} />
        ) : (
          <>
            <FrameworkSearch rootId="fw-tree" placeholder={`Search ${r.shortName}…`} />
            <div id="fw-tree" className="fw-tree" dangerouslySetInnerHTML={{ __html: frameworkHtml(r) }} />
          </>
        )}
      </section>

      <EndAd pageType="reference" />

      {related.length > 0 && (
        <section aria-labelledby="next">
          <h2 className="sub" id="next">Keep going</h2>
          <ul className="ref-related">{related.map((l) => <li key={l.href}><Link href={l.href}>{l.title}</Link> <span className="muted small">{linkKindLabel(l.kind)}</span></li>)}</ul>
        </section>
      )}
      <section aria-labelledby="faqs">
        <h2 className="sub" id="faqs">Questions people ask</h2>
        <Faq items={r.faqs} />
      </section>
      <UsefulVote itemType="reference" itemId={r.id} />
      <section aria-labelledby="sources">
        <h2 className="sub" id="sources">Sources</h2>
        <p className="muted">Checked against these on {formatDate(r.updated)}. Descriptions are in our own words; each {r.kind === 'catalogue' ? r.itemNoun.one : 'item'} also lists the sources it relies on.</p>
        <ul>{sourceKeys.filter((k) => r.sources[k]).map((k) => <li key={k} className={main.has(k) ? 'ref-main-src' : undefined}><a href={r.sources[k]!.url} rel="noopener" target="_blank">{r.sources[k]!.title}</a></li>)}</ul>
        <p className="ref-notice">{r.notice}</p>
      </section>
    </div>
  )
}
