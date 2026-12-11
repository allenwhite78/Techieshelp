import type { Metadata } from 'next'
import Link from '../../../components/Link'
import Breadcrumbs from '@/components/Breadcrumbs'
import JsonLd from '@/components/JsonLd'
import { collectionLd, pageMeta } from '@/lib/seo'
import { FRAMEWORKS } from '@/reference/pages'
import { admWheel, archiBox, c4ContextExample } from '@/cheatsheets/notation'
import '@/reference/reference.css'

export const metadata: Metadata = pageMeta({
  title: 'Architecture frameworks explained: ArchiMate, C4 and TOGAF',
  description: 'New to architecture frameworks? Plain-English guides to ArchiMate 3.2, the C4 model and the TOGAF ADM, with symbols, examples and animated walkthroughs.',
  path: '/reference',
  kicker: 'Reference',
})

const PICTURE: Record<string, () => string> = {
  archimate: () => `<svg viewBox="0 0 150 40" width="150" height="40" aria-hidden="true">${['business-actor', 'application-component', 'node'].map((id, i) => `<g transform="translate(${4 + i * 50},6)">${archiBox(id).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g>`).join('')}</svg>`,
  c4: c4ContextExample,
  togaf: () => admWheel(),
}

export default function ReferenceHub() {
  return (
    <div className="wrap">
      <JsonLd data={{ '@context': 'https://schema.org', ...collectionLd({ path: '/reference', name: 'Architecture framework reference', items: FRAMEWORKS.map((f) => ({ name: f.title, path: `/reference/${f.id}` })) }) }} />
      <header className="page-head">
        <Breadcrumbs items={[{ name: 'Reference', href: '/reference' }]} />
        <span className="eyebrow">Reference</span>
        <h1>New to architecture frameworks? Start here.</h1>
        <p className="lede">
          Three frameworks come up again and again in IT architecture. ArchiMate is a language for drawing the whole enterprise, the C4 model is a simple way to describe one software system, and TOGAF is a method for doing architecture work. Each guide explains every element or phase in plain English, links to a five-minute animated walkthrough and to a printable cheat sheet.
        </p>
      </header>
      <div className="ref-hub">
        {FRAMEWORKS.map((f) => (
          <Link key={f.id} href={`/reference/${f.id}`}>
            <div className="ref-paper" dangerouslySetInnerHTML={{ __html: PICTURE[f.id]!() }} />
            <h2>{f.title}</h2>
            <p>{f.tagline}</p>
          </Link>
        ))}
      </div>
    </div>
  )
}
