import type { Metadata } from 'next'
import Link from '../../../../components/Link'
import Breadcrumbs from '@/components/Breadcrumbs'
import JsonLd from '@/components/JsonLd'
import { InShort } from '@/components/Blocks'
import { faqLd, pageMeta, referenceLd } from '@/lib/seo'
import { absoluteUrl, formatDate } from '@/lib/site'
import { c4Box, c4ContextExample, c4Database } from '@/cheatsheets/notation'
import { C4_ABSTRACTIONS, C4_ARCHIMATE_MAP, C4_DIAGRAMS, C4_MISTAKES, C4_NOTATION_RULES, type C4AbstractionId } from '@/reference/c4'
import { getFramework } from '@/reference/pages'
import { walkthroughsUsing } from '@/reference/links'
import { HashOpen } from '@/reference/RefTools'
import { RefFooter, RefEngage } from '@/reference/Parts'
import { c4MarkdownBody } from '@/reference/markdown'
import '@/reference/reference.css'
import { EndAd } from '@/components/ads/PageAds'

const f = getFramework('c4')!
const PATH = '/reference/c4'

export const metadata: Metadata = pageMeta({ title: f.title, description: f.description, path: PATH, kicker: 'Reference', type: 'article', modifiedTime: f.updated, markdown: true })

const SYMBOL: Record<C4AbstractionId, () => string> = { person: () => c4Box('person'), 'software-system': () => c4Box('system'), container: () => c4Box('container'), component: () => c4Box('component'), code: () => c4Box('external') }
const KINDS: Record<C4AbstractionId, string[]> = { person: ['c4:person'], 'software-system': ['c4:system', 'c4:external'], container: ['c4:container', 'c4:database'], component: ['c4:component'], code: [] }

export default function C4Reference() {
  const url = absoluteUrl(PATH)
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      ...referenceLd({
        path: PATH,
        title: f.title,
        description: f.description,
        dateModified: f.updated,
        setName: 'C4 model abstractions and diagrams',
        terms: [...C4_ABSTRACTIONS.map((a) => ({ name: a.name, description: a.definition, anchor: a.id })), ...C4_DIAGRAMS.map((d) => ({ name: `${d.name} diagram`, description: d.shows, anchor: `diagram-${d.id}` }))],
        body: c4MarkdownBody(),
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
          <Breadcrumbs items={[{ name: 'Reference', href: '/reference' }, { name: 'C4 model', href: PATH }]} />
          <span className="eyebrow">Reference · C4 model</span>
          <h1>{f.title}</h1>
          <p className="lede">{f.tagline}</p>
          <p className="muted updated-line">Updated <time dateTime={f.updated}>{formatDate(f.updated)}</time></p>
          <RefEngage f={f} />
        </header>

        <InShort text={f.inShort} />
      </div>

      <section aria-labelledby="abstractions" className="ref-layer">
        <h2 className="sub" id="abstractions">The abstractions</h2>
        <p>C4 uses a small set of abstractions, each a zoom level into the one above.</p>
        <div className="ref-cards">
          {C4_ABSTRACTIONS.map((a) => {
            const walks = KINDS[a.id].flatMap((k) => walkthroughsUsing(k, 3)).filter((w, i, all) => all.findIndex((x) => x.slug === w.slug) === i).slice(0, 4)
            return (
              <details key={a.id} id={a.id} className="ref-card" open={a.id === 'container'}>
                <summary>
                  <span className="ref-sym" dangerouslySetInnerHTML={{ __html: SYMBOL[a.id]() }} />
                  <strong>{a.name}</strong>
                  <span className="ref-def">{a.definition}</span>
                </summary>
                <div className="ref-body">
                  {a.note && <div className="full"><h3>Watch out</h3><p>{a.note}</p></div>}
                  <div><h3>Example</h3><p>{a.example}</p></div>
                  <div><h3>In ArchiMate, roughly</h3><p>{a.archimate}</p></div>
                  {a.id === 'container' && <div className="ref-forms full"><figure><div className="ref-paper" dangerouslySetInnerHTML={{ __html: c4Database() }} /><figcaption>Data stores are containers too</figcaption></figure></div>}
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

      <section aria-labelledby="diagrams" className="ref-layer">
        <h2 className="sub" id="diagrams">The diagrams</h2>
        <p>Four core levels, plus three supplementary diagrams. Most teams need only the first two.</p>
        <figure className="ref-figure" dangerouslySetInnerHTML={{ __html: c4ContextExample() }} />
        <div className="ref-scroll" tabIndex={0} role="region" aria-label="C4 diagrams table"><table className="ref-table">
          <thead><tr><th scope="col">Level</th><th scope="col">Diagram</th><th scope="col">Shows</th><th scope="col">For</th><th scope="col">Tip</th></tr></thead>
          <tbody>
            {C4_DIAGRAMS.map((d) => (
              <tr key={d.id} id={`diagram-${d.id}`}><td>{d.level}</td><th scope="row">{d.name}</th><td>{d.shows}</td><td>{d.audience}</td><td>{d.tip}</td></tr>
            ))}
          </tbody>
        </table></div>
        <p><Link href={`/walkthroughs/${f.starter}`}>See the zoom from Context to Component animated →</Link></p>
      </section>

      <section aria-labelledby="h-notation" id="notation" className="ref-layer">
        <h2 className="sub" id="h-notation">Notation rules</h2>
        <ul className="ref-points">{C4_NOTATION_RULES.map((r) => <li key={r}>{r}</li>)}</ul>
      </section>

      <section aria-labelledby="mistakes">
        <h2 className="sub" id="mistakes">Common mistakes</h2>
        <ul className="ref-points">{C4_MISTAKES.map((m) => <li key={m.mistake}><strong>{m.mistake}</strong>{m.fix}</li>)}</ul>
      </section>

      <section aria-labelledby="vs">
        <h2 className="sub" id="vs">C4 or ArchiMate?</h2>
        <p>Use C4 to explain one software system to the people who build and run it. Use ArchiMate when you need the wider picture: business processes, many applications, technology and the reasons behind them. They map onto each other roughly like this:</p>
        <div className="ref-scroll" tabIndex={0} role="region" aria-label="C4 to ArchiMate mapping"><table className="ref-table">
          <thead><tr><th scope="col">C4</th><th scope="col">ArchiMate</th></tr></thead>
          <tbody>{C4_ARCHIMATE_MAP.map((m) => <tr key={m.c4}><th scope="row">{m.c4}</th><td>{m.archimate}</td></tr>)}</tbody>
        </table></div>
        <p><Link href="/reference/archimate">ArchiMate explained →</Link></p>
      </section>

      <EndAd pageType="reference" />

      <RefFooter f={f} extra={<><Link className="btn ghost sm" href="/apps/architecture-diagram-generator">Now draw one yourself</Link><a className="btn ghost sm" href="https://c4model.com/" rel="noopener" target="_blank">c4model.com</a></>} />
    </div>
  )
}
