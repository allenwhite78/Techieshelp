import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * First impressions (C.4 and the CIO home page note, 11 Dec 2026):
 *   - one tagline everywhere, "Tools that save you an afternoon.": new column defaults, plus a guarded update of the
 *     stored Site settings. The hero title and the site tagline change only if they still hold the old defaults,
 *     so wording an editor has typed in the admin is kept;
 *   - the walkthrough that plays on the home page, as a Site setting.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "site_settings" ALTER COLUMN "tagline" SET DEFAULT 'Tools that save you an afternoon.';
  ALTER TABLE "site_settings" ALTER COLUMN "hero_title" SET DEFAULT 'Tools that save you an afternoon.';
  ALTER TABLE "site_settings" ADD COLUMN "home_walkthrough" varchar DEFAULT 'request-through-all-layers';
  UPDATE "site_settings" SET "hero_title" = 'Tools that save you an afternoon.' WHERE "hero_title" = 'Tools that fix real IT problems.' OR "hero_title" IS NULL;
  UPDATE "site_settings" SET "tagline" = 'Tools that save you an afternoon.' WHERE "tagline" = 'Practical tools for people who run technology.' OR "tagline" IS NULL;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "site_settings" ALTER COLUMN "tagline" SET DEFAULT 'Practical tools for people who run technology.';
  ALTER TABLE "site_settings" ALTER COLUMN "hero_title" SET DEFAULT 'Tools that fix real IT problems.';
  ALTER TABLE "site_settings" DROP COLUMN "home_walkthrough";
  UPDATE "site_settings" SET "hero_title" = 'Tools that fix real IT problems.' WHERE "hero_title" = 'Tools that save you an afternoon.';
  UPDATE "site_settings" SET "tagline" = 'Practical tools for people who run technology.' WHERE "tagline" = 'Tools that save you an afternoon.';`)
}
