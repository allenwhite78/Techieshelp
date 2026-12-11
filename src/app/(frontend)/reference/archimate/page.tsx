import type { Metadata } from 'next'
import Link from '../../../../components/Link'
import Breadcrumbs from '@/components/Breadcrumbs'
import JsonLd from '@/components/JsonLd'
import { InShort } from '@/components/Blocks'
import { faqLd, pageMeta, referenceLd } from '@/lib/seo'
import { absoluteUrl, formatDate } from '@/lib/site'
import { icon } from '@/apps/Archi.svg'
import { archiBox, archiLine } from '@/cheatsheets/notation'
import {
  ARCHI_ELEMENTS,
  ARCHI_MISTAKES,
  ARCHI_READING,
  ARCHI_RELATIONSHIPS,
  ARCHIMATE_VERSION,
  ASPECT_INFO,
  LAYER_INFO,
  REL_EXAMPLES,
  confusedWith,
  typicalRelationships,
  type ArchiLayer,
} from '@/reference/archimate'
import { getFramework } from '@/reference/pages'
import { walkthroughsUsing } from '@/reference/links'
import { HashOpen, RefSearch } from '@/reference/RefTools'
import { RefFooter, RefEngage } from '@/reference/Parts'
import { archimateMarkdownBody } from '@/reference/markdown'
import { relScene } from '@/reference/relScenes'
import MiniPlayer from '@/walkthroughs/MiniPlayer'
import '@/reference/reference.css'
import { EndAd } from '@/components/ads/PageAds'

const f = getFramework('archimate')!
const PATH = '/reference/archimate'

export const metadata: Metadata = pageMeta({ title: f.title, description: f.description, path: PATH, kicker: 'Reference', type: 'article', modifiedTime: f.updated, markdown: true })

const LAYERS: ArchiLayer[] = ['strategy', 'business', 'application', 'technology', 'physical', 'motivation', 'implementation', 'other']
const ASPECT_NAME = { active: 'Active structure', behaviour: 'Behaviour', passive: 'Passive structure', motivation: 'Motivation', composite: 'Composite' } as const

/** The icon form: the element's icon on its own, drawn larger from the same shared module. */
const iconForm = (id: string, fill: string) => (id === 'junction' || id === 'grouping' ? null : `<svg viewBox="0 0 56 56" width="56" height="56" aria-hidden="true">${icon(id, 4, 4, fill, 3)}</svg>`)

