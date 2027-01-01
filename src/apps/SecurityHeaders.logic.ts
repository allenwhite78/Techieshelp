/** Security Header & CSP Builder — pure logic. */
import type { Source } from './kit/sources'

export const LAST_CHECKED = 'January 2027'
export const STANDARDS = ['Content Security Policy Level 3', 'HSTS (RFC 6797)']
export const SOURCES: Source[] = [
  { label: 'MDN: Content-Security-Policy', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy' },
  { label: 'MDN: Permissions-Policy', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Permissions-Policy' },
  { label: 'W3C: Content Security Policy Level 3', url: 'https://www.w3.org/TR/CSP3/' },
  { label: 'RFC 6797: HSTS', url: 'https://www.rfc-editor.org/rfc/rfc6797' },
  { label: 'nginx: add_header', url: 'https://nginx.org/en/docs/http/ngx_http_headers_module.html' },
]

export type HeaderOpts = {
  hsts: boolean; hstsAge: number; hstsSub: boolean; hstsPreload: boolean
  csp: boolean; cspReportOnly: boolean
  scriptSrc: string; styleSrc: string; imgSrc: string; fontSrc: string; connectSrc: string; frameSrc: string
  unsafeInlineScripts: boolean; unsafeInlineStyles: boolean; unsafeEval: boolean
  frameAncestors: 'none' | 'self' | 'custom'; frameAncestorsList: string
  upgrade: boolean; reportUri: string
  referrer: string
  permissions: string // comma-separated features to disable
  xfo: 'DENY' | 'SAMEORIGIN' | 'off'
  coop: boolean; corp: 'off' | 'same-origin' | 'same-site'; coep: boolean
}

export const PERMISSION_FEATURES = ['camera', 'microphone', 'geolocation', 'payment', 'usb', 'serial', 'bluetooth', 'browsing-topics', 'display-capture', 'fullscreen']
export const REFERRER = ['strict-origin-when-cross-origin', 'no-referrer', 'same-origin', 'strict-origin', 'no-referrer-when-downgrade']

const hosts = (s: string) => s.split(/[\s,]+/).map((x) => x.trim()).filter(Boolean).map((x) => (/^(self|none|unsafe-|data:|blob:|https:|wss:|'|\*)/.test(x) ? (/^(self|none)$/.test(x) ? `'${x}'` : x) : x))

export function buildCsp(o: HeaderOpts): string {
  const d: string[] = ["default-src 'self'"]
  const src = (name: string, list: string, extra: string[] = []) => {
    const own = hosts(list)
    // 'none' only works alone: beside anything else, browsers ignore it
    const items = own.includes("'none'") && own.length === 1 && !extra.length ? own : [...new Set(["'self'", ...extra, ...own.filter((x) => x !== "'none'")])]
    d.push(`${name} ${items.join(' ')}`)
  }
  src('script-src', o.scriptSrc, [...(o.unsafeInlineScripts ? ["'unsafe-inline'"] : []), ...(o.unsafeEval ? ["'unsafe-eval'"] : [])])
  src('style-src', o.styleSrc, o.unsafeInlineStyles ? ["'unsafe-inline'"] : [])
  src('img-src', o.imgSrc)
  src('font-src', o.fontSrc)
  src('connect-src', o.connectSrc)
  if (o.frameSrc.trim()) src('frame-src', o.frameSrc)
  d.push("object-src 'none'", "base-uri 'self'", "form-action 'self'")
  d.push(`frame-ancestors ${o.frameAncestors === 'none' ? "'none'" : o.frameAncestors === 'self' ? "'self'" : ["'self'", ...hosts(o.frameAncestorsList)].join(' ')}`)
  // browsers ignore this one in a report-only policy, and log an error for it
  if (o.upgrade && !o.cspReportOnly) d.push('upgrade-insecure-requests')
  if (o.reportUri.trim()) d.push(`report-uri ${o.reportUri.trim()}`)
  return d.join('; ')
}

export function buildHeaders(o: HeaderOpts): { headers: [string, string][]; warnings: string[] } {
  const h: [string, string][] = []
  const w: string[] = []
  if (o.hsts) {
    h.push(['Strict-Transport-Security', `max-age=${o.hstsAge}${o.hstsSub ? '; includeSubDomains' : ''}${o.hstsPreload ? '; preload' : ''}`])
    if (o.hstsPreload && (!o.hstsSub || o.hstsAge < 31536000)) w.push('HSTS preload requires includeSubDomains and a max-age of at least 1 year (31536000)')
    if (o.hstsPreload) w.push('Preloading is hard to undo: every subdomain must support HTTPS before you submit to hstspreload.org')
  }
  if (o.csp) {
    h.push([o.cspReportOnly ? 'Content-Security-Policy-Report-Only' : 'Content-Security-Policy', buildCsp(o)])
    if (o.unsafeInlineScripts) w.push("'unsafe-inline' in script-src removes most of CSP’s protection against XSS. Prefer nonces or hashes")
    if (o.unsafeEval) w.push("'unsafe-eval' allows eval(): only enable it if a library genuinely needs it")
    if (o.cspReportOnly) w.push('Report-only mode logs violations but blocks nothing. Switch to enforcing once reports are clean')
    if (o.cspReportOnly && !o.reportUri.trim()) w.push('Report-only without a report URI only shows violations in the browser console')
  } else w.push('No Content-Security-Policy: it’s the strongest defence against cross-site scripting')
  h.push(['X-Content-Type-Options', 'nosniff'])
  h.push(['Referrer-Policy', o.referrer])
  const perms = o.permissions.split(',').map((x) => x.trim()).filter(Boolean)
  if (perms.length) h.push(['Permissions-Policy', perms.map((p) => `${p}=()`).join(', ')])
  if (o.xfo !== 'off') h.push(['X-Frame-Options', o.xfo])
  if (o.coop) h.push(['Cross-Origin-Opener-Policy', 'same-origin'])
  if (o.corp !== 'off') h.push(['Cross-Origin-Resource-Policy', o.corp])
  if (o.coep) {
    h.push(['Cross-Origin-Embedder-Policy', 'require-corp'])
    w.push('COEP require-corp blocks third-party images, scripts and iframes that don’t opt in. Test carefully')
  }
  if (perms.includes('interest-cohort')) w.push('interest-cohort (FLoC) is obsolete; browsing-topics replaced it')
  return { headers: h, warnings: w }
}

const dq = (v: string) => v.replace(/"/g, '\\"')
const xml = (v: string) => v.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

export type Server = 'nginx' | 'apache' | 'caddy' | 'iis' | 'headers' | 'nextjs'
export const SERVERS: { key: Server; label: string; file: string }[] = [
  { key: 'nginx', label: 'Nginx', file: 'security-headers.conf' },
  { key: 'apache', label: 'Apache', file: '.htaccess' },
  { key: 'caddy', label: 'Caddy', file: 'Caddyfile' },
  { key: 'iis', label: 'IIS', file: 'web.config' },
  { key: 'headers', label: 'Cloudflare Pages / Netlify', file: '_headers' },
  { key: 'nextjs', label: 'Next.js', file: 'next.config.js' },
]

export function render(server: Server, headers: [string, string][]): string {
  switch (server) {
    case 'nginx':
      return `# Inside your server { } block. "always" also adds them to error responses.\n# A location with its own add_header ignores all of these: repeat them there.\n${headers.map(([k, v]) => `add_header ${k} "${dq(v)}" always;`).join('\n')}`
    case 'apache':
      return `<IfModule mod_headers.c>\n${headers.map(([k, v]) => `  Header always set ${k} "${dq(v)}"`).join('\n')}\n</IfModule>`
    case 'caddy':
      return `example.com {\n  header {\n${headers.map(([k, v]) => `    ${k} "${dq(v)}"`).join('\n')}\n    -Server\n  }\n}`
    case 'iis':
      return `<configuration>\n  <system.webServer>\n    <httpProtocol>\n      <customHeaders>\n        <remove name="X-Powered-By" />\n${headers.map(([k, v]) => `        <add name="${k}" value="${xml(v)}" />`).join('\n')}\n      </customHeaders>\n    </httpProtocol>\n  </system.webServer>\n</configuration>`
    case 'headers':
      return `/*\n${headers.map(([k, v]) => `  ${k}: ${v}`).join('\n')}`
    case 'nextjs':
      return `module.exports = {\n  async headers() {\n    return [\n      {\n        source: '/:path*',\n        headers: [\n${headers.map(([k, v]) => `          { key: '${k}', value: ${JSON.stringify(v)} },`).join('\n')}\n        ],\n      },\n    ]\n  },\n}`
  }
}

/** The example the tool opens with (also the MCP tool's defaults). */
export const SAMPLE = {
  server: 'nginx',
  hsts: true, hstsAge: 31536000, hstsSub: true, hstsPreload: false,
  csp: true, cspReportOnly: true,
  scriptSrc: 'https://www.googletagmanager.com', styleSrc: 'https://fonts.googleapis.com', imgSrc: 'data: https:', fontSrc: 'https://fonts.gstatic.com',
  connectSrc: 'https://*.google-analytics.com https://*.analytics.google.com', frameSrc: '',
  unsafeInlineScripts: false, unsafeInlineStyles: true, unsafeEval: false,
  frameAncestors: 'none', frameAncestorsList: '', upgrade: true, reportUri: '',
  referrer: 'strict-origin-when-cross-origin', permissions: 'camera,microphone,geolocation,payment,usb,browsing-topics',
  xfo: 'DENY', coop: true, corp: 'off', coep: false,
}
