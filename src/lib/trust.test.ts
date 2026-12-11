import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { LOOKUP_DESTINATIONS, trustFor } from './trust'
import { TOOL_CONTENT } from '../seed/tool-content'
import { TOOLS } from '../seed/roadmap'

const APPS = join(__dirname, '..', 'apps')
const registry = readFileSync(join(APPS, 'registry.tsx'), 'utf8')
/** component key → source file, from registry.tsx's dynamic imports. */
const fileOf = (component: string) => registry.match(new RegExp(`'${component}':\\s*dynamic\\(\\(\\) => import\\('\\./([A-Za-z]+)'\\)`))?.[1]
const source = (file: string) => readdirSync(APPS).filter((f) => f === `${file}.tsx` || f.startsWith(`${file}.`)).map((f) => readFileSync(join(APPS, f), 'utf8')).join('\n')
/** Code that sends what the reader types somewhere: DNS-over-HTTPS, RDAP or RIPEstat. */
const SENDS = /kit\/doh|cloudflare-dns\.com|dns\.google|data\.iana\.org\/rdap|stat\.ripe\.net/

const built = TOOLS.filter((t) => t.status === 'live' || t.status === 'beta')

describe('trust badges (C.2.3)', () => {
  it('every built tool whose code sends lookups is marked lookup (or echo), never "never leaves this device"', () => {
    const wrong: string[] = []
    for (const t of built) {
      const component = TOOL_CONTENT[t.slug]?.component ?? t.slug
      const file = fileOf(component)
      if (!file) continue
      if (SENDS.test(source(file)) && !['lookup', 'echo'].includes(t.processing ?? 'browser')) wrong.push(t.slug)
    }
    expect(wrong).toEqual([])
  })

  it('every built lookup tool names where its input goes', () => {
    const missing = built.filter((t) => t.processing === 'lookup' && !LOOKUP_DESTINATIONS[t.slug]).map((t) => t.slug)
    expect(missing).toEqual([])
  })

  it('names the services and keeps "nothing goes to our server" honest', () => {
    expect(trustFor('lookup', 'domain-health-check').text).toMatch(/RIPEstat/)
    expect(trustFor('lookup', 'domain-health-check').text).not.toMatch(/Nothing goes to our server/)
    expect(trustFor('lookup', 'dns-lookup').text).toMatch(/Cloudflare or Google.*Nothing goes to our server/)
    expect(trustFor('lookup', 'unknown-tool').text).toMatch(/public DNS or registry services/)
    expect(trustFor(undefined).text).toMatch(/never leaves this device/)
  })
})
