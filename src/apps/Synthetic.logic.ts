/**
 * Synthetic check planner: endpoints, check types, frequency and locations give
 * monthly runs, time to detect, cost across platforms and example configs
 * (blackbox_exporter, k6, Datadog Terraform).
 */
import type { Source } from './kit/sources'

export const LAST_CHECKED = 'December 2026'
export const SOURCES: Source[] = [
  { label: 'Datadog: price list', url: 'https://www.datadoghq.com/pricing/list/' },
  { label: 'Grafana: Synthetic Monitoring pricing', url: 'https://grafana.com/docs/grafana-cloud/platform/pricing-and-usage/synthetic-monitoring/' },
  { label: 'Grafana: Grafana Cloud pricing', url: 'https://grafana.com/pricing/' },
  { label: 'New Relic: pricing', url: 'https://newrelic.com/info/pricing' },
  { label: 'AWS: Amazon CloudWatch pricing', url: 'https://aws.amazon.com/cloudwatch/pricing/' },
  { label: 'Microsoft: Azure Monitor pricing', url: 'https://azure.microsoft.com/en-us/pricing/details/monitor/' },
  { label: 'Prometheus: staleness', url: 'https://prometheus.io/docs/prometheus/latest/querying/basics/' },
]
export type Kind = 'http' | 'browser' | 'ssl' | 'dns' | 'tcp'
export const KINDS: Record<Kind, string> = { http: 'HTTP/API', browser: 'Browser journey', ssl: 'TLS certificate', dns: 'DNS', tcp: 'TCP port' }
export type Check = { name: string; target: string; kind: Kind; every: number; locations: number; critical: boolean; expect: string }
export type Plan = { checks: Check[]; failures: number; certDays: number }

export const EMPTY: Plan = { checks: [], failures: 2, certDays: 21 }
export const SAMPLE: Plan = {
  failures: 2, certDays: 21,
  checks: [
    { name: 'Homepage', target: 'https://www.contoso.example/', kind: 'http', every: 1, locations: 3, critical: true, expect: '200' },
    { name: 'Orders API health', target: 'https://api.contoso.example/health', kind: 'http', every: 1, locations: 3, critical: true, expect: '200' },
    { name: 'Sign in and checkout', target: 'https://www.contoso.example/login', kind: 'browser', every: 10, locations: 2, critical: true, expect: 'Order confirmed' },
    { name: 'Certificate', target: 'www.contoso.example:443', kind: 'ssl', every: 360, locations: 1, critical: false, expect: '' },
    { name: 'DNS', target: 'contoso.example', kind: 'dns', every: 5, locations: 2, critical: false, expect: '' },
    { name: 'SFTP', target: 'sftp.contoso.example:22', kind: 'tcp', every: 5, locations: 1, critical: false, expect: '' },
  ],
}

export const MONTH_MIN = 43200 // 30 days
export const runs = (c: Check) => Math.round((MONTH_MIN / Math.max(1, c.every)) * Math.max(1, c.locations))
export const isBrowser = (c: Check) => c.kind === 'browser'

export function totals(p: Plan) {
  const api = p.checks.filter((c) => !isBrowser(c)).reduce((s, c) => s + runs(c), 0)
  const browser = p.checks.filter(isBrowser).reduce((s, c) => s + runs(c), 0)
  return { api, browser, all: api + browser }
}

/** Worst-case minutes to alert: wait for the next run, then N consecutive failures. */
export const detect = (c: Check, failures: number) => c.every * Math.max(1, failures)

export type Quote = { name: string; total: number; detail: string; note: string; browser: boolean; plus?: string }
export const usd = (n: number) => (n < 10 ? `$${n.toFixed(2)}` : `$${Math.round(n).toLocaleString('en-US')}`)

