import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_legal_pages_sections_insert" ADD VALUE 'newsletter' BEFORE 'storageTable';
  CREATE TABLE "integrations_newsletter_interests" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar NOT NULL,
  	"field_name" varchar NOT NULL,
  	"field_value" varchar NOT NULL
  );
  
  ALTER TABLE "integrations" ADD COLUMN "newsletter_enabled" boolean DEFAULT false;
  ALTER TABLE "integrations" ADD COLUMN "kit_form_action" varchar;
  ALTER TABLE "integrations" ADD COLUMN "kit_double_opt_in" boolean DEFAULT false;
  ALTER TABLE "integrations_newsletter_interests" ADD CONSTRAINT "integrations_newsletter_interests_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."integrations"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "integrations_newsletter_interests_order_idx" ON "integrations_newsletter_interests" USING btree ("_order");
  CREATE INDEX "integrations_newsletter_interests_parent_id_idx" ON "integrations_newsletter_interests" USING btree ("_parent_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "integrations_newsletter_interests" CASCADE;
  ALTER TABLE "legal_pages_sections" ALTER COLUMN "insert" SET DATA TYPE text;
  DROP TYPE "public"."enum_legal_pages_sections_insert";
  CREATE TYPE "public"."enum_legal_pages_sections_insert" AS ENUM('operator', 'contact', 'serverLogs', 'analytics', 'advertising', 'storageTable', 'consentButton', 'thirdPartySoftware', 'dataSources', 'securityTxt');
  ALTER TABLE "legal_pages_sections" ALTER COLUMN "insert" SET DATA TYPE "public"."enum_legal_pages_sections_insert" USING "insert"::"public"."enum_legal_pages_sections_insert";
  ALTER TABLE "integrations" DROP COLUMN "newsletter_enabled";
  ALTER TABLE "integrations" DROP COLUMN "kit_form_action";
  ALTER TABLE "integrations" DROP COLUMN "kit_double_opt_in";`)
}
