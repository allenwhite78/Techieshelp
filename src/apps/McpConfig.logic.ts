import type { Source } from './kit/sources'
/**
 * MCP server configuration for Claude Desktop, Claude Code, VS Code and Grok Build (formerly Cursor), with notes on
 * what each server can reach and how to keep secrets out of the file.
 */
export const LAST_CHECKED = 'December 2026'

/** Official sources for the dated facts (APP_PRINCIPLES 4.3), shown with the "last checked" note. */
export const SOURCES: Source[] = [
  { label: 'Connect to local MCP servers: Claude Desktop (modelcontextprotocol.io)', url: 'https://modelcontextprotocol.io/docs/develop/connect-local-servers' },
  { label: 'Connect Claude Code to tools via MCP (Claude Code docs)', url: 'https://code.claude.com/docs/en/mcp' },
  { label: 'Add and use MCP servers in VS Code (Visual Studio Code docs)', url: 'https://code.visualstudio.com/docs/agent-customization/mcp-servers' },
  { label: 'Model Context Protocol (Cursor / Grok Build desktop docs)', url: 'https://cursor.com/docs/mcp' },
  { label: 'MCP servers (Grok Build terminal docs)', url: 'https://docs.x.ai/build/features/mcp-servers' },
]

export type Field = { key: string; label: string; secret?: boolean; placeholder: string; env?: string; arg?: boolean }
export type ServerDef = { key: string; label: string; transport: 'stdio' | 'http'; command?: string; args?: string[]; url?: string; fields: Field[]; access: string; risk: 'low' | 'medium' | 'high'; advice: string }

export const SERVERS: ServerDef[] = [
  { key: 'filesystem', label: 'Filesystem', transport: 'stdio', command: 'npx', args: ['-y', '@modelcontextprotocol/server-filesystem'], fields: [{ key: 'paths', label: 'Allowed folders (space-separated)', placeholder: '/Users/you/projects/contoso', arg: true }], access: 'Read and write files in the folders you list, and nothing else.', risk: 'medium', advice: 'List the project folder only, never your home folder. The model can overwrite or delete files there.' },
  { key: 'github', label: 'GitHub', transport: 'http', url: 'https://api.githubcopilot.com/mcp/', fields: [{ key: 'token', label: 'GitHub token', placeholder: 'fine-grained personal access token', secret: true, env: 'GITHUB_PERSONAL_ACCESS_TOKEN' }], access: 'Repositories, issues, pull requests and actions the token can reach.', risk: 'high', advice: 'Use a fine-grained token limited to the repositories needed, read-only unless the agent must open pull requests. Content in issues and PRs can carry prompt injection.' },
  { key: 'git', label: 'Git (local repository)', transport: 'stdio', command: 'uvx', args: ['mcp-server-git', '--repository'], fields: [{ key: 'repo', label: 'Repository path', placeholder: '/Users/you/projects/contoso', arg: true }], access: 'Read history and diffs, stage and commit in one local repository.', risk: 'medium', advice: 'Commits happen as you. Review before pushing.' },
  { key: 'postgres', label: 'PostgreSQL', transport: 'stdio', command: 'npx', args: ['-y', '@modelcontextprotocol/server-postgres'], fields: [{ key: 'dsn', label: 'Connection string', placeholder: 'postgresql://readonly@localhost:5432/contoso', secret: true, env: 'DATABASE_URL', arg: true }], access: 'Run read-only SQL and see the schema of the database.', risk: 'high', advice: 'Connect as a read-only role to a copy, not production. This reference server is archived; consider a maintained alternative for anything long-lived.' },
  { key: 'fetch', label: 'Fetch (web pages)', transport: 'stdio', command: 'uvx', args: ['mcp-server-fetch'], fields: [], access: 'Fetch any URL the machine can reach, including internal sites.', risk: 'high', advice: 'It can reach intranet and cloud metadata addresses from your machine, and fetched pages can contain prompt injection. Avoid it alongside servers that hold secrets.' },
  { key: 'playwright', label: 'Playwright (browser)', transport: 'stdio', command: 'npx', args: ['-y', '@playwright/mcp@latest'], fields: [], access: 'Drive a browser: open pages, click, type and read content.', risk: 'high', advice: 'Use a separate browser profile with no saved logins; pages can contain prompt injection.' },
  { key: 'memory', label: 'Memory (knowledge graph)', transport: 'stdio', command: 'npx', args: ['-y', '@modelcontextprotocol/server-memory'], fields: [], access: 'Stores notes in a local file between sessions.', risk: 'low', advice: 'Anything the model saves sits in plain text on disk.' },
  { key: 'time', label: 'Time', transport: 'stdio', command: 'uvx', args: ['mcp-server-time'], fields: [], access: 'Current time and time-zone conversion.', risk: 'low', advice: 'No access to your data.' },
  { key: 'custom-stdio', label: 'Custom (local command)', transport: 'stdio', fields: [{ key: 'command', label: 'Command', placeholder: 'node' }, { key: 'args', label: 'Arguments (space-separated)', placeholder: '/path/to/server.js' }, { key: 'envName', label: 'Secret variable name', placeholder: 'API_KEY' }], access: 'Whatever the program does: it runs with your permissions.', risk: 'high', advice: 'Only run servers whose code you trust; pin a version.' },
  { key: 'custom-http', label: 'Custom (remote URL)', transport: 'http', fields: [{ key: 'url', label: 'Server URL', placeholder: 'https://mcp.example.com/mcp' }, { key: 'token', label: 'Bearer token', placeholder: 'token', secret: true, env: 'MCP_TOKEN' }], access: 'Whatever the remote service exposes; your prompts and results go to its operator.', risk: 'medium', advice: 'Check who runs it and what they log. Prefer servers that use OAuth so you can revoke access.' },
]

