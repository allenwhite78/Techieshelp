/**
 * Document Studio's landing pages (handoff §14): the studio and one page per module, from the words in ./landing.
 * Indexed only once the studio is live; until then they're for review. No ads.
 */
import AboutPanel from '@/apps/about/AboutPanel'
import { aboutTool } from '@/apps/about'
import type { Metadata } from 'next'
import Breadcrumbs from '@/components/Breadcrumbs'
import JsonLd from '@/components/JsonLd'
import Link from '@/components/Link'
import { Faq, InShort } from '@/components/Blocks'
import { breadcrumbLd, faqLd, orgId, pageMeta } from '@/lib/seo'
import { absoluteUrl } from '@/lib/site'
import { studioById } from '@/studio/platform/studios'
import StudioLaunch from '@/studio/StudioLaunch'
import { DOCS_APP_PATH, DOCS_PRIVACY, docsLanding, type DocsLanding } from './landing'

/** When the pages were written. Move dateModified on when a page's content changes. */
const LANDING_DATE = '2026-12-18'
const STUDIO_MODIFIED = '2026-12-23'

export const docsLive = () => studioById('documents')?.status === 'live'

export function docsLandingMeta(id: DocsLanding['id']): Metadata {
  const l = docsLanding(id)
  return pageMeta({ title: l.title, fullTitle: l.title, description: l.description, path: l.path, kicker: l.kicker, noindex: !docsLive(), markdown: docsLive() })
}

function Shot({ id, alt, eager }: { id: string; alt: string; eager?: boolean }) {
  const src = (t: string) => `/images/studios/document-studio/${id}-${t}.webp`
  return (
    <span className="ce-shot">
      {/* Plain images: two theme variants of a fixed-size screenshot, as on the Cost Explorer page. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="ce-shot-dark" src={src('dark')} alt={alt} width={1280} height={800} loading={eager ? 'eager' : 'lazy'} decoding="async" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="ce-shot-light" src={src('light')} alt={alt} width={1280} height={800} loading="lazy" decoding="async" />
    </span>
  )
}

export default function DocsLandingPage({ id }: { id: DocsLanding['id'] }) {
  const l = docsLanding(id)
  const [hero, ...rest] = l.shots
  const crumbs = id === 'studio' ? [{ name: 'Studios', href: '/studios' }, { name: 'Document Studio', href: l.path }] : [{ name: 'Studios', href: '/studios' }, { name: 'Document Studio', href: '/document-studio' }, { name: l.kicker, href: l.path }]
  return (
    <div className="wrap ds-landing ce-landing">
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'WebApplication',
              name: id === 'studio' ? 'Document Studio' : l.kicker,
              applicationCategory: 'BusinessApplication',
              operatingSystem: 'Any modern web browser',
              offers: { '@type': 'Offer', price: '0', priceCurrency: 'GBP' },
              isAccessibleForFree: true,
              datePublished: l.added ?? LANDING_DATE,
              dateModified: l.added ?? (id === 'studio' ? STUDIO_MODIFIED : LANDING_DATE),
              url: absoluteUrl(l.path),
              description: l.description,
              publisher: { '@id': orgId },
            },
            faqLd(l.faqs, absoluteUrl(l.path)),
            breadcrumbLd([{ name: 'Home', path: '/' }, ...crumbs.map((c) => ({ name: c.name, path: c.href }))]),
          ].filter(Boolean),
        }}
      />
      <div className="ds-hero">
        <header className="page-head">
          <Breadcrumbs items={crumbs} />
          <span className="eyebrow">Free, in your browser · No AI · Nothing uploaded</span>
          <h1>{l.h1}</h1>
          <p className="lede">{l.lede}</p>
          <p className="ds-cta">
            <StudioLaunch href={DOCS_APP_PATH} source="landing" className="btn primary">Open Document Studio →</StudioLaunch>
          </p>
          <p className="muted small">Nothing to sign up for. Try it on a copy of a document first if you like.</p>
        </header>
        {hero && <figure className="ce-hero-shot"><Shot id={hero.id} alt={hero.alt} eager /></figure>}
      </div>
      <InShort text={l.inShort} />

      <section aria-labelledby="features">
        <h2 className="sub" id="features">What it does</h2>
        <div className="ds-features">
          {l.features.map((f) => (
            <div key={f.title}>
              <h3>{f.title}</h3>
              <ul>{f.points.map((p) => <li key={p}>{p}</li>)}</ul>
            </div>
          ))}
        </div>
      </section>

      {rest.length > 0 && (
        <section aria-labelledby="see">
          <h2 className="sub" id="see">What you’ll see</h2>
          <div className="ce-centrepieces">
            {l.shots.map((s) => (
              <figure key={s.id} className="card ce-piece">
                <Shot id={s.id} alt={s.alt} />
                <figcaption><p className="muted">{s.caption}</p></figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      {l.steps && (
        <section aria-labelledby="how">
          <h2 className="sub" id="how">How to use it</h2>
          <ol className="dl-steps">{l.steps.map((s) => <li key={s.title}><b>{s.title}.</b> {s.text}</li>)}</ol>
        </section>
      )}

      <section aria-labelledby="privacy" className="callout info ds-privacy">
        <h2 className="sub" id="privacy">Your files never leave your browser</h2>
        <p>{DOCS_PRIVACY}</p>
      </section>

      <section aria-labelledby="limits">
        <h2 className="sub" id="limits">What it can’t do</h2>
        <ul>{l.limits.map((x) => <li key={x}>{x}</li>)}</ul>
      </section>

      <section aria-labelledby="faqs">
        <h2 className="sub" id="faqs">Questions</h2>
        <Faq items={l.faqs} />
      </section>

      {l.sources && (
        <section aria-labelledby="sources">
          <h2 className="sub" id="sources">{id === 'sign' || id === 'images' || id === 'sheet' ? 'Sources' : 'Where the checks come from'}</h2>
          <ul>{l.sources.map((s) => <li key={s.url}><a href={s.url} rel="noopener noreferrer" target="_blank">{s.label}</a></li>)}</ul>
        </section>
      )}

      <AboutPanel about={aboutTool('studio:documents')} heading="About this studio" />

      <section aria-labelledby="related">
        <h2 className="sub" id="related">Related</h2>
        <ul className="dl-related">{l.related.map((r) => <li key={r.href}><Link href={r.href}>{r.label}</Link></li>)}</ul>
      </section>

      <p className="ds-cta">
        <StudioLaunch href={DOCS_APP_PATH} source="landing" className="btn primary">Open Document Studio →</StudioLaunch>
      </p>
    </div>
  )
}
