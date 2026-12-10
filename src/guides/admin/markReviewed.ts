import type { PayloadHandler } from 'payload'
import { isEditor } from '../../access'

/**
 * POST /api/guides/:id/mark-reviewed (editors only), from the Freshness panel. Sets lastReviewedAt and
 * reviewedBy, saves optional review notes, clears the public notices and closes the guide's open tasks as
 * done. Source fingerprints are re-baselined by the next freshness run: any fingerprint recorded before
 * lastReviewedAt is refreshed without raising a signal (scripts/guides-freshness/checks.ts).
 */
export const markReviewed: PayloadHandler = async (req) => {
  const user = req.user as { role?: string; email?: string; name?: string } | null
  if (!isEditor(user)) return Response.json({ error: 'Forbidden' }, { status: 403 })
  const id = req.routeParams?.id as string | undefined
  if (!id) return Response.json({ error: 'Missing id' }, { status: 400 })
  let notes: string | undefined
  try {
    const body = (await req.json?.()) as { notes?: unknown } | undefined
    if (typeof body?.notes === 'string' && body.notes.trim()) notes = body.notes.trim().slice(0, 4000)
  } catch { /* no body */ }

  const now = new Date().toISOString()
  const guide = await req.payload.findByID({ collection: 'guides', id, depth: 0, req })
  const freshness = (guide as { freshness?: Record<string, unknown> }).freshness ?? {}
  await req.payload.update({
    collection: 'guides',
    id,
    req,
    data: {
      lastReviewedAt: now,
      reviewedBy: user?.name || user?.email || 'editor',
      ...(notes ? { reviewNotes: notes } : {}),
      freshness: { ...freshness, state: 'fresh', signals: [] },
    } as never,
  })
  const open = await req.payload.find({
    collection: 'improvement-tasks',
    where: { and: [{ guide: { equals: id } }, { status: { in: ['open', 'inProgress'] } }] },
    limit: 500,
    depth: 0,
    req,
  })
  for (const t of open.docs) await req.payload.update({ collection: 'improvement-tasks', id: t.id, req, data: { status: 'done', notes: `${(t as { notes?: string }).notes ? `${(t as { notes?: string }).notes}\n` : ''}Closed by “Mark reviewed” on ${now.slice(0, 10)}.` } as never })
  return Response.json({ ok: true, lastReviewedAt: now, closedTasks: open.docs.length })
}
