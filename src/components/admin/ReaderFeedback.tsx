import Link from 'next/link'
import type { Payload } from 'payload'
import { sql } from '@payloadcms/db-postgres'
import { itemPath, isItemType } from '@/lib/engage'

/**
 * Admin dashboard widget "Reader feedback" (engagement handoff §6): open tasks, the latest 10, and the items with
 * the most 👎 in the last 30 days. Server component; only editors can see the dashboard.
 */
export default async function ReaderFeedback({ payload }: { payload: Payload }) {
  const [open, latest, downs] = await Promise.all([
    payload.count({ collection: 'improvement-tasks', where: { status: { equals: 'open' } } }).catch(() => ({ totalDocs: 0 })),
    payload.find({ collection: 'improvement-tasks', sort: '-createdAt', limit: 10, depth: 0 }).catch(() => ({ docs: [] })),
    (payload.db.drizzle.execute(sql`
      select item_type, item_id, sum(coalesce(useful_down, 0))::int as down, sum(coalesce(useful_up, 0))::int as up
      from item_stats where day >= current_date - 30 group by item_type, item_id
      having sum(coalesce(useful_down, 0)) > 0 order by down desc limit 10`) as Promise<unknown>)
      .then((r) => (r as { rows: { item_type: string; item_id: string; down: number; up: number }[] }).rows)
      .catch(() => []),
  ])
  const box: React.CSSProperties = { border: '1px solid var(--theme-elevation-150)', borderRadius: 8, padding: '16px 20px', margin: '24px 0' }
  return (
    <section style={box} aria-labelledby="reader-feedback">
      <h2 id="reader-feedback" style={{ marginTop: 0 }}>Reader feedback</h2>
      <p>
        <Link href="/admin/collections/improvement-tasks?where[status][equals]=open"><b>{open.totalDocs}</b> open improvement task{open.totalDocs === 1 ? '' : 's'}</Link>
      </p>
      <div style={{ display: 'grid', gap: 24, gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))' }}>
        <div>
          <h3>Latest</h3>
          {latest.docs.length === 0 ? <p>Nothing yet.</p> : (
            <ul style={{ paddingLeft: 18 }}>
              {(latest.docs as { id: number; itemType: string; itemId: string; reason?: string | null; status: string; text?: string | null }[]).map((t) => (
                <li key={t.id}>
                  <Link href={`/admin/collections/improvement-tasks/${t.id}`}>{t.itemType}: {t.itemId}</Link> · {t.reason ?? 'no reason'} · {t.status}
                  {t.text ? <div style={{ opacity: 0.8, fontSize: 13 }}>{t.text.slice(0, 120)}</div> : null}
                </li>
              ))}
            </ul>
          )}
        </div>
        <div>
          <h3>Most 👎 in the last 30 days</h3>
          {downs.length === 0 ? <p>No 👎 votes yet.</p> : (
            <ol style={{ paddingLeft: 18 }}>
              {downs.map((d) => (
                <li key={`${d.item_type}:${d.item_id}`}>
                  {isItemType(d.item_type) ? <a href={itemPath(d.item_type, d.item_id)} target="_blank" rel="noopener">{d.item_id}</a> : d.item_id} · {d.down} 👎 / {d.up} 👍
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>
    </section>
  )
}
