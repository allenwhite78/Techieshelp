import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_apps_component" ADD VALUE 'ioc-extractor' BEFORE 'placeholder';
  ALTER TYPE "public"."enum_apps_component" ADD VALUE 'mtu-mss-calculator' BEFORE 'placeholder';
  ALTER TYPE "public"."enum_apps_component" ADD VALUE 'bandwidth-calculator' BEFORE 'placeholder';
  ALTER TYPE "public"."enum_apps_component" ADD VALUE 'uuid-ulid-tool' BEFORE 'placeholder';
  ALTER TYPE "public"."enum_apps_component" ADD VALUE 'http-reference' BEFORE 'placeholder';
  ALTER TYPE "public"."enum_apps_component" ADD VALUE 'kubernetes-yaml-generator' BEFORE 'placeholder';
  ALTER TYPE "public"."enum_apps_wave" ADD VALUE '5';
  ALTER TYPE "public"."enum__apps_v_version_component" ADD VALUE 'ioc-extractor' BEFORE 'placeholder';
  ALTER TYPE "public"."enum__apps_v_version_component" ADD VALUE 'mtu-mss-calculator' BEFORE 'placeholder';
  ALTER TYPE "public"."enum__apps_v_version_component" ADD VALUE 'bandwidth-calculator' BEFORE 'placeholder';
  ALTER TYPE "public"."enum__apps_v_version_component" ADD VALUE 'uuid-ulid-tool' BEFORE 'placeholder';
  ALTER TYPE "public"."enum__apps_v_version_component" ADD VALUE 'http-reference' BEFORE 'placeholder';
  ALTER TYPE "public"."enum__apps_v_version_component" ADD VALUE 'kubernetes-yaml-generator' BEFORE 'placeholder';
  ALTER TYPE "public"."enum__apps_v_version_wave" ADD VALUE '5';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "apps" ALTER COLUMN "component" SET DATA TYPE text;
  DROP TYPE "public"."enum_apps_component";
  CREATE TYPE "public"."enum_apps_component" AS ENUM('cidr-planner', 'log-sanitizer', 'cron-generator', 'config-formatter', 'copy-command-builder', 'sla-calculator', 'overlap-checker', 'email-auth-records', 'cert-toolkit', 'header-analyzer', 'security-headers', 'cloud-naming', 'm365-licences', 'llm-cost', 'powershell-builder', 'windows-errors', 'ca-planner', 'adr-generator', 'ha-dr-planner', 'well-architected', 'vmware-exit', 'tco-calc', 'compliance-mapper', 'jwt-decoder', 'regex-tester', 'hash-suite', 'timestamp-converter', 'password-generator', 'chmod-calculator', 'port-lookup', 'ipv6-planner', 'ldap-filter-builder', 'systemd-generator', 'raid-calculator', 'ups-estimator', 'cvss-calculator', 'backup-calculator', 'config-diff', 'egress-estimator', 'reservation-breakeven', 'vm-rightsizing', 'cloud-selector', 'db-selector', 'firewall-translator', 'iam-blueprint', 'ir-playbooks', 'integration-advisor', 'placeholder');
  ALTER TABLE "apps" ALTER COLUMN "component" SET DATA TYPE "public"."enum_apps_component" USING "component"::"public"."enum_apps_component";
  ALTER TABLE "apps" ALTER COLUMN "wave" SET DATA TYPE text;
  ALTER TABLE "apps" ALTER COLUMN "wave" SET DEFAULT '4'::text;
  DROP TYPE "public"."enum_apps_wave";
  CREATE TYPE "public"."enum_apps_wave" AS ENUM('1', '2', '3', '4');
  ALTER TABLE "apps" ALTER COLUMN "wave" SET DEFAULT '4'::"public"."enum_apps_wave";
  ALTER TABLE "apps" ALTER COLUMN "wave" SET DATA TYPE "public"."enum_apps_wave" USING "wave"::"public"."enum_apps_wave";
  ALTER TABLE "_apps_v" ALTER COLUMN "version_component" SET DATA TYPE text;
  DROP TYPE "public"."enum__apps_v_version_component";
  CREATE TYPE "public"."enum__apps_v_version_component" AS ENUM('cidr-planner', 'log-sanitizer', 'cron-generator', 'config-formatter', 'copy-command-builder', 'sla-calculator', 'overlap-checker', 'email-auth-records', 'cert-toolkit', 'header-analyzer', 'security-headers', 'cloud-naming', 'm365-licences', 'llm-cost', 'powershell-builder', 'windows-errors', 'ca-planner', 'adr-generator', 'ha-dr-planner', 'well-architected', 'vmware-exit', 'tco-calc', 'compliance-mapper', 'jwt-decoder', 'regex-tester', 'hash-suite', 'timestamp-converter', 'password-generator', 'chmod-calculator', 'port-lookup', 'ipv6-planner', 'ldap-filter-builder', 'systemd-generator', 'raid-calculator', 'ups-estimator', 'cvss-calculator', 'backup-calculator', 'config-diff', 'egress-estimator', 'reservation-breakeven', 'vm-rightsizing', 'cloud-selector', 'db-selector', 'firewall-translator', 'iam-blueprint', 'ir-playbooks', 'integration-advisor', 'placeholder');
  ALTER TABLE "_apps_v" ALTER COLUMN "version_component" SET DATA TYPE "public"."enum__apps_v_version_component" USING "version_component"::"public"."enum__apps_v_version_component";
  ALTER TABLE "_apps_v" ALTER COLUMN "version_wave" SET DATA TYPE text;
  ALTER TABLE "_apps_v" ALTER COLUMN "version_wave" SET DEFAULT '4'::text;
  DROP TYPE "public"."enum__apps_v_version_wave";
  CREATE TYPE "public"."enum__apps_v_version_wave" AS ENUM('1', '2', '3', '4');
  ALTER TABLE "_apps_v" ALTER COLUMN "version_wave" SET DEFAULT '4'::"public"."enum__apps_v_version_wave";
  ALTER TABLE "_apps_v" ALTER COLUMN "version_wave" SET DATA TYPE "public"."enum__apps_v_version_wave" USING "version_wave"::"public"."enum__apps_v_version_wave";`)
}
