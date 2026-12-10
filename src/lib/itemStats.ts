import 'server-only'
import { sql } from '@payloadcms/db-postgres'
import { unstable_cache } from 'next/cache'
import type { Audience } from './audiences'
import type { ItemType } from './engage'
import { getClient } from './data'

/** Tables whose rows carry a public downloadsTotal (constant names, so sql.raw is safe). */
const TOTAL_TABLE: Partial<Record<ItemType, string>> = {
  app: 'apps',
  template: 'templates',
  'cheat-sheet': 'cheat_sheets',
  'patch-release': 'patch_releases',
}

const today = () => new Date().toISOString().slice(0, 10)

/**
 * Atomic upserts into item_stats (ON CONFLICT … DO UPDATE SET x = x + 1), never read-modify-write.
 * A download also bumps the item's downloadsTotal in the same transaction.
 */
export async function countDownload(type: ItemType, slug: string, fileKey: string): Promise<void> {
  const payload = await getClient()
  const day = today()
  const file = fileKey.slice(0, 80)
  const table = TOTAL_TABLE[type]
  await payload.db.drizzle.transaction(async (tx) => {
    await tx.execute(sql`
      insert into item_stats (item_type, item_id, day, downloads, downloads_by_file, updated_at, created_at)
      values (${type}, ${slug}, ${day}::date, 1, jsonb_build_object(${file}::text, 1), now(), now())
      on conflict (item_type, item_id, day) do update set
        downloads = coalesce(item_stats.downloads, 0) + 1,
        downloads_by_file = jsonb_set(coalesce(item_stats.downloads_by_file, '{}'::jsonb), array[${file}::text],
          to_jsonb(coalesce((item_stats.downloads_by_file ->> ${file}::text)::int, 0) + 1)),
        updated_at = now()`)
    if (table) await tx.execute(sql`update ${sql.raw(table)} set downloads_total = coalesce(downloads_total, 0) + 1 where slug = ${slug}`)
  })
}

/** A 👍 or 👎, optionally replacing an earlier vote from the same browser (changedFrom), plus the 👍 role. */
export async function countVote(type: ItemType, slug: string, value: 1 | -1, opts: { changedFrom?: 1 | -1; role?: Audience } = {}): Promise<void> {
  const payload = await getClient()
  const day = today()
  const up = (value === 1 ? 1 : 0) - (opts.changedFrom === 1 ? 1 : 0)
  const down = (value === -1 ? 1 : 0) - (opts.changedFrom === -1 ? 1 : 0)
  await payload.db.drizzle.execute(sql`
    insert into item_stats (item_type, item_id, day, useful_up, useful_down, updated_at, created_at)
    values (${type}, ${slug}, ${day}::date, ${Math.max(up, 0)}, ${Math.max(down, 0)}, now(), now())
    on conflict (item_type, item_id, day) do update set
      useful_up = greatest(coalesce(item_stats.useful_up, 0) + ${up}, 0),
      useful_down = greatest(coalesce(item_stats.useful_down, 0) + ${down}, 0),
      updated_at = now()`)
  if (opts.role) await countRole(type, slug, opts.role)
}

/** The optional "What best describes you?" follow-up to a 👍. */
export async function countRole(type: ItemType, slug: string, role: Audience): Promise<void> {
  const payload = await getClient()
  await payload.db.drizzle.execute(sql`
    insert into item_stats (item_type, item_id, day, role_up, updated_at, created_at)
    values (${type}, ${slug}, ${today()}::date, jsonb_build_object(${role}::text, 1), now(), now())
    on conflict (item_type, item_id, day) do update set
      role_up = jsonb_set(coalesce(item_stats.role_up, '{}'::jsonb), array[${role}::text],
        to_jsonb(coalesce((item_stats.role_up ->> ${role}::text)::int, 0) + 1)),
      updated_at = now()`)
}

/**
 * Public download totals for a content type (slug → all-time count), for index cards and pages whose main data is
 * cached for longer. Cached for 10 minutes, so a count on the page can lag by up to that (handoff §3).
 */
export const getDownloadTotals = unstable_cache(
  async (type: ItemType): Promise<Record<string, number>> => {
    const table = TOTAL_TABLE[type]
    if (!table) return {}
    const payload = await getClient()
    const res = (await payload.db.drizzle.execute(sql`select slug, coalesce(downloads_total, 0) as n from ${sql.raw(table)} where coalesce(downloads_total, 0) > 0`)) as unknown as { rows: { slug: string; n: number | string }[] }
    return Object.fromEntries(res.rows.map((r) => [r.slug, Number(r.n)]))
  },
  ['download-totals'],
  { revalidate: 600 },
)
