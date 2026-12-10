import Link from 'next/link'
import { AUDIENCES } from '@/lib/audiences'
import { listHref, SORT_LABELS, type ListParams, type SortKey } from '@/lib/listing'

/**
 * Sort control and "For" audience chips for an index page. Plain links, so they work without JavaScript and
 * the state lives in the URL (?sort=newest&for=architect). Pages mark these views noindex.
 */
export default function ListControls({ base, current, params, sorts }: { base: string; current: Record<string, string | undefined>; params: ListParams; sorts: readonly SortKey[] }) {
  return (
    <div className="list-controls">
      <nav className="filters" aria-label="Sort">
        <span className="muted">Sort:</span>
        {sorts.map((s) => (
          <Link prefetch={false} key={s} href={listHref(base, current, { sort: s })} aria-current={params.sort === s ? 'true' : undefined}>{SORT_LABELS[s]}</Link>
        ))}
      </nav>
      <nav className="filters" aria-label="Who it’s for">
        <span className="muted">For:</span>
        <Link prefetch={false} href={listHref(base, current, { for: null })} aria-current={!params.audience ? 'true' : undefined}>Everyone</Link>
        {AUDIENCES.map((a) => (
          <Link prefetch={false} key={a.value} href={listHref(base, current, { for: a.value })} aria-current={params.audience === a.value ? 'true' : undefined}>{a.plural}</Link>
        ))}
      </nav>
    </div>
  )
}
