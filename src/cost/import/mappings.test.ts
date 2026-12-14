import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

describe('MAPPINGS.md', () => {
  it('names every source column the mappings read', () => {
    const code = readFileSync(join(__dirname, 'mappings.ts'), 'utf8')
    const doc = readFileSync(join(__dirname, 'MAPPINGS.md'), 'utf8')
    const cols = new Set<string>()
    for (const m of code.matchAll(/\bcol\(([^)]*)\)/g)) for (const c of m[1]!.matchAll(/'([^']+)'/g)) cols.add(c[1]!)
    expect(cols.size).toBeGreaterThan(60)
    const missing = [...cols].filter((c) => !doc.includes(c))
    expect(missing).toEqual([])
  })
})
