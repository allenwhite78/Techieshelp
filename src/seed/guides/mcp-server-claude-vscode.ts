/**
 * MCP guide M-G1 (content plan section 6): add an MCP server to Claude Desktop, Claude Code and VS Code, using @techieshelp.com/mcp.
 * Sources checked 12 Dec 2026:
 * - modelcontextprotocol.io, Connect to local MCP servers:
 *   - Claude menu → Settings… → Developer → Edit Config; the claude_desktop_config.json paths for macOS, Windows and Linux;
 *     `mcpServers` with command and args; quit and restart;
 *   - check it under "Add files, connectors, and more" → Connectors → Manage connectors; logs (mcp.log, mcp-server-NAME.log);
 *   - pin an exact version; every action asks for approval.
 * - Claude Code docs, MCP: `claude mcp add <name> -- <command> [args]`; scopes local (default), project (.mcp.json) and user;
 *   `claude mcp list|get|remove`; `/mcp` inside a session.
 * - `claude mcp add --help` (Claude Code 2.1.346, run here), and run end to end here: add, then list shows "√ Connected", then remove.
 * - VS Code docs, Add and manage MCP servers and MCP configuration reference (9 Dec 2026):
 *   - MCP: Add Server → Command (stdio); Chat: Open Customizations → MCP Servers; ... → Disable or Uninstall;
 *   - the portable format is `mcpServers` in a workspace-root .mcp.json, with type "stdio", command, args and tools;
 *   - .vscode/mcp.json (`servers`) is the deprecated Local harness format, with removal scheduled for February 2027.
 * - npm: @techieshelp.com/mcp 0.1.0 is the published version (npm view, 12 Dec 2026). The package README asks for Node.js 20 or later.
 * Cursor's docs moved to Grok Build (Cursor's site: "Cursor is now Grok Build") while this was written; that client follows in a later update.
 */
import type { GuideSeed } from '.'

const MCP = 'https://modelcontextprotocol.io/docs/develop'
const S = {
  local: { title: 'Connect to local MCP servers (Claude Desktop)', url: `${MCP}/connect-local-servers` },
  claudeCode: { title: 'Connect Claude Code to tools via MCP', url: 'https://code.claude.com/docs/en/mcp' },
  vscode: { title: 'Add and manage MCP servers in VS Code', url: 'https://code.visualstudio.com/docs/copilot/customization/mcp-servers' },
  vscodeRef: { title: 'MCP configuration reference (VS Code)', url: 'https://code.visualstudio.com/docs/copilot/reference/mcp-configuration' },
  pkg: { title: '@techieshelp.com/mcp on npm', url: 'https://www.npmjs.com/package/@techieshelp.com/mcp' },
  node: { title: 'Node.js downloads', url: 'https://nodejs.org/en/download' },
}

const CONFIG = '{\n  "mcpServers": {\n    "techieshelp": {\n      "command": "npx",\n      "args": ["-y", "@techieshelp.com/mcp@0.1.0"]\n    }\n  }\n}'
const VSCODE = '{\n  "mcpServers": {\n    "techieshelp": {\n      "type": "stdio",\n      "command": "npx",\n      "args": ["-y", "@techieshelp.com/mcp@0.1.0"]\n    }\n  }\n}'

