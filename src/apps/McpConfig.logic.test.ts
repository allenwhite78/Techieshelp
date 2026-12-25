import { describe, expect, it } from 'vitest'
import { claudeCommands, config, warnings, type Pick } from './McpConfig.logic'

const picks: Pick[] = [
  { key: 'filesystem', name: 'filesystem', values: { paths: '/srv/app /srv/docs' } },
  { key: 'github', name: 'github', values: {} },
  { key: 'postgres', name: 'contoso-db', values: {} },
]

describe('MCP config', () => {
  it('writes Claude Code .mcp.json with ${VAR} references', () => {
    const c = JSON.parse(config(picks, 'claude-code')).mcpServers
    expect(c.filesystem).toEqual({ command: 'npx', args: ['-y', '@modelcontextprotocol/server-filesystem', '/srv/app', '/srv/docs'] })
    expect(c.github).toEqual({ type: 'http', url: 'https://api.githubcopilot.com/mcp/', headers: { Authorization: 'Bearer ${GITHUB_PERSONAL_ACCESS_TOKEN}' } })
    expect(c['contoso-db'].args).toContain('${DATABASE_URL}')
  })
  it('writes VS Code’s portable .mcp.json: mcpServers, typed servers, ${NAME} references, no inputs', () => {
    const v = JSON.parse(config(picks, 'vscode'))
    expect(v.servers).toBeUndefined()
    expect(v.inputs).toBeUndefined()
    expect(v.mcpServers.filesystem.type).toBe('stdio')
    expect(v.mcpServers.github).toEqual({ type: 'http', url: 'https://api.githubcopilot.com/mcp/', headers: { Authorization: 'Bearer ${GITHUB_PERSONAL_ACCESS_TOKEN}' } })
  })
  it('writes Cursor and Claude Desktop configs', () => {
    expect(JSON.parse(config(picks, 'cursor')).mcpServers.github).toEqual({ url: 'https://api.githubcopilot.com/mcp/', headers: { Authorization: 'Bearer ${env:GITHUB_PERSONAL_ACCESS_TOKEN}' } })
    const d = JSON.parse(config(picks, 'claude-desktop')).mcpServers
    expect(d.github.command).toBe('npx')
    expect(d.github.args).toContain('mcp-remote')
  })
  it('writes claude mcp add commands', () => {
    const c = claudeCommands(picks)
    expect(c).toContain('claude mcp add --scope project filesystem -- npx -y @modelcontextprotocol/server-filesystem /srv/app /srv/docs')
    expect(c).toContain("claude mcp add --scope project --transport http github https://api.githubcopilot.com/mcp/ --header 'Authorization: Bearer ${GITHUB_PERSONAL_ACCESS_TOKEN}'")
  })
  it('warns about risky combinations, secrets and broad folders', () => {
    const w = warnings([{ key: 'fetch', name: 'fetch', values: {} }, { key: 'filesystem', name: 'fs', values: { paths: '/' } }, { key: 'github', name: 'gh', values: { token: 'ghp_x' } }]).join(' ')
    expect(w).toMatch(/prompt-injection/)
    expect(w).toMatch(/whole drive or home folder/)
    expect(w).toMatch(/Don’t paste the real github token/)
    expect(warnings([{ key: 'time', name: 'a', values: {} }, { key: 'memory', name: 'a', values: {} }]).join(' ')).toMatch(/same name/)
  })
  it('never lets the shell put a secret into the shared file', () => {
    const c = claudeCommands([{ key: 'custom-stdio', name: 'My tool', values: { command: 'node', args: '/x/a.js;rm', envName: 'API_KEY' } }])
    expect(c).toBe("claude mcp add --scope project my-tool -e 'API_KEY=${API_KEY}' -- node '/x/a.js;rm'\n")
  })
})
