/**
 * Which site tools are available to AI agents through the MCP server, and why the others aren't yet.
 * Every live or beta tool must be in exactly one place (src/mcp/coverage.test.ts enforces this):
 *   1. MCP_TOOLS in ./tools.ts: available now;
 *   2. MCP_EXCLUDED here, with the reason it can't work as an MCP tool;
 *   3. MCP_BACKLOG here: suitable, not added yet. This list may only shrink: a NEW tool must ship with an
 *      MCP entry or an exclusion reason (APP_PRINCIPLES Definition of Done).
 */

export const MCP_EXCLUDED: Record<string, string> = {
  'dns-lookup': 'Queries public DNS over the network; the MCP server promises no network calls (an opt-in lookup pack may follow).',
  'dns-propagation-checker': 'Queries public DNS over the network.',
  'reverse-dns-checker': 'Queries public DNS over the network.',
  'rdap-lookup': 'Queries registries over the network.',
  'domain-health-check': 'Queries public DNS, RIPEstat and the domain’s own website over the network; the MCP server promises no network calls.',
  'whats-my-ip': 'Needs our server to see the caller’s connection.',
  'local-log-explainer': 'Runs an AI model on the GPU in the browser (WebGPU); an agent is already an AI model.',
  'local-speech-to-text': 'Runs an AI model and the microphone in the browser.',
  'semantic-search-playground': 'Runs an embedding model in the browser (WebGPU).',
  'local-pii-detector': 'Runs an AI model in the browser (WebGPU).',
  'web-serial-terminal': 'Needs the browser’s Web Serial API and a connected device.',
  'ble-explorer': 'Needs the browser’s Web Bluetooth API and a nearby device.',
  'architecture-diagram-generator': 'A visual editor; text exports (Mermaid, ArchiMate exchange) will come with Diagram Studio.',
  'it-deadline-calendar': 'A dated list to browse and export to a calendar; an assistant can read the same dates from the page or its Markdown version.',
  'archimate-4-converter': 'Reads whole model files with the browser’s XML parser; the MCP package has no XML parser and models are too large to pass as tool arguments.',
}

/** Suitable for MCP and not added yet: added in batches. Never add new tools here. */
export const MCP_BACKLOG: string[] = [
  'cloud-service-selector', 'ha-dr-planner', 'database-storage-selector', 'integration-pattern-advisor', 'iam-blueprint-generator', 'adr-generator',
  'cloud-naming-generator', 'well-architected-checklist', 'email-header-analyzer', 'ssl-certificate-csr-toolkit', 'security-header-builder',
  'incident-response-playbooks', 'compliance-readiness-mapper', 'firewall-rule-translator', 'robocopy-rsync-builder', 'powershell-admin-builder', 'systemd-unit-generator', 'backup-retention-calculator', 'ups-runtime-estimator',
  'vm-rightsizing-calculator', 'json-yaml-formatter', 'password-key-generator', 'm365-license-matrix', 'conditional-access-planner',
  'vmware-exit-calculator', 'cloud-vs-onprem-tco', 'llm-cost-estimator', 'reservation-breakeven', 'egress-cost-estimator', 'raci-matrix-builder',
  'capacity-planner', 'migration-wave-planner', 'raid-log-generator', 'phishing-triage-checklist', 'security-policy-generator', 'wifi-planner', 'gpo-intune-mapper', 'logrotate-generator', 'linux-acl-builder',
  'iac-snippet-generator', 'kubernetes-yaml-generator', 'docker-compose-builder', 'vm-size-converter', 'teams-policy-comparer', 'sharepoint-permission-planner',
  'mail-flow-troubleshooter', 'intune-compliance-baseline', 'copilot-readiness-checklist', 'm365-governance-generator', 'tag-strategy-builder',
  'idle-resource-finder', 'k8s-cost-estimator', 'budget-alert-generator', 'saas-spend-tracker', 'decision-matrix', 'nfr-builder',
  'tech-debt-register', 'architecture-principles', 'hld-generator', 'tls-config-generator', 'vendor-security-questionnaire',
  'dpia-screening', 'jml-access-checklist', 'vpn-tunnel-builder', 'packet-capture-filter-builder', 'reverse-proxy-generator', 'sudoers-builder',
  'ssh-config-builder', 'powershell-bash-translator', 'fstab-mount-builder', 'rack-elevation-planner', 'link-budget-calculator',
  'ansible-snippet-generator', 'load-balancer-health-check-planner', 'cicd-pipeline-generator', 'jq-playground', 'dockerfile-generator',
  'entra-role-finder', 'graph-permission-finder', 'purview-label-planner', 'mailbox-type-chooser', 'windows11-readiness', 'dev-test-shutdown-savings',
  'hybrid-benefit-calculator', 'storage-lifecycle-savings', 'spot-savings-estimator', 'unit-economics-calculator', 'llm-vram-calculator',
  'rag-planner', 'token-counter', 'ai-model-selector', 'ai-roi-calculator', 'agent-instructions-builder', 'mcp-config-builder', 'it-prompt-library',
  'tool-schema-builder', 'ai-acceptable-use-policy', 'eu-ai-act-classifier', 'ai-vendor-questionnaire', 'prompt-injection-tests', 'ai-paste-redactor',
  'iot-battery-calculator', 'lorawan-airtime', 'rf-link-budget', 'iot-data-volume', 'iot-platform-cost', 'iot-protocol-selector',
  'mqtt-topic-designer', 'home-assistant-yaml', 'esphome-builder', 'iot-provisioning-helper', 'modbus-decoder', 'ot-segmentation-planner',
  'psti-readiness', 'data-contract-generator', 'schema-converter', 'query-cost-estimator', 'partitioning-planner', 'data-pattern-advisor',
  'data-quality-rules', 'data-product-canvas', 'data-retention-planner', 'integration-retry-builder', 'file-format-comparer',
  'incident-priority-matrix', 'incident-comms-builder', 'change-risk-assessment', 'postmortem-generator', 'oncall-rota-planner', 'kb-article-builder',
  'sla-ola-builder', 'root-cause-worksheet', 'service-catalogue-entry', 'log-query-translator', 'alert-rule-builder', 'observability-cost',
  'golden-signals-dashboard', 'synthetic-check-planner', 'toil-roi-calculator', 'it-budget-planner', 'business-case-builder', 'it-strategy-on-a-page',
  'day-rate-salary-converter', 'cert-path-planner', 'skills-matrix', 'interview-question-bank', 'contract-renewal-calendar',
]

/** The backlog size when the MCP server launched; the test fails if the list grows. */
export const MCP_BACKLOG_MAX = 147
