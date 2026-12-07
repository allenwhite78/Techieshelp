import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_apps_component" ADD VALUE 'llm-vram-calculator' BEFORE 'placeholder';
  ALTER TYPE "public"."enum_apps_component" ADD VALUE 'lorawan-airtime' BEFORE 'placeholder';
  ALTER TYPE "public"."enum_apps_component" ADD VALUE 'schema-converter' BEFORE 'placeholder';
  ALTER TYPE "public"."enum_apps_component" ADD VALUE 'incident-priority-matrix' BEFORE 'placeholder';
  ALTER TYPE "public"."enum_apps_component" ADD VALUE 'slo-error-budget' BEFORE 'placeholder';
  ALTER TYPE "public"."enum_apps_component" ADD VALUE 'business-case-builder' BEFORE 'placeholder';
  ALTER TYPE "public"."enum_apps_wave" ADD VALUE '7';
  ALTER TYPE "public"."enum_apps_wave" ADD VALUE '8';
  ALTER TYPE "public"."enum_apps_wave" ADD VALUE '9';
  ALTER TYPE "public"."enum__apps_v_version_component" ADD VALUE 'llm-vram-calculator' BEFORE 'placeholder';
  ALTER TYPE "public"."enum__apps_v_version_component" ADD VALUE 'lorawan-airtime' BEFORE 'placeholder';
  ALTER TYPE "public"."enum__apps_v_version_component" ADD VALUE 'schema-converter' BEFORE 'placeholder';
  ALTER TYPE "public"."enum__apps_v_version_component" ADD VALUE 'incident-priority-matrix' BEFORE 'placeholder';
  ALTER TYPE "public"."enum__apps_v_version_component" ADD VALUE 'slo-error-budget' BEFORE 'placeholder';
  ALTER TYPE "public"."enum__apps_v_version_component" ADD VALUE 'business-case-builder' BEFORE 'placeholder';
  ALTER TYPE "public"."enum__apps_v_version_wave" ADD VALUE '7';
  ALTER TYPE "public"."enum__apps_v_version_wave" ADD VALUE '8';
  ALTER TYPE "public"."enum__apps_v_version_wave" ADD VALUE '9';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "apps" ALTER COLUMN "component" SET DATA TYPE text;
  DROP TYPE "public"."enum_apps_component";
  CREATE TYPE "public"."enum_apps_component" AS ENUM('cidr-planner', 'log-sanitizer', 'cron-generator', 'config-formatter', 'copy-command-builder', 'sla-calculator', 'overlap-checker', 'email-auth-records', 'cert-toolkit', 'header-analyzer', 'security-headers', 'cloud-naming', 'm365-licences', 'llm-cost', 'powershell-builder', 'windows-errors', 'ca-planner', 'adr-generator', 'ha-dr-planner', 'well-architected', 'vmware-exit', 'tco-calc', 'compliance-mapper', 'jwt-decoder', 'regex-tester', 'hash-suite', 'timestamp-converter', 'password-generator', 'chmod-calculator', 'port-lookup', 'ipv6-planner', 'ldap-filter-builder', 'systemd-generator', 'raid-calculator', 'ups-estimator', 'cvss-calculator', 'backup-calculator', 'config-diff', 'egress-estimator', 'reservation-breakeven', 'vm-rightsizing', 'cloud-selector', 'db-selector', 'firewall-translator', 'iam-blueprint', 'ir-playbooks', 'integration-advisor', 'ioc-extractor', 'mtu-mss-calculator', 'bandwidth-calculator', 'uuid-ulid-tool', 'http-reference', 'kubernetes-yaml-generator', 'docker-compose-builder', 'dns-record-generator', 'windows-event-id-lookup', 'logrotate-generator', 'linux-acl-builder', 'gitignore-generator', 'password-policy-checker', 'phishing-triage-checklist', 'storage-iops-calculator', 'power-cooling-calculator', 'capacity-planner', 'raci-matrix-builder', 'iac-snippet-generator', 'intune-compliance-baseline', 'copilot-readiness-checklist', 'm365-governance-generator', 'tag-strategy-builder', 'budget-alert-generator', 'data-size-converter', 'dev-test-shutdown-savings', 'latency-throughput-calculator', 'route-summarisation-calculator', 'dscp-qos-reference', 'semver-range-tester', 'decision-matrix', 'tls-config-generator', 'secrets-scanner', 'packet-capture-filter-builder', 'vpn-tunnel-builder', 'reverse-proxy-generator', 'sudoers-builder', 'ssh-config-builder', 'fstab-mount-builder', 'powershell-bash-translator', 'nfr-builder', 'tech-debt-register', 'architecture-principles', 'hld-generator', 'rack-elevation-planner', 'link-budget-calculator', 'ansible-snippet-generator', 'load-balancer-health-check-planner', 'cicd-pipeline-generator', 'jq-playground', 'dockerfile-generator', 'entra-role-finder', 'graph-permission-finder', 'purview-label-planner', 'mailbox-type-chooser', 'windows11-readiness', 'hybrid-benefit-calculator', 'storage-lifecycle-savings', 'spot-savings-estimator', 'unit-economics-calculator', 'vendor-security-questionnaire', 'dpia-screening', 'jml-access-checklist', 'raid-log-generator', 'migration-wave-planner', 'vm-size-converter', 'idle-resource-finder', 'k8s-cost-estimator', 'saas-spend-tracker', 'security-policy-generator', 'gpo-intune-mapper', 'teams-policy-comparer', 'sharepoint-permission-planner', 'sql-formatter', 'wifi-planner', 'mail-flow-troubleshooter', 'architecture-diagram-generator', 'placeholder');
  ALTER TABLE "apps" ALTER COLUMN "component" SET DATA TYPE "public"."enum_apps_component" USING "component"::"public"."enum_apps_component";
  ALTER TABLE "apps" ALTER COLUMN "wave" SET DATA TYPE text;
  ALTER TABLE "apps" ALTER COLUMN "wave" SET DEFAULT '4'::text;
  DROP TYPE "public"."enum_apps_wave";
  CREATE TYPE "public"."enum_apps_wave" AS ENUM('1', '2', '3', '4', '5', '6');
  ALTER TABLE "apps" ALTER COLUMN "wave" SET DEFAULT '4'::"public"."enum_apps_wave";
  ALTER TABLE "apps" ALTER COLUMN "wave" SET DATA TYPE "public"."enum_apps_wave" USING "wave"::"public"."enum_apps_wave";
  ALTER TABLE "_apps_v" ALTER COLUMN "version_component" SET DATA TYPE text;
  DROP TYPE "public"."enum__apps_v_version_component";
  CREATE TYPE "public"."enum__apps_v_version_component" AS ENUM('cidr-planner', 'log-sanitizer', 'cron-generator', 'config-formatter', 'copy-command-builder', 'sla-calculator', 'overlap-checker', 'email-auth-records', 'cert-toolkit', 'header-analyzer', 'security-headers', 'cloud-naming', 'm365-licences', 'llm-cost', 'powershell-builder', 'windows-errors', 'ca-planner', 'adr-generator', 'ha-dr-planner', 'well-architected', 'vmware-exit', 'tco-calc', 'compliance-mapper', 'jwt-decoder', 'regex-tester', 'hash-suite', 'timestamp-converter', 'password-generator', 'chmod-calculator', 'port-lookup', 'ipv6-planner', 'ldap-filter-builder', 'systemd-generator', 'raid-calculator', 'ups-estimator', 'cvss-calculator', 'backup-calculator', 'config-diff', 'egress-estimator', 'reservation-breakeven', 'vm-rightsizing', 'cloud-selector', 'db-selector', 'firewall-translator', 'iam-blueprint', 'ir-playbooks', 'integration-advisor', 'ioc-extractor', 'mtu-mss-calculator', 'bandwidth-calculator', 'uuid-ulid-tool', 'http-reference', 'kubernetes-yaml-generator', 'docker-compose-builder', 'dns-record-generator', 'windows-event-id-lookup', 'logrotate-generator', 'linux-acl-builder', 'gitignore-generator', 'password-policy-checker', 'phishing-triage-checklist', 'storage-iops-calculator', 'power-cooling-calculator', 'capacity-planner', 'raci-matrix-builder', 'iac-snippet-generator', 'intune-compliance-baseline', 'copilot-readiness-checklist', 'm365-governance-generator', 'tag-strategy-builder', 'budget-alert-generator', 'data-size-converter', 'dev-test-shutdown-savings', 'latency-throughput-calculator', 'route-summarisation-calculator', 'dscp-qos-reference', 'semver-range-tester', 'decision-matrix', 'tls-config-generator', 'secrets-scanner', 'packet-capture-filter-builder', 'vpn-tunnel-builder', 'reverse-proxy-generator', 'sudoers-builder', 'ssh-config-builder', 'fstab-mount-builder', 'powershell-bash-translator', 'nfr-builder', 'tech-debt-register', 'architecture-principles', 'hld-generator', 'rack-elevation-planner', 'link-budget-calculator', 'ansible-snippet-generator', 'load-balancer-health-check-planner', 'cicd-pipeline-generator', 'jq-playground', 'dockerfile-generator', 'entra-role-finder', 'graph-permission-finder', 'purview-label-planner', 'mailbox-type-chooser', 'windows11-readiness', 'hybrid-benefit-calculator', 'storage-lifecycle-savings', 'spot-savings-estimator', 'unit-economics-calculator', 'vendor-security-questionnaire', 'dpia-screening', 'jml-access-checklist', 'raid-log-generator', 'migration-wave-planner', 'vm-size-converter', 'idle-resource-finder', 'k8s-cost-estimator', 'saas-spend-tracker', 'security-policy-generator', 'gpo-intune-mapper', 'teams-policy-comparer', 'sharepoint-permission-planner', 'sql-formatter', 'wifi-planner', 'mail-flow-troubleshooter', 'architecture-diagram-generator', 'placeholder');
  ALTER TABLE "_apps_v" ALTER COLUMN "version_component" SET DATA TYPE "public"."enum__apps_v_version_component" USING "version_component"::"public"."enum__apps_v_version_component";
  ALTER TABLE "_apps_v" ALTER COLUMN "version_wave" SET DATA TYPE text;
  ALTER TABLE "_apps_v" ALTER COLUMN "version_wave" SET DEFAULT '4'::text;
  DROP TYPE "public"."enum__apps_v_version_wave";
  CREATE TYPE "public"."enum__apps_v_version_wave" AS ENUM('1', '2', '3', '4', '5', '6');
  ALTER TABLE "_apps_v" ALTER COLUMN "version_wave" SET DEFAULT '4'::"public"."enum__apps_v_version_wave";
  ALTER TABLE "_apps_v" ALTER COLUMN "version_wave" SET DATA TYPE "public"."enum__apps_v_version_wave" USING "version_wave"::"public"."enum__apps_v_version_wave";`)
}
