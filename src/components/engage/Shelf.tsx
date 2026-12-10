import Link from 'next/link'
import { ITEM_TYPE_LABELS, type ItemType } from '@/lib/engage'
import Badges from './Badges'

export type ShelfCardItem = { type: ItemType; slug: string; title: string; summary?: string; href: string; date?: string | null; pick?: boolean; pickNote?: string | null }

const KIND_LABEL = (t: ItemType) => ITEM_TYPE_LABELS[t].replace(/s$/, '').replace(/^Patch Tuesday$/, 'Patch Tuesday')

export function ShelfCard({ item, showPickNote }: { item: ShelfCardItem; showPickNote?: boolean }) {
  return (
    <li className="shelf-card">
      <Link prefetch={false} href={item.href}>
        <span className="shelf-top">
          <span className="eyebrow">{KIND_LABEL(item.type)}</span>
          {/* The shelf's own heading already says "picked" or "new", so cards only flag a pick elsewhere. */}
          <span className="shelf-badges"><Badges pick={!showPickNote && item.pick} /></span>
        </span>
        <b>{item.title}</b>
        {showPickNote && item.pickNote ? <span className="shelf-sum">{item.pickNote}</span> : item.summary ? <span className="shelf-sum">{item.summary}</span> : null}
      </Link>
    </li>
  )
}

/** A horizontal row of cards with a heading and an optional "See all →" (engagement handoff §9). */
export default function Shelf({ id, title, items, more, showPickNote, children }: { id: string; title: string; items: ShelfCardItem[]; more?: { href: string; label?: string }; showPickNote?: boolean; children?: React.ReactNode }) {
  if (!items.length) return null
  return (
    <section className="shelf" aria-labelledby={id}>
      <div className="shelf-head">
        <h2 id={id}>{title}</h2>
        {more && <Link prefetch={false} className="link-arrow" href={more.href}>{more.label ?? 'See all'} →</Link>}
        {children}
      </div>
      <ul className="shelf-row">{items.map((i) => <ShelfCard key={`${i.type}:${i.slug}`} item={i} showPickNote={showPickNote} />)}</ul>
    </section>
  )
}
