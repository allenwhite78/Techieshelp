import { describe, expect, it } from 'vitest'
import { DEFAULTS, ENTRIES, LINT_SAMPLE, VERSIONS, generate, lint, type Stack } from './Dockerfile.logic'

const rules = (t: string) => lint(t).map((f) => f.rule)

describe('Dockerfile generator', () => {
  it('every stack generates a lint-clean multi-stage Dockerfile', () => {
    for (const stack of Object.keys(VERSIONS) as Stack[]) {
      const d = generate({ ...DEFAULTS, stack, version: VERSIONS[stack], entry: ENTRIES[stack] })
      expect(d.match(/^FROM /gm)!.length, stack).toBeGreaterThanOrEqual(2)
      expect(lint(d).filter((f) => f.level !== 'info'), stack).toEqual([])
    }
  })
  it('node with a non-root user and health check', () => {
    const d = generate(DEFAULTS)
    expect(d).toContain('USER node')
    expect(d).toContain('HEALTHCHECK')
    expect(d).toContain('CMD ["node", "dist/server.js"]')
    expect(generate({ ...DEFAULTS, distroless: true })).toContain('gcr.io/distroless/nodejs24-debian13:nonroot')
  })
})

describe('Dockerfile linter', () => {
  it('flags the problems in the sample', () => {
    const r = rules(LINT_SAMPLE)
    for (const x of ['DL3007', 'DL4000', 'DL3015', 'DL3009', 'SECRET', 'NPM-CI', 'CACHE', 'DL3025', 'USER']) expect(r, x).toContain(x)
  })
  it('handles continuation lines and multi-stage names', () => {
    const d = 'FROM golang:1.23 AS build\nRUN apt-get update && \\\n  apt-get install -y --no-install-recommends git && \\\n  rm -rf /var/lib/apt/lists/*\nFROM build AS test\nFROM scratch\nCOPY --from=build /out /app\nUSER 10001\nENTRYPOINT ["/app"]'
    expect(lint(d).filter((f) => f.level !== 'info')).toEqual([])
  })
  it('copes with empty input', () => {
    expect(rules('')).toContain('DL-FROM')
  })

  it('does not name a user distroless lacks, or a health check .NET cannot run', () => {
    expect(generate({ ...DEFAULTS, distroless: true })).not.toContain('node:node')
    expect(generate({ ...DEFAULTS, stack: 'dotnet', version: '10.0', entry: 'MyApp.dll' })).not.toMatch(/^HEALTHCHECK/m)
  })
  it('skips comments inside a continued RUN', () => {
    expect(lint('FROM alpine:3.20\nRUN echo a && \\\n  # sudo is not used\n  echo b').some((f) => /sudo/i.test(f.msg))).toBe(false)
  })
})
