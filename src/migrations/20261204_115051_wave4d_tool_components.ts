import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_apps_component" ADD VALUE 'cloud-selector' BEFORE 'placeholder';
  ALTER TYPE "public"."enum_apps_component" ADD VALUE 'db-selector' BEFORE 'placeholder';
  ALTER TYPE "public"."enum_apps_component" ADD VALUE 'firewall-translator' BEFORE 'placeholder';
  ALTER TYPE "public"."enum_apps_component" ADD VALUE 'iam-blueprint' BEFORE 'placeholder';
  ALTER TYPE "public"."enum_apps_component" ADD VALUE 'ir-playbooks' BEFORE 'placeholder';
  ALTER TYPE "public"."enum_apps_component" ADD VALUE 'integration-advisor' BEFORE 'placeholder';
  ALTER TYPE "public"."enum__apps_v_version_component" ADD VALUE 'cloud-selector' BEFORE 'placeholder';
  ALTER TYPE "public"."enum__apps_v_version_component" ADD VALUE 'db-selector' BEFORE 'placeholder';
  ALTER TYPE "public"."enum__apps_v_version_component" ADD VALUE 'firewall-translator' BEFORE 'placeholder';
  ALTER TYPE "public"."enum__apps_v_version_component" ADD VALUE 'iam-blueprint' BEFORE 'placeholder';
  ALTER TYPE "public"."enum__apps_v_version_component" ADD VALUE 'ir-playbooks' BEFORE 'placeholder';
  ALTER TYPE "public"."enum__apps_v_version_component" ADD VALUE 'integration-advisor' BEFORE 'placeholder';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "apps" ALTER COLUMN "component" SET DATA TYPE text;
  DROP TYPE "public"."enum_apps_component";
  CREATE TYPE "public"."enum_apps_component" AS ENUM('cidr-planner', 'log-sanitizer', 'cron-generator', 'config-formatter', 'copy-command-builder', 'sla-calculator', 'overlap-checker', 'email-auth-records', 'cert-toolkit', 'header-analyzer', 'security-headers', 'cloud-naming', 'm365-licences', 'llm-cost', 'powershell-builder', 'windows-errors', 'ca-planner', 'adr-generator', 'ha-dr-planner', 'well-architected', 'vmware-exit', 'tco-calc', 'compliance-mapper', 'jwt-decoder', 'regex-tester', 'hash-suite', 'timestamp-converter', 'password-generator', 'chmod-calculator', 'port-lookup', 'ipv6-planner', 'ldap-filter-builder', 'systemd-generator', 'raid-calculator', 'ups-estimator', 'cvss-calculator', 'backup-calculator', 'config-diff', 'egress-estimator', 'reservation-breakeven', 'vm-rightsizing', 'placeholder');
  ALTER TABLE "apps" ALTER COLUMN "component" SET DATA TYPE "public"."enum_apps_component" USING "component"::"public"."enum_apps_component";
  ALTER TABLE "_apps_v" ALTER COLUMN "version_component" SET DATA TYPE text;
  DROP TYPE "public"."enum__apps_v_version_component";
  CREATE TYPE "public"."enum__apps_v_version_component" AS ENUM('cidr-planner', 'log-sanitizer', 'cron-generator', 'config-formatter', 'copy-command-builder', 'sla-calculator', 'overlap-checker', 'email-auth-records', 'cert-toolkit', 'header-analyzer', 'security-headers', 'cloud-naming', 'm365-licences', 'llm-cost', 'powershell-builder', 'windows-errors', 'ca-planner', 'adr-generator', 'ha-dr-planner', 'well-architected', 'vmware-exit', 'tco-calc', 'compliance-mapper', 'jwt-decoder', 'regex-tester', 'hash-suite', 'timestamp-converter', 'password-generator', 'chmod-calculator', 'port-lookup', 'ipv6-planner', 'ldap-filter-builder', 'systemd-generator', 'raid-calculator', 'ups-estimator', 'cvss-calculator', 'backup-calculator', 'config-diff', 'egress-estimator', 'reservation-breakeven', 'vm-rightsizing', 'placeholder');
  ALTER TABLE "_apps_v" ALTER COLUMN "version_component" SET DATA TYPE "public"."enum__apps_v_version_component" USING "version_component"::"public"."enum__apps_v_version_component";`)
}
