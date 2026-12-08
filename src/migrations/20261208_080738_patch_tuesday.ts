import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_patch_releases_status" AS ENUM('published', 'draft');
  CREATE TYPE "public"."enum_users_role" AS ENUM('admin', 'patch-bot');
  CREATE TABLE "patch_releases" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"editor_note" jsonb,
  	"data" jsonb,
  	"meta_title" varchar,
  	"meta_image_id" integer,
  	"meta_description" varchar,
  	"slug" varchar NOT NULL,
  	"status" "enum_patch_releases_status" DEFAULT 'draft' NOT NULL,
  	"release_date" timestamp(3) with time zone NOT NULL,
  	"last_synced_at" timestamp(3) with time zone,
  	"last_checked_at" timestamp(3) with time zone,
  	"content_updated_at" timestamp(3) with time zone,
  	"content_hash" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "users" ADD COLUMN "role" "enum_users_role" DEFAULT 'admin' NOT NULL;
  ALTER TABLE "users" ADD COLUMN "enable_a_p_i_key" boolean;
  ALTER TABLE "users" ADD COLUMN "api_key" varchar;
  ALTER TABLE "users" ADD COLUMN "api_key_index" varchar;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "patch_releases_id" integer;
  ALTER TABLE "patch_releases" ADD CONSTRAINT "patch_releases_meta_image_id_media_id_fk" FOREIGN KEY ("meta_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "patch_releases_meta_meta_image_idx" ON "patch_releases" USING btree ("meta_image_id");
  CREATE UNIQUE INDEX "patch_releases_slug_idx" ON "patch_releases" USING btree ("slug");
  CREATE INDEX "patch_releases_status_idx" ON "patch_releases" USING btree ("status");
  CREATE INDEX "patch_releases_release_date_idx" ON "patch_releases" USING btree ("release_date");
  CREATE INDEX "patch_releases_updated_at_idx" ON "patch_releases" USING btree ("updated_at");
  CREATE INDEX "patch_releases_created_at_idx" ON "patch_releases" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_patch_releases_fk" FOREIGN KEY ("patch_releases_id") REFERENCES "public"."patch_releases"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_patch_releases_id_idx" ON "payload_locked_documents_rels" USING btree ("patch_releases_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "patch_releases" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "patch_releases" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_patch_releases_fk";
  
  DROP INDEX "payload_locked_documents_rels_patch_releases_id_idx";
  ALTER TABLE "users" DROP COLUMN "role";
  ALTER TABLE "users" DROP COLUMN "enable_a_p_i_key";
  ALTER TABLE "users" DROP COLUMN "api_key";
  ALTER TABLE "users" DROP COLUMN "api_key_index";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "patch_releases_id";
  DROP TYPE "public"."enum_patch_releases_status";
  DROP TYPE "public"."enum_users_role";`)
}
