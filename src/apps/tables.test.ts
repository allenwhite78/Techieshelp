import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

describe('tool tables', () => {
  it('name every column, so screen readers can announce it', () => {
    const dir = join(process.cwd(), 'src/apps')
    const blank = readdirSync(dir).filter((f) => f.endsWith('.tsx')).flatMap((f) =>
      [...readFileSync(join(dir, f), 'utf8').matchAll(/<th(\s[^<>]*)?(\/>|>\s*<\/th>)/g)].filter((m) => !/aria-hidden/.test(m[0])).map((m) => `${f}: ${m[0]}`))
    expect(blank, 'Add text, or <span className="sr-only">Actions</span> for a column of buttons').toEqual([])
  })
})
