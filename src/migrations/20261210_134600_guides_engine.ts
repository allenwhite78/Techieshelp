import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_guides_steps_cli_tool" AS ENUM('az', 'aws', 'gcloud', 'oci', 'other');
  CREATE TYPE "public"."enum_guides_steps_verify_shell" AS ENUM('bash', 'powershell', 'text');
  CREATE TYPE "public"."enum_guides_freshness_signals_severity" AS ENUM('low', 'medium', 'high');
  CREATE TYPE "public"."enum_guides_audiences" AS ENUM('architect', 'administrator', 'engineer', 'security', 'developer', 'manager');
  CREATE TYPE "public"."enum_guides_freshness_state" AS ENUM('fresh', 'due', 'needsReview', 'broken');
  CREATE TYPE "public"."enum_guides_status" AS ENUM('planned', 'draft', 'published');
  CREATE TYPE "public"."enum_guides_guide_type" AS ENUM('baseline', 'deploy', 'integrate', 'migrate', 'operate');
  CREATE TYPE "public"."enum_guides_category" AS ENUM('identity', 'microsoft-365', 'endpoint', 'windows-server', 'azure', 'aws', 'google-cloud', 'oci', 'cloudflare', 'firewalls-vpn', 'sso', 'endpoint-security', 'backup', 'email', 'linux-devops', 'monitoring', 'virtualisation', 'self-hosting', 'enterprise-apps');
  CREATE TYPE "public"."enum_guides_difficulty" AS ENUM('beginner', 'intermediate', 'advanced');
  CREATE TYPE "public"."enum_improvement_tasks_signal" AS ENUM('reviewDue', 'sourceChanged', 'brokenLink', 'cliMissing', 'cliDeprecated', 'iacInvalid', 'newMajorVersion', 'readerReport');
  CREATE TYPE "public"."enum_improvement_tasks_severity" AS ENUM('low', 'medium', 'high');
  ALTER TYPE "public"."enum_users_role" ADD VALUE 'freshness-bot';
  CREATE TABLE "guides_key_points" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"point" varchar NOT NULL
  );
  
  CREATE TABLE "guides_prerequisites" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"item" varchar NOT NULL
  );
  
  CREATE TABLE "guides_roles" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"role" varchar NOT NULL
  );
  
  CREATE TABLE "guides_variables" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"key" varchar NOT NULL,
  	"label" varchar NOT NULL,
  	"default" varchar NOT NULL,
  	"pattern" varchar,
  	"help" varchar
  );
  
  CREATE TABLE "guides_steps_portal_breadcrumb" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"item" varchar NOT NULL
  );
  
  CREATE TABLE "guides_steps_portal_settings" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"setting" varchar NOT NULL,
  	"value" varchar NOT NULL,
  	"note" varchar
  );
  
  CREATE TABLE "guides_steps_sources" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"url" varchar NOT NULL
  );
  
  CREATE TABLE "guides_steps" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"key" varchar NOT NULL,
  	"why" varchar NOT NULL,
  	"cli_tool" "enum_guides_steps_cli_tool",
  	"cli_code" varchar,
  	"powershell" varchar,
  	"bicep" varchar,
  	"terraform" varchar,
  	"watch_out" varchar,
  	"verify_shell" "enum_guides_steps_verify_shell" DEFAULT 'bash',
  	"verify_code" varchar,
  	"verify_expected" varchar NOT NULL,
  	"rollback" varchar NOT NULL,
  	"local" boolean
  );
  
  CREATE TABLE "guides_good_looks_like" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"item" varchar NOT NULL
  );
  
  CREATE TABLE "guides_next_steps" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar NOT NULL,
  	"href" varchar NOT NULL
  );
  
  CREATE TABLE "guides_faqs" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"question" varchar NOT NULL,
  	"answer" varchar NOT NULL
  );
  
  CREATE TABLE "guides_freshness_signals" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"step_key" varchar,
  	"signal" varchar NOT NULL,
  	"severity" "enum_guides_freshness_signals_severity" NOT NULL,
  	"detail" varchar,
  	"source_url" varchar,
  	"changed_on" varchar,
  	"at" varchar
  );
  
  CREATE TABLE "guides_freshness_fingerprints" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"url" varchar NOT NULL,
  	"kind" varchar NOT NULL,
  	"value" varchar NOT NULL,
  	"recorded_at" varchar NOT NULL
  );
  
  CREATE TABLE "guides_audiences" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_guides_audiences",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "guides" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"summary" varchar,
  	"outcome" varchar,
  	"in_short" varchar,
  	"time_minutes" numeric,
  	"cost_note" varchar,
  	"cost_gbp" numeric,
  	"works_with" varchar,
  	"free_to_try" boolean,
  	"scene_slug" varchar,
  	"licences" varchar,
  	"blast_radius" varchar,
  	"production_warning" varchar,
  	"lockout_before_you_start" varchar,
  	"lockout_undo" varchar,
  	"final_checks" varchar,
  	"teardown" varchar,
  	"last_reviewed_at" timestamp(3) with time zone,
  	"reviewed_by" varchar,
  	"review_interval_days" numeric DEFAULT 180,
  	"review_notes" varchar,
  	"freshness_state" "enum_guides_freshness_state" DEFAULT 'fresh',
  	"freshness_last_checked_at" timestamp(3) with time zone,
  	"seed_hash" varchar,
  	"meta_title" varchar,
  	"meta_image_id" integer,
  	"meta_description" varchar,
  	"slug" varchar NOT NULL,
  	"status" "enum_guides_status" DEFAULT 'draft' NOT NULL,
  	"needs_chalks_review" boolean,
  	"chalks_approved" boolean,
  	"guide_type" "enum_guides_guide_type" NOT NULL,
  	"category" "enum_guides_category" NOT NULL,
  	"product" varchar,
  	"difficulty" "enum_guides_difficulty" DEFAULT 'intermediate' NOT NULL,
  	"editors_pick" boolean DEFAULT false,
  	"editors_pick_note" varchar,
  	"editors_pick_order" numeric,
  	"start_here" boolean,
  	"published_at" timestamp(3) with time zone,
  	"content_updated_at" timestamp(3) with time zone,
  	"content_hash" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "guides_texts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"text" varchar
  );
  
  CREATE TABLE "guides_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"vendors_id" integer,
  	"apps_id" integer,
  	"walkthroughs_id" integer,
  	"guides_id" integer
  );
  
  CREATE TABLE "vendors_products" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL
  );
  
  CREATE TABLE "vendors" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"summary" varchar NOT NULL,
  	"website" varchar,
  	"trademark_note" varchar,
  	"meta_title" varchar,
  	"meta_image_id" integer,
  	"meta_description" varchar,
  	"slug" varchar NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "improvement_tasks" ADD COLUMN "guide_id" integer;
  ALTER TABLE "improvement_tasks" ADD COLUMN "step" varchar;
  ALTER TABLE "improvement_tasks" ADD COLUMN "signal" "enum_improvement_tasks_signal";
  ALTER TABLE "improvement_tasks" ADD COLUMN "severity" "enum_improvement_tasks_severity" DEFAULT 'medium';
  ALTER TABLE "improvement_tasks" ADD COLUMN "evidence" jsonb;
  ALTER TABLE "improvement_tasks" ADD COLUMN "reports" numeric DEFAULT 1;
  ALTER TABLE "improvement_tasks" ADD COLUMN "auto_fixed" boolean;
  ALTER TABLE "improvement_tasks" ADD COLUMN "contact_email" varchar;
  ALTER TABLE "improvement_tasks" ADD COLUMN "dedupe_key" varchar;
  ALTER TABLE "improvement_tasks" ADD COLUMN "resolved_at" timestamp(3) with time zone;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "guides_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "vendors_id" integer;
  ALTER TABLE "guides_key_points" ADD CONSTRAINT "guides_key_points_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."guides"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "guides_prerequisites" ADD CONSTRAINT "guides_prerequisites_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."guides"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "guides_roles" ADD CONSTRAINT "guides_roles_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."guides"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "guides_variables" ADD CONSTRAINT "guides_variables_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."guides"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "guides_steps_portal_breadcrumb" ADD CONSTRAINT "guides_steps_portal_breadcrumb_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."guides_steps"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "guides_steps_portal_settings" ADD CONSTRAINT "guides_steps_portal_settings_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."guides_steps"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "guides_steps_sources" ADD CONSTRAINT "guides_steps_sources_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."guides_steps"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "guides_steps" ADD CONSTRAINT "guides_steps_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."guides"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "guides_good_looks_like" ADD CONSTRAINT "guides_good_looks_like_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."guides"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "guides_next_steps" ADD CONSTRAINT "guides_next_steps_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."guides"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "guides_faqs" ADD CONSTRAINT "guides_faqs_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."guides"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "guides_freshness_signals" ADD CONSTRAINT "guides_freshness_signals_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."guides"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "guides_freshness_fingerprints" ADD CONSTRAINT "guides_freshness_fingerprints_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."guides"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "guides_audiences" ADD CONSTRAINT "guides_audiences_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."guides"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "guides" ADD CONSTRAINT "guides_meta_image_id_media_id_fk" FOREIGN KEY ("meta_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "guides_texts" ADD CONSTRAINT "guides_texts_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."guides"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "guides_rels" ADD CONSTRAINT "guides_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."guides"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "guides_rels" ADD CONSTRAINT "guides_rels_vendors_fk" FOREIGN KEY ("vendors_id") REFERENCES "public"."vendors"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "guides_rels" ADD CONSTRAINT "guides_rels_apps_fk" FOREIGN KEY ("apps_id") REFERENCES "public"."apps"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "guides_rels" ADD CONSTRAINT "guides_rels_walkthroughs_fk" FOREIGN KEY ("walkthroughs_id") REFERENCES "public"."walkthroughs"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "guides_rels" ADD CONSTRAINT "guides_rels_guides_fk" FOREIGN KEY ("guides_id") REFERENCES "public"."guides"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "vendors_products" ADD CONSTRAINT "vendors_products_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."vendors"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "vendors" ADD CONSTRAINT "vendors_meta_image_id_media_id_fk" FOREIGN KEY ("meta_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "guides_key_points_order_idx" ON "guides_key_points" USING btree ("_order");
  CREATE INDEX "guides_key_points_parent_id_idx" ON "guides_key_points" USING btree ("_parent_id");
  CREATE INDEX "guides_prerequisites_order_idx" ON "guides_prerequisites" USING btree ("_order");
  CREATE INDEX "guides_prerequisites_parent_id_idx" ON "guides_prerequisites" USING btree ("_parent_id");
  CREATE INDEX "guides_roles_order_idx" ON "guides_roles" USING btree ("_order");
  CREATE INDEX "guides_roles_parent_id_idx" ON "guides_roles" USING btree ("_parent_id");
  CREATE INDEX "guides_variables_order_idx" ON "guides_variables" USING btree ("_order");
  CREATE INDEX "guides_variables_parent_id_idx" ON "guides_variables" USING btree ("_parent_id");
  CREATE INDEX "guides_steps_portal_breadcrumb_order_idx" ON "guides_steps_portal_breadcrumb" USING btree ("_order");
  CREATE INDEX "guides_steps_portal_breadcrumb_parent_id_idx" ON "guides_steps_portal_breadcrumb" USING btree ("_parent_id");
  CREATE INDEX "guides_steps_portal_settings_order_idx" ON "guides_steps_portal_settings" USING btree ("_order");
  CREATE INDEX "guides_steps_portal_settings_parent_id_idx" ON "guides_steps_portal_settings" USING btree ("_parent_id");
  CREATE INDEX "guides_steps_sources_order_idx" ON "guides_steps_sources" USING btree ("_order");
  CREATE INDEX "guides_steps_sources_parent_id_idx" ON "guides_steps_sources" USING btree ("_parent_id");
  CREATE INDEX "guides_steps_order_idx" ON "guides_steps" USING btree ("_order");
  CREATE INDEX "guides_steps_parent_id_idx" ON "guides_steps" USING btree ("_parent_id");
  CREATE INDEX "guides_good_looks_like_order_idx" ON "guides_good_looks_like" USING btree ("_order");
  CREATE INDEX "guides_good_looks_like_parent_id_idx" ON "guides_good_looks_like" USING btree ("_parent_id");
  CREATE INDEX "guides_next_steps_order_idx" ON "guides_next_steps" USING btree ("_order");
  CREATE INDEX "guides_next_steps_parent_id_idx" ON "guides_next_steps" USING btree ("_parent_id");
  CREATE INDEX "guides_faqs_order_idx" ON "guides_faqs" USING btree ("_order");
  CREATE INDEX "guides_faqs_parent_id_idx" ON "guides_faqs" USING btree ("_parent_id");
  CREATE INDEX "guides_freshness_signals_order_idx" ON "guides_freshness_signals" USING btree ("_order");
  CREATE INDEX "guides_freshness_signals_parent_id_idx" ON "guides_freshness_signals" USING btree ("_parent_id");
  CREATE INDEX "guides_freshness_fingerprints_order_idx" ON "guides_freshness_fingerprints" USING btree ("_order");
  CREATE INDEX "guides_freshness_fingerprints_parent_id_idx" ON "guides_freshness_fingerprints" USING btree ("_parent_id");
  CREATE INDEX "guides_audiences_order_idx" ON "guides_audiences" USING btree ("order");
  CREATE INDEX "guides_audiences_parent_idx" ON "guides_audiences" USING btree ("parent_id");
  CREATE INDEX "guides_meta_meta_image_idx" ON "guides" USING btree ("meta_image_id");
  CREATE UNIQUE INDEX "guides_slug_idx" ON "guides" USING btree ("slug");
  CREATE INDEX "guides_updated_at_idx" ON "guides" USING btree ("updated_at");
  CREATE INDEX "guides_created_at_idx" ON "guides" USING btree ("created_at");
  CREATE INDEX "guides_texts_order_parent" ON "guides_texts" USING btree ("order","parent_id");
  CREATE INDEX "guides_rels_order_idx" ON "guides_rels" USING btree ("order");
  CREATE INDEX "guides_rels_parent_idx" ON "guides_rels" USING btree ("parent_id");
  CREATE INDEX "guides_rels_path_idx" ON "guides_rels" USING btree ("path");
  CREATE INDEX "guides_rels_vendors_id_idx" ON "guides_rels" USING btree ("vendors_id");
  CREATE INDEX "guides_rels_apps_id_idx" ON "guides_rels" USING btree ("apps_id");
  CREATE INDEX "guides_rels_walkthroughs_id_idx" ON "guides_rels" USING btree ("walkthroughs_id");
  CREATE INDEX "guides_rels_guides_id_idx" ON "guides_rels" USING btree ("guides_id");
  CREATE INDEX "vendors_products_order_idx" ON "vendors_products" USING btree ("_order");
  CREATE INDEX "vendors_products_parent_id_idx" ON "vendors_products" USING btree ("_parent_id");
  CREATE INDEX "vendors_meta_meta_image_idx" ON "vendors" USING btree ("meta_image_id");
  CREATE UNIQUE INDEX "vendors_slug_idx" ON "vendors" USING btree ("slug");
  CREATE INDEX "vendors_updated_at_idx" ON "vendors" USING btree ("updated_at");
  CREATE INDEX "vendors_created_at_idx" ON "vendors" USING btree ("created_at");
  ALTER TABLE "improvement_tasks" ADD CONSTRAINT "improvement_tasks_guide_id_guides_id_fk" FOREIGN KEY ("guide_id") REFERENCES "public"."guides"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_guides_fk" FOREIGN KEY ("guides_id") REFERENCES "public"."guides"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_vendors_fk" FOREIGN KEY ("vendors_id") REFERENCES "public"."vendors"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "improvement_tasks_guide_idx" ON "improvement_tasks" USING btree ("guide_id");
  CREATE INDEX "improvement_tasks_dedupe_key_idx" ON "improvement_tasks" USING btree ("dedupe_key");
  CREATE INDEX "payload_locked_documents_rels_guides_id_idx" ON "payload_locked_documents_rels" USING btree ("guides_id");
  CREATE INDEX "payload_locked_documents_rels_vendors_id_idx" ON "payload_locked_documents_rels" USING btree ("vendors_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "guides_key_points" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "guides_prerequisites" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "guides_roles" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "guides_variables" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "guides_steps_portal_breadcrumb" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "guides_steps_portal_settings" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "guides_steps_sources" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "guides_steps" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "guides_good_looks_like" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "guides_next_steps" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "guides_faqs" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "guides_freshness_signals" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "guides_freshness_fingerprints" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "guides_audiences" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "guides" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "guides_texts" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "guides_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "vendors_products" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "vendors" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "guides_key_points" CASCADE;
  DROP TABLE "guides_prerequisites" CASCADE;
  DROP TABLE "guides_roles" CASCADE;
  DROP TABLE "guides_variables" CASCADE;
  DROP TABLE "guides_steps_portal_breadcrumb" CASCADE;
  DROP TABLE "guides_steps_portal_settings" CASCADE;
  DROP TABLE "guides_steps_sources" CASCADE;
  DROP TABLE "guides_steps" CASCADE;
  DROP TABLE "guides_good_looks_like" CASCADE;
  DROP TABLE "guides_next_steps" CASCADE;
  DROP TABLE "guides_faqs" CASCADE;
  DROP TABLE "guides_freshness_signals" CASCADE;
  DROP TABLE "guides_freshness_fingerprints" CASCADE;
  DROP TABLE "guides_audiences" CASCADE;
  DROP TABLE "guides" CASCADE;
  DROP TABLE "guides_texts" CASCADE;
  DROP TABLE "guides_rels" CASCADE;
  DROP TABLE "vendors_products" CASCADE;
  DROP TABLE "vendors" CASCADE;
  ALTER TABLE "improvement_tasks" DROP CONSTRAINT "improvement_tasks_guide_id_guides_id_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_guides_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_vendors_fk";
  
  ALTER TABLE "users" ALTER COLUMN "role" SET DATA TYPE text;
  ALTER TABLE "users" ALTER COLUMN "role" SET DEFAULT 'admin'::text;
  DROP TYPE "public"."enum_users_role";
  CREATE TYPE "public"."enum_users_role" AS ENUM('admin', 'patch-bot');
  ALTER TABLE "users" ALTER COLUMN "role" SET DEFAULT 'admin'::"public"."enum_users_role";
  ALTER TABLE "users" ALTER COLUMN "role" SET DATA TYPE "public"."enum_users_role" USING "role"::"public"."enum_users_role";
  DROP INDEX "improvement_tasks_guide_idx";
  DROP INDEX "improvement_tasks_dedupe_key_idx";
  DROP INDEX "payload_locked_documents_rels_guides_id_idx";
  DROP INDEX "payload_locked_documents_rels_vendors_id_idx";
  ALTER TABLE "improvement_tasks" DROP COLUMN "guide_id";
  ALTER TABLE "improvement_tasks" DROP COLUMN "step";
  ALTER TABLE "improvement_tasks" DROP COLUMN "signal";
  ALTER TABLE "improvement_tasks" DROP COLUMN "severity";
  ALTER TABLE "improvement_tasks" DROP COLUMN "evidence";
  ALTER TABLE "improvement_tasks" DROP COLUMN "reports";
  ALTER TABLE "improvement_tasks" DROP COLUMN "auto_fixed";
  ALTER TABLE "improvement_tasks" DROP COLUMN "contact_email";
  ALTER TABLE "improvement_tasks" DROP COLUMN "dedupe_key";
  ALTER TABLE "improvement_tasks" DROP COLUMN "resolved_at";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "guides_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "vendors_id";
  DROP TYPE "public"."enum_guides_steps_cli_tool";
  DROP TYPE "public"."enum_guides_steps_verify_shell";
  DROP TYPE "public"."enum_guides_freshness_signals_severity";
  DROP TYPE "public"."enum_guides_audiences";
  DROP TYPE "public"."enum_guides_freshness_state";
  DROP TYPE "public"."enum_guides_status";
  DROP TYPE "public"."enum_guides_guide_type";
  DROP TYPE "public"."enum_guides_category";
  DROP TYPE "public"."enum_guides_difficulty";
  DROP TYPE "public"."enum_improvement_tasks_signal";
  DROP TYPE "public"."enum_improvement_tasks_severity";`)
}
