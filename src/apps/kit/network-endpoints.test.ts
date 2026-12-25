import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * Network & DNS tools, A.0 rule 1 and the A.4 DoD: lookups only go from the browser to the endpoints listed in
 * the logic files' headers, and no server route fetches on their behalf.
 */
const ROOT = join(__dirname, '..', '..')
const TOOL_FILES = ['apps/DnsLookup', 'apps/DnsPropagation', 'apps/ReverseDns', 'apps/Rdap', 'apps/WhatsMyIp', 'apps/DomainHealth', 'apps/kit/doh', 'apps/kit/doh-ui', 'apps/kit/local-compare/LocalCompare', 'apps/kit/local-compare/parse', 'apps/kit/local-compare/compare']
const ALLOWED = ['cloudflare-dns.com', 'dns.google', 'data.iana.org', 'client.rdap.org', 'www.iana.org', 'developers.cloudflare.com', 'developers.google.com', 'www.gstatic.com', 'stat.ripe.net', 'www.ncsc.gov.uk', 'techieshelp.com', 'www.w3.org', 'www.rfc-editor.org', 'support.google.com'] // the last few are documentation links, never fetched

const read = (base: string) => ['.ts', '.tsx', '.logic.ts'].map((ext) => join(ROOT, base + ext)).filter((f) => { try { return statSync(f).isFile() } catch { return false } }).map((f) => readFileSync(f, 'utf8')).join('\n')
const walk = (dir: string): string[] => readdirSync(dir).flatMap((n) => (statSync(join(dir, n)).isDirectory() ? walk(join(dir, n)) : [join(dir, n)]))

describe('network tools: endpoints', () => {
  it('only reference the documented public endpoints', () => {
    for (const base of TOOL_FILES) {
      const hosts = [...read(base).matchAll(/https:\/\/([a-z0-9.-]+)/gi)].map((m) => m[1].toLowerCase()).filter((h) => !h.endsWith('.')) // a trailing dot is a template prefix (https://mta-sts.${domain}): the visitor's own domain
      for (const h of hosts) expect(ALLOWED, `${base} references ${h}`).toContain(h)
    }
  })
  it('no server route fetches on the tools’ behalf', () => {
    const api = walk(join(ROOT, 'app')).filter((f) => /route\.ts$/.test(f))
    for (const f of api) {
      const src = readFileSync(f, 'utf8')
      if (/kit\/doh|Rdap\.logic|dns-query|dns\.google|data\.iana\.org/.test(src)) expect(src, f).not.toMatch(/\bfetch\(/)
    }
    expect(readFileSync(join(ROOT, 'app/api/whoami/route.ts'), 'utf8')).not.toMatch(/\bfetch\(/)
  })
})
