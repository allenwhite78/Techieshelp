import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { EMBEDDABLE, embedSnippet, isEmbeddable } from './embeddable'

const registryKeys = new Set([...readFileSync('src/apps/registry.tsx', 'utf8').matchAll(/^\s+'([a-z0-9-]+)': dynamic/gm)].map((m) => m[1]))

describe('embed allow-list', () => {
  it('only names registered tools', () => {
    for (const k of EMBEDDABLE) expect(registryKeys.has(k), k).toBe(true)
  })
  it('never includes tools that take sensitive input or call outside services', () => {
    for (const k of ['log-sanitizer', 'header-analyzer', 'jwt-decoder', 'hash-suite', 'password-generator', 'secrets-scanner', 'ai-paste-redactor', 'local-pii-detector', 'ioc-extractor', 'dns-lookup', 'whats-my-ip', 'rdap-lookup', 'cert-toolkit', 'config-diff', 'mail-flow-troubleshooter']) {
      expect(EMBEDDABLE.has(k), k).toBe(false)
    }
  })
  it('requires a live or beta coded tool that runs in the browser', () => {
    const ok = { appType: 'internal', component: 'cidr-planner', status: 'live', processing: 'browser' }
    expect(isEmbeddable(ok)).toBe(true)
    expect(isEmbeddable({ ...ok, status: 'planned' })).toBe(false)
    expect(isEmbeddable({ ...ok, processing: 'lookup' })).toBe(false)
    expect(isEmbeddable({ ...ok, appType: 'embed' })).toBe(false)
    expect(isEmbeddable({ ...ok, component: 'log-sanitizer' })).toBe(false)
    expect(isEmbeddable(null)).toBe(false)
  })
})

describe('embed snippet', () => {
  it('points at the embed route, escapes the title and clamps the height', () => {
    const s = embedSnippet('https://techieshelp.com', 'cidr-planner', 'A "quoted" <name> & co', 99999)
    expect(s).toContain('src="https://techieshelp.com/embed/tools/cidr-planner"')
    expect(s).toContain('title="A &quot;quoted&quot; &lt;name> &amp; co"')
    expect(s).toContain('height="2000"')
  })
})
