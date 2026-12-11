/**
 * Tools other sites may embed with an <iframe> (competitive improvements §6).
 *
 * Allow-list, by registry component key. Only calculators, generators and reference lookups whose input isn't
 * sensitive: an embedding page could dress a tool up as something else, so anything that takes logs, headers,
 * tokens, passwords, hashes, tenant data or personal data stays off this list, as do tools that call outside
 * services (lookup/echo/AI). Add a tool here only after checking it meets that rule.
 */
export const EMBEDDABLE = new Set<string>([
  // Networking
  'cidr-planner',
  'overlap-checker',
  'ipv6-planner',
  'mtu-mss-calculator',
  'bandwidth-calculator',
  'latency-throughput-calculator',
  'route-summarisation-calculator',
  'dscp-qos-reference',
  'port-lookup',
  'packet-capture-filter-builder',
  'email-auth-records',
  'dns-record-generator',
  'link-budget-calculator',
  // Security (generators and scoring, no secrets in or out)
  'security-headers',
  'tls-config-generator',
  'cvss-calculator',
  // Sysadmin and DevOps generators
  'cron-generator',
  'chmod-calculator',
  'systemd-generator',
  'logrotate-generator',
  'gitignore-generator',
  'ldap-filter-builder',
  'fstab-mount-builder',
  'semver-range-tester',
  'uuid-ulid-tool',
  'timestamp-converter',
  'data-size-converter',
  'http-reference',
  'windows-event-id-lookup',
  'windows-errors',
  // Infrastructure and cloud calculators
  'sla-calculator',
  'slo-error-budget',
  'raid-calculator',
  'ups-estimator',
  'backup-calculator',
  'storage-iops-calculator',
  'power-cooling-calculator',
  'egress-estimator',
  'reservation-breakeven',
  'spot-savings-estimator',
  'hybrid-benefit-calculator',
  'dev-test-shutdown-savings',
  'vm-size-converter',
  'cloud-naming',
  'incident-priority-matrix',
  // IoT and AI calculators
  'lorawan-airtime',
  'iot-battery-calculator',
  'rf-link-budget',
  'llm-vram-calculator',
])

type EmbeddableApp = { appType?: string | null; component?: string | null; status?: string | null; processing?: string | null }

/** Live or beta, a coded tool on the allow-list, and running entirely in the browser. */
export function isEmbeddable(app: EmbeddableApp | null | undefined): boolean {
  if (!app || app.appType !== 'internal' || !app.component) return false
  if (app.status !== 'live' && app.status !== 'beta') return false
  if (app.processing && app.processing !== 'browser') return false
  return EMBEDDABLE.has(app.component)
}

export const EMBED_HEIGHTS = [560, 720, 900, 1100] as const
export const DEFAULT_EMBED_HEIGHT = 720

export function embedSnippet(origin: string, slug: string, name: string, height: number = DEFAULT_EMBED_HEIGHT): string {
  const h = Math.min(2000, Math.max(320, Math.round(height)))
  const title = name.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
  return `<iframe src="${origin}/embed/tools/${slug}" title="${title}" width="100%" height="${h}" style="max-width:100%;border:0" loading="lazy"></iframe>`
}
