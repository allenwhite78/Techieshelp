import Link from './Link'

type Item = { href: string; title: string; note?: string | null }

/**
 * A short, in-context link between an article and the tool it's about, near the top of the page
 * (focus plan §2A.8 item 5: article ↔ tool cross-links, both ways). The card grids lower down stay; this one
 * is visible without scrolling past the whole page, including on phones where the sidebar sits at the end.
 * Only pinned links (articles' relatedApps), never the automatic tag matches, so the pairing is always deliberate.
 */
export default function CrossLinks({ label, items }: { label: string; items: Item[] }) {
  if (!items.length) return null
  return (
    <p className="cross-links">
      <span className="cross-links-label">{label}</span>
      {items.map((i, n) => (
        <span key={i.href}>
          {n ? ' · ' : ''}
          <Link href={i.href}>{i.title}</Link>
          {i.note ? <span className="muted">: {i.note}</span> : null}
        </span>
      ))}
    </p>
  )
}
