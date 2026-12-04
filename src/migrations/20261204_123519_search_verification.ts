import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "integrations" ADD COLUMN "google_site_verification_extra" varchar;
  ALTER TABLE "integrations" ADD COLUMN "other_verification_tags" varchar;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "integrations" DROP COLUMN "google_site_verification_extra";
  ALTER TABLE "integrations" DROP COLUMN "other_verification_tags";`)
}
