import Link from '../../components/Link'
import type { Payload } from 'payload'

/**
 * Admin dashboard widget "Content needing attention" (setup guides §3.3, widened to the whole site on 12 Dec 2026):
 * open improvement tasks by severity and by content type, then the list sorted by severity and age, each linking
 * to the item's edit screen. Tasks come from the weekly site freshness check and from readers.
 */
import { COLLECTION_OF, type ItemType } from '../../lib/engage'
const RANK: Record<string, number> = { high: 0, medium: 1, low: 2 }

type Task = { id: number; title?: string; severity?: string; step?: string | null; createdAt: string; guide?: number | { id: number; title?: string } | null; source?: string; itemType?: string; itemId?: string; evidence?: { title?: string } | null }

const TYPE_LABEL: Record<string, string> = { guide: 'Guides', article: 'Articles', 'cheat-sheet': 'Cheat sheets', walkthrough: 'Walkthroughs', app: 'Tools', template: 'Templates', 'patch-release': 'Patch Tuesday', reference: 'Reference' }

/** Where a task's item is edited: the guide itself, or the item's collection filtered to its slug. */
export function taskHref(t: Task): string {
  const g = typeof t.guide === 'object' && t.guide ? t.guide.id : typeof t.guide === 'number' ? t.guide : null
  if (g) return `/admin/collections/guides/${g}${t.step ? '#field-steps' : ''}`
  const col = t.itemType ? COLLECTION_OF[t.itemType as ItemType] : undefined
  if (col && t.itemId) return `/admin/collections/${col}?where[slug][equals]=${encodeURIComponent(t.itemId)}`
  return `/admin/collections/improvement-tasks/${t.id}`
}

export async function openTasks(payload: Payload): Promise<Task[]> {
  const r = await payload.find({ collection: 'improvement-tasks', where: { status: { in: ['open', 'inProgress'] } }, sort: 'createdAt', limit: 200, depth: 1, overrideAccess: true })
  return (r.docs as unknown as Task[]).sort((a, b) => (RANK[a.severity ?? 'low'] ?? 3) - (RANK[b.severity ?? 'low'] ?? 3) || a.createdAt.localeCompare(b.createdAt))
}

export async function NeedsAttention({ payload }: { payload: Payload }) {
  let tasks: Task[] = []
  try { tasks = await openTasks(payload) } catch { return null }
  const count = (s: string) => tasks.filter((t) => t.severity === s).length
  const box = { border: '1px solid var(--theme-elevation-150)', borderRadius: 6, padding: 16, margin: '24px 0' }
  return (
    <section style={box} aria-labelledby="guides-attention">
      <h2 id="guides-attention" style={{ margin: '0 0 8px', fontSize: 18 }}>Content needing attention</h2>
      {tasks.length === 0 ? (
        <p style={{ margin: 0, opacity: 0.75 }}>Nothing open. The site freshness check runs every Monday at 05:30 UTC (with catch-up runs Tuesday to Thursday if GitHub drops it).</p>
      ) : (
        <>
          <p style={{ margin: '0 0 4px' }}><strong>{count('high')}</strong> high · <strong>{count('medium')}</strong> medium · <strong>{count('low')}</strong> low</p>
          <p style={{ margin: '0 0 12px', opacity: 0.75 }}>{Object.entries(TYPE_LABEL).map(([k, label]) => [label, tasks.filter((t) => (t.itemType ?? 'guide') === k).length] as const).filter(([, n]) => n > 0).map(([label, n]) => `${label} ${n}`).join(' · ')}</p>
          <ol style={{ margin: 0, paddingLeft: 18 }}>
            {tasks.slice(0, 12).map((t) => {
              const g = typeof t.guide === 'object' && t.guide ? t.guide : null
              const name = g?.title ?? t.evidence?.title ?? t.title ?? t.itemId
              const kind = t.itemType && t.itemType !== 'guide' ? `${TYPE_LABEL[t.itemType] ?? t.itemType}: ` : ''
              return (
                <li key={t.id} style={{ marginBottom: 4 }}>
                  <Link href={taskHref(t)}>{kind}{name}</Link>
                  {' '}<span style={{ opacity: 0.75 }}>· {t.severity}{t.step ? ` · step${t.step.includes(',') ? 's' : ''} ${t.step}` : ''} · {t.source === 'readerReport' ? 'reader report' : 'freshness check'} · <Link href={`/admin/collections/improvement-tasks/${t.id}`}>task</Link></span>
                </li>
              )
            })}
          </ol>
          {tasks.length > 12 && <p style={{ margin: '8px 0 0' }}><Link href="/admin/collections/improvement-tasks?where[status][in][0]=open&where[status][in][1]=inProgress">All {tasks.length} open tasks →</Link></p>}
        </>
      )}
    </section>
  )
}

/** Sidebar link with the open-task count, above the collection links. */
export async function TasksNavBadge({ payload }: { payload: Payload }) {
  let n = 0
  try { n = (await payload.count({ collection: 'improvement-tasks', where: { status: { in: ['open', 'inProgress'] } }, overrideAccess: true })).totalDocs } catch { return null }
  if (!n) return null
  return (
    <Link href="/admin/collections/improvement-tasks?where[status][in][0]=open&where[status][in][1]=inProgress" style={{ display: 'block', padding: '6px 0', fontWeight: 600 }} aria-label={`${n} open improvement tasks`}>
      Improvement tasks <span style={{ background: 'var(--theme-warning-500, #c58a1d)', color: '#fff', borderRadius: 10, padding: '0 7px', fontSize: 12, marginLeft: 4 }}>{n}</span>
    </Link>
  )
}
