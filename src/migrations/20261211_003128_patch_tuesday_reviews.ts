import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "patch_tuesday_reviews_years" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"year" numeric NOT NULL,
  	"lessons" varchar
  );
  
  CREATE TABLE "patch_tuesday_reviews" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  ALTER TABLE "patch_tuesday_reviews_years" ADD CONSTRAINT "patch_tuesday_reviews_years_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."patch_tuesday_reviews"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "patch_tuesday_reviews_years_order_idx" ON "patch_tuesday_reviews_years" USING btree ("_order");
  CREATE INDEX "patch_tuesday_reviews_years_parent_id_idx" ON "patch_tuesday_reviews_years" USING btree ("_parent_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "patch_tuesday_reviews_years" CASCADE;
  DROP TABLE "patch_tuesday_reviews" CASCADE;`)
}
