import type { Metadata } from 'next'
import Link from '../../../components/Link'
import Breadcrumbs from '@/components/Breadcrumbs'
import JsonLd from '@/components/JsonLd'
import { collectionLd, pageMeta } from '@/lib/seo'
import { GROUPS, hubCards, publishedReferences } from '@/reference/engine/registry'
import { admWheel, archiBox, c4ContextExample } from '@/cheatsheets/notation'
import '@/reference/reference.css'

/** Until a data reference is published, the hub stays exactly as it was: three architecture frameworks. */
const WIDE = publishedReferences().length > 0
const TITLE = WIDE ? 'Reference guides: architecture, cloud, Microsoft and security' : 'Architecture frameworks explained: ArchiMate, C4 and TOGAF'
const DESCRIPTION = WIDE
  ? 'Plain-English reference guides: ArchiMate, C4 and TOGAF, cloud service equivalents, Microsoft identity and security frameworks, every item linked to its source.'
  : 'New to architecture frameworks? Plain-English guides to ArchiMate 3.2, the C4 model and the TOGAF ADM, with symbols, examples and animated walkthroughs.'

export const metadata: Metadata = pageMeta({ title: TITLE, description: DESCRIPTION, path: '/reference', kicker: 'Reference' })

const PICTURE: Record<string, () => string> = {
  archimate: () => `<svg viewBox="0 0 150 40" width="150" height="40" aria-hidden="true">${['business-actor', 'application-component', 'node'].map((id, i) => `<g transform="translate(${4 + i * 50},6)">${archiBox(id).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g>`).join('')}</svg>`,
  c4: c4ContextExample,
  togaf: () => admWheel(),
}

export default function ReferenceHub() {
  const cards = hubCards()
  const groups = GROUPS.map((g) => ({ ...g, cards: cards.filter((c) => c.group === g.id) })).filter((g) => g.cards.length)
  const Card = ({ c }: { c: (typeof cards)[number] }) => (
    <Link href={`/reference/${c.id}`}>
      {PICTURE[c.id] && <div className="ref-paper" dangerouslySetInnerHTML={{ __html: PICTURE[c.id]!() }} />}
      {WIDE ? <h3>{c.title}</h3> : <h2>{c.title}</h2>}
      <p>{c.tagline}</p>
    </Link>
  )
  return (
    <div className="wrap">
      <JsonLd data={{ '@context': 'https://schema.org', ...collectionLd({ path: '/reference', name: WIDE ? 'Reference guides' : 'Architecture framework reference', items: cards.map((c) => ({ name: c.title, path: `/reference/${c.id}` })) }) }} />
      <header className="page-head">
        <Breadcrumbs items={[{ name: 'Reference', href: '/reference' }]} />
        <h1>{TITLE}</h1>
        <p className="lede">
          {WIDE
            ? 'Plain-English references for the frameworks, catalogues and lists IT people look things up in. Every item is checked against its owner’s current page, linked to it, and linked to our tools, guides and templates where one helps.'
            : 'Three frameworks come up again and again in IT architecture. ArchiMate is a language for drawing the whole enterprise, the C4 model is a simple way to describe one software system, and TOGAF is a method for doing architecture work. Each guide explains every element or phase in plain English, links to a five-minute animated walkthrough and to a printable cheat sheet.'}
        </p>
      </header>
      {WIDE ? (
        groups.map((g) => (
          <section key={g.id} aria-labelledby={`group-${g.id}`} className="ref-group">
            <h2 className="sub" id={`group-${g.id}`}>{g.name}</h2>
            <p className="muted">{g.intro}</p>
            <div className="ref-hub ref-hub-h3">{g.cards.map((c) => <Card key={c.id} c={c} />)}</div>
          </section>
        ))
      ) : (
        <div className="ref-hub">{cards.map((c) => <Card key={c.id} c={c} />)}</div>
      )}
    </div>
  )
}