export default function ArchiMateReference() {
  const url = absoluteUrl(PATH)
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      ...referenceLd({
        path: PATH,
        title: f.title,
        description: f.description,
        dateModified: f.updated,
        setName: `ArchiMate ${ARCHIMATE_VERSION} elements and relationships`,
        terms: [...ARCHI_ELEMENTS.map((e) => ({ name: e.name, description: e.definition, anchor: e.id })), ...ARCHI_RELATIONSHIPS.map((r) => ({ name: `${r.name} relationship`, description: r.meaning, anchor: `rel-${r.id}` }))],
        body: archimateMarkdownBody(),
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
          <Breadcrumbs items={[{ name: 'Reference', href: '/reference' }, { name: 'ArchiMate', href: PATH }]} />
          <span className="eyebrow">Reference · ArchiMate {ARCHIMATE_VERSION}</span>
          <h1>{f.title}</h1>
          <p className="lede">{f.tagline} Open any card for its symbol in both forms, an example, the elements it’s confused with and walkthroughs that use it.</p>
          <p className="muted updated-line">Updated <time dateTime={f.updated}>{formatDate(f.updated)}</time> · {ARCHI_ELEMENTS.length} elements · {ARCHI_RELATIONSHIPS.length} relationships</p>
          <RefEngage f={f} />
        </header>

        <InShort text={f.inShort} />
      </div>

      <section aria-labelledby="reading">
        <h2 className="sub" id="reading">How to read an ArchiMate diagram</h2>
        <ul className="ref-points">
          {ARCHI_READING.map((p) => <li key={p.title}><strong>{p.title}</strong>{p.text}</li>)}
        </ul>
      </section>

      <nav className="ref-nav" aria-label="Layers">
        {LAYERS.map((l) => <a key={l} href={`#layer-${l}`}>{LAYER_INFO[l].name}</a>)}
        <a href="#relationships">Relationships</a>
        <RefSearch placeholder="Search elements" />
      </nav>

      {LAYERS.map((l) => (
        <section key={l} id={`layer-${l}`} className="ref-layer" data-ref-section aria-labelledby={`h-${l}`}>
          <h2 className="sub" id={`h-${l}`}><span className="ref-swatch" style={{ background: LAYER_INFO[l].colour }} aria-hidden="true" />{LAYER_INFO[l].name}</h2>
          <p>{LAYER_INFO[l].summary}</p>
          <div className="ref-cards">
            {ARCHI_ELEMENTS.filter((e) => e.layer === l).map((e) => {
              const confused = confusedWith(e.id)
              const walks = walkthroughsUsing(`archimate:${e.id}`)
              const iconSvg = iconForm(e.id, LAYER_INFO[l].colour)
              return (
                <details key={e.id} id={e.id} className="ref-card" data-ref-card data-ref-text={`${e.name} ${e.definition} ${e.example}`.toLowerCase()}>
                  <summary>
                    <span className="ref-sym" dangerouslySetInnerHTML={{ __html: archiBox(e.id) }} />
                    <strong>{e.name}</strong>
                    <span className="ref-def">{e.definition}</span>
                  </summary>
                  <div className="ref-body">
                    <div className="ref-forms full">
                      <figure><div className="ref-paper" dangerouslySetInnerHTML={{ __html: archiBox(e.id).replace(/width="44" height="28"/, 'width="110" height="70"') }} /><figcaption>Box form</figcaption></figure>
                      {iconSvg && <figure><div className="ref-paper" dangerouslySetInnerHTML={{ __html: iconSvg }} /><figcaption>Icon form</figcaption></figure>}
                    </div>
                    <div><h3>Example</h3><p>{e.example}</p></div>
                    <div><h3>Aspect</h3><p>{ASPECT_NAME[e.aspect]}. {ASPECT_INFO[e.aspect].split(': ')[1]}</p></div>
                    <div><h3>Typical relationships</h3><ul>{typicalRelationships(e).map((t) => <li key={t}>{t}</li>)}</ul></div>
                    {confused.length > 0 && (
                      <div>
                        <h3>Often confused with</h3>
                        <ul>{confused.map((c) => <li key={c.id}><a href={`#${c.id}`}>{c.name}</a>: {c.difference}</li>)}</ul>
                      </div>
                    )}
                    {walks.length > 0 && (
                      <div className="full">
                        <h3>See it in action</h3>
                        <ul>{walks.map((w) => <li key={w.slug}><Link href={`/walkthroughs/${w.slug}`}>{w.title}</Link></li>)}</ul>
                      </div>
                    )}
                  </div>
                </details>
              )
            })}
          </div>
        </section>
      ))}

      <section id="relationships" className="ref-layer" aria-labelledby="h-rel">
        <h2 className="sub" id="h-rel">Relationships</h2>
        <p>Eleven relationships connect elements. You tell them apart by the line (solid, dashed or dotted) and its ends.</p>
        <ul className="ref-rels">
          {ARCHI_RELATIONSHIPS.map((r) => {
            const walks = walkthroughsUsing(`archimate:${r.id}`, 2)
            return (
              <li key={r.id} id={`rel-${r.id}`}>
                <span className="ref-rel-head">
                  <span className="ref-paper" role="img" aria-label={`${r.name}: ${r.notation}`} dangerouslySetInnerHTML={{ __html: archiLine(r.id) }} />
                  <span><strong>{r.name}</strong><br /><span className="muted">{r.notation}</span></span>
                </span>
                <span>
                  {r.meaning} <em className="muted">{REL_EXAMPLES[r.id]}</em>
                  {walks.length > 0 && <> See it in <Link href={`/walkthroughs/${walks[0]!.slug}`}>{walks[0]!.title}</Link>.</>}
                </span>
                <MiniPlayer scene={relScene(r.id)} label={`${r.name}: ${REL_EXAMPLES[r.id]}`} />
              </li>
            )
          })}
        </ul>
      </section>

      <section aria-labelledby="mistakes">
        <h2 className="sub" id="mistakes">Common mistakes</h2>
        <ul className="ref-points">
          {ARCHI_MISTAKES.map((m) => <li key={m.title}><strong>{m.title}</strong>{m.text}</li>)}
        </ul>
      </section>

      <EndAd pageType="reference" />

      <RefFooter f={f} extra={<Link className="btn ghost sm" href="/apps/architecture-diagram-generator">Now draw one yourself</Link>} />
    </div>
  )
}
