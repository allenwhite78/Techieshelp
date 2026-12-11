import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "site_settings" ADD COLUMN "notation_archimate" boolean DEFAULT true;
  ALTER TABLE "site_settings" ADD COLUMN "notation_archimate4" boolean DEFAULT true;
  ALTER TABLE "site_settings" ADD COLUMN "notation_aws" boolean DEFAULT true;
  ALTER TABLE "site_settings" ADD COLUMN "notation_azure" boolean DEFAULT true;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "site_settings" DROP COLUMN "notation_archimate";
  ALTER TABLE "site_settings" DROP COLUMN "notation_archimate4";
  ALTER TABLE "site_settings" DROP COLUMN "notation_aws";
  ALTER TABLE "site_settings" DROP COLUMN "notation_azure";`)
}