export function quotes(p: Plan): Quote[] {
  const t = totals(p)
  return [
    { name: 'Datadog', total: (t.api / 1e4) * 5 + (t.browser / 1e3) * 12, detail: '$5 per 10k API runs, $12 per 1k browser runs', note: 'Annual-commit rates; on demand is $7.20 and $18.', browser: true },
    { name: 'Grafana Cloud', total: 19 + Math.max(0, t.api - 1e5) / 1e4 * 5 + Math.max(0, t.browser - 1e4) / 1e4 * 50, detail: '$19 platform; 100k API and 10k browser runs included, then $5 and $50 per 10k', note: 'Shares the Pro platform fee with metrics and logs. A run that lasts over a minute counts once for each minute started.', browser: true },
    { name: 'New Relic Standard', total: Math.max(0, t.all - 1e4) * 0.005, detail: '10k checks included, then $0.005 a check', note: 'Plus data ingest and users. Simple ping monitors are free and don’t count, so HTTP checks can cost less.', browser: true, plus: 'users' },
    { name: 'New Relic Pro', total: Math.max(0, t.all - 1e6) * 0.005, detail: '1 million checks included, then $0.005 a check', note: 'Pro users cost more than Standard ones, and are extra here.', browser: true, plus: 'users' },
    { name: 'CloudWatch Synthetics', total: Math.max(0, t.all - 100) * 0.0012, detail: '$0.0012 a canary run after 100 free', note: 'US East rate. Each run also bills Lambda, logs, S3 and any alarms.', browser: true },
    { name: 'Azure standard tests', total: t.api * 0.0005, detail: '$0.0005 per standard test run in East US (HTTP only)', note: 'About $0.0006 in UK South. Browser journeys need Playwright testing or another tool.', browser: false },
    { name: 'Self-hosted blackbox_exporter', total: 0, detail: 'Prometheus and blackbox_exporter on your own servers', note: 'Free software; you run the probes, so place them outside your own network.', browser: false },
  ]
}

export type Advice = { level: 'ok' | 'warn' | 'info'; text: string }

