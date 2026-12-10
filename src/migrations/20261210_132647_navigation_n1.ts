import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_site_settings_announcement_source" AS ENUM('manual', 'patchTuesday');
  CREATE TYPE "public"."enum_navigation_featured_source" AS ENUM('apps', 'walkthroughs', 'reference', 'cheatSheets', 'articles', 'topics', 'guides', 'templates', 'templatesWord', 'templatesPowerpoint', 'patchTuesday', 'toolkit');
  CREATE TYPE "public"."enum_navigation_quick_links_source" AS ENUM('apps', 'walkthroughs', 'reference', 'cheatSheets', 'articles', 'topics', 'guides', 'templates', 'templatesWord', 'templatesPowerpoint', 'patchTuesday', 'toolkit');
  CREATE TYPE "public"."enum_navigation_learn_source" AS ENUM('apps', 'walkthroughs', 'reference', 'cheatSheets', 'articles', 'topics', 'guides', 'templates', 'templatesWord', 'templatesPowerpoint', 'patchTuesday', 'toolkit');
  CREATE TYPE "public"."enum_navigation_guide_vendors_source" AS ENUM('apps', 'walkthroughs', 'reference', 'cheatSheets', 'articles', 'topics', 'guides', 'templates', 'templatesWord', 'templatesPowerpoint', 'patchTuesday', 'toolkit');
  CREATE TYPE "public"."enum_navigation_footer_links_source" AS ENUM('apps', 'walkthroughs', 'reference', 'cheatSheets', 'articles', 'topics', 'guides', 'templates', 'templatesWord', 'templatesPowerpoint', 'patchTuesday', 'toolkit');
  CREATE TABLE "navigation_featured" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar NOT NULL,
  	"href" varchar NOT NULL,
  	"description" varchar,
  	"source" "enum_navigation_featured_source",
  	"requires_tool" varchar,
  	"always_show" boolean
  );
  
  CREATE TABLE "navigation_quick_links" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar NOT NULL,
  	"href" varchar NOT NULL,
  	"description" varchar,
  	"source" "enum_navigation_quick_links_source",
  	"requires_tool" varchar,
  	"always_show" boolean
  );
  
  CREATE TABLE "navigation_learn" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar NOT NULL,
  	"href" varchar NOT NULL,
  	"description" varchar,
  	"source" "enum_navigation_learn_source",
  	"requires_tool" varchar,
  	"always_show" boolean
  );
  
  CREATE TABLE "navigation_guide_vendors" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar NOT NULL,
  	"href" varchar NOT NULL,
  	"description" varchar,
  	"source" "enum_navigation_guide_vendors_source",
  	"requires_tool" varchar,
  	"always_show" boolean
  );
  
  CREATE TABLE "navigation_footer_links" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar NOT NULL,
  	"href" varchar NOT NULL,
  	"description" varchar,
  	"source" "enum_navigation_footer_links_source",
  	"requires_tool" varchar,
  	"always_show" boolean
  );
  
  CREATE TABLE "navigation_footer" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"heading" varchar NOT NULL
  );
  
  CREATE TABLE "navigation" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"labels_tools" varchar DEFAULT 'Tools',
  	"labels_studio" varchar DEFAULT 'Diagram Studio',
  	"labels_learn" varchar DEFAULT 'Learn',
  	"labels_guides" varchar DEFAULT 'Guides & templates',
  	"studio_href" varchar DEFAULT '/apps/architecture-diagram-generator',
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  ALTER TABLE "site_settings" ADD COLUMN "announcement_source" "enum_site_settings_announcement_source" DEFAULT 'manual';
  ALTER TABLE "site_settings" ADD COLUMN "announcement_priority" numeric DEFAULT 10;
  ALTER TABLE "site_settings" ADD COLUMN "announcement_expires_at" timestamp(3) with time zone;
  ALTER TABLE "navigation_featured" ADD CONSTRAINT "navigation_featured_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."navigation"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "navigation_quick_links" ADD CONSTRAINT "navigation_quick_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."navigation"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "navigation_learn" ADD CONSTRAINT "navigation_learn_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."navigation"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "navigation_guide_vendors" ADD CONSTRAINT "navigation_guide_vendors_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."navigation"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "navigation_footer_links" ADD CONSTRAINT "navigation_footer_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."navigation_footer"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "navigation_footer" ADD CONSTRAINT "navigation_footer_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."navigation"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "navigation_featured_order_idx" ON "navigation_featured" USING btree ("_order");
  CREATE INDEX "navigation_featured_parent_id_idx" ON "navigation_featured" USING btree ("_parent_id");
  CREATE INDEX "navigation_quick_links_order_idx" ON "navigation_quick_links" USING btree ("_order");
  CREATE INDEX "navigation_quick_links_parent_id_idx" ON "navigation_quick_links" USING btree ("_parent_id");
  CREATE INDEX "navigation_learn_order_idx" ON "navigation_learn" USING btree ("_order");
  CREATE INDEX "navigation_learn_parent_id_idx" ON "navigation_learn" USING btree ("_parent_id");
  CREATE INDEX "navigation_guide_vendors_order_idx" ON "navigation_guide_vendors" USING btree ("_order");
  CREATE INDEX "navigation_guide_vendors_parent_id_idx" ON "navigation_guide_vendors" USING btree ("_parent_id");
  CREATE INDEX "navigation_footer_links_order_idx" ON "navigation_footer_links" USING btree ("_order");
  CREATE INDEX "navigation_footer_links_parent_id_idx" ON "navigation_footer_links" USING btree ("_parent_id");
  CREATE INDEX "navigation_footer_order_idx" ON "navigation_footer" USING btree ("_order");
  CREATE INDEX "navigation_footer_parent_id_idx" ON "navigation_footer" USING btree ("_parent_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "navigation_featured" CASCADE;
  DROP TABLE "navigation_quick_links" CASCADE;
  DROP TABLE "navigation_learn" CASCADE;
  DROP TABLE "navigation_guide_vendors" CASCADE;
  DROP TABLE "navigation_footer_links" CASCADE;
  DROP TABLE "navigation_footer" CASCADE;
  DROP TABLE "navigation" CASCADE;
  ALTER TABLE "site_settings" DROP COLUMN "announcement_source";
  ALTER TABLE "site_settings" DROP COLUMN "announcement_priority";
  ALTER TABLE "site_settings" DROP COLUMN "announcement_expires_at";
  DROP TYPE "public"."enum_site_settings_announcement_source";
  DROP TYPE "public"."enum_navigation_featured_source";
  DROP TYPE "public"."enum_navigation_quick_links_source";
  DROP TYPE "public"."enum_navigation_learn_source";
  DROP TYPE "public"."enum_navigation_guide_vendors_source";
  DROP TYPE "public"."enum_navigation_footer_links_source";`)
}
