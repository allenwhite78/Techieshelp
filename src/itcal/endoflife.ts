/**
 * IT Calendar: turn endoflife.date product files into ItEvents (handoff §4).
 *
 * Source: the endoflife.date repository's `products/*.md` front matter (MIT licence, attributed on the page and in
 * THIRD_PARTY_NOTICES.md). We read the repository from GitHub rather than the v1 API, which is still beta: the
 * front matter is what the API is built from, and its shape is pinned by the fixture tests in endoflife.test.ts.
 *
 * Only dates are taken, never wording. Which milestone a field means:
 * - `eoas` (end of active support)       → mainstream-end
 * - `eol` (end of security support)      → end-of-support
 * - `eoes` (end of extended support)     → esu-end
 * - `releaseDate` (only recent releases)  → ga
 * A field set to `true`/`false` instead of a date is skipped: it says "already ended" or "no date yet", not when.
 */
import { parse as parseYaml } from 'yaml'
import { slug, type Category, type ItEvent, type Milestone, type ProductInfo } from './model'

export type EolRelease = {
  releaseCycle: string | number
  releaseLabel?: string
  releaseDate?: string | Date
  eoas?: string | Date | boolean
  eol?: string | Date | boolean
  eoes?: string | Date | boolean
  link?: string | null
  /** Newest patch release of the cycle, used in some links. */
  latest?: string | number
  codename?: string
}
export type EolProduct = {
  /** File name without .md, e.g. windows-server. */
  name: string
  title: string
  category: string
  tags?: string
  permalink?: string
  versionCommand?: string
  releasePolicyLink?: string
  releaseLabel?: string
  releases: EolRelease[]
}

/** Read one product file's front matter. Returns undefined for a file that isn't a product page. */
export function parseProductFile(name: string, text: string): EolProduct | undefined {
  const m = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text)
  if (!m) return undefined
  // The site's YAML has `customFields` and other keys we ignore; dates parse as strings with this schema.
  const fm = parseYaml(m[1]!, { schema: 'core' }) as Record<string, unknown>
  if (!fm || typeof fm !== 'object' || !Array.isArray(fm.releases) || typeof fm.title !== 'string') return undefined
  return {
    name,
    title: fm.title,
    category: String(fm.category ?? '').trim(),
    tags: typeof fm.tags === 'string' ? fm.tags : undefined,
    permalink: typeof fm.permalink === 'string' ? fm.permalink : undefined,
    versionCommand: typeof fm.versionCommand === 'string' ? fm.versionCommand : undefined,
    releasePolicyLink: typeof fm.releasePolicyLink === 'string' ? fm.releasePolicyLink : undefined,
    releaseLabel: typeof fm.releaseLabel === 'string' ? fm.releaseLabel : undefined,
    releases: fm.releases as EolRelease[],
  }
}

/** endoflife.date categories we don't carry: consumer devices and generic standards. */
const SKIP_CATEGORIES = new Set(['device', 'standard'])

const VENDOR_BY_TAG: [string, string][] = [
  ['microsoft', 'Microsoft'], ['amazon', 'AWS'], ['google', 'Google'], ['oracle', 'Oracle'], ['red-hat', 'Red Hat'],
  ['vmware', 'Broadcom (VMware)'], ['apple', 'Apple'], ['ibm', 'IBM'], ['suse', 'SUSE'], ['atlassian', 'Atlassian'],
  ['hashicorp', 'HashiCorp'], ['elastic', 'Elastic'], ['progress', 'Progress'], ['veeam', 'Veeam'], ['nutanix', 'Nutanix'],
  ['proxmox', 'Proxmox'], ['palo-alto-networks', 'Palo Alto Networks'], ['cisco', 'Cisco'], ['stormshield', 'Stormshield'],
  ['jetbrains', 'JetBrains'], ['gitlab', 'GitLab'], ['sap', 'SAP'], ['veritas', 'Veritas'], ['zerto', 'Zerto'],
  ['sonarsource', 'SonarSource'], ['nvidia', 'NVIDIA'], ['meta', 'Meta'], ['alibaba', 'Alibaba Cloud'], ['apache', 'Apache'],
]

