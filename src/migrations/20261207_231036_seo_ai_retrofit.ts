import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "walkthroughs_key_points" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"point" varchar NOT NULL
  );
  
  CREATE TABLE "walkthroughs_faqs" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"question" varchar NOT NULL,
  	"answer" varchar NOT NULL
  );
  
  ALTER TABLE "articles" ADD COLUMN "in_short" varchar;
  ALTER TABLE "articles" ADD COLUMN "content_updated_at" timestamp(3) with time zone;
  ALTER TABLE "articles" ADD COLUMN "content_hash" varchar;
  ALTER TABLE "_articles_v" ADD COLUMN "version_in_short" varchar;
  ALTER TABLE "_articles_v" ADD COLUMN "version_content_updated_at" timestamp(3) with time zone;
  ALTER TABLE "_articles_v" ADD COLUMN "version_content_hash" varchar;
  ALTER TABLE "apps" ADD COLUMN "content_updated_at" timestamp(3) with time zone;
  ALTER TABLE "apps" ADD COLUMN "content_hash" varchar;
  ALTER TABLE "_apps_v" ADD COLUMN "version_content_updated_at" timestamp(3) with time zone;
  ALTER TABLE "_apps_v" ADD COLUMN "version_content_hash" varchar;
  ALTER TABLE "walkthroughs" ADD COLUMN "in_short" varchar;
  ALTER TABLE "walkthroughs" ADD COLUMN "content_updated_at" timestamp(3) with time zone;
  ALTER TABLE "walkthroughs" ADD COLUMN "content_hash" varchar;
  ALTER TABLE "walkthroughs_key_points" ADD CONSTRAINT "walkthroughs_key_points_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."walkthroughs"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "walkthroughs_faqs" ADD CONSTRAINT "walkthroughs_faqs_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."walkthroughs"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "walkthroughs_key_points_order_idx" ON "walkthroughs_key_points" USING btree ("_order");
  CREATE INDEX "walkthroughs_key_points_parent_id_idx" ON "walkthroughs_key_points" USING btree ("_parent_id");
  CREATE INDEX "walkthroughs_faqs_order_idx" ON "walkthroughs_faqs" USING btree ("_order");
  CREATE INDEX "walkthroughs_faqs_parent_id_idx" ON "walkthroughs_faqs" USING btree ("_parent_id");`)
  // Backfill "content last changed" so nothing jumps on deploy. Tools and walkthroughs keep their current
  // date; articles use their publish date (their updatedAt only reflects re-imports). The hash is left empty,
  // so the next sync records it without moving the date (src/lib/contentDate.ts).
  await db.execute(sql`
   UPDATE "apps" SET "content_updated_at" = "updated_at" WHERE "content_updated_at" IS NULL;
  UPDATE "_apps_v" SET "version_content_updated_at" = "version_updated_at" WHERE "version_content_updated_at" IS NULL;
  UPDATE "articles" SET "content_updated_at" = COALESCE("published_at", "updated_at") WHERE "content_updated_at" IS NULL;
  UPDATE "_articles_v" SET "version_content_updated_at" = COALESCE("version_published_at", "version_updated_at") WHERE "version_content_updated_at" IS NULL;
  UPDATE "walkthroughs" SET "content_updated_at" = "updated_at" WHERE "content_updated_at" IS NULL;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "walkthroughs_key_points" CASCADE;
  DROP TABLE "walkthroughs_faqs" CASCADE;
  ALTER TABLE "articles" DROP COLUMN "in_short";
  ALTER TABLE "articles" DROP COLUMN "content_updated_at";
  ALTER TABLE "articles" DROP COLUMN "content_hash";
  ALTER TABLE "_articles_v" DROP COLUMN "version_in_short";
  ALTER TABLE "_articles_v" DROP COLUMN "version_content_updated_at";
  ALTER TABLE "_articles_v" DROP COLUMN "version_content_hash";
  ALTER TABLE "apps" DROP COLUMN "content_updated_at";
  ALTER TABLE "apps" DROP COLUMN "content_hash";
  ALTER TABLE "_apps_v" DROP COLUMN "version_content_updated_at";
  ALTER TABLE "_apps_v" DROP COLUMN "version_content_hash";
  ALTER TABLE "walkthroughs" DROP COLUMN "in_short";
  ALTER TABLE "walkthroughs" DROP COLUMN "content_updated_at";
  ALTER TABLE "walkthroughs" DROP COLUMN "content_hash";`)
}
