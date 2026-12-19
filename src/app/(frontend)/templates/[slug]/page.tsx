import Badges, { isNew } from '@/components/engage/Badges'
import DownloadCount from '@/components/engage/DownloadCount'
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
import { EndAd } from '@/components/ads/PageAds'
import { getTemplate, getTemplates, isPublicTemplate } from '@/lib/data'
import { studioPage } from '@/studio/platform/pages'
import { contentDate } from '@/lib/contentDate'
import { objs } from '@/lib/taxonomy'
import { faqLd, pageMeta, templateLd } from '@/lib/seo'
import { absoluteUrl, formatDate } from '@/lib/site'
import { CATEGORY_LABELS, FORMAT_LABELS, MIME, licenceOf, getCatalogueEntry, getTemplatePage, type TemplateFormat } from '@/templates'
import { fileUrl, formatBytes, getManifest } from '@/templates/files'
import DownloadLink from '@/templates/DownloadLink'
import WalkthroughCard from '@/walkthroughs/WalkthroughCard'
import type { App, Article, CheatSheet, Walkthrough } from '@/payload-types'
import '@/templates/template.css'

type P = { params: Promise<{ slug: string }> }

const STEPS: Record<TemplateFormat, string[]> = {
  word: [
    'Download the .docx to start a document now, or the .dotx to install it as a template (File → New).',
    'Replace the grey prompts: click one and type. Each prompt is a content control, so the whole prompt is selected for you.',
    'Read the italic guidance notes, then delete them all at once: click one, Home → Select → Select All Text With Similar Formatting, Delete.',
    'Update the contents: right-click the contents page and choose Update Field → Update entire table. Do the same after big edits.',
    'Re-brand if you want to: Design → Colors and Design → Fonts change the whole document in one go.',
  ],
  powerpoint: [
    'Download the .pptx to start a deck now, or the .potx to install it as a template (File → New).',
    'Read the speaker notes on each slide (View → Notes): they say what to put there and what reviewers look for.',
    'Replace the [bracketed prompts]. Delete the "How to use this deck" and toolkit slides before you present.',
    'Add slides with Home → New Slide and pick a "TH" layout, so new slides keep the same look.',
    'Re-brand if you want to: Design → Variants → Colors and Fonts change every slide, chart and icon in one go.',
  ],
}

async function load(slug: string) {
  const [doc, entry, page, manifest] = [await getTemplate(slug), getCatalogueEntry(slug), getTemplatePage(slug), getManifest(slug)]
  const ready = Boolean(doc && entry && page && manifest && isPublicTemplate(doc))
  return { doc, entry, page, manifest, ready }
}

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { slug } = await params
  const { doc, entry, page, ready } = await load(slug)
  if (!doc || !entry) return {}
  return pageMeta({
    title: page?.seoTitle ?? `Free ${entry.title} template (${FORMAT_LABELS[entry.format]})`,
    fullTitle: doc.meta?.title,
    description: doc.meta?.description || page?.seoDescription || `A clean, professional ${entry.title} template for IT teams. Free to download and re-brand in one click. ${entry.format === 'word' ? 'Word .docx and .dotx, A4 and Letter.' : 'PowerPoint .pptx and .potx, 16:9.'}`,
    path: `/templates/${slug}`,
    image: doc.meta?.image,
    kicker: 'Template',
    type: 'article',
    publishedTime: doc.createdAt,
    modifiedTime: contentDate(doc),
    noindex: !ready,
    markdown: true,
  })
}

