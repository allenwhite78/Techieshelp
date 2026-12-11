import Badges, { isNew } from '@/components/engage/Badges'
import DownloadCount from '@/components/engage/DownloadCount'
import { EndAd } from '@/components/ads/PageAds'
import ItemEngage from '@/components/engage/ItemEngage'
import UsefulVote from '@/components/engage/UsefulVote'
import type { Metadata } from 'next'
import Link from '../../../../components/Link'
import { notFound } from 'next/navigation'
import Breadcrumbs from '@/components/Breadcrumbs'
import JsonLd from '@/components/JsonLd'
import ShareBar from '@/components/ShareBar'
import { AppCard, ArticleCard } from '@/components/Cards'
import { Faq, InShort } from '@/components/Blocks'
import CrossLinks from '@/components/CrossLinks'
import { getCheatSheet, getCheatSheets, getSettings } from '@/lib/data'
import { contentDate } from '@/lib/contentDate'
import { objs } from '@/lib/taxonomy'
import { cheatSheetLd, faqLd, pageMeta } from '@/lib/seo'
import { absoluteUrl, formatDate } from '@/lib/site'
import { AREA_LABELS, CHEATSHEETS, getSheet } from '@/cheatsheets'
import SheetView from '@/cheatsheets/SheetView'
import SheetSearch from '@/cheatsheets/SheetSearch'
import { hasPdf } from '@/cheatsheets/files'
import { sheetBodyText, sheetTitle } from '@/cheatsheets/text'
import WalkthroughCard from '@/walkthroughs/WalkthroughCard'
import type { App, Article, Walkthrough } from '@/payload-types'
import '@/cheatsheets/sheet.css'

type P = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { slug } = await params
  const doc = await getCheatSheet(slug)
  const sheet = getSheet(slug)
  if (!doc) return {}
  return pageMeta({
    title: sheet ? sheetTitle(sheet) : `${doc.title} cheat sheet`,
    fullTitle: doc.meta?.title,
    description: doc.meta?.description || sheet?.description || `${doc.title}: a printable cheat sheet.`,
    path: `/cheat-sheets/${slug}`,
    image: doc.meta?.image,
    kicker: 'Cheat sheet',
    type: 'article',
    publishedTime: doc.createdAt,
    modifiedTime: contentDate(doc),
    noindex: doc.status !== 'live' || !sheet,
    markdown: true,
  })
}

