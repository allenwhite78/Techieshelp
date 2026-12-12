/**
 * Release state of the MCP package. Kept apart from ./tools so pages can read it without loading the tool logic.
 * Set MCP_RELEASED to true in the same PR that follows the first `npm publish`: until then /mcp is noindex
 * and the tool pages say "coming soon", so nobody copies an install command that doesn't work yet.
 */
export const MCP_PACKAGE = '@techieshelp.com/mcp'
export const MCP_RELEASED = false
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
    where: '.vscode/mcp.json in your workspace',
    lang: 'json',
    code: JSON.stringify({ servers: { techieshelp: { type: 'stdio', command: 'npx', args: ['-y', MCP_PACKAGE] } } }, null, 2),
  },
  {
    name: 'Cursor',
    where: '~/.cursor/mcp.json (or .cursor/mcp.json in a project)',
    lang: 'json',
    code: JSON.stringify({ mcpServers: { techieshelp: { command: 'npx', args: ['-y', MCP_PACKAGE] } } }, null, 2),
  },
]
