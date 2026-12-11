import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "ads_slots" ALTER COLUMN "value" SET DATA TYPE text;
  DROP TYPE "public"."enum_ads_slots";
  CREATE TYPE "public"."enum_ads_slots" AS ENUM('home-top', 'home-inline', 'listing-listingCard', 'app-top', 'app-sidebar', 'app-end', 'article-top', 'article-sidebar', 'article-inline', 'article-end', 'walkthrough-sidebar', 'walkthrough-end', 'guide-top', 'guide-sidebar', 'guide-end', 'vendorHub-top', 'vendorHub-sidebar', 'vendorHub-listingCard', 'patchTuesday-sidebar', 'patchTuesday-end', 'template-sidebar', 'template-end', 'cheatSheet-sidebar', 'cheatSheet-end', 'reference-sidebar', 'reference-end', 'topicHub-top', 'topicHub-listingCard', 'roleHub-top', 'roleHub-listingCard', 'siteWide-banner', 'home-below-hero', 'home-mid', 'listing-inline', 'app-below', 'footer-banner');
  ALTER TABLE "ads_slots" ALTER COLUMN "value" SET DATA TYPE "public"."enum_ads_slots" USING "value"::"public"."enum_ads_slots";`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "ads_slots" ALTER COLUMN "value" SET DATA TYPE text;
  DROP TYPE "public"."enum_ads_slots";
  CREATE TYPE "public"."enum_ads_slots" AS ENUM('home-below-hero', 'home-mid', 'listing-inline', 'article-top', 'article-inline', 'article-sidebar', 'article-end', 'app-top', 'app-sidebar', 'app-below', 'footer-banner');
  ALTER TABLE "ads_slots" ALTER COLUMN "value" SET DATA TYPE "public"."enum_ads_slots" USING "value"::"public"."enum_ads_slots";`)
}
