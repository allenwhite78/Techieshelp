import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_site_stats_monthly_years" AS ENUM('1', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'forever');
  CREATE TABLE "site_stats" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"collect" boolean DEFAULT true,
  	"daily_months" numeric DEFAULT 13 NOT NULL,
  	"monthly_years" "enum_site_stats_monthly_years" DEFAULT '5' NOT NULL,
  	"cap_mb" numeric DEFAULT 500 NOT NULL,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  `)
  // Site stats tables (claude/proposal-site-stats.md §2–§4): daily and monthly totals only, never a row per hit,
  // a "seen today" table of hashed visitor keys emptied nightly, today's salt, state and the audit log.
  await db.execute(sql`
  CREATE TABLE "site_stats_daily_pages" ("day" date NOT NULL, "path" text NOT NULL, "views" integer NOT NULL DEFAULT 0, "visitors" integer NOT NULL DEFAULT 0, PRIMARY KEY ("day", "path"));
  CREATE INDEX "site_stats_daily_pages_path_day_idx" ON "site_stats_daily_pages" ("path", "day");
  CREATE TABLE "site_stats_daily_dims" ("day" date NOT NULL, "dim" text NOT NULL, "value" text NOT NULL, "views" integer NOT NULL DEFAULT 0, "visitors" integer NOT NULL DEFAULT 0, PRIMARY KEY ("day", "dim", "value"));
  CREATE TABLE "site_stats_daily_events" ("day" date NOT NULL, "path" text NOT NULL, "event" text NOT NULL, "count" integer NOT NULL DEFAULT 0, PRIMARY KEY ("day", "path", "event"));
  CREATE INDEX "site_stats_daily_events_event_day_idx" ON "site_stats_daily_events" ("event", "day");
  CREATE TABLE "site_stats_monthly_pages" ("month" date NOT NULL, "path" text NOT NULL, "views" bigint NOT NULL DEFAULT 0, "visitors" bigint NOT NULL DEFAULT 0, PRIMARY KEY ("month", "path"));
  CREATE INDEX "site_stats_monthly_pages_path_month_idx" ON "site_stats_monthly_pages" ("path", "month");
  CREATE TABLE "site_stats_monthly_dims" ("month" date NOT NULL, "dim" text NOT NULL, "value" text NOT NULL, "views" bigint NOT NULL DEFAULT 0, "visitors" bigint NOT NULL DEFAULT 0, PRIMARY KEY ("month", "dim", "value"));
  CREATE TABLE "site_stats_monthly_events" ("month" date NOT NULL, "path" text NOT NULL, "event" text NOT NULL, "count" bigint NOT NULL DEFAULT 0, PRIMARY KEY ("month", "path", "event"));
  CREATE INDEX "site_stats_monthly_events_event_month_idx" ON "site_stats_monthly_events" ("event", "month");
  CREATE TABLE "site_stats_seen" ("day" date NOT NULL, "key" text NOT NULL, PRIMARY KEY ("day", "key"));
  CREATE TABLE "site_stats_salt" ("day" date PRIMARY KEY, "salt" text NOT NULL);
  CREATE TABLE "site_stats_state" ("key" text PRIMARY KEY, "value" text NOT NULL, "updated_at" timestamptz NOT NULL DEFAULT now());
  CREATE TABLE "site_stats_log" ("at" timestamptz NOT NULL DEFAULT now(), "kind" text NOT NULL, "who" text NOT NULL, "detail" text NOT NULL);
  CREATE INDEX "site_stats_log_at_idx" ON "site_stats_log" ("at");
  `)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE IF EXISTS "site_stats_daily_pages", "site_stats_daily_dims", "site_stats_daily_events", "site_stats_monthly_pages", "site_stats_monthly_dims", "site_stats_monthly_events", "site_stats_seen", "site_stats_salt", "site_stats_state", "site_stats_log";
   DROP TABLE "site_stats" CASCADE;
  DROP TYPE "public"."enum_site_stats_monthly_years";`)
}