export function vendorOf(p: Pick<EolProduct, 'title' | 'tags'>): string {
  const tags = (p.tags ?? '').split(/\s+/)
  for (const [t, v] of VENDOR_BY_TAG) if (tags.includes(t)) return v
  const words = p.title.split(/\s+/)
  return words.length > 1 ? words[0]! : p.title
}

/** Per-product fixes where the rules below pick the wrong category (C2 can add to this). */
export const CATEGORY_OVERRIDES: Record<string, Category> = {
  msexchange: 'email',
  sharepoint: 'microsoft-365',
  office: 'microsoft-365',
  'visual-studio': 'dev-tools',
  'azure-devops-server': 'dev-tools',
  'windows-powershell': 'windows',
  android: 'devices',
  keycloak: 'identity',
  surface: 'devices',
  // C2 curation, 12 Dec 2026: products the tag rules put in the wrong place. Our own guide products first
  // (FortiGate's FortiOS, OPNsense, Kubernetes, Docker), then the rest of the imported catalogue by kind.
  // Firewalls, routers, load balancers, VPN, DNS and proxies.
  fortios: 'networking',
  opnsense: 'networking',
  'big-ip': 'networking',
  routeros: 'networking',
  openwrt: 'networking',
  openvpn: 'networking',
  'bind-9': 'networking',
  squid: 'networking',
  // Containers and orchestration.
  kubernetes: 'containers',
  'docker-engine': 'containers',
  containerd: 'containers',
  rancher: 'containers',
  'red-hat-openshift': 'containers',
  istio: 'containers',
  kiali: 'containers',
  calico: 'containers',
  nomad: 'containers',
  // Security tools.
  splunk: 'security',
  'pan-cortex-xdr': 'security',
  clamav: 'security',
  'hashicorp-vault': 'security',
  openbao: 'security',
  // Identity and access.
  authentik: 'identity',
  'ldap-account-manager': 'identity',
  teleport: 'identity',
  // Virtualisation and desktop virtualisation.
  virtualbox: 'virtualisation',
  'xcp-ng': 'virtualisation',
  'citrix-vad': 'virtualisation',
  'omnissa-horizon': 'virtualisation',
  // Frameworks and languages tagged by their sponsor (Spring under VMware, Angular and Go under Google).
  'spring-boot': 'runtimes',
  'spring-cloud': 'runtimes',
  'spring-framework': 'runtimes',
  'spring-security': 'runtimes',
  angular: 'runtimes',
  go: 'runtimes',
  // Build, CI/CD, source control and infrastructure as code.
  bazel: 'dev-tools',
  ansible: 'dev-tools',
  'ansible-core': 'dev-tools',
  'red-hat-ansible-automation-platform': 'dev-tools',
  terraform: 'dev-tools',
  opentofu: 'dev-tools',
  'hashicorp-packer': 'dev-tools',
  'chef-infra-client': 'dev-tools',
  'chef-infra-server': 'dev-tools',
  'chef-inspec': 'dev-tools',
  'chef-supermarket': 'dev-tools',
  'chef-workstation': 'dev-tools',
  puppet: 'dev-tools',
  salt: 'dev-tools',
  cfengine: 'dev-tools',
  jenkins: 'dev-tools',
  gitlab: 'dev-tools',
  'gitlab-runner': 'dev-tools',
  git: 'dev-tools',
  gerrit: 'dev-tools',
  forgejo: 'dev-tools',
  bitbucket: 'dev-tools',
  bamboo: 'dev-tools',
  artifactory: 'dev-tools',
  nexus: 'dev-tools',
  'sonarqube-community': 'dev-tools',
  'sonarqube-server': 'dev-tools',
  gradle: 'dev-tools',
  'apache-maven': 'dev-tools',
  // Mail servers.
  postfix: 'email',
  dovecot: 'email',
  exim: 'email',
  roundcube: 'email',
  pigeonhole: 'email',
  // Backup and BI.
  commvault: 'backup',
  looker: 'enterprise-apps',
  // C2 curation, 14 Dec 2026: monitoring and observability (the category arrived in #250).
  checkmk: 'monitoring',
  grafana: 'monitoring',
  'grafana-loki': 'monitoring',
  graylog: 'monitoring',
  icinga: 'monitoring',
  'icinga-web': 'monitoring',
  jaeger: 'monitoring',
  kibana: 'monitoring',
  logstash: 'monitoring',
  prometheus: 'monitoring',
  telegraf: 'monitoring',
  zabbix: 'monitoring',
  // Google's Container-Optimized OS is a Google Cloud image, not a device.
  cos: 'google-cloud',
}

