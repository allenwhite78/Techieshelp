import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const dir = join(__dirname)
const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'))
const server = JSON.parse(readFileSync(join(dir, 'server.json'), 'utf8'))

describe('MCP Registry metadata', () => {
  it('uses the techieshelp.com namespace in both files', () => {
    expect(server.name).toBe('com.techieshelp/tools')
    expect(pkg.mcpName).toBe(server.name)
  })

  it('points at this npm package and version', () => {
    expect(server.version).toBe(pkg.version)
    expect(server.packages).toEqual([{ registryType: 'npm', identifier: pkg.name, version: pkg.version, transport: { type: 'stdio' } }])
  })

  it('keeps the registry description within 100 characters', () => {
    expect(server.description.length).toBeLessThanOrEqual(100)
  })

  it('ships server.json in the npm package', () => {
    expect(pkg.files).toContain('server.json')
  })
})
