import type { Metadata } from 'next'
import Link from '../../../../components/Link'
import Breadcrumbs from '@/components/Breadcrumbs'
import JsonLd from '@/components/JsonLd'
import { InShort } from '@/components/Blocks'
import HomeWalkthrough from '@/components/home/HomeWalkthrough'
import { SCENES } from '@/walkthroughs/scenes'
import { faqLd, pageMeta, referenceLd } from '@/lib/seo'
import { absoluteUrl, formatDate } from '@/lib/site'
import { admWheel } from '@/cheatsheets/notation'
import { ADM_PHASES, PRINCIPLE_STRUCTURE, TOGAF_CONCEPTS, TOGAF_EDITION, TOGAF_MISTAKES } from '@/reference/togaf'
import { getFramework } from '@/reference/pages'
import { HashOpen } from '@/reference/RefTools'
import { RefFooter, RefEngage } from '@/reference/Parts'
import { togafMarkdownBody } from '@/reference/markdown'
import '@/reference/reference.css'
import { EndAd } from '@/components/ads/PageAds'

const f = getFramework('togaf')!
const PATH = '/reference/togaf'

export const metadata: Metadata = pageMeta({ title: f.title, description: f.description, path: PATH, kicker: 'Reference', type: 'article', modifiedTime: f.updated, markdown: true })

/** The animated ADM cycle walkthrough, shown under the static wheel (SEO quick win E.1). */
const cycle = SCENES['togaf-adm-cycle']

/** Templates that put the ADM to work. */
const PRACTICE: { slug: string; title: string; note: string }[] = [
  { slug: 'architecture-review-board-pack', title: 'Architecture Review Board Pack', note: 'Phase G governance in practice: take a design to the board.' },
  { slug: 'solution-architecture-document', title: 'Solution Architecture Document', note: 'Phases B to D for one solution, in one document.' },
]

export default function TogafReference() {
  const url = absoluteUrl(PATH)
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      ...referenceLd({
        path: PATH,
        title: f.title,
        description: f.description,
        dateModified: f.updated,
        setName: `TOGAF ADM phases and core concepts (${TOGAF_EDITION})`,
        terms: [...ADM_PHASES.map((p) => ({ name: p.key.length === 1 ? `Phase ${p.key}: ${p.name}` : p.name, description: p.purpose, anchor: p.id })), ...TOGAF_CONCEPTS.map((c) => ({ name: c.name, description: c.definition, anchor: `concept-${c.id}` }))],
        body: togafMarkdownBody(),
      }),
      faqLd(f.faqs, url),
    ].filter(Boolean),
  }
  return (
    <div className="wrap">
      <JsonLd data={ld} />
      <HashOpen />
      <div className="head-split">
        <header className="page-head">
          <Breadcrumbs items={[{ name: 'Reference', href: '/reference' }, { name: 'TOGAF', href: PATH }]} />
          <span className="eyebrow">{TOGAF_EDITION}</span>
          <h1>{f.title}</h1>
          <p className="lede">{f.tagline}</p>
          <p className="muted updated-line">Updated <time dateTime={f.updated}>{formatDate(f.updated)}</time></p>
          <RefEngage f={f} />
        </header>

        <InShort text={f.inShort} />
      </div>

      <section aria-labelledby="wheel" className="ref-layer">
        <h2 className="sub" id="wheel">The ADM cycle</h2>
        <p>Select a phase to jump to its card. The drawing is ours; the phases and their order follow the standard.</p>
        <figure className="ref-figure" dangerouslySetInnerHTML={{ __html: admWheel({ links: true }) }} />
        {cycle && (
          <figure className="ref-figure" style={{ maxWidth: 880 }}>
            <HomeWalkthrough slug="togaf-adm-cycle" title={cycle.title} ratio={cycle.canvas.w / cycle.canvas.h} />
            <figcaption className="muted">One pass round the cycle, animated. <Link href="/walkthroughs/togaf-adm-cycle">Play it step by step, with what happens in each phase →</Link></figcaption>
          </figure>
        )}
      </section>

      <section aria-labelledby="phases" className="ref-layer">
        <h2 className="sub" id="phases">Phase by phase</h2>
        <div className="ref-cards">
          {ADM_PHASES.map((p) => (
            <details key={p.id} id={p.id} className="ref-card">
              <summary>
                <span className="ref-sym" aria-hidden="true"><strong style={{ color: '#0E7490', fontSize: p.key.length === 1 ? 26 : 11 }}>{p.key.length === 1 ? p.key : p.key.slice(0, 5)}</strong></span>
                <strong>{p.key.length === 1 ? `Phase ${p.key}: ${p.name}` : p.name}</strong>
                <span className="ref-def">{p.purpose}</span>
              </summary>
              <div className="ref-body">
                <div><h3>Key inputs</h3><ul>{p.inputs.map((x) => <li key={x}>{x}</li>)}</ul></div>
                <div><h3>Key outputs</h3><ul>{p.outputs.map((x) => <li key={x}>{x}</li>)}</ul></div>
                <div><h3>Typical artifacts</h3><ul>{p.artifacts.map((x) => <li key={x}>{x}</li>)}</ul></div>
                <div><h3>Using ArchiMate here</h3><p>{p.archimate} <Link href="/reference/archimate">ArchiMate explained →</Link></p></div>
              </div>
            </details>
          ))}
        </div>
      </section>

      <section aria-labelledby="concepts" className="ref-layer">
        <h2 className="sub" id="concepts">Core concepts</h2>
        <ul className="ref-points">{TOGAF_CONCEPTS.map((c) => <li key={c.id} id={`concept-${c.id}`}><strong>{c.name}</strong>{c.definition}</li>)}</ul>
      </section>

      <section aria-labelledby="principles">
        <h2 className="sub" id="principles">Writing an architecture principle</h2>
        <p>Principles follow a standard four-part structure, so every one can be applied and argued about:</p>
        <table className="ref-table"><tbody>{PRINCIPLE_STRUCTURE.map((p) => <tr key={p.k}><th scope="row">{p.k}</th><td>{p.v}</td></tr>)}</tbody></table>
      </section>

      <section aria-labelledby="practice">
        <h2 className="sub" id="practice">TOGAF in practice</h2>
        <p>Most teams don’t run the ADM by the book. A lightweight version looks like this: agree a short set of principles (Preliminary), write a one-page vision and scope for each significant change (A), describe the business, application and technology design in one solution architecture document (B to D), plan the transition (E and F), and take the design to an architecture review board before build (G). Record decisions as you go, and revisit the architecture when drivers change (H).</p>
        <ul>
          {PRACTICE.map((t) => <li key={t.slug}><Link href={`/templates/${t.slug}`}>{t.title} template</Link>: {t.note}</li>)}
        </ul>
        <p>Setting up the board, review tiers, decision records and exceptions around this? <Link href="/articles/architecture-governance-framework" className="link-arrow">How to build an architecture governance framework →</Link></p>
      </section>

      <section aria-labelledby="mistakes">
        <h2 className="sub" id="mistakes">Common mistakes</h2>
        <ul className="ref-points">{TOGAF_MISTAKES.map((m) => <li key={m}>{m}</li>)}</ul>
      </section>

      <EndAd pageType="reference" />

      <RefFooter f={f} extra={<a className="btn ghost sm" href="https://www.opengroup.org/togaf" rel="noopener" target="_blank">The Open Group: TOGAF</a>} />
    </div>
  )
}