export function checks(p: Plan): Advice[] {
  const out: Advice[] = []
  if (!p.checks.length) return [{ level: 'info', text: 'Add the endpoints and journeys that matter to users, or load the sample.' }]
  for (const c of p.checks) {
    const name = c.name || c.target
    if (c.critical && c.locations < 2) out.push({ level: 'warn', text: `${name}: one location. A single probe’s network blip looks like an outage; use two or three and alert when most fail.` })
    if (c.critical && c.every > 5) out.push({ level: c.kind === 'browser' ? 'info' : 'warn', text: `${name}: every ${c.every} minutes means an outage can run ${detect(c, p.failures)} minutes before anyone hears.${c.kind === 'browser' ? ' Pair it with a 1-minute HTTP check on the same path.' : ''}` })
    if (c.kind === 'browser' && c.every < 5) out.push({ level: 'info', text: `${name}: browser checks every ${c.every} minute${c.every === 1 ? '' : 's'} are expensive (${runs(c).toLocaleString()} runs a month). Every 5 to 15 minutes is usual.` })
    if (/[?&](token|key|sig|password|apikey)=/i.test(c.target) || /\/\/[^/]+:[^/]+@/.test(c.target)) out.push({ level: 'warn', text: `${name}: the URL contains a credential. Use the tool’s secret store and send it as a header.` })
    if (c.kind === 'http' && !c.expect.trim()) out.push({ level: 'info', text: `${name}: no expected status or text. A 200 error page passes a status-only check; check for text that only appears when it works.` })
    if (c.kind === 'ssl' && c.every > 1440) out.push({ level: 'info', text: `${name}: check certificates at least daily.` })
    if (/^http:\/\//i.test(c.target)) out.push({ level: 'info', text: `${name}: plain HTTP. Check the HTTPS URL that users actually reach, and that HTTP redirects to it.` })
  }
  if (!p.checks.some((c) => c.kind === 'ssl')) out.push({ level: 'warn', text: `No certificate check. Expired certificates cause some of the most avoidable outages; alert ${p.certDays} days before expiry.` })
  if (!p.checks.some((c) => c.kind === 'browser') && p.checks.some((c) => c.critical)) out.push({ level: 'info', text: 'No user journey. Health endpoints can be green while sign-in or checkout is broken; script the most valuable journey.' })
  if (p.failures > 3) out.push({ level: 'info', text: `${p.failures} consecutive failures before alerting slows detection. Two, from more than one location, filters most noise.` })
  if (p.certDays < 14) out.push({ level: 'warn', text: `${p.certDays} days’ warning before certificate expiry leaves little time for a manual renewal or a stuck automated one.` })
  if (!out.some((a) => a.level === 'warn')) out.unshift({ level: 'ok', text: `${p.checks.length} checks from ${Math.max(...p.checks.map((c) => c.locations))} location${Math.max(...p.checks.map((c) => c.locations)) === 1 ? '' : 's'}, with certificates and a user journey covered.` })
  return out
}

// ---------- Configs ----------

const host = (t: string) => t.replace(/^[a-z]+:\/\//i, '').replace(/\/.*$/, '')
/**
 * Prometheus forgets a sample after 5 minutes, so a probe scraped less often than that has gaps and its alerts
 * reset. Slower checks are scraped every 2 minutes: probes are cheap, and it's the rate Prometheus' developers advise.
 */
const MAX_SCRAPE = 2
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'check'

export function blackbox(p: Plan): string {
  const groups: Record<string, string[]> = { http_2xx: [], tls_cert: [], dns_a: [], tcp_connect: [] }
  for (const c of p.checks) {
    if (c.kind === 'http') groups.http_2xx.push(c.target)
    if (c.kind === 'ssl') groups.tls_cert.push(c.target.includes(':') ? c.target : `${c.target}:443`)
    if (c.kind === 'dns') groups.dns_a.push(c.target)
    if (c.kind === 'tcp') groups.tcp_connect.push(c.target)
  }
  const browserNote = p.checks.some(isBrowser) ? '\n# Browser journeys need a real browser: see the k6 output.' : ''
  const scrape = Object.entries(groups).filter(([, t]) => t.length).map(([mod, t]) => {
    const every = Math.min(...p.checks.filter((c) => (mod === 'http_2xx' ? c.kind === 'http' : mod === 'tls_cert' ? c.kind === 'ssl' : mod === 'dns_a' ? c.kind === 'dns' : c.kind === 'tcp')).map((c) => c.every))
    return `  - job_name: blackbox_${mod}
    metrics_path: /probe
    scrape_interval: ${Math.min(every, MAX_SCRAPE)}m${every > MAX_SCRAPE ? `  # planned every ${every}m; Prometheus loses samples older than 5m, so alerts need this or faster` : ''}
    params:
      module: [${mod}]
    static_configs:
      - targets:
${t.map((x) => `          - ${mod === 'dns_a' ? '1.1.1.1' : x}${mod === 'dns_a' ? `  # resolver; query name set in the module (${x})` : ''}`).join('\n')}
    relabel_configs:
      - source_labels: [__address__]
        target_label: __param_target
      - source_labels: [__param_target]
        target_label: instance
      - target_label: __address__
        replacement: blackbox-exporter:9115`
  }).join('\n')
  const dnsName = p.checks.find((c) => c.kind === 'dns')?.target ?? 'example.com'
  return `# blackbox.yml${browserNote}
modules:
  http_2xx:
    prober: http
    timeout: 10s
    http:
      preferred_ip_protocol: ip4
      valid_status_codes: []  # defaults to 2xx
      fail_if_not_ssl: true
  tls_cert:
    prober: tcp
    timeout: 10s
    tcp:
      tls: true
  dns_a:
    prober: dns
    dns:
      query_name: ${dnsName}
      query_type: A
  tcp_connect:
    prober: tcp
    timeout: 5s

# prometheus.yml (scrape_configs)
scrape_configs:
${scrape}

# Alert rules
groups:
  - name: synthetics
    rules:
      - alert: ProbeFailing
        expr: probe_success == 0
        for: ${Math.max(1, p.failures)}m
        labels: { severity: page }
        annotations: { summary: "{{ $labels.instance }} is failing its synthetic check" }
      - alert: CertificateExpiringSoon
        expr: (probe_ssl_earliest_cert_expiry - time()) / 86400 < ${p.certDays}
        labels: { severity: ticket }
        annotations: { summary: "Certificate for {{ $labels.instance }} expires in under ${p.certDays} days" }
`
}

export function k6(p: Plan): string {
  const http = p.checks.filter((c) => c.kind === 'http')
  const br = p.checks.filter(isBrowser)
  return `// k6 script: run locally with \`k6 run checks.js\`, or as Grafana Cloud scripted and browser checks.
import http from 'k6/http'
import { check } from 'k6'
${br.length ? "import { browser } from 'k6/browser'\n" : ''}
export const options = {
  scenarios: {
    api: { executor: 'shared-iterations', exec: 'api', vus: 1, iterations: 1 },${br.length ? "\n    ui: { executor: 'shared-iterations', exec: 'ui', vus: 1, iterations: 1, options: { browser: { type: 'chromium' } } }," : ''}
  },
  thresholds: { checks: ['rate==1'] },
}

export function api() {
${http.map((c) => `  {
    const res = http.get('${c.target}', { timeout: '10s', tags: { name: '${c.name.replace(/'/g, '')}' } })
    check(res, {
      '${c.name.replace(/'/g, '')} status': (r) => r.status === ${/^\d{3}$/.test(c.expect.trim()) ? c.expect.trim() : 200},${c.expect.trim() && !/^\d{3}$/.test(c.expect.trim()) ? `\n      '${c.name.replace(/'/g, '')} content': (r) => r.body.includes('${c.expect.replace(/'/g, "\\'")}'),` : ''}
    })
  }`).join('\n') || '  // no HTTP checks'}
}
${br.map((c) => `
export async function ui() {
  const page = await browser.newPage()
  try {
    await page.goto('${c.target}')
    // Replace these steps with your journey; keep credentials in environment variables.
    await page.locator('input[name="email"]').fill(__ENV.TEST_USER)
    await page.locator('input[name="password"]').fill(__ENV.TEST_PASSWORD)
    await page.locator('button[type="submit"]').click()
    await page.waitForLoadState('networkidle')
    const ok = (await page.content()).includes('${c.expect.replace(/'/g, "\\'") || 'Welcome'}')
    check(ok, { '${c.name.replace(/'/g, '')}': (v) => v })
  } finally {
    await page.close()
  }
}`).slice(0, 1).join('') /* one journey per script */}
`
}

export function datadog(p: Plan): string {
  return p.checks.map((c) => {
    const n = slug(c.name)
    const locs = ['aws:eu-west-2', 'aws:eu-central-1', 'aws:us-east-1', 'aws:ap-southeast-2', 'azure:eastus'].slice(0, Math.max(1, Math.min(5, c.locations)))
    const opts = `  options_list {
    tick_every = ${c.every * 60}
    min_location_failed = ${Math.min(c.locations, Math.max(1, Math.ceil(c.locations / 2)))}
    retry {
      count    = ${Math.max(0, p.failures - 1)}
      interval = 30000
    }
    monitor_options {
      renotify_interval = 120
    }
  }`
    if (c.kind === 'browser') return `resource "datadog_synthetics_test" "${n}" {
  name      = "${c.name}"
  type      = "browser"
  status    = "live"
  locations = ${JSON.stringify(locs)}
  message   = "${c.name} journey is failing @slack-ops"
  request_definition {
    method = "GET"
    url    = "${c.target}"
  }
  device_ids = ["chrome.laptop_large"]
  # Record the steps in the Datadog recorder, then export them here as browser_step blocks.
${opts}
}`
    const sub = c.kind === 'ssl' ? 'ssl' : c.kind === 'dns' ? 'dns' : c.kind === 'tcp' ? 'tcp' : 'http'
    const [h, port] = host(c.target).split(':')
    const req = sub === 'http' ? `    method = "GET"\n    url    = "${c.target}"\n    timeout = 10` : sub === 'dns' ? `    host = "${h}"` : `    host = "${h}"\n    port = ${port || (sub === 'ssl' ? 443 : 22)}`
    const asserts = sub === 'http' ? `  assertion {
    type     = "statusCode"
    operator = "is"
    target   = "${/^\d{3}$/.test(c.expect.trim()) ? c.expect.trim() : '200'}"
  }${c.expect.trim() && !/^\d{3}$/.test(c.expect.trim()) ? `\n  assertion {\n    type     = "body"\n    operator = "contains"\n    target   = "${c.expect}"\n  }` : ''}
  assertion {
    type     = "responseTime"
    operator = "lessThan"
    target   = "3000"
  }` : sub === 'ssl' ? `  assertion {
    type     = "certificate"
    operator = "isInMoreThan"
    target   = "${p.certDays}"
  }` : sub === 'dns' ? `  assertion {
    type     = "recordSome"
    operator = "is"
    property = "A"
    target   = ""   # expected IP address
  }` : `  assertion {
    type     = "responseTime"
    operator = "lessThan"
    target   = "2000"
  }`
    return `resource "datadog_synthetics_test" "${n}" {
  name      = "${c.name}"
  type      = "api"
  subtype   = "${sub}"
  status    = "live"
  locations = ${JSON.stringify(locs)}
  message   = "${c.name} is failing${c.critical ? ' @pagerduty' : ' @slack-ops'}"
  request_definition {
${req}
  }
${asserts}
${opts}
}`
  }).join('\n\n') + '\n'
}

export function csv(p: Plan): string {
  return ['Check,Type,Target,Every (min),Locations,Runs a month,Alerts within (min)', ...p.checks.map((c) => [c.name, KINDS[c.kind], c.target, c.every, c.locations, runs(c), detect(c, p.failures)].map((x) => (/[",]/.test(String(x)) ? `"${String(x).replace(/"/g, '""')}"` : x)).join(','))].join('\n') + '\n'
}
