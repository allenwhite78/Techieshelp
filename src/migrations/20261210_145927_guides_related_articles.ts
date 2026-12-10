import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "guides_rels" ADD COLUMN "articles_id" integer;
  ALTER TABLE "guides_rels" ADD CONSTRAINT "guides_rels_articles_fk" FOREIGN KEY ("articles_id") REFERENCES "public"."articles"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "guides_rels_articles_id_idx" ON "guides_rels" USING btree ("articles_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "guides_rels" DROP CONSTRAINT "guides_rels_articles_fk";
  
  DROP INDEX "guides_rels_articles_id_idx";
  ALTER TABLE "guides_rels" DROP COLUMN "articles_id";`)
}
