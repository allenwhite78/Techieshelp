import AboutPanel from '@/apps/about/AboutPanel'
import { aboutTool } from '@/apps/about'
import type { Metadata } from 'next'
import Breadcrumbs from '@/components/Breadcrumbs'
import JsonLd from '@/components/JsonLd'
import { Faq, InShort } from '@/components/Blocks'
import { breadcrumbLd, faqLd, orgId, pageMeta } from '@/lib/seo'
import { absoluteUrl } from '@/lib/site'
import { COST_APP_PATH, COST_LANDING_PATH, costLandingContent } from '@/cost/landing'
import { studioById } from '@/studio/platform/studios'
import StudioLaunch from '@/studio/StudioLaunch'
import '@/studio/landing.css'
import '@/cost/landing.css'

/** When the landing page went live (#291). Move dateModified on when the page's content changes. */
const LANDING_DATE = '2026-12-15'

/** Indexed only once the studio is live (its status in src/studio/platform/studios.ts); until then it's for review. */
const live = () => studioById('cloud-costs')?.status === 'live'

export function generateMetadata(): Metadata {
  const c = costLandingContent()
  return pageMeta({ title: c.title, fullTitle: c.title, description: c.description, path: COST_LANDING_PATH, kicker: 'Cloud Cost Explorer', noindex: !live(), markdown: live() })
}

/** A screenshot of the app on the fictional sample, in the reader's theme (dark, or light for the light themes). */
function Shot({ id, alt, eager }: { id: string; alt: string; eager?: boolean }) {
  const src = (t: string) => `/images/studios/cloud-cost-explorer/${id}-${t}.webp`
  return (
    <span className="ce-shot">
      <img className="ce-shot-dark" src={src('dark')} alt={alt} width={1280} height={800} loading={eager ? 'eager' : 'lazy'} decoding="async" />
      <img className="ce-shot-light" src={src('light')} alt={alt} width={1280} height={800} loading="lazy" decoding="async" />
    </span>
  )
}

/**
 * Cloud Cost Explorer's landing page (cost explorer quality bar §5, C4): what it does, one click into the fictional
 * sample, the centrepieces as screenshots, what it reads and exports, privacy, Beta and FAQs. No ads. The app is
 * /studio/cloud-costs.
 */
export default function CloudCostExplorerLanding() {
  const c = costLandingContent()
  const [hero, ...rest] = c.centrepieces
  return (
    <div className="wrap ds-landing ce-landing">
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'WebApplication',
              name: 'Cloud Cost Explorer',
              applicationCategory: 'BusinessApplication',
              operatingSystem: 'Any modern web browser',
              offers: { '@type': 'Offer', price: '0', priceCurrency: 'GBP' },
              isAccessibleForFree: true,
              softwareVersion: 'Beta',
              datePublished: LANDING_DATE,
              dateModified: LANDING_DATE,
              url: absoluteUrl(COST_LANDING_PATH),
              description: c.description,
              publisher: { '@id': orgId },
            },
            faqLd(c.faqs, absoluteUrl(COST_LANDING_PATH)),
            breadcrumbLd([{ name: 'Home', path: '/' }, { name: 'Studios', path: '/studios' }, { name: 'Cloud Cost Explorer', path: COST_LANDING_PATH }]),
          ].filter(Boolean),
        }}
      />
      <div className="ds-hero">
        <header className="page-head">
          <Breadcrumbs items={[{ name: 'Studios', href: '/studios' }, { name: 'Cloud Cost Explorer', href: COST_LANDING_PATH }]} />
          <span className="eyebrow">Free, in your browser · Beta</span>
          <h1>Explore your cloud bills, month after month</h1>
          <p className="lede">Drop in a bill from AWS, Azure, Google Cloud or Oracle (OCI), or any FOCUS export, and see what you spent, what changed since last month and why, and which team it belongs to. Your bills are read in your browser and never uploaded.</p>
          <p className="ds-cta">
            <StudioLaunch href={`${COST_APP_PATH}#sample`} source="landing" className="btn primary">Try it with sample data →</StudioLaunch>
            <StudioLaunch href={COST_APP_PATH} source="landing" className="ds-newtab">Or open it with your own bill</StudioLaunch>
          </p>
          <p className="muted small">The sample is six months of a fictional company on AWS and Azure. Nothing to sign up for.</p>
        </header>
        <figure className="ce-hero-shot">
          <Shot id={hero!.id} alt={hero!.alt} eager />
        </figure>
      </div>
      <InShort text={c.inShort} />

      <section aria-labelledby="see">
        <h2 className="sub" id="see">What you’ll see</h2>
        <div className="ce-centrepieces">
          {[hero!, ...rest].map((p) => (
            <figure key={p.id} className="card ce-piece">
              <Shot id={p.id} alt={p.alt} />
              <figcaption>
                <h3>{p.title}</h3>
                <p className="muted">{p.text}</p>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section aria-labelledby="features">
        <h2 className="sub" id="features">What you can do</h2>
        <div className="ds-features">
          {c.features.map((f) => (
            <div key={f.title}>
              <h3>{f.title}</h3>
              <ul>{f.points.map((p) => <li key={p}>{p}</li>)}</ul>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="privacy" className="callout info ds-privacy">
        <h2 className="sub" id="privacy">Your bills never leave your browser</h2>
        <p>Files are read and analysed on your device, by a database engine that runs inside the page. Nothing from your bill is sent to our server or to analytics; we only count actions, such as “a file was imported” and its format. Projects, rules and boards are kept in your browser, and the bills only if you choose. “Clear all data” removes everything.</p>
      </section>

      <section aria-labelledby="beta" className="ce-beta">
        <h2 className="sub" id="beta">Beta: help us take the label off</h2>
        <p>Every file’s total is checked against what was imported, and our test bills reconcile to the penny. What we haven’t seen yet is a real bill of every kind. If you try it on yours, answer the one-click question under the bill: <em>does the total match your invoice?</em> Only the format and your yes or no are sent, never a figure or a file.</p>
      </section>

      <section aria-labelledby="faqs">
        <h2 className="sub" id="faqs">Questions</h2>
        <Faq items={c.faqs} />
      </section>

      <AboutPanel about={aboutTool('studio:cloud-costs')} heading="About this studio" />

      <p className="ds-cta">
        <StudioLaunch href={`${COST_APP_PATH}#sample`} source="landing" className="btn primary">Try it with sample data →</StudioLaunch>
        <StudioLaunch href={COST_APP_PATH} source="landing" className="ds-newtab">Open Cloud Cost Explorer</StudioLaunch>
      </p>
    </div>
  )
}
