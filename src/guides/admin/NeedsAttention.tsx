import Link from '../../components/Link'
import type { Payload } from 'payload'

/**
 * Admin dashboard widget "Guides needing attention" (setup guides §3.3): open improvement tasks by severity,
 * then the list sorted by severity and age, each linking to the guide's edit screen.
 */
const RANK: Record<string, number> = { high: 0, medium: 1, low: 2 }

type Task = { id: number; title?: string; severity?: string; step?: string | null; createdAt: string; guide?: number | { id: number; title?: string } | null; source?: string }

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
      <h2 id="guides-attention" style={{ margin: '0 0 8px', fontSize: 18 }}>Guides needing attention</h2>
      {tasks.length === 0 ? (
        <p style={{ margin: 0, opacity: 0.75 }}>Nothing open. The freshness check runs every Monday at 05:30 UTC.</p>
      ) : (
        <>
          <p style={{ margin: '0 0 12px' }}><strong>{count('high')}</strong> high · <strong>{count('medium')}</strong> medium · <strong>{count('low')}</strong> low</p>
          <ol style={{ margin: 0, paddingLeft: 18 }}>
            {tasks.slice(0, 12).map((t) => {
              const g = typeof t.guide === 'object' && t.guide ? t.guide : null
              const gid = g?.id ?? (typeof t.guide === 'number' ? t.guide : null)
              return (
                <li key={t.id} style={{ marginBottom: 4 }}>
                  <Link href={gid ? `/admin/collections/guides/${gid}${t.step ? `#field-steps` : ''}` : `/admin/collections/improvement-tasks/${t.id}`}>{g?.title ?? t.title}</Link>
                  {' '}<span style={{ opacity: 0.75 }}>· {t.severity}{t.step ? ` · step ${t.step}` : ''} · {t.source === 'readerReport' ? 'reader report' : 'freshness check'} · <Link href={`/admin/collections/improvement-tasks/${t.id}`}>task</Link></span>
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
