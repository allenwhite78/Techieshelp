import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_cheat_sheets_status" AS ENUM('planned', 'live');
  CREATE TYPE "public"."enum_cheat_sheets_area" AS ENUM('networking', 'windows-m365', 'linux-devops', 'cloud', 'data', 'architecture');
  CREATE TABLE "cheat_sheets" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"summary" varchar,
  	"meta_title" varchar,
  	"meta_image_id" integer,
  	"meta_description" varchar,
  	"slug" varchar NOT NULL,
  	"status" "enum_cheat_sheets_status" DEFAULT 'planned' NOT NULL,
  	"area" "enum_cheat_sheets_area" NOT NULL,
  	"order" numeric,
  	"content_updated_at" timestamp(3) with time zone,
  	"content_hash" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "cheat_sheets_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"apps_id" integer,
  	"articles_id" integer,
  	"walkthroughs_id" integer
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "cheat_sheets_id" integer;
  ALTER TABLE "cheat_sheets" ADD CONSTRAINT "cheat_sheets_meta_image_id_media_id_fk" FOREIGN KEY ("meta_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "cheat_sheets_rels" ADD CONSTRAINT "cheat_sheets_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."cheat_sheets"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "cheat_sheets_rels" ADD CONSTRAINT "cheat_sheets_rels_apps_fk" FOREIGN KEY ("apps_id") REFERENCES "public"."apps"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "cheat_sheets_rels" ADD CONSTRAINT "cheat_sheets_rels_articles_fk" FOREIGN KEY ("articles_id") REFERENCES "public"."articles"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "cheat_sheets_rels" ADD CONSTRAINT "cheat_sheets_rels_walkthroughs_fk" FOREIGN KEY ("walkthroughs_id") REFERENCES "public"."walkthroughs"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "cheat_sheets_meta_meta_image_idx" ON "cheat_sheets" USING btree ("meta_image_id");
  CREATE UNIQUE INDEX "cheat_sheets_slug_idx" ON "cheat_sheets" USING btree ("slug");
  CREATE INDEX "cheat_sheets_updated_at_idx" ON "cheat_sheets" USING btree ("updated_at");
  CREATE INDEX "cheat_sheets_created_at_idx" ON "cheat_sheets" USING btree ("created_at");
  CREATE INDEX "cheat_sheets_rels_order_idx" ON "cheat_sheets_rels" USING btree ("order");
  CREATE INDEX "cheat_sheets_rels_parent_idx" ON "cheat_sheets_rels" USING btree ("parent_id");
  CREATE INDEX "cheat_sheets_rels_path_idx" ON "cheat_sheets_rels" USING btree ("path");
  CREATE INDEX "cheat_sheets_rels_apps_id_idx" ON "cheat_sheets_rels" USING btree ("apps_id");
  CREATE INDEX "cheat_sheets_rels_articles_id_idx" ON "cheat_sheets_rels" USING btree ("articles_id");
  CREATE INDEX "cheat_sheets_rels_walkthroughs_id_idx" ON "cheat_sheets_rels" USING btree ("walkthroughs_id");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_cheat_sheets_fk" FOREIGN KEY ("cheat_sheets_id") REFERENCES "public"."cheat_sheets"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_cheat_sheets_id_idx" ON "payload_locked_documents_rels" USING btree ("cheat_sheets_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "cheat_sheets" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "cheat_sheets_rels" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "cheat_sheets" CASCADE;
  DROP TABLE "cheat_sheets_rels" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_cheat_sheets_fk";
  
  DROP INDEX "payload_locked_documents_rels_cheat_sheets_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "cheat_sheets_id";
  DROP TYPE "public"."enum_cheat_sheets_status";
  DROP TYPE "public"."enum_cheat_sheets_area";`)
}
