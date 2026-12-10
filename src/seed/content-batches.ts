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
}

/** Expand a SYNC_FORCE_CONTENT value ("1", "slug-a,slug-b", "batch:r3-1", or a mix) into a test. */
export function forcedFrom(env: string): (slug: string) => boolean {
  const parts = env.split(',').map((x) => x.trim()).filter(Boolean)
  if (parts.includes('1')) return () => true
  const slugs = new Set(parts.flatMap((p) => (p.startsWith('batch:') ? (CONTENT_BATCHES[p.slice(6)] ?? []) : [p])))
  return (slug) => slugs.has(slug)
}
