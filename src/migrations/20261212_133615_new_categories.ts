import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_walkthroughs_category" ADD VALUE 'windows';
  ALTER TYPE "public"."enum_walkthroughs_category" ADD VALUE 'linux';
  ALTER TYPE "public"."enum_walkthroughs_category" ADD VALUE 'mcp';
  ALTER TYPE "public"."enum_guides_category" ADD VALUE 'windows' BEFORE 'endpoint';
  ALTER TYPE "public"."enum_guides_category" ADD VALUE 'linux' BEFORE 'linux-devops';
  ALTER TYPE "public"."enum_guides_category" ADD VALUE 'mcp' BEFORE 'enterprise-apps';
  ALTER TYPE "public"."enum_topics_walkthrough_categories" ADD VALUE 'windows';
  ALTER TYPE "public"."enum_topics_walkthrough_categories" ADD VALUE 'linux';
  ALTER TYPE "public"."enum_topics_walkthrough_categories" ADD VALUE 'mcp';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "walkthroughs" ALTER COLUMN "category" SET DATA TYPE text;
  DROP TYPE "public"."enum_walkthroughs_category";
  CREATE TYPE "public"."enum_walkthroughs_category" AS ENUM('identity-security', 'networking', 'email', 'cloud-infrastructure', 'archimate', 'data-integration', 'ai', 'itsm-sre', 'developer', 'enterprise-apps');
  ALTER TABLE "walkthroughs" ALTER COLUMN "category" SET DATA TYPE "public"."enum_walkthroughs_category" USING "category"::"public"."enum_walkthroughs_category";
  ALTER TABLE "guides" ALTER COLUMN "category" SET DATA TYPE text;
  DROP TYPE "public"."enum_guides_category";
  CREATE TYPE "public"."enum_guides_category" AS ENUM('identity', 'microsoft-365', 'endpoint', 'windows-server', 'azure', 'aws', 'google-cloud', 'oci', 'cloudflare', 'firewalls-vpn', 'sso', 'endpoint-security', 'backup', 'email', 'linux-devops', 'monitoring', 'virtualisation', 'self-hosting', 'enterprise-apps');
  ALTER TABLE "guides" ALTER COLUMN "category" SET DATA TYPE "public"."enum_guides_category" USING "category"::"public"."enum_guides_category";
  ALTER TABLE "topics_walkthrough_categories" ALTER COLUMN "value" SET DATA TYPE text;
  DROP TYPE "public"."enum_topics_walkthrough_categories";
  CREATE TYPE "public"."enum_topics_walkthrough_categories" AS ENUM('identity-security', 'networking', 'email', 'cloud-infrastructure', 'archimate', 'data-integration', 'ai', 'itsm-sre', 'developer', 'enterprise-apps');
  ALTER TABLE "topics_walkthrough_categories" ALTER COLUMN "value" SET DATA TYPE "public"."enum_topics_walkthrough_categories" USING "value"::"public"."enum_topics_walkthrough_categories";`)
}