export function categoryOf(p: Pick<EolProduct, 'name' | 'title' | 'category' | 'tags'>): Category {
  if (CATEGORY_OVERRIDES[p.name]) return CATEGORY_OVERRIDES[p.name]!
  const tags = new Set((p.tags ?? '').split(/\s+/))
  const has = (...t: string[]) => t.some((x) => tags.has(x))
  const title = p.title.toLowerCase()
  if (has('llm')) return 'ai'
  if (/windows server/.test(title)) return 'windows-server'
  if (has('windows') || /^microsoft windows/.test(title) || has('web-browser')) return 'windows'
  if (p.name.startsWith('azure-') || /\bazure\b/.test(title)) return 'azure'
  if (has('amazon')) return 'aws'
  if (has('google') && p.category !== 'os') return 'google-cloud'
  if (has('vmware', 'proxmox', 'nutanix')) return 'virtualisation'
  if (has('veeam', 'veritas', 'zerto')) return 'backup'
  if (has('palo-alto-networks', 'stormshield', 'cisco')) return 'networking'
  if (has('kubernetes', 'managed-kubernetes', 'cncf')) return 'containers'
  if (p.category === 'os') return has('linux-distribution', 'bsd-distribution', 'unix-distribution') || /linux/.test(title) ? 'linux' : 'devices'
  if (p.category === 'database' || has('database')) return 'databases'
  if (p.category === 'lang' || p.category === 'framework' || has('web-server')) return 'runtimes'
  if (p.category === 'service') return 'dev-tools'
  return 'enterprise-apps'
}

const asDate = (v: unknown): string | undefined => {
  if (v instanceof Date && !Number.isNaN(v.getTime())) return v.toISOString().slice(0, 10)
  return typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : undefined
}

