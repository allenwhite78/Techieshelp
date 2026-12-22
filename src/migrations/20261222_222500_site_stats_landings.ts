import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * Site stats S4: daily and monthly totals of landings (the first page of a visit from another site) by page and
 * source group, and visitors per event. Event rows written before this have no visitor count, so they stay null
 * rather than reading as zero.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  CREATE TABLE "site_stats_daily_landings" ("day" date NOT NULL, "source" text NOT NULL, "path" text NOT NULL, "views" integer NOT NULL DEFAULT 0, "visitors" integer NOT NULL DEFAULT 0, PRIMARY KEY ("day", "source", "path"));
  CREATE TABLE "site_stats_monthly_landings" ("month" date NOT NULL, "source" text NOT NULL, "path" text NOT NULL, "views" bigint NOT NULL DEFAULT 0, "visitors" bigint NOT NULL DEFAULT 0, PRIMARY KEY ("month", "source", "path"));
  ALTER TABLE "site_stats_daily_events" ADD COLUMN "visitors" integer;
  ALTER TABLE "site_stats_monthly_events" ADD COLUMN "visitors" bigint;
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  DROP TABLE IF EXISTS "site_stats_daily_landings", "site_stats_monthly_landings";
  ALTER TABLE "site_stats_daily_events" DROP COLUMN "visitors";
  ALTER TABLE "site_stats_monthly_events" DROP COLUMN "visitors";
  `)
}
