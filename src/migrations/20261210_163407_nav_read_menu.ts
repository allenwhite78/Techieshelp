import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Only the navigation label. (The generator also proposed guides_rels.articles_id, which
// 20261210_145927_guides_related_articles already adds: the previous snapshot predated it.)
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "navigation" ADD COLUMN IF NOT EXISTS "labels_read" varchar DEFAULT 'Read';`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "navigation" DROP COLUMN IF EXISTS "labels_read";`)
}
