/**
 * Release state of the MCP package. Kept apart from ./tools so pages can read it without loading the tool logic.
 * MCP_RELEASED: true since 12 Dec 2026, when 0.1.0 went out on npm and in the MCP Registry (com.techieshelp/tools).
 * While false, /mcp is noindex and the tool pages say "coming soon", so nobody copies a command that doesn't work.
 */
export const MCP_PACKAGE = '@techieshelp.com/mcp'
export const MCP_RELEASED = true
export const MCP_COMMAND = `npx -y ${MCP_PACKAGE}`

/** Client set-up snippets for the /mcp page and the package README. */
export const MCP_CLIENTS: { name: string; where: string; lang: 'json' | 'bash'; code: string }[] = [
  {
    name: 'Claude Desktop',
    where: 'Settings → Developer → Edit config (claude_desktop_config.json), then restart Claude Desktop',
    lang: 'json',
    code: JSON.stringify({ mcpServers: { techieshelp: { command: 'npx', args: ['-y', MCP_PACKAGE] } } }, null, 2),
  },
  { name: 'Claude Code', where: 'In a terminal', lang: 'bash', code: `claude mcp add techieshelp -- npx -y ${MCP_PACKAGE}` },
  {
    name: 'VS Code (GitHub Copilot agent mode)',
    where: '.mcp.json at the root of your workspace, or $COPILOT_HOME/mcp-config.json (~/.copilot/mcp-config.json) for every workspace. The older .vscode/mcp.json "servers" format is deprecated for new set-ups',
    lang: 'json',
    code: JSON.stringify({ mcpServers: { techieshelp: { type: 'stdio', command: 'npx', args: ['-y', MCP_PACKAGE] } } }, null, 2),
  },
  {
    name: 'Grok Build desktop (formerly Cursor)',
    where: '~/.cursor/mcp.json (or .cursor/mcp.json in a project). The app was renamed in November 2026; it still reads these files. In the Grok Build terminal, run: grok mcp add',
    lang: 'json',
    code: JSON.stringify({ mcpServers: { techieshelp: { command: 'npx', args: ['-y', MCP_PACKAGE] } } }, null, 2),
  },
]