/** endoflife.date's files hold Liquid templates: `{%if …%}…{%endif%}` blocks, then any other `{%…%}` or `{{…}}` tag. */
const stripLiquid = (s: string) => s.replace(/\{%-?\s*if\b[\s\S]*?\{%-?\s*endif\s*-?%\}/g, '').replace(/\{%[\s\S]*?%\}|\{\{[\s\S]*?\}\}/g, '')

/** The label endoflife.date shows for a cycle, without its __TOKENS__ or template code (codenames, LTS markers). */
export function cycleLabel(p: EolProduct, r: EolRelease): string {
  const cycle = String(r.releaseCycle)
  const tpl = r.releaseLabel ?? p.releaseLabel ?? '__RELEASE_CYCLE__'
  const label = stripLiquid(tpl).replace(/__RELEASE_CYCLE__/g, cycle).replace(/'?__[A-Z_]+__'?/g, '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()
  if (!label) return cycle
  // Drop leading words the product name already says: "Windows Server 2025" under "Microsoft Windows Server" → "2025".
  const titleWords = new Set(p.title.toLowerCase().split(/\s+/))
  const words = label.split(' ')
  while (words.length > 1 && titleWords.has(words[0]!.toLowerCase())) words.shift()
  return words.join(' ')
}

/**
 * A cycle's vendor link with endoflife.date's placeholders filled in: `__LATEST__`, `__RELEASE_CYCLE__`, `__CODENAME__`,
 * and the two Liquid filters its links use (`replace` and `split … last`). Undefined if anything is left unfilled, so a
 * broken link is never published.
 */
export function releaseLink(r: EolRelease): string | undefined {
  if (!r.link || !/^https:\/\//.test(r.link)) return undefined
  const values: Record<string, string | undefined> = { LATEST: r.latest === undefined ? undefined : String(r.latest), RELEASE_CYCLE: String(r.releaseCycle), CODENAME: r.codename?.toLowerCase() }
  const url = r.link
    .replace(/__([A-Z_]+?)__/g, (all, k: string) => values[k] ?? all)
    .replace(/\{\{\s*'([^']*)'\s*\|\s*replace:\s*'([^']*)'\s*,\s*'([^']*)'\s*\}\}/g, (_, v: string, a: string, b: string) => v.split(a).join(b))
    .replace(/\{\{\s*'([^']*)'\s*\|\s*split:\s*'([^']*)'\s*\|\s*last\s*\}\}/g, (_, v: string, a: string) => v.split(a).at(-1)!)
  return /__[A-Z_]+__|\{\{|\{%|\s/.test(url) ? undefined : url
}

export type ImportOptions = {
  /** Events before this date (YYYY-MM-DD) are left out: the archive starts here. */
  since: string
  /** GA dates are only kept from this date (YYYY-MM-DD): "major versions and GA only", recent ones. */
  gaSince: string
  /** YYYY-MM-DD the import ran: every imported event's last-checked date. */
  checkedOn: string
  /** The endoflife.date commit the files came from. */
  revision?: string
}

/** "Major versions and GA only" (handoff §2): a cycle like 2025, 24.04 LTS-style years, 9 or 9.0, not 9.3. */
export function isMajor(cycle: string): boolean {
  if (/^\d{4}(\.\d{1,2})?$/.test(cycle)) return true // 2025, 24.04 style year releases (Ubuntu) and 2025.1
  if (/^\d{2}\.04$/.test(cycle)) return true // Ubuntu-style 24.04 LTS
  return /^\d+(\.0)?$/.test(cycle)
}

const MILESTONES: [keyof EolRelease, Milestone][] = [['eoas', 'mainstream-end'], ['eol', 'end-of-support'], ['eoes', 'esu-end']]

/** One product's events and catalogue entry, or undefined if we don't carry the product. */
export function importProduct(p: EolProduct, o: ImportOptions): { product: ProductInfo; events: ItEvent[] } | undefined {
  if (SKIP_CATEGORIES.has(p.category)) return undefined
  const category = categoryOf(p)
  const vendor = vendorOf(p)
  const page = `https://endoflife.date/${(p.permalink ?? `/${p.name}`).replace(/^\//, '')}`
  const events: ItEvent[] = []
  const cycles: ProductInfo['cycles'] = []
  for (const r of p.releases) {
    const cycle = slug(String(r.releaseCycle))
    const label = cycleLabel(p, r)
    const vendorSource = releaseLink(r) ?? (p.releasePolicyLink && /^https:\/\//.test(p.releasePolicyLink) ? p.releasePolicyLink : undefined)
    const base = { product: p.name, cycle, vendor, category, precision: 'day' as const, source: page, vendorSource, lastChecked: o.checkedOn, origin: { type: 'imported' as const, feed: 'endoflife.date' as const, revision: o.revision } }
    // Vendors' own policy pages make a date confirmed; without one it's still the vendor's date, but unlinked.
    const certainty = vendorSource ? ('confirmed' as const) : ('announced' as const)
    let kept = false
    const ga = asDate(r.releaseDate)
    if (ga && ga >= o.gaSince && isMajor(String(r.releaseCycle))) { events.push({ ...base, id: `${p.name}/${cycle}/ga`, kind: 'arrives', milestone: 'ga', date: ga, certainty }); kept = true }
    const seen = new Set<string>()
    for (const [field, milestone] of MILESTONES) {
      const d = asDate(r[field])
      if (!d || d < o.since) continue
      // eoas and eol are often the same day (no extended phase): show it once, as end of support.
      if (milestone === 'mainstream-end' && d === asDate(r.eol)) continue
      if (seen.has(`${milestone}`)) continue
      seen.add(milestone)
      events.push({ ...base, id: `${p.name}/${cycle}/${milestone}`, kind: 'ends', milestone, date: d, certainty })
      kept = true
    }
    if (kept) cycles.push({ id: cycle, label })
  }
  if (!events.length) return undefined
  return { product: { id: p.name, name: p.title, vendor, category, cycles, versionCommand: p.versionCommand, eolPage: page }, events }
}

export function importAll(products: EolProduct[], o: ImportOptions): { products: ProductInfo[]; events: ItEvent[] } {
  const out = { products: [] as ProductInfo[], events: [] as ItEvent[] }
  for (const p of [...products].sort((a, b) => a.name.localeCompare(b.name))) {
    const r = importProduct(p, o)
    if (!r) continue
    out.products.push(r.product)
    out.events.push(...r.events)
  }
  out.events.sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id))
  return out
}
