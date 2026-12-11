import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_topics_walkthrough_categories" AS ENUM('identity-security', 'networking', 'email', 'cloud-infrastructure', 'archimate', 'data-integration', 'ai', 'itsm-sre', 'developer', 'enterprise-apps');
  CREATE TYPE "public"."enum_topics_walkthrough_notations" AS ENUM('archimate', 'c4', 'togaf', 'network', 'sequence', 'decision', 'aws', 'azure');
  CREATE TYPE "public"."enum_topics_cheat_sheet_areas" AS ENUM('networking', 'windows-m365', 'linux-devops', 'cloud', 'data', 'architecture');
  CREATE TABLE "topics_walkthrough_categories" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_topics_walkthrough_categories",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "topics_walkthrough_notations" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_topics_walkthrough_notations",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "topics_cheat_sheet_areas" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_topics_cheat_sheet_areas",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "topics_links" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar NOT NULL,
  	"href" varchar NOT NULL
  );
  
  CREATE TABLE "topics" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"slug" varchar,
  	"published" boolean DEFAULT true,
  	"icon" varchar DEFAULT '◆',
  	"order" numeric DEFAULT 100,
  	"in_short" varchar NOT NULL,
  	"description" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "topics_texts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"text" varchar
  );
  
  CREATE TABLE "topics_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"tags_id" integer,
  	"categories_id" integer,
  	"vendors_id" integer,
  	"apps_id" integer,
  	"walkthroughs_id" integer,
  	"guides_id" integer,
  	"templates_id" integer,
  	"cheat_sheets_id" integer,
  	"articles_id" integer,
  	"topics_id" integer
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "topics_id" integer;
  ALTER TABLE "topics_walkthrough_categories" ADD CONSTRAINT "topics_walkthrough_categories_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."topics"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "topics_walkthrough_notations" ADD CONSTRAINT "topics_walkthrough_notations_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."topics"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "topics_cheat_sheet_areas" ADD CONSTRAINT "topics_cheat_sheet_areas_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."topics"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "topics_links" ADD CONSTRAINT "topics_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."topics"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "topics_texts" ADD CONSTRAINT "topics_texts_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."topics"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "topics_rels" ADD CONSTRAINT "topics_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."topics"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "topics_rels" ADD CONSTRAINT "topics_rels_tags_fk" FOREIGN KEY ("tags_id") REFERENCES "public"."tags"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "topics_rels" ADD CONSTRAINT "topics_rels_categories_fk" FOREIGN KEY ("categories_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "topics_rels" ADD CONSTRAINT "topics_rels_vendors_fk" FOREIGN KEY ("vendors_id") REFERENCES "public"."vendors"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "topics_rels" ADD CONSTRAINT "topics_rels_apps_fk" FOREIGN KEY ("apps_id") REFERENCES "public"."apps"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "topics_rels" ADD CONSTRAINT "topics_rels_walkthroughs_fk" FOREIGN KEY ("walkthroughs_id") REFERENCES "public"."walkthroughs"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "topics_rels" ADD CONSTRAINT "topics_rels_guides_fk" FOREIGN KEY ("guides_id") REFERENCES "public"."guides"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "topics_rels" ADD CONSTRAINT "topics_rels_templates_fk" FOREIGN KEY ("templates_id") REFERENCES "public"."templates"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "topics_rels" ADD CONSTRAINT "topics_rels_cheat_sheets_fk" FOREIGN KEY ("cheat_sheets_id") REFERENCES "public"."cheat_sheets"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "topics_rels" ADD CONSTRAINT "topics_rels_articles_fk" FOREIGN KEY ("articles_id") REFERENCES "public"."articles"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "topics_rels" ADD CONSTRAINT "topics_rels_topics_fk" FOREIGN KEY ("topics_id") REFERENCES "public"."topics"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "topics_walkthrough_categories_order_idx" ON "topics_walkthrough_categories" USING btree ("order");
  CREATE INDEX "topics_walkthrough_categories_parent_idx" ON "topics_walkthrough_categories" USING btree ("parent_id");
  CREATE INDEX "topics_walkthrough_notations_order_idx" ON "topics_walkthrough_notations" USING btree ("order");
  CREATE INDEX "topics_walkthrough_notations_parent_idx" ON "topics_walkthrough_notations" USING btree ("parent_id");
  CREATE INDEX "topics_cheat_sheet_areas_order_idx" ON "topics_cheat_sheet_areas" USING btree ("order");
  CREATE INDEX "topics_cheat_sheet_areas_parent_idx" ON "topics_cheat_sheet_areas" USING btree ("parent_id");
  CREATE INDEX "topics_links_order_idx" ON "topics_links" USING btree ("_order");
  CREATE INDEX "topics_links_parent_id_idx" ON "topics_links" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "topics_slug_idx" ON "topics" USING btree ("slug");
  CREATE INDEX "topics_updated_at_idx" ON "topics" USING btree ("updated_at");
  CREATE INDEX "topics_created_at_idx" ON "topics" USING btree ("created_at");
  CREATE INDEX "topics_texts_order_parent" ON "topics_texts" USING btree ("order","parent_id");
  CREATE INDEX "topics_rels_order_idx" ON "topics_rels" USING btree ("order");
  CREATE INDEX "topics_rels_parent_idx" ON "topics_rels" USING btree ("parent_id");
  CREATE INDEX "topics_rels_path_idx" ON "topics_rels" USING btree ("path");
  CREATE INDEX "topics_rels_tags_id_idx" ON "topics_rels" USING btree ("tags_id");
  CREATE INDEX "topics_rels_categories_id_idx" ON "topics_rels" USING btree ("categories_id");
  CREATE INDEX "topics_rels_vendors_id_idx" ON "topics_rels" USING btree ("vendors_id");
  CREATE INDEX "topics_rels_apps_id_idx" ON "topics_rels" USING btree ("apps_id");
  CREATE INDEX "topics_rels_walkthroughs_id_idx" ON "topics_rels" USING btree ("walkthroughs_id");
  CREATE INDEX "topics_rels_guides_id_idx" ON "topics_rels" USING btree ("guides_id");
  CREATE INDEX "topics_rels_templates_id_idx" ON "topics_rels" USING btree ("templates_id");
  CREATE INDEX "topics_rels_cheat_sheets_id_idx" ON "topics_rels" USING btree ("cheat_sheets_id");
  CREATE INDEX "topics_rels_articles_id_idx" ON "topics_rels" USING btree ("articles_id");
  CREATE INDEX "topics_rels_topics_id_idx" ON "topics_rels" USING btree ("topics_id");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_topics_fk" FOREIGN KEY ("topics_id") REFERENCES "public"."topics"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_topics_id_idx" ON "payload_locked_documents_rels" USING btree ("topics_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "topics_walkthrough_categories" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "topics_walkthrough_notations" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "topics_cheat_sheet_areas" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "topics_links" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "topics" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "topics_texts" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "topics_rels" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "topics_walkthrough_categories" CASCADE;
  DROP TABLE "topics_walkthrough_notations" CASCADE;
  DROP TABLE "topics_cheat_sheet_areas" CASCADE;
  DROP TABLE "topics_links" CASCADE;
  DROP TABLE "topics" CASCADE;
  DROP TABLE "topics_texts" CASCADE;
  DROP TABLE "topics_rels" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_topics_fk";
  
  DROP INDEX "payload_locked_documents_rels_topics_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "topics_id";
  DROP TYPE "public"."enum_topics_walkthrough_categories";
  DROP TYPE "public"."enum_topics_walkthrough_notations";
  DROP TYPE "public"."enum_topics_cheat_sheet_areas";`)
}
