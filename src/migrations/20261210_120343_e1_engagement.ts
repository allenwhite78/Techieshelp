import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_articles_audiences" AS ENUM('architect', 'administrator', 'engineer', 'security', 'developer', 'manager');
  CREATE TYPE "public"."enum__articles_v_version_audiences" AS ENUM('architect', 'administrator', 'engineer', 'security', 'developer', 'manager');
  CREATE TYPE "public"."enum_apps_audiences" AS ENUM('architect', 'administrator', 'engineer', 'security', 'developer', 'manager');
  CREATE TYPE "public"."enum__apps_v_version_audiences" AS ENUM('architect', 'administrator', 'engineer', 'security', 'developer', 'manager');
  CREATE TYPE "public"."enum_walkthroughs_audiences" AS ENUM('architect', 'administrator', 'engineer', 'security', 'developer', 'manager');
  CREATE TYPE "public"."enum_cheat_sheets_audiences" AS ENUM('architect', 'administrator', 'engineer', 'security', 'developer', 'manager');
  CREATE TYPE "public"."enum_templates_audiences" AS ENUM('architect', 'administrator', 'engineer', 'security', 'developer', 'manager');
  CREATE TYPE "public"."enum_patch_releases_audiences" AS ENUM('architect', 'administrator', 'engineer', 'security', 'developer', 'manager');
  CREATE TYPE "public"."enum_improvement_tasks_item_type" AS ENUM('app', 'article', 'walkthrough', 'template', 'cheat-sheet', 'patch-release', 'reference', 'guide');
  CREATE TYPE "public"."enum_improvement_tasks_source" AS ENUM('readerVote', 'readerReport', 'freshnessBot');
  CREATE TYPE "public"."enum_improvement_tasks_reason" AS ENUM('outdated', 'missing', 'unclear', 'broken', 'other');
  CREATE TYPE "public"."enum_improvement_tasks_role" AS ENUM('architect', 'administrator', 'engineer', 'security', 'developer', 'manager');
  CREATE TYPE "public"."enum_improvement_tasks_status" AS ENUM('open', 'inProgress', 'done', 'dismissed');
  CREATE TABLE "articles_audiences" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_articles_audiences",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "_articles_v_version_audiences" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum__articles_v_version_audiences",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "apps_audiences" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_apps_audiences",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "_apps_v_version_audiences" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum__apps_v_version_audiences",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "walkthroughs_audiences" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_walkthroughs_audiences",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "cheat_sheets_audiences" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_cheat_sheets_audiences",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "templates_audiences" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_templates_audiences",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "patch_releases_audiences" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_patch_releases_audiences",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "improvement_tasks" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"item_type" "enum_improvement_tasks_item_type" NOT NULL,
  	"item_id" varchar NOT NULL,
  	"source" "enum_improvement_tasks_source" DEFAULT 'readerVote' NOT NULL,
  	"reason" "enum_improvement_tasks_reason",
  	"text" varchar,
  	"role" "enum_improvement_tasks_role",
  	"status" "enum_improvement_tasks_status" DEFAULT 'open' NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "item_stats" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"item_type" varchar NOT NULL,
  	"item_id" varchar NOT NULL,
  	"day" timestamp(3) with time zone NOT NULL,
  	"views" numeric DEFAULT 0,
  	"uses" numeric DEFAULT 0,
  	"completions" numeric DEFAULT 0,
  	"downloads" numeric DEFAULT 0,
  	"downloads_by_file" jsonb,
  	"useful_up" numeric DEFAULT 0,
  	"useful_down" numeric DEFAULT 0,
  	"role_up" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "articles" ADD COLUMN "editors_pick" boolean DEFAULT false;
  ALTER TABLE "articles" ADD COLUMN "editors_pick_note" varchar;
  ALTER TABLE "articles" ADD COLUMN "editors_pick_order" numeric;
  ALTER TABLE "_articles_v" ADD COLUMN "version_editors_pick" boolean DEFAULT false;
  ALTER TABLE "_articles_v" ADD COLUMN "version_editors_pick_note" varchar;
  ALTER TABLE "_articles_v" ADD COLUMN "version_editors_pick_order" numeric;
  ALTER TABLE "apps" ADD COLUMN "editors_pick" boolean DEFAULT false;
  ALTER TABLE "apps" ADD COLUMN "editors_pick_note" varchar;
  ALTER TABLE "apps" ADD COLUMN "editors_pick_order" numeric;
  ALTER TABLE "apps" ADD COLUMN "downloads_total" numeric DEFAULT 0;
  ALTER TABLE "apps" ADD COLUMN "live_at" timestamp(3) with time zone;
  ALTER TABLE "_apps_v" ADD COLUMN "version_editors_pick" boolean DEFAULT false;
  ALTER TABLE "_apps_v" ADD COLUMN "version_editors_pick_note" varchar;
  ALTER TABLE "_apps_v" ADD COLUMN "version_editors_pick_order" numeric;
  ALTER TABLE "_apps_v" ADD COLUMN "version_downloads_total" numeric DEFAULT 0;
  ALTER TABLE "_apps_v" ADD COLUMN "version_live_at" timestamp(3) with time zone;
  ALTER TABLE "walkthroughs" ADD COLUMN "editors_pick" boolean DEFAULT false;
  ALTER TABLE "walkthroughs" ADD COLUMN "editors_pick_note" varchar;
  ALTER TABLE "walkthroughs" ADD COLUMN "editors_pick_order" numeric;
  ALTER TABLE "cheat_sheets" ADD COLUMN "editors_pick" boolean DEFAULT false;
  ALTER TABLE "cheat_sheets" ADD COLUMN "editors_pick_note" varchar;
  ALTER TABLE "cheat_sheets" ADD COLUMN "editors_pick_order" numeric;
  ALTER TABLE "cheat_sheets" ADD COLUMN "downloads_total" numeric DEFAULT 0;
  ALTER TABLE "templates" ADD COLUMN "editors_pick" boolean DEFAULT false;
  ALTER TABLE "templates" ADD COLUMN "editors_pick_note" varchar;
  ALTER TABLE "templates" ADD COLUMN "editors_pick_order" numeric;
  ALTER TABLE "templates" ADD COLUMN "downloads_total" numeric DEFAULT 0;
  ALTER TABLE "patch_releases" ADD COLUMN "editors_pick" boolean DEFAULT false;
  ALTER TABLE "patch_releases" ADD COLUMN "editors_pick_note" varchar;
  ALTER TABLE "patch_releases" ADD COLUMN "editors_pick_order" numeric;
  ALTER TABLE "patch_releases" ADD COLUMN "downloads_total" numeric DEFAULT 0;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "improvement_tasks_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "item_stats_id" integer;
  ALTER TABLE "articles_audiences" ADD CONSTRAINT "articles_audiences_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."articles"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_articles_v_version_audiences" ADD CONSTRAINT "_articles_v_version_audiences_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_articles_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "apps_audiences" ADD CONSTRAINT "apps_audiences_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."apps"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_apps_v_version_audiences" ADD CONSTRAINT "_apps_v_version_audiences_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_apps_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "walkthroughs_audiences" ADD CONSTRAINT "walkthroughs_audiences_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."walkthroughs"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "cheat_sheets_audiences" ADD CONSTRAINT "cheat_sheets_audiences_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."cheat_sheets"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "templates_audiences" ADD CONSTRAINT "templates_audiences_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."templates"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "patch_releases_audiences" ADD CONSTRAINT "patch_releases_audiences_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."patch_releases"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "articles_audiences_order_idx" ON "articles_audiences" USING btree ("order");
  CREATE INDEX "articles_audiences_parent_idx" ON "articles_audiences" USING btree ("parent_id");
  CREATE INDEX "_articles_v_version_audiences_order_idx" ON "_articles_v_version_audiences" USING btree ("order");
  CREATE INDEX "_articles_v_version_audiences_parent_idx" ON "_articles_v_version_audiences" USING btree ("parent_id");
  CREATE INDEX "apps_audiences_order_idx" ON "apps_audiences" USING btree ("order");
  CREATE INDEX "apps_audiences_parent_idx" ON "apps_audiences" USING btree ("parent_id");
  CREATE INDEX "_apps_v_version_audiences_order_idx" ON "_apps_v_version_audiences" USING btree ("order");
  CREATE INDEX "_apps_v_version_audiences_parent_idx" ON "_apps_v_version_audiences" USING btree ("parent_id");
  CREATE INDEX "walkthroughs_audiences_order_idx" ON "walkthroughs_audiences" USING btree ("order");
  CREATE INDEX "walkthroughs_audiences_parent_idx" ON "walkthroughs_audiences" USING btree ("parent_id");
  CREATE INDEX "cheat_sheets_audiences_order_idx" ON "cheat_sheets_audiences" USING btree ("order");
  CREATE INDEX "cheat_sheets_audiences_parent_idx" ON "cheat_sheets_audiences" USING btree ("parent_id");
  CREATE INDEX "templates_audiences_order_idx" ON "templates_audiences" USING btree ("order");
  CREATE INDEX "templates_audiences_parent_idx" ON "templates_audiences" USING btree ("parent_id");
  CREATE INDEX "patch_releases_audiences_order_idx" ON "patch_releases_audiences" USING btree ("order");
  CREATE INDEX "patch_releases_audiences_parent_idx" ON "patch_releases_audiences" USING btree ("parent_id");
  CREATE INDEX "improvement_tasks_item_id_idx" ON "improvement_tasks" USING btree ("item_id");
  CREATE INDEX "improvement_tasks_status_idx" ON "improvement_tasks" USING btree ("status");
  CREATE INDEX "improvement_tasks_updated_at_idx" ON "improvement_tasks" USING btree ("updated_at");
  CREATE INDEX "improvement_tasks_created_at_idx" ON "improvement_tasks" USING btree ("created_at");
  CREATE INDEX "item_stats_item_id_idx" ON "item_stats" USING btree ("item_id");
  CREATE INDEX "item_stats_updated_at_idx" ON "item_stats" USING btree ("updated_at");
  CREATE INDEX "item_stats_created_at_idx" ON "item_stats" USING btree ("created_at");
  CREATE UNIQUE INDEX "itemType_itemId_day_idx" ON "item_stats" USING btree ("item_type","item_id","day");
  CREATE INDEX "itemType_day_idx" ON "item_stats" USING btree ("item_type","day");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_improvement_tasks_fk" FOREIGN KEY ("improvement_tasks_id") REFERENCES "public"."improvement_tasks"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_item_stats_fk" FOREIGN KEY ("item_stats_id") REFERENCES "public"."item_stats"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_improvement_tasks_id_idx" ON "payload_locked_documents_rels" USING btree ("improvement_tasks_id");
  CREATE INDEX "payload_locked_documents_rels_item_stats_id_idx" ON "payload_locked_documents_rels" USING btree ("item_stats_id");
  -- Patch Tuesday months are for administrators and security teams (engagement handoff §1): backfill existing months.
  INSERT INTO "patch_releases_audiences" ("order", "parent_id", "value")
    SELECT 1, "id", 'administrator'::"enum_patch_releases_audiences" FROM "patch_releases" UNION ALL SELECT 2, "id", 'security'::"enum_patch_releases_audiences" FROM "patch_releases";`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "articles_audiences" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_articles_v_version_audiences" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "apps_audiences" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_apps_v_version_audiences" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "walkthroughs_audiences" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "cheat_sheets_audiences" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "templates_audiences" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "patch_releases_audiences" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "improvement_tasks" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "item_stats" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "articles_audiences" CASCADE;
  DROP TABLE "_articles_v_version_audiences" CASCADE;
  DROP TABLE "apps_audiences" CASCADE;
  DROP TABLE "_apps_v_version_audiences" CASCADE;
  DROP TABLE "walkthroughs_audiences" CASCADE;
  DROP TABLE "cheat_sheets_audiences" CASCADE;
  DROP TABLE "templates_audiences" CASCADE;
  DROP TABLE "patch_releases_audiences" CASCADE;
  DROP TABLE "improvement_tasks" CASCADE;
  DROP TABLE "item_stats" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_improvement_tasks_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_item_stats_fk";
  
  DROP INDEX "payload_locked_documents_rels_improvement_tasks_id_idx";
  DROP INDEX "payload_locked_documents_rels_item_stats_id_idx";
  ALTER TABLE "articles" DROP COLUMN "editors_pick";
  ALTER TABLE "articles" DROP COLUMN "editors_pick_note";
  ALTER TABLE "articles" DROP COLUMN "editors_pick_order";
  ALTER TABLE "_articles_v" DROP COLUMN "version_editors_pick";
  ALTER TABLE "_articles_v" DROP COLUMN "version_editors_pick_note";
  ALTER TABLE "_articles_v" DROP COLUMN "version_editors_pick_order";
  ALTER TABLE "apps" DROP COLUMN "editors_pick";
  ALTER TABLE "apps" DROP COLUMN "editors_pick_note";
  ALTER TABLE "apps" DROP COLUMN "editors_pick_order";
  ALTER TABLE "apps" DROP COLUMN "downloads_total";
  ALTER TABLE "apps" DROP COLUMN "live_at";
  ALTER TABLE "_apps_v" DROP COLUMN "version_editors_pick";
  ALTER TABLE "_apps_v" DROP COLUMN "version_editors_pick_note";
  ALTER TABLE "_apps_v" DROP COLUMN "version_editors_pick_order";
  ALTER TABLE "_apps_v" DROP COLUMN "version_downloads_total";
  ALTER TABLE "_apps_v" DROP COLUMN "version_live_at";
  ALTER TABLE "walkthroughs" DROP COLUMN "editors_pick";
  ALTER TABLE "walkthroughs" DROP COLUMN "editors_pick_note";
  ALTER TABLE "walkthroughs" DROP COLUMN "editors_pick_order";
  ALTER TABLE "cheat_sheets" DROP COLUMN "editors_pick";
  ALTER TABLE "cheat_sheets" DROP COLUMN "editors_pick_note";
  ALTER TABLE "cheat_sheets" DROP COLUMN "editors_pick_order";
  ALTER TABLE "cheat_sheets" DROP COLUMN "downloads_total";
  ALTER TABLE "templates" DROP COLUMN "editors_pick";
  ALTER TABLE "templates" DROP COLUMN "editors_pick_note";
  ALTER TABLE "templates" DROP COLUMN "editors_pick_order";
  ALTER TABLE "templates" DROP COLUMN "downloads_total";
  ALTER TABLE "patch_releases" DROP COLUMN "editors_pick";
  ALTER TABLE "patch_releases" DROP COLUMN "editors_pick_note";
  ALTER TABLE "patch_releases" DROP COLUMN "editors_pick_order";
  ALTER TABLE "patch_releases" DROP COLUMN "downloads_total";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "improvement_tasks_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "item_stats_id";
  DROP TYPE "public"."enum_articles_audiences";
  DROP TYPE "public"."enum__articles_v_version_audiences";
  DROP TYPE "public"."enum_apps_audiences";
  DROP TYPE "public"."enum__apps_v_version_audiences";
  DROP TYPE "public"."enum_walkthroughs_audiences";
  DROP TYPE "public"."enum_cheat_sheets_audiences";
  DROP TYPE "public"."enum_templates_audiences";
  DROP TYPE "public"."enum_patch_releases_audiences";
  DROP TYPE "public"."enum_improvement_tasks_item_type";
  DROP TYPE "public"."enum_improvement_tasks_source";
  DROP TYPE "public"."enum_improvement_tasks_reason";
  DROP TYPE "public"."enum_improvement_tasks_role";
  DROP TYPE "public"."enum_improvement_tasks_status";`)
}
