import AboutPanel from '@/apps/about/AboutPanel'
import { aboutTool } from '@/apps/about'
import type { Metadata } from 'next'
import Breadcrumbs from '@/components/Breadcrumbs'
import JsonLd from '@/components/JsonLd'
import { Faq, InShort } from '@/components/Blocks'
import TrademarkNotice, { type NoticeNotation } from '@/components/TrademarkNotice'
import { breadcrumbLd, faqLd, orgId, pageMeta } from '@/lib/seo'
import { absoluteUrl } from '@/lib/site'
import { getNotations } from '@/lib/data'
import { landingContent, type LandingNotations } from '@/studio/landing'
import { NOTATION_LABELS } from '@/studio/model'
import { projectFromTemplate } from '@/studio/templates'
import { renderView } from '@/studio/render'
import StudioLaunch from '@/studio/StudioLaunch'
import '@/studio/landing.css'

export const dynamic = 'force-dynamic'
const PATH = '/diagram-studio'

async function notations(): Promise<LandingNotations> {
  const n = await getNotations()
  return { c4: true, archimate: n.archimate, archimate4: n.archimate4, aws: n.aws, azure: n.azure }
}

export async function generateMetadata(): Promise<Metadata> {
  const c = landingContent(await notations())
  return pageMeta({ title: c.title, fullTitle: c.title, description: c.description, path: PATH, kicker: 'Diagram Studio', markdown: true })
}

/**
 * Diagram Studio's landing page (decision-studio-landing.md §1): what it is, the notations on offer, templates
 * that open straight into Studio, what works today, privacy and FAQs. No ads. The app itself is /studio.
 */
export default async function DiagramStudioLanding() {
  const on = await notations()
  const c = landingContent(on)
  const thumbs = new Map(c.templates.map((t) => { const p = projectFromTemplate(t, new Date(0)); return [t.id, renderView(p, p.views[0]!.id, { thumbnail: true })] }))
  // The hero cycles through one template per notation on offer.
  const showcase = [...new Set(c.templates.map((t) => t.notation))].map((n) => c.templates.find((t) => t.notation === n)!)
  const notice = c.notations.map((n) => n.key) as NoticeNotation[]

  return (
    <div className="wrap ds-landing">
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'SoftwareApplication',
              name: 'Diagram Studio',
              applicationCategory: 'DesignApplication',
              operatingSystem: 'Any modern web browser',
              offers: { '@type': 'Offer', price: '0', priceCurrency: 'GBP' },
              isAccessibleForFree: true,
              url: absoluteUrl(PATH),
              description: c.description,
              publisher: { '@id': orgId },
            },
            faqLd(c.faqs, absoluteUrl(PATH)),
            breadcrumbLd([{ name: 'Home', path: '/' }, { name: 'Diagram Studio', path: PATH }]),
          ].filter(Boolean),
        }}
      />
      <div className="ds-hero">
        <header className="page-head">
          <Breadcrumbs items={[{ name: 'Diagram Studio', href: PATH }]} />
          <span className="eyebrow">Free, in your browser</span>
          <h1>Draw architecture diagrams with {c.listText}</h1>
          <p className="lede">A free diagram editor for architects and engineers. Start from a template, draw with the shapes you already know, and keep one model behind every view. Your diagrams never leave your browser.</p>
          <p className="ds-cta">
            <StudioLaunch href="/studio" source="landing" className="btn primary">Open Diagram Studio →</StudioLaunch>
            <StudioLaunch href="/studio" source="landing" newTab className="ds-newtab">Open in new tab ↗</StudioLaunch>
          </p>
        </header>
        <div className="ds-showcase" aria-hidden="true">
          {showcase.map((t, i) => (
            <figure key={t.id} className="ds-slide" style={{ animationDelay: `${i * 4}s`, ['--n' as string]: showcase.length }}>
              <div className="ds-thumb" dangerouslySetInnerHTML={{ __html: thumbs.get(t.id)! }} />
              <figcaption>{NOTATION_LABELS[t.notation]} · {t.name}</figcaption>
            </figure>
          ))}
        </div>
      </div>
      <InShort text={c.inShort} />

      <section aria-labelledby="notations">
        <h2 className="sub" id="notations">{['One', 'Two', 'Three', 'Four'][c.notations.length - 1] ?? 'Several'} ways to draw</h2>
        <div className="ds-notations">
          {c.notations.map((n) => (
            <div key={n.key} className="card ds-notation" data-notation={n.key}>
              <h3>{n.name}</h3>
              <p className="muted">{n.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="templates">
        <h2 className="sub" id="templates">Start from a template</h2>
        <p className="muted">Each one opens in Diagram Studio as a new project. They use made-up names (Contoso, Fabrikam), so rename and extend them freely.</p>
        <ul className="ds-gallery">
          {c.templates.map((t) => (
            <li key={t.id}>
              <StudioLaunch href={`/studio#template=${t.id}`} source="landing" className="card ds-tpl">
                <span className="ds-thumb" aria-hidden="true" dangerouslySetInnerHTML={{ __html: thumbs.get(t.id)! }} />
                <span className="eyebrow">{NOTATION_LABELS[t.notation]}</span>
                <strong>{t.name}</strong>
                <span className="muted">{t.description}</span>
                <span className="sr-only"> (opens this template in Diagram Studio)</span>
              </StudioLaunch>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="features">
        <h2 className="sub" id="features">What you can do</h2>
        <div className="ds-features">
          {c.features.map((f) => (
            <div key={f.title}>
              <h3 id={`f-${f.title.toLowerCase()}`}>{f.title}</h3>
              <ul>{f.points.map((p) => <li key={p}>{p}</li>)}</ul>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="formats">
        <h2 className="sub" id="formats">Import and export</h2>
        <div className="table-scroll">
          <table className="ds-formats">
            <thead><tr><th scope="col">Direction</th><th scope="col">Format</th><th scope="col">How</th></tr></thead>
            <tbody>
              {c.formats.import.map((f) => <tr key={`i-${f.name}`}><td>Import</td><td>{f.name}</td><td>{f.ext}</td></tr>)}
              {c.formats.export.map((f) => <tr key={`e-${f.name}`}><td>Export</td><td>{f.name}</td><td>{f.ext}</td></tr>)}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="privacy" className="callout info ds-privacy">
        <h2 className="sub" id="privacy">Your diagrams never leave your browser</h2>
        <p>Projects are saved on your device, in your browser’s own storage. Nothing is uploaded to our server, and diagram content is never sent to analytics. Download a project file to keep a copy or move it to another computer.</p>
      </section>

      <section aria-labelledby="faqs">
        <h2 className="sub" id="faqs">Questions</h2>
        <Faq items={c.faqs} />
      </section>

      <AboutPanel about={aboutTool('studio:diagram')} heading="About this studio" />

      <p className="ds-cta">
        <StudioLaunch href="/studio" source="landing" className="btn primary">Open Diagram Studio →</StudioLaunch>
        <StudioLaunch href="/apps/architecture-diagram-generator" source="landing" className="ds-newtab">Or generate a diagram from text or Excel</StudioLaunch>
      </p>
      <TrademarkNotice notations={notice} />
    </div>
  )
}
