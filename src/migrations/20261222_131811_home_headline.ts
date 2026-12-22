import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * The home page headline (Chalks, 22 Dec 2026): new defaults, and the stored tagline and hero title change only if they
 * still hold the old default, so wording typed in the admin is kept.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "site_settings" ALTER COLUMN "tagline" SET DEFAULT 'Tools that save an afternoon. Studios that save a week.';
  ALTER TABLE "site_settings" ALTER COLUMN "hero_title" SET DEFAULT 'Tools that save an afternoon. Studios that save a week.';
  UPDATE "site_settings" SET "hero_title" = 'Tools that save an afternoon. Studios that save a week.' WHERE "hero_title" = 'Tools that save you an afternoon.';
  UPDATE "site_settings" SET "tagline" = 'Tools that save an afternoon. Studios that save a week.' WHERE "tagline" = 'Tools that save you an afternoon.';`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "site_settings" ALTER COLUMN "tagline" SET DEFAULT 'Tools that save you an afternoon.';
  ALTER TABLE "site_settings" ALTER COLUMN "hero_title" SET DEFAULT 'Tools that save you an afternoon.';
  UPDATE "site_settings" SET "hero_title" = 'Tools that save you an afternoon.' WHERE "hero_title" = 'Tools that save an afternoon. Studios that save a week.';
  UPDATE "site_settings" SET "tagline" = 'Tools that save you an afternoon.' WHERE "tagline" = 'Tools that save an afternoon. Studios that save a week.';`)
}