export default async function CheatSheetPage({ params }: P) {
  const { slug } = await params
  const doc = await getCheatSheet(slug)
  if (!doc) notFound()
  const sheet = getSheet(slug)
  const area = AREA_LABELS[doc.area as keyof typeof AREA_LABELS]
  const crumbs = [
    { name: 'Cheat sheets', href: '/cheat-sheets' },
    { name: area, href: `/cheat-sheets#${doc.area}` },
    { name: doc.title, href: `/cheat-sheets/${slug}` },
  ]

  if (doc.status !== 'live' || !sheet) {
    return (
      <div className="wrap">
        <header className="page-head">
          <Breadcrumbs items={crumbs} />
          <span className="eyebrow">{area} · Coming soon</span>
          <h1>{doc.title} cheat sheet</h1>
          <p className="lede">{CHEATSHEETS.find((c) => c.slug === slug)?.summary} This sheet is on the way.</p>
          <p><Link href="/cheat-sheets" className="btn ghost sm">All cheat sheets →</Link></p>
        </header>
      </div>
    )
  }

  const tools = objs<App>(doc.relatedApps).filter((a) => a.status === 'live' || a.status === 'beta')
  const articles = objs<Article>(doc.relatedArticles)
  const walks = objs<Walkthrough>(doc.relatedWalkthroughs).filter((w) => w.status !== 'planned')
  const others = (await getCheatSheets()).filter((c) => sheet.sheets?.includes(c.slug))
  const lead = tools[0]
  const url = absoluteUrl(`/cheat-sheets/${slug}`)
  const modified = contentDate(doc)
  const pdf = hasPdf(slug)
  const settings = await getSettings()
  const report = settings.contactEmail ? `mailto:${settings.contactEmail}?subject=${encodeURIComponent(`Cheat sheet mistake: ${sheet.title}`)}` : null
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      cheatSheetLd({ slug, title: sheet.title, description: doc.meta?.description || sheet.description, datePublished: doc.createdAt, dateModified: modified, area, version: sheet.version, pdf, body: sheetBodyText(sheet) }),
      faqLd(sheet.faqs, url),
    ].filter(Boolean),
  }

  return (
    <div className="wrap">
      <JsonLd data={ld} />
      <div className="head-split">
        <header className="page-head">
          <Breadcrumbs items={crumbs} />
          <span className="eyebrow">Cheat sheet · {area} · v{sheet.version}</span>
          <h1>{sheet.title}</h1>
          <p className="lede">{doc.summary || sheet.summary}</p>
          <p className="muted updated-line">
            Updated <time dateTime={modified}>{formatDate(modified)}</time> · Checked against the sources <time dateTime={sheet.checked}>{formatDate(sheet.checked)}</time>
          </p>
          <div className="item-actions"><Badges pick={doc.editorsPick} note={doc.editorsPickNote} isNew={isNew(doc.createdAt)} /><ItemEngage itemType="cheat-sheet" slug={slug} title={`${sheet.title} cheat sheet`} /></div>
        </header>

        <InShort text={sheet.inShort} />
        {sheet.otherVersion && <CrossLinks label="Using the other version?" items={[{ href: `/cheat-sheets/${sheet.otherVersion.slug}`, title: sheet.otherVersion.label }]} />}
      </div>

      {lead && (
        <aside className="cs-related" aria-label="Related tool">
          <span className="cs-related-icon" aria-hidden="true">{lead.icon || '◆'}</span>
          <div>
            <strong>Let a tool do it: {lead.name}</strong>
            <p>{lead.tagline}</p>
          </div>
          <Link className="btn sm" href={`/apps/${lead.slug}`}>Open the tool →</Link>
        </aside>
      )}

      <div className="cs-actions">
        {pdf && (
          <>
            <a className="btn sm" href={`/dl/cheat-sheet/${slug}/${slug}.pdf`} download>Download PDF (A4)</a>
            <a className="btn ghost sm" href={`/dl/cheat-sheet/${slug}/${slug}-letter.pdf`} download>US Letter PDF</a>
            <DownloadCount n={doc.downloadsTotal} />
          </>
        )}
        <a className="btn ghost sm" href={`/cheat-sheets/${slug}.md`}>Markdown</a>
        <SheetSearch />
      </div>

      <div className="cs-printable">
        <div className="cs-print-head">
          <p className="cs-print-title" aria-hidden="true">{sheet.title.replace(/ cheat sheet$/, '')}</p>
          <span>techieshelp.com · v{sheet.version}</span>
        </div>
        <SheetView sheet={sheet} />
        <p className="cs-print-foot">techieshelp.com/cheat-sheets/{slug} · v{sheet.version} · {formatDate(sheet.checked)}{sheet.attribution ? ` · ${sheet.attribution}` : ''}</p>
      </div>

      {sheet.attribution && <p className="cs-attrib">{sheet.attribution}</p>}

      <section aria-labelledby="faqs">
        <h2 className="sub" id="faqs">Questions people ask</h2>
        <Faq items={sheet.faqs} />
      </section>

      <section aria-labelledby="sources">
        <h2 className="sub" id="sources">Sources</h2>
        <p className="muted">Every line on this sheet was checked against these on {formatDate(sheet.checked)}. {report && <>Spotted a mistake? <a href={report}>Tell us</a>.</>}</p>
        <ul>
          {sheet.sources.map((s) => (
            <li key={s.url}><a href={s.url} rel="noopener" target="_blank">{s.title}</a></li>
          ))}
        </ul>
      </section>

      <EndAd pageType="cheatSheet" />

      {tools.length > 0 && (
        <section aria-labelledby="tools">
          <h2 className="sub" id="tools">Tools that do this for you</h2>
          <div className="grid">{tools.map((a) => <AppCard key={a.id} app={a} />)}</div>
        </section>
      )}
      {walks.length > 0 && (
        <section aria-labelledby="walks">
          <h2 className="sub" id="walks">See it animated</h2>
          <div className="wt-grid">{walks.map((w) => <WalkthroughCard key={w.id} w={w} />)}</div>
        </section>
      )}
      {(others.length > 0 || articles.length > 0) && (
        <section aria-labelledby="more">
          <h2 className="sub" id="more">Related reading</h2>
          {others.length > 0 && (
            <ul className="cs-more">
              {others.map((o) => (
                <li key={o.slug}><Link href={`/cheat-sheets/${o.slug}`}>{o.title} cheat sheet</Link></li>
              ))}
            </ul>
          )}
          {articles.length > 0 && <div className="grid">{articles.map((a) => <ArticleCard key={a.id} article={a} />)}</div>}
        </section>
      )}

      <UsefulVote itemType="cheat-sheet" itemId={slug} />
      <div className="share-block">
        <p>Share this cheat sheet</p>
        <ShareBar title={sheet.title} url={url} />
      </div>
    </div>
  )
}
