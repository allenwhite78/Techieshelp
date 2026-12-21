/** Site stats S3: the privacy notice's generated "Site stats" section (a new legal page insert). */
import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_legal_pages_sections_insert" ADD VALUE 'siteStats' BEFORE 'advertising';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "legal_pages_sections" ALTER COLUMN "insert" SET DATA TYPE text;
  UPDATE "legal_pages_sections" SET "insert" = NULL WHERE "insert" = 'siteStats';
  DROP TYPE "public"."enum_legal_pages_sections_insert";
  CREATE TYPE "public"."enum_legal_pages_sections_insert" AS ENUM('operator', 'contact', 'serverLogs', 'analytics', 'advertising', 'newsletter', 'storageTable', 'consentButton', 'thirdPartySoftware', 'dataSources', 'securityTxt');
  ALTER TABLE "legal_pages_sections" ALTER COLUMN "insert" SET DATA TYPE "public"."enum_legal_pages_sections_insert" USING "insert"::"public"."enum_legal_pages_sections_insert";`)
}
