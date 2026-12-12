import { describe, expect, it } from 'vitest'
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js'
import { MCP_TOOLS } from '../../src/mcp/tools'

const dist = new URL('./dist/server.js', import.meta.url).pathname

/** Builds the package and talks to it over stdio, as an AI client would. */
describe('MCP server (stdio)', () => {
  it('lists every tool and answers a call', async () => {
    if (!existsSync(dist)) execFileSync('node', [new URL('./build.mjs', import.meta.url).pathname])
    const client = new Client({ name: 'smoke', version: '0' })
    await client.connect(new StdioClientTransport({ command: 'node', args: [dist] }))
    const { tools } = await client.listTools()
    expect(tools.map((t) => t.name).sort()).toEqual(MCP_TOOLS.map((t) => t.name).sort())
    const r = await client.callTool({ name: 'subnet_info', arguments: { cidr: '10.0.0.0/24' } })
    const text = (r.content as { type: string; text: string }[])[0]!.text
    expect(text).toContain('broadcast: 10.0.0.255')
    expect(text).toContain('https://techieshelp.com/apps/cidr-subnet-planner?utm_source=mcp&utm_medium=ai-assistant&utm_campaign=cidr-subnet-planner')
    const bad = await client.callTool({ name: 'subnet_info', arguments: { cidr: 'nope' } })
    expect(bad.isError).toBe(true)
    await client.close()
  }, 30_000)
})

describe('package README', () => {
  it('is up to date with the tool list (run npm run mcp:readme)', async () => {
    const { readFileSync } = await import('node:fs')
    const { readme } = await import('./make-readme')
    expect(readFileSync(new URL('./README.md', import.meta.url), 'utf8')).toBe(readme())
  })
})
