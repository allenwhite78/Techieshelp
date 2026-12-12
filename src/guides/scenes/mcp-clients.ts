import type { Scene } from '../../walkthroughs/types'

/** MCP guide M-G1: three clients start the same local MCP server over stdio and the model calls one of its tools. Network notation. */
export const mcpClientsScene: Scene = {
  slug: 'guide-mcp-clients',
  title: 'One MCP server, three clients',
  summary: 'Claude Desktop, Claude Code and VS Code each start the Techies Help MCP server as a local process with npx and talk to it over stdio. The model asks to call a tool, you approve it, and the server answers on your own machine.',
  category: 'mcp',
  notation: 'network',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'desktop', kind: 'net:client', label: 'Claude Desktop', sublabel: 'claude_desktop_config.json', x: 40, y: 30, w: 290, h: 104 },
    { id: 'code', kind: 'net:client', label: 'Claude Code', sublabel: 'claude mcp add', x: 40, y: 208, w: 290, h: 104 },
    { id: 'vscode', kind: 'net:client', label: 'VS Code', sublabel: '.mcp.json', x: 40, y: 386, w: 290, h: 104 },
    { id: 'server', kind: 'net:server', label: 'Techies Help MCP server', sublabel: 'npx · @techieshelp.com/mcp@0.1.0 · stdio', x: 780, y: 208, w: 330, h: 104 },
  ],
  edges: [
    { id: 'd', from: 'desktop', to: 'server', kind: 'net:flow', route: 'straight', text: 'stdio' },
    { id: 'c', from: 'code', to: 'server', kind: 'net:flow', route: 'straight', text: 'stdio' },
    { id: 'v', from: 'vscode', to: 'server', kind: 'net:flow', route: 'straight', text: 'stdio' },
  ],
  steps: [
    { id: 'start', title: 'Each client starts it', caption: 'The client launches the server with npx when it starts, pinned to one version.', actions: [{ do: 'packet', edge: 'd', label: 'start' }, { do: 'packet', edge: 'c', label: 'start', at: 300 }, { do: 'packet', edge: 'v', label: 'start', at: 600 }] },
    { id: 'call', title: 'A tool call, approved', caption: 'You approve the call, and subnet_info answers locally with no network traffic.', actions: [{ do: 'packet', edge: 'c', label: 'subnet_info', colour: 'lime' }, { do: 'badge', target: 'server', text: 'Connected', tone: 'ok', sticky: true }] },
  ],
  related: { walkthroughs: ['model-context-protocol'] },
}