export default async function TemplatePageView({ params }: P) {
  const { slug } = await params
  const { doc, entry, page, manifest, ready } = await load(slug)
  if (!doc || !entry) notFound()
  const category = CATEGORY_LABELS[entry.category]
  const crumbs = [
    { name: 'Templates', href: '/templates' },
    { name: category, href: `/templates#${entry.category}` },
    { name: entry.title, href: `/templates/${slug}` },
  ]
  const heading = page?.heading ?? `${entry.title} template`

  if (!ready || !page || !manifest) {
    return (
      <div className="wrap">
        <header className="page-head">
          <Breadcrumbs items={crumbs} />
          <span className="eyebrow">{FORMAT_LABELS[entry.format]} · Coming soon</span>
          <h1>{heading}</h1>
          <p className="lede">{entry.summary} This template is on the way.</p>
          <p><Link href="/templates" className="btn ghost sm">All templates →</Link></p>
        </header>
      </div>
    )
  }

  const tools = objs<App>(doc.relatedApps).filter((a) => a.status === 'live' || a.status === 'beta')
  const studios = (page.studios ?? []).map(studioPage).filter((x) => !!x)
  const articles = objs<Article>(doc.relatedArticles)
  const walks = objs<Walkthrough>(doc.relatedWalkthroughs).filter((w) => w.status !== 'planned')
  const sheets = objs<CheatSheet>(doc.relatedCheatSheets).filter((c) => c.status === 'live')
  const publicSlugs = new Set((await getTemplates()).map((t) => t.slug))
  const others = (page.related ?? []).filter((s) => publicSlugs.has(s) && getManifest(s)).map((s) => getCatalogueEntry(s)!)
  const url = absoluteUrl(`/templates/${slug}`)
  const modified = contentDate(doc)
  const isWord = entry.format === 'word'
  const licence = licenceOf(entry)
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      templateLd({
        slug,
        title: heading,
        description: doc.meta?.description || page.inShort,
        datePublished: doc.createdAt,
        dateModified: modified,
        category,
        version: manifest.version,
        licenceUrl: licence.url,
        files: manifest.files.map((f) => ({ name: `${entry.title}: ${f.label}`, path: fileUrl(slug, f.file), mime: MIME[f.kind], bytes: f.bytes })),
        images: manifest.previews.map((p) => fileUrl(slug, p)),
      }),
      faqLd(page.faqs, url),
    ].filter(Boolean),
  }
  const primary = manifest.files[0]!

  return (
    <div className="wrap">
      <JsonLd data={ld} />
      <div className="head-split">
        <header className="page-head">
          <Breadcrumbs items={crumbs} />
          <span className="eyebrow">{FORMAT_LABELS[entry.format]} · version {manifest.version}</span>
          <h1>{heading}</h1>
          <p className="lede">{doc.summary || entry.summary}</p>
          <ul className="tpl-facts">
            <li>Updated <time dateTime={modified}>{formatDate(modified)}</time></li>
            <li>{isWord ? 'A4 and US Letter' : '16:9'}</li>
            <li>{formatBytes(primary.bytes)}</li>
            <li>Licence: <a href={licence.url} rel="license noopener" target="_blank">{licence.name}</a></li>
          </ul>
          <div className="item-actions"><Badges pick={doc.editorsPick} note={doc.editorsPickNote} isNew={isNew(doc.createdAt)} /><ItemEngage itemType="template" slug={slug} title={`${heading}`} /></div>
        </header>

        <InShort text={page.inShort} />
      </div>

      <section aria-labelledby="download">
        <h2 className="sub" id="download">Download</h2>
        <p className="dl-count-line"><DownloadCount n={doc.downloadsTotal} /></p>
        <ul className="tpl-downloads">
          {manifest.files.map((f, i) => (
            <li key={f.file}>
              <DownloadLink href={`/dl/template/${slug}/${f.file}`} slug={slug} kind={f.kind} className={`btn sm${i === 0 ? '' : ' ghost'}`}>
                {f.label}
              </DownloadLink>
              <span className="meta">.{f.kind} · {formatBytes(f.bytes)}</span>
            </li>
          ))}
          {manifest.pdf && (
            <li>
              <a className="btn ghost sm" href={fileUrl(slug, manifest.pdf)} target="_blank" rel="noopener">PDF preview</a>
              <span className="meta">See every {isWord ? 'page' : 'slide'} before you download</span>
            </li>
          )}
        </ul>
        {licence.id === 'cc-by-sa-4.0' ? (
          <p className="muted">
            Free to use at work, including for clients, under {licence.name}. It adapts{' '}
            <a href="https://arc42.org" rel="noopener" target="_blank">arc42</a> by Gernot Starke and Peter Hruschka, so if you share the template or your changes to it, keep the licence and credit notice and share it under the same licence. The architecture you write in it is yours.
          </p>
        ) : (
          <p className="muted">Free to use at work, including for clients, under {licence.name}. You don&apos;t need to keep our footer line in your own documents.</p>
        )}
      </section>

      {manifest.previews.length > 0 && (
        <section aria-labelledby="preview">
          <h2 className="sub" id="preview">Preview</h2>
          <div className={`tpl-previews ${entry.format}`} tabIndex={0} aria-label="Preview images, scroll sideways">
            {manifest.previews.map((p, i) => (
              <figure key={p}>
                {/* eslint-disable-next-line @next/next/no-img-element -- pre-rendered preview */}
                <img src={fileUrl(slug, p)} alt={`${heading}, ${isWord ? 'page' : 'slide'} ${i + 1}${manifest.contents[i] && !isWord ? `: ${manifest.contents[i]}` : ''}`} loading={i < 2 ? 'eager' : 'lazy'} />
                <figcaption>{isWord ? 'Page' : 'Slide'} {i + 1}</figcaption>
              </figure>
            ))}
          </div>
          <p className="muted">Previews are rendered with LibreOffice, which substitutes the Aptos font. In Microsoft Office the files use Aptos.</p>
        </section>
      )}

      <section aria-labelledby="about">
        <h2 className="sub" id="about">What it is and when to use it</h2>
        {page.about.map((p) => <p key={p.slice(0, 24)}>{p}</p>)}
      </section>

      {page.example && (
        <section aria-labelledby="example" className="tpl-example">
          <h2 className="sub" id="example">A filled-in example</h2>
          <p className="muted">{page.example.intro}</p>
          <article className="prose card" style={{ padding: '18px 22px' }}>
            <h3 style={{ marginTop: 0 }}>{page.example.title}</h3>
            <dl className="tpl-example-fields">
              {page.example.fields.map((f) => <div key={f.label}><dt>{f.label}</dt><dd>{f.value}</dd></div>)}
            </dl>
            {page.example.sections.map((s) => (
              <div key={s.heading}>
                <h4>{s.heading}</h4>
                {s.paragraphs?.map((x) => <p key={x.slice(0, 32)}>{x}</p>)}
                {s.items && <ul>{s.items.map((x) => <li key={x.slice(0, 32)}>{x}</li>)}</ul>}
              </div>
            ))}
          </article>
        </section>
      )}

      <section aria-labelledby="how">
        <h2 className="sub" id="how">How to use it</h2>
        <ol className="tpl-steps">
          {STEPS[entry.format].map((s, i) => <li key={i} id={`step-${i + 1}`}>{s}</li>)}
        </ol>
      </section>

      <section aria-labelledby="inside">
        <h2 className="sub" id="inside">What&apos;s inside</h2>
        <ol className="tpl-contents">
          {manifest.contents.map((c, i) => <li key={`${i}-${c}`}>{c}</li>)}
        </ol>
      </section>

      <section aria-labelledby="faqs">
        <h2 className="sub" id="faqs">Questions people ask</h2>
        <Faq items={page.faqs} />
      </section>

      <EndAd pageType="template" nearDownloads />

      {tools.length > 0 && (
        <section aria-labelledby="tools">
          <h2 className="sub" id="tools">Tools that help you fill it in</h2>
          <div className="grid">{tools.map((a) => <AppCard key={a.id} app={a} />)}</div>
        </section>
      )}
      {studios.length > 0 && (
        <section aria-labelledby="studios">
          <h2 className="sub" id="studios">Studios that help</h2>
          <ul className="cs-more">{studios.map((st) => <li key={st.slug}><Link href={st.href}>{st.title}</Link>: {st.summary}</li>)}</ul>
        </section>
      )}
      {walks.length > 0 && (
        <section aria-labelledby="walks">
          <h2 className="sub" id="walks">See it animated</h2>
          <div className="wt-grid">{walks.map((w) => <WalkthroughCard key={w.id} w={w} />)}</div>
        </section>
      )}
      {(others.length > 0 || sheets.length > 0 || articles.length > 0) && (
        <section aria-labelledby="more">
          <h2 className="sub" id="more">Related</h2>
          <ul className="cs-more">
            {others.map((o) => <li key={o.slug}><Link href={`/templates/${o.slug}`}>{o.title} template</Link></li>)}
            {sheets.map((c) => <li key={c.slug}><Link href={`/cheat-sheets/${c.slug}`}>{c.title} cheat sheet</Link></li>)}
          </ul>
          {articles.length > 0 && <div className="grid">{articles.map((a) => <ArticleCard key={a.id} article={a} />)}</div>}
        </section>
      )}

      <UsefulVote itemType="template" itemId={slug} />
      <div className="share-block">
        <p>Share this template</p>
        <ShareBar title={heading} url={url} />
      </div>
    </div>
  )
}
