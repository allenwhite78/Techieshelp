import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_legal_pages_sections_insert" AS ENUM('operator', 'contact', 'serverLogs', 'analytics', 'advertising', 'storageTable', 'consentButton', 'thirdPartySoftware', 'dataSources', 'securityTxt');
  CREATE TYPE "public"."enum_legal_pages_page" AS ENUM('terms', 'privacy', 'accessibility', 'security', 'licences');
  CREATE TYPE "public"."enum_legal_pages_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_site_settings_analytics_retention" AS ENUM('2 months', '14 months');
  ALTER TYPE "public"."enum_navigation_featured_source" ADD VALUE 'legalTerms';
  ALTER TYPE "public"."enum_navigation_featured_source" ADD VALUE 'legalAccessibility';
  ALTER TYPE "public"."enum_navigation_featured_source" ADD VALUE 'legalSecurity';
  ALTER TYPE "public"."enum_navigation_featured_source" ADD VALUE 'legalLicences';
  ALTER TYPE "public"."enum_navigation_quick_links_source" ADD VALUE 'legalTerms';
  ALTER TYPE "public"."enum_navigation_quick_links_source" ADD VALUE 'legalAccessibility';
  ALTER TYPE "public"."enum_navigation_quick_links_source" ADD VALUE 'legalSecurity';
  ALTER TYPE "public"."enum_navigation_quick_links_source" ADD VALUE 'legalLicences';
  ALTER TYPE "public"."enum_navigation_learn_source" ADD VALUE 'legalTerms';
  ALTER TYPE "public"."enum_navigation_learn_source" ADD VALUE 'legalAccessibility';
  ALTER TYPE "public"."enum_navigation_learn_source" ADD VALUE 'legalSecurity';
  ALTER TYPE "public"."enum_navigation_learn_source" ADD VALUE 'legalLicences';
  ALTER TYPE "public"."enum_navigation_guide_vendors_source" ADD VALUE 'legalTerms';
  ALTER TYPE "public"."enum_navigation_guide_vendors_source" ADD VALUE 'legalAccessibility';
  ALTER TYPE "public"."enum_navigation_guide_vendors_source" ADD VALUE 'legalSecurity';
  ALTER TYPE "public"."enum_navigation_guide_vendors_source" ADD VALUE 'legalLicences';
  ALTER TYPE "public"."enum_navigation_footer_links_source" ADD VALUE 'legalTerms';
  ALTER TYPE "public"."enum_navigation_footer_links_source" ADD VALUE 'legalAccessibility';
  ALTER TYPE "public"."enum_navigation_footer_links_source" ADD VALUE 'legalSecurity';
  ALTER TYPE "public"."enum_navigation_footer_links_source" ADD VALUE 'legalLicences';
  CREATE TABLE "legal_pages_summary" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"point" varchar NOT NULL
  );
  
  CREATE TABLE "legal_pages_sections" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"heading" varchar NOT NULL,
  	"body" jsonb,
  	"insert" "enum_legal_pages_sections_insert"
  );
  
  CREATE TABLE "legal_pages_change_log" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"date" timestamp(3) with time zone NOT NULL,
  	"note" varchar NOT NULL
  );
  
  CREATE TABLE "legal_pages" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"page" "enum_legal_pages_page" NOT NULL,
  	"status" "enum_legal_pages_status" DEFAULT 'draft' NOT NULL,
  	"last_updated" timestamp(3) with time zone,
  	"intro" varchar,
  	"review_note" varchar,
  	"seed_hash" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "legal_pages_id" integer;
  ALTER TABLE "site_settings" ADD COLUMN "operator_name" varchar;
  ALTER TABLE "site_settings" ADD COLUMN "operator_address" varchar;
  ALTER TABLE "site_settings" ADD COLUMN "company_number" varchar;
  ALTER TABLE "site_settings" ADD COLUMN "vat_number" varchar;
  ALTER TABLE "site_settings" ADD COLUMN "server_log_retention" varchar;
  ALTER TABLE "site_settings" ADD COLUMN "analytics_retention" "enum_site_settings_analytics_retention";
  ALTER TABLE "legal_pages_summary" ADD CONSTRAINT "legal_pages_summary_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."legal_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "legal_pages_sections" ADD CONSTRAINT "legal_pages_sections_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."legal_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "legal_pages_change_log" ADD CONSTRAINT "legal_pages_change_log_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."legal_pages"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "legal_pages_summary_order_idx" ON "legal_pages_summary" USING btree ("_order");
  CREATE INDEX "legal_pages_summary_parent_id_idx" ON "legal_pages_summary" USING btree ("_parent_id");
  CREATE INDEX "legal_pages_sections_order_idx" ON "legal_pages_sections" USING btree ("_order");
  CREATE INDEX "legal_pages_sections_parent_id_idx" ON "legal_pages_sections" USING btree ("_parent_id");
  CREATE INDEX "legal_pages_change_log_order_idx" ON "legal_pages_change_log" USING btree ("_order");
  CREATE INDEX "legal_pages_change_log_parent_id_idx" ON "legal_pages_change_log" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "legal_pages_page_idx" ON "legal_pages" USING btree ("page");
  CREATE INDEX "legal_pages_updated_at_idx" ON "legal_pages" USING btree ("updated_at");
  CREATE INDEX "legal_pages_created_at_idx" ON "legal_pages" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_legal_pages_fk" FOREIGN KEY ("legal_pages_id") REFERENCES "public"."legal_pages"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_legal_pages_id_idx" ON "payload_locked_documents_rels" USING btree ("legal_pages_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "legal_pages_summary" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "legal_pages_sections" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "legal_pages_change_log" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "legal_pages" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "legal_pages_summary" CASCADE;
  DROP TABLE "legal_pages_sections" CASCADE;
  DROP TABLE "legal_pages_change_log" CASCADE;
  DROP TABLE "legal_pages" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_legal_pages_fk";
  
  ALTER TABLE "navigation_featured" ALTER COLUMN "source" SET DATA TYPE text;
  DROP TYPE "public"."enum_navigation_featured_source";
  CREATE TYPE "public"."enum_navigation_featured_source" AS ENUM('apps', 'walkthroughs', 'reference', 'cheatSheets', 'articles', 'topics', 'guides', 'templates', 'templatesWord', 'templatesPowerpoint', 'patchTuesday', 'toolkit');
  ALTER TABLE "navigation_featured" ALTER COLUMN "source" SET DATA TYPE "public"."enum_navigation_featured_source" USING "source"::"public"."enum_navigation_featured_source";
  ALTER TABLE "navigation_quick_links" ALTER COLUMN "source" SET DATA TYPE text;
  DROP TYPE "public"."enum_navigation_quick_links_source";
  CREATE TYPE "public"."enum_navigation_quick_links_source" AS ENUM('apps', 'walkthroughs', 'reference', 'cheatSheets', 'articles', 'topics', 'guides', 'templates', 'templatesWord', 'templatesPowerpoint', 'patchTuesday', 'toolkit');
  ALTER TABLE "navigation_quick_links" ALTER COLUMN "source" SET DATA TYPE "public"."enum_navigation_quick_links_source" USING "source"::"public"."enum_navigation_quick_links_source";
  ALTER TABLE "navigation_learn" ALTER COLUMN "source" SET DATA TYPE text;
  DROP TYPE "public"."enum_navigation_learn_source";
  CREATE TYPE "public"."enum_navigation_learn_source" AS ENUM('apps', 'walkthroughs', 'reference', 'cheatSheets', 'articles', 'topics', 'guides', 'templates', 'templatesWord', 'templatesPowerpoint', 'patchTuesday', 'toolkit');
  ALTER TABLE "navigation_learn" ALTER COLUMN "source" SET DATA TYPE "public"."enum_navigation_learn_source" USING "source"::"public"."enum_navigation_learn_source";
  ALTER TABLE "navigation_guide_vendors" ALTER COLUMN "source" SET DATA TYPE text;
  DROP TYPE "public"."enum_navigation_guide_vendors_source";
  CREATE TYPE "public"."enum_navigation_guide_vendors_source" AS ENUM('apps', 'walkthroughs', 'reference', 'cheatSheets', 'articles', 'topics', 'guides', 'templates', 'templatesWord', 'templatesPowerpoint', 'patchTuesday', 'toolkit');
  ALTER TABLE "navigation_guide_vendors" ALTER COLUMN "source" SET DATA TYPE "public"."enum_navigation_guide_vendors_source" USING "source"::"public"."enum_navigation_guide_vendors_source";
  ALTER TABLE "navigation_footer_links" ALTER COLUMN "source" SET DATA TYPE text;
  DROP TYPE "public"."enum_navigation_footer_links_source";
  CREATE TYPE "public"."enum_navigation_footer_links_source" AS ENUM('apps', 'walkthroughs', 'reference', 'cheatSheets', 'articles', 'topics', 'guides', 'templates', 'templatesWord', 'templatesPowerpoint', 'patchTuesday', 'toolkit');
  ALTER TABLE "navigation_footer_links" ALTER COLUMN "source" SET DATA TYPE "public"."enum_navigation_footer_links_source" USING "source"::"public"."enum_navigation_footer_links_source";
  DROP INDEX "payload_locked_documents_rels_legal_pages_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "legal_pages_id";
  ALTER TABLE "site_settings" DROP COLUMN "operator_name";
  ALTER TABLE "site_settings" DROP COLUMN "operator_address";
  ALTER TABLE "site_settings" DROP COLUMN "company_number";
  ALTER TABLE "site_settings" DROP COLUMN "vat_number";
  ALTER TABLE "site_settings" DROP COLUMN "server_log_retention";
  ALTER TABLE "site_settings" DROP COLUMN "analytics_retention";
  DROP TYPE "public"."enum_legal_pages_sections_insert";
  DROP TYPE "public"."enum_legal_pages_page";
  DROP TYPE "public"."enum_legal_pages_status";
  DROP TYPE "public"."enum_site_settings_analytics_retention";`)
}