export type Pick = { key: string; name: string; values: Record<string, string> }
export type Client = 'claude-desktop' | 'claude-code' | 'vscode' | 'cursor'
export const CLIENTS: Record<Client, { label: string; file: string; note: string }> = {
  'claude-desktop': { label: 'Claude Desktop', file: 'claude_desktop_config.json', note: 'Settings › Developer › Edit Config. On macOS it’s in ~/Library/Application Support/Claude/, on Windows in %APPDATA%\\Claude\\. Restart Claude after editing. Add remote servers through Settings › Connectors instead.' },
  'claude-code': { label: 'Claude Code', file: '.mcp.json', note: 'Project-scoped servers in the repository root, shared with the team. ${VAR} is expanded from your environment, so the file never holds secrets. Or add servers with the claude mcp add commands below.' },
  vscode: { label: 'VS Code', file: '.mcp.json', note: 'VS Code’s portable format for GitHub Copilot, at the root of your workspace; use $COPILOT_HOME/mcp-config.json (or ~/.copilot/mcp-config.json) for every workspace. ${NAME} reads an environment variable, so the file never holds secrets. The older .vscode/mcp.json “servers” format is deprecated for new set-ups (VS Code MCP configuration reference, checked December 2026).' },
  cursor: { label: 'Grok Build (formerly Cursor)', file: '.cursor/mcp.json', note: 'Project servers; use ~/.cursor/mcp.json for every project. Cursor was renamed Grok Build in November 2026 and still reads these files. ${env:NAME} reads an environment variable.' },
}

const def = (k: string) => SERVERS.find((s) => s.key === k)!
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-|-$/g, '') || 'server'

/** Reference to a secret in the client’s own syntax. */
function ref(client: Client, env: string): string {
  switch (client) {
    case 'claude-code':
    case 'vscode': return `\${${env}}`
    case 'cursor': return `\${env:${env}}`
    case 'claude-desktop': return `<${env}>`
  }
}

