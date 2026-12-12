import type { Scene } from '../../walkthroughs/types'

/** MCP guide M-G2: users' clients load only approved servers; third-party local servers run in a container, others remotely; use is logged. Network notation. */
export const mcpSafetyScene: Scene = {
  slug: 'guide-mcp-safety',
  title: 'MCP servers under control',
  summary: 'Managed settings tell each AI client which MCP servers it may load. Approved local servers run in a container with one read-only folder and no network; servers that only wrap an internet API run remotely. Tool use goes to your logs.',
  category: 'mcp',
  notation: 'network',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'policy', kind: 'net:firewall', label: 'Managed settings', sublabel: 'allowlist · pinned versions', x: 40, y: 30, w: 290, h: 104 },
    { id: 'users', kind: 'net:client', label: 'AI clients', sublabel: 'on managed machines', x: 40, y: 208, w: 290, h: 104 },
    { id: 'logs', kind: 'net:database', label: 'Logs', sublabel: 'server and tool names', x: 40, y: 386, w: 290, h: 104 },
    { id: 'container', kind: 'net:server', label: 'Local server in a container', sublabel: 'no network · one folder, read-only', x: 790, y: 120, w: 320, h: 104 },
    { id: 'remote', kind: 'net:cloud', label: 'Remote MCP server', sublabel: 'OAuth · patched centrally', x: 790, y: 300, w: 320, h: 104 },
  ],
  edges: [
    { id: 'rules', from: 'policy', to: 'users', kind: 'net:link', route: 'straight', text: 'only approved' },
    { id: 'local', from: 'users', to: 'container', kind: 'net:flow', route: 'straight', text: 'stdio' },
    { id: 'net', from: 'users', to: 'remote', kind: 'net:flow', route: 'straight', text: 'HTTPS' },
    { id: 'audit', from: 'users', to: 'logs', kind: 'net:link', route: 'straight', text: 'tool use' },
  ],
  steps: [
    { id: 'policy', title: 'Only approved servers load', caption: 'Managed settings carry the approved list, matched by command or URL.', actions: [{ do: 'packet', edge: 'rules', label: 'allowlist' }] },
    { id: 'run', title: 'Isolated or remote', caption: 'Local servers run in a container with no network; API wrappers run remotely.', actions: [{ do: 'packet', edge: 'local', label: 'stdio' }, { do: 'packet', edge: 'net', label: 'OAuth', at: 400 }] },
    { id: 'log', title: 'Everything logged', caption: 'Server and tool names go to your logs for incident response.', actions: [{ do: 'packet', edge: 'audit', label: 'events', colour: 'lime' }, { do: 'badge', target: 'policy', text: 'enforced', tone: 'ok', sticky: true }] },
  ],
  related: { walkthroughs: ['model-context-protocol'] },
}