export const mcpServerClaudeVscode: GuideSeed = {
  slug: 'mcp-server-claude-vscode',
  title: 'Add an MCP server to Claude Desktop, Claude Code and VS Code',
  summary: 'Connect a local MCP server to the three most common clients, using the free Techies Help MCP server as the worked example: check Node.js, add it to Claude Desktop’s config file, Claude Code with one command and VS Code with a workspace .mcp.json, make a test tool call, and remove it cleanly afterwards.',
  outcome: 'By the end the Techies Help MCP server is connected in Claude Desktop, Claude Code and VS Code, each one has answered a real tool call, and you know how to remove it from all three.',
  inShort: 'To add a local MCP server, install Node.js and pin the package version. In Claude Desktop, open Claude → Settings → Developer → Edit Config, add the server under mcpServers and restart. In Claude Code, run claude mcp add techieshelp -- npx -y @techieshelp.com/mcp@0.1.0 and check claude mcp list shows Connected. In VS Code, put the same server in a workspace-root .mcp.json with type stdio. Then ask a question that needs a tool, approve the call, and check the answer.',
  keyPoints: [
    { point: 'Local MCP servers run on your computer with your account’s permissions: add only ones you trust.' },
    { point: 'Pin an exact package version rather than latest.' },
    { point: 'Claude Desktop reads claude_desktop_config.json and needs a full restart.' },
    { point: 'Claude Code adds servers with one command and checks they connect.' },
    { point: 'VS Code’s .vscode/mcp.json format is deprecated: use a workspace-root .mcp.json.' },
  ],
  guideType: 'integrate',
  category: 'mcp',
  vendors: ['anthropic', 'microsoft'],
  product: 'Model Context Protocol',
  difficulty: 'beginner',
  timeMinutes: 30,
  costNote: 'Free (the Techies Help MCP server is free and open source; clients may need their own subscriptions)',
  costGbp: 0,
  freeToTry: true,
  worksWith: 'Claude Desktop, Claude Code 2.1, VS Code with GitHub Copilot, Node.js 20 or later, @techieshelp.com/mcp 0.1.0 (December 2026)',
  licences: 'None for the server (MIT). The AI clients follow their own plans.',
  roles: [{ role: 'A normal user account on your own computer (no administrator rights needed)' }],
  prerequisites: [
    { item: 'Node.js 20 or later, from nodejs.org (LTS recommended).' },
    { item: 'At least one of Claude Desktop, Claude Code or VS Code with GitHub Copilot, signed in.' },
  ],
  blastRadius: 'Your own user account on this computer. A local MCP server runs as an ordinary process with your permissions; this one only does calculations and makes no network calls.',
  productionWarning: 'On a work machine, check your organisation allows local MCP servers before adding any; see the guide to running MCP servers safely.',
  sceneSlug: 'guide-mcp-clients',
  steps: [
    {
      key: 'node',
      title: 'Check Node.js is installed',
      diagramFocus: ['server'],
      why: 'The Techies Help server, like many MCP servers, is an npm package that the client starts with npx.',
      cli: { tool: 'other', code: 'node --version' },
      verify: { shell: 'bash', code: 'node --version', expected: 'v20 or later. If the command isn’t found, install the LTS release from nodejs.org.' },
      rollback: 'Nothing to undo.',
      sources: [S.node, S.pkg],
    },
    {
      key: 'desktop',
      title: 'Claude Desktop: add it to the config file',
      diagramFocus: ['desktop', 'server'],
      why: 'Claude Desktop starts every server listed in its config file when it launches.',
      portal: {
        breadcrumb: [{ item: 'Claude menu (system menu bar)' }, { item: 'Settings…' }, { item: 'Developer' }, { item: 'Edit Config' }],
        settings: [
          { setting: 'macOS file', value: '~/Library/Application Support/Claude/claude_desktop_config.json' },
          { setting: 'Windows file', value: '%APPDATA%\\Claude\\claude_desktop_config.json' },
          { setting: 'Add', value: 'The techieshelp entry under mcpServers (below), keeping any servers already there' },
          { setting: 'Then', value: 'Quit Claude Desktop completely and start it again' },
        ],
      },
      cli: { tool: 'other', code: CONFIG },
      watchOut: 'If the file already has an mcpServers block, add the techieshelp entry inside it rather than pasting a second block. A JSON syntax error stops every server loading.',
      verify: { expected: 'In a new chat, “Add files, connectors, and more” → Connectors → Manage connectors lists techieshelp with its tools. If not, read mcp.log and mcp-server-techieshelp.log in Claude’s logs folder.' },
      rollback: 'Delete the techieshelp entry from claude_desktop_config.json and restart Claude Desktop.',
      sources: [S.local],
    },
    {
      key: 'claude-code',
      title: 'Claude Code: add it with one command',
      diagramFocus: ['code', 'server'],
      why: 'Claude Code stores the server in your settings and checks it can connect.',
      cli: { tool: 'other', code: 'claude mcp add techieshelp -- npx -y @techieshelp.com/mcp@0.1.0' },
      watchOut: 'This adds it for the current project only (local scope). Add --scope user for every project, or --scope project to write a .mcp.json your team shares through Git; Claude Code asks each person to approve project servers.',
      verify: { shell: 'bash', code: 'claude mcp list', expected: 'techieshelp: npx -y @techieshelp.com/mcp@0.1.0 - √ Connected' },
      rollback: 'claude mcp remove techieshelp',
      sources: [S.claudeCode],
    },
    {
      key: 'vscode',
      title: 'VS Code: add it to the workspace',
      diagramFocus: ['vscode', 'server'],
      why: 'A workspace-root .mcp.json gives everyone who opens the project the same server, in the format VS Code now recommends.',
      portal: {
        breadcrumb: [{ item: 'Command Palette' }, { item: 'MCP: Add Server' }, { item: 'Command (stdio)' }],
        settings: [
          { setting: 'Or by hand', value: 'Create .mcp.json in the workspace root with the content below' },
          { setting: 'Check', value: 'Chat: Open Customizations → MCP Servers lists techieshelp' },
        ],
      },
      cli: { tool: 'other', code: VSCODE },
      watchOut: 'Don’t start new setups in .vscode/mcp.json: VS Code calls that format deprecated, with removal scheduled for February 2027. Review the trust prompt the first time the server starts.',
      verify: { expected: 'techieshelp appears under MCP Servers in Chat: Open Customizations and starts without errors.' },
      rollback: 'In MCP Servers, use the server’s … menu → Uninstall, or delete its entry from .mcp.json.',
      sources: [S.vscode, S.vscodeRef],
    },
    {
      key: 'test',
      title: 'Make a test tool call',
      diagramFocus: ['desktop', 'code', 'vscode', 'server'],
      why: 'A connected server isn’t proof the model can use it; one real call is.',
      portal: {
        settings: [
          { setting: 'Ask', value: '“Using the techieshelp tools, what’s the usable host range of 192.0.2.0/27?”' },
          { setting: 'Approve', value: 'The tool call when the client asks (subnet_info)' },
        ],
      },
      verify: { expected: 'The answer gives 192.0.2.1 to 192.0.2.30 (30 usable hosts) and ends with a link to the CIDR planner on techieshelp.com.' },
      rollback: 'Nothing to undo.',
      sources: [S.local, S.pkg],
    },
  ],
  finalChecks: 'Keep a note of which clients you added the server to and the version you pinned. When a new version is published on npm, update the pin in each one.',
  teardown: 'To remove it everywhere: delete the entry from claude_desktop_config.json and restart Claude Desktop; run claude mcp remove techieshelp; and uninstall it in VS Code (or delete it from .mcp.json).',
  related: {
    tools: ['mcp-config-builder', 'json-yaml-formatter'],
    walkthroughs: ['model-context-protocol'],
    articles: ['mcp-servers-config-security'],
    guides: ['mcp-servers-safely-organisation'],
  },
  nextSteps: [
    { label: 'Run MCP servers safely in an organisation', href: '/guides/mcp-servers-safely-organisation' },
    { label: 'Build the config for other clients', href: '/apps/mcp-config-builder' },
  ],
  faqs: [
    { question: 'Where is the Claude Desktop MCP config file?', answer: 'On macOS it’s ~/Library/Application Support/Claude/claude_desktop_config.json, on Windows %APPDATA%\\Claude\\claude_desktop_config.json, and on Linux ~/.config/Claude/claude_desktop_config.json. Claude → Settings → Developer → Edit Config opens it.' },
    { question: 'How do I add an MCP server to Claude Code?', answer: 'Run claude mcp add <name> -- <command and arguments>, for example claude mcp add techieshelp -- npx -y @techieshelp.com/mcp@0.1.0. Then claude mcp list shows whether it connected.' },
    { question: 'Is .vscode/mcp.json still supported?', answer: 'VS Code still reads it but calls it the deprecated Local harness format, with removal scheduled for February 2027. New setups should use mcpServers in a workspace-root .mcp.json.' },
    { question: 'Why pin the version?', answer: 'So a compromised or broken future release doesn’t install itself automatically. Update the pin on purpose when a new version comes out.' },
    { question: 'Does the Techies Help MCP server send my data anywhere?', answer: 'No. It runs locally over stdio, makes no network calls and stores nothing; each answer just ends with a link to the matching tool on techieshelp.com.' },
  ],
  status: 'published',
  reviewIntervalDays: 30,
  reviewNotes: 'Written 12 Dec 2026 by build chat 2 (content plan M-G1). Claude Code steps run end to end here with Claude Code 2.1.346: claude mcp add techieshelp -- npx -y @techieshelp.com/mcp@0.1.0 → claude mcp list "√ Connected" → claude mcp get → claude mcp remove. Claude Desktop steps and paths are from modelcontextprotocol.io (Connect to local MCP servers); VS Code from its MCP docs and configuration reference (9 Dec 2026), which deprecate .vscode/mcp.json. The test answer (192.0.2.1–192.0.2.30) is the standard /27 calculation. Cursor is left out: its docs now redirect to Grok Build (Cursor’s site: "Cursor is now Grok Build"), and that page wasn’t reachable from here. Add it once checked. Review every 30 days: client set-up screens change often.',
}