function entry(p: Pick, client: Client): Record<string, unknown> {
  const d = def(p.key)
  const v = p.values
  const envs: Record<string, string> = {}
  const args = [...(d.args ?? [])]
  for (const f of d.fields) {
    if (f.secret && f.env) {
      if (f.arg) args.push(ref(client, f.env))
      else if (d.transport === 'stdio') envs[f.env] = ref(client, f.env)
    } else if (f.arg) args.push(...(v[f.key] || f.placeholder).split(/\s+/).filter(Boolean))
  }
  if (d.key === 'custom-stdio') {
    const out: Record<string, unknown> = { command: v.command || 'node', args: (v.args || '').split(/\s+/).filter(Boolean) }
    if (v.envName) out.env = { [v.envName]: ref(client, v.envName) }
    return client === 'vscode' ? { type: 'stdio', ...out } : out
  }
  if (d.transport === 'http') {
    const url = d.key === 'custom-http' ? v.url || 'https://mcp.example.com/mcp' : d.url!
    const tok = d.fields.find((f) => f.secret && f.env)
    const headers = tok ? { Authorization: `Bearer ${ref(client, tok.env!)}` } : undefined
    if (client === 'claude-desktop') return { command: 'npx', args: ['-y', 'mcp-remote', url, ...(tok ? ['--header', `Authorization: Bearer ${ref(client, tok.env!)}`] : [])] }
    return { ...(client === 'cursor' ? {} : { type: 'http' }), url, ...(headers ? { headers } : {}) }
  }
  const out: Record<string, unknown> = { command: d.command, args }
  if (Object.keys(envs).length) out.env = envs
  return client === 'vscode' ? { type: 'stdio', ...out } : out
}

export function config(picks: Pick[], client: Client): string {
  const servers = Object.fromEntries(picks.map((p) => [slug(p.name || p.key), entry(p, client)]))
  return JSON.stringify({ mcpServers: servers }, null, 2) + '\n'
}

/**
 * claude mcp add commands (Claude Code). Single quotes keep ${NAME} as a reference: in double quotes the shell would put
 * the secret itself into .mcp.json, which is shared with the team. Checked with Claude Code 2.1.358.
 */
const shq = (a: string) => (/[^\w@%+=:,./~-]/.test(a) ? `'${a.replace(/'/g, `'\\''`)}'` : a)
export function claudeCommands(picks: Pick[]): string {
  return picks.map((p) => {
    const name = slug(p.name || p.key), e = entry(p, 'claude-code') as { command?: string; args?: string[]; env?: Record<string, string>; url?: string; headers?: Record<string, string> }
    if (e.url) return `claude mcp add --scope project --transport http ${name} ${shq(e.url)}${e.headers ? Object.entries(e.headers).map(([k, v]) => ` --header ${shq(`${k}: ${v}`)}`).join('') : ''}`
    const env = Object.entries(e.env ?? {}).map(([k, v]) => ` -e ${shq(`${k}=${v}`)}`).join('')
    return `claude mcp add --scope project ${name}${env} -- ${shq(e.command!)} ${(e.args ?? []).map(shq).join(' ')}`.trim()
  }).join('\n') + '\n'
}

export function warnings(picks: Pick[]): string[] {
  const w: string[] = []
  const keys = new Set(picks.map((p) => p.key))
  const reads = ['fetch', 'playwright', 'github'].filter((k) => keys.has(k))
  const writes = ['filesystem', 'git', 'github', 'postgres', 'custom-stdio'].filter((k) => keys.has(k))
  if (reads.length && writes.length && (reads.length > 1 || reads[0] !== writes[0])) w.push(`${reads.map((k) => def(k).label).join(' and ')} can bring untrusted text into the conversation while ${writes.filter((k) => !reads.includes(k)).map((k) => def(k).label).join(' and ') || 'other tools'} can change things. That combination is how prompt-injection attacks work: approve tool calls one by one rather than auto-approving.`)
  for (const p of picks) {
    const d = def(p.key)
    for (const f of d.fields.filter((x) => x.secret)) if (p.values[f.key]?.trim()) w.push(`Don’t paste the real ${f.label.toLowerCase()} here: the config uses a reference to ${f.env}, so set that environment variable (or input) instead.`)
    if (p.key === 'filesystem' && /^(\/|~|\/Users\/[^/]+|C:\\\\?Users\\\\?[^\\\\]+)\/?$/i.test((p.values.paths || '').trim())) w.push('Filesystem is pointed at a whole drive or home folder. Narrow it to the project folder.')
  }
  const names = picks.map((p) => slug(p.name || p.key))
  if (new Set(names).size !== names.length) w.push('Two servers have the same name; the second replaces the first.')
  return w
}
