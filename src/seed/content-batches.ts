/**
 * Named batches of tools whose seed copy was rewritten in a content pass (R3 in
 * claude/build-handoff-seo-ai-retrofit.md). `SYNC_FORCE_CONTENT=batch:r3-1 npm run sync:tools`
 * refreshes just these tools' summary, features, how-to, FAQs and SEO title and description
 * from the seed files, overwriting admin edits to those fields for these tools only.
 */
export const CONTENT_BATCHES: Record<string, string[]> = {
  'r3-1': [
    'address-overlap-checker', 'adr-generator', 'agent-instructions-builder', 'ai-acceptable-use-policy', 'ai-model-selector',
    'ai-paste-redactor', 'ai-roi-calculator', 'ai-vendor-questionnaire', 'alert-rule-builder', 'ansible-snippet-generator',
    'architecture-diagram-generator', 'architecture-principles', 'backup-retention-calculator', 'bandwidth-calculator', 'budget-alert-generator',
    'business-case-builder', 'capacity-planner', 'cert-path-planner', 'change-risk-assessment', 'chmod-calculator',
    'cicd-pipeline-generator', 'cidr-subnet-planner', 'cloud-naming-generator', 'cloud-service-selector', 'cloud-vs-onprem-tco',
  ],
  'r3-2': [
    'compliance-readiness-mapper', 'conditional-access-planner', 'config-diff', 'contract-renewal-calendar', 'copilot-readiness-checklist',
    'cron-task-generator', 'cvss-calculator', 'data-contract-generator', 'data-pattern-advisor', 'data-product-canvas',
    'data-quality-rules', 'data-retention-planner', 'data-size-converter', 'database-storage-selector', 'day-rate-salary-converter',
    'decision-matrix', 'dev-test-shutdown-savings', 'dns-record-generator', 'docker-compose-builder', 'dockerfile-generator',
    'dpia-screening', 'dscp-qos-reference', 'egress-cost-estimator', 'email-auth-record-generator', 'email-header-analyzer',
  ],
  'r3-3': [
    'ble-explorer', 'entra-role-finder', 'esphome-builder', 'eu-ai-act-classifier', 'file-format-comparer',
    'firewall-rule-translator', 'fstab-mount-builder', 'gitignore-generator', 'golden-signals-dashboard', 'gpo-intune-mapper',
    'graph-permission-finder', 'ha-dr-planner', 'hash-encoding-suite', 'hld-generator', 'home-assistant-yaml',
    'http-reference', 'hybrid-benefit-calculator', 'iac-snippet-generator', 'iam-blueprint-generator', 'idle-resource-finder',
    'incident-comms-builder', 'incident-priority-matrix', 'incident-response-playbooks', 'integration-pattern-advisor', 'integration-retry-builder',
    'interview-question-bank', 'intune-compliance-baseline', 'ioc-extractor', 'iot-battery-calculator', 'iot-data-volume',
    'iot-platform-cost', 'iot-protocol-selector', 'iot-provisioning-helper', 'ipv6-planner', 'it-budget-planner',
    'it-prompt-library', 'it-strategy-on-a-page', 'jml-access-checklist', 'jq-playground', 'json-yaml-formatter',
    'jwt-decoder', 'k8s-cost-estimator', 'kb-article-builder', 'kubernetes-yaml-generator', 'latency-throughput-calculator',
    'ldap-filter-builder', 'link-budget-calculator', 'linux-acl-builder', 'llm-cost-estimator', 'llm-vram-calculator',
    'load-balancer-health-check-planner', 'local-log-explainer', 'local-pii-detector', 'local-speech-to-text', 'log-query-translator',
    'log-sanitizer', 'logrotate-generator', 'lorawan-airtime', 'm365-governance-generator', 'm365-license-matrix',
    'mail-flow-troubleshooter', 'mailbox-type-chooser', 'mcp-config-builder', 'migration-wave-planner', 'modbus-decoder',
    'mqtt-topic-designer', 'mtu-mss-calculator', 'nfr-builder', 'observability-cost', 'oncall-rota-planner',
    'ot-segmentation-planner', 'packet-capture-filter-builder', 'partitioning-planner', 'password-key-generator', 'password-policy-checker',
    'phishing-triage-checklist', 'port-lookup', 'postmortem-generator', 'power-cooling-calculator', 'powershell-admin-builder',
    'powershell-bash-translator', 'prompt-injection-tests', 'psti-readiness', 'purview-label-planner', 'query-cost-estimator',
    'raci-matrix-builder', 'rack-elevation-planner', 'rag-planner', 'raid-calculator', 'raid-log-generator',
    'regex-tester', 'reservation-breakeven', 'reverse-proxy-generator', 'rf-link-budget', 'robocopy-rsync-builder',
    'root-cause-worksheet', 'route-summarisation-calculator', 'saas-spend-tracker', 'schema-converter', 'secrets-scanner',
    'security-header-builder', 'security-policy-generator', 'semantic-search-playground', 'semver-range-tester', 'service-catalogue-entry',
    'sharepoint-permission-planner', 'skills-matrix', 'sla-downtime-calculator', 'sla-ola-builder', 'slo-error-budget',
    'spot-savings-estimator', 'sql-formatter', 'ssh-config-builder', 'ssl-certificate-csr-toolkit', 'storage-iops-calculator',
    'storage-lifecycle-savings', 'sudoers-builder', 'synthetic-check-planner', 'systemd-unit-generator', 'tag-strategy-builder',
    'teams-policy-comparer', 'tech-debt-register', 'timestamp-converter', 'tls-config-generator', 'toil-roi-calculator',
    'token-counter', 'tool-schema-builder', 'unit-economics-calculator', 'ups-runtime-estimator', 'uuid-ulid-tool',
    'vendor-security-questionnaire', 'vm-rightsizing-calculator', 'vm-size-converter', 'vmware-exit-calculator', 'vpn-tunnel-builder',
    'web-serial-terminal', 'well-architected-checklist', 'wifi-planner', 'windows-error-translator', 'windows-event-id-lookup',
    'windows11-readiness',
  ],
}

/** Expand a SYNC_FORCE_CONTENT value ("1", "slug-a,slug-b", "batch:r3-1", or a mix) into a test. */
export function forcedFrom(env: string): (slug: string) => boolean {
  const parts = env.split(',').map((x) => x.trim()).filter(Boolean)
  if (parts.includes('1')) return () => true
  const slugs = new Set(parts.flatMap((p) => (p.startsWith('batch:') ? (CONTENT_BATCHES[p.slice(6)] ?? []) : [p])))
  return (slug) => slugs.has(slug)
}
