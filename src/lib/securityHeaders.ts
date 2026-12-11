/**
 * Site-wide security headers (CIO review 1, C.1.6). Caddy (deploy/Caddyfile.snippet) adds none of its own,
 * so they're all set here.
 *
 * The Content-Security-Policy is **report-only** for now: browsers log what it would block, and send a
 * report to /csp-report (logged on the server, no IPs). Once the logs stay clean for a couple of weeks,
 * switch the header name to `Content-Security-Policy` to enforce it.
 *
 * Why it's broad where it is:
 *   - connect-src https: the lookup tools call public DNS-over-HTTPS resolvers, RDAP servers and RIPEstat
 *     from the browser, and the on-device AI tools download models.
 *   - script-src 'unsafe-inline': Next.js inline bootstrap scripts and the theme boot script; GA4/GTM and
 *     AdSense load only after consent.
 */
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' https://www.googletagmanager.com https://*.googlesyndication.com https://*.doubleclick.net https://*.google.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  "connect-src 'self' https:",
  "worker-src 'self' blob:",
  "frame-src 'self' https://*.googlesyndication.com https://*.doubleclick.net https://*.google.com",
  "form-action 'self' https://app.kit.com https://*.kit.com https://*.convertkit.com",
  "base-uri 'self'",
  "object-src 'none'",
  'report-uri /csp-report',
].join('; ')

export const SECURITY_HEADERS = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  // One year, this host only (www.techieshelp.com just redirects here). No preload: that's hard to undo.
  { key: 'Strict-Transport-Security', value: 'max-age=31536000' },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin-allow-popups' },
  { key: 'Content-Security-Policy-Report-Only', value: CSP },
]
