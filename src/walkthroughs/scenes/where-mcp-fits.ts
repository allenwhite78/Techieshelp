import type { Scene } from '../types'

/**
 * M-W3 (content plan §6): where MCP sits between AI apps and existing APIs, compared with plain function calling and
 * app-specific plugins (ArchiMate application layer). Function calling: the model returns a tool name and arguments and
 * the app runs its own code. MCP standardises how apps find and call tools held in separate servers (specification
 * 2026-07-28: Architecture, Tools, Authorization). The two work together. Contoso is fictional.
 */
const B = { w: 200, h: 80 }
export const whereMcpFits: Scene = {
  slug: 'where-mcp-fits',
  title: 'Where MCP fits: function calling, plugins and APIs',
  summary: 'Three ways to connect AI apps to your systems: function calling in your own code, plugins for one product, and MCP servers any app can use, with what each costs, where they overlap and when MCP isn’t worth it.',
  category: 'mcp',
  notation: 'archimate',
  canvas: { w: 1200, h: 620 },
  groups: [
    { id: 'apps', kind: 'archimate:grouping', label: 'AI apps', x: 30, y: 40, w: 270, h: 540 },
    { id: 'glue', kind: 'archimate:grouping', label: 'Connection', x: 470, y: 40, w: 270, h: 540 },
    { id: 'systems', kind: 'archimate:grouping', label: 'Your systems', x: 910, y: 40, w: 260, h: 540 },
  ],
  nodes: [
    { id: 'own', kind: 'archimate:application-component', label: 'Contoso help bot', sublabel: 'an app you wrote', x: 65, y: 100, ...B },
    { id: 'chat', kind: 'archimate:application-component', label: 'Desktop assistant', x: 65, y: 290, ...B },
    { id: 'ide', kind: 'archimate:application-component', label: 'Code editor', x: 65, y: 460, ...B },
    { id: 'code', kind: 'archimate:application-function', label: 'Tool code', sublabel: 'inside the help bot', x: 505, y: 100, ...B },
    { id: 'plug', kind: 'archimate:application-component', label: 'Plugin', sublabel: 'works in one app', x: 505, y: 235, ...B, hidden: true },
    { id: 'mcp', kind: 'archimate:application-component', label: 'MCP server', sublabel: 'works in many apps', x: 505, y: 400, ...B, hidden: true },
    { id: 'tickets', kind: 'archimate:application-service', label: 'Ticketing API', x: 940, y: 190, ...B },
    { id: 'cmdb', kind: 'archimate:application-service', label: 'Asset database API', x: 940, y: 400, ...B },
  ],
  edges: [
    { id: 'own-code', from: 'own', to: 'code', kind: 'archimate:assignment', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'code-t', from: 'code', to: 'tickets', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', offset: [0, -16] },
    { id: 'chat-plug', from: 'chat', to: 'plug', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', offset: [-16, 0], hidden: true },
    { id: 'plug-t', from: 'plug', to: 'tickets', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', offset: [0, 12], hidden: true },
    { id: 'chat-mcp', from: 'chat', to: 'mcp', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', offset: [16, -12], hidden: true, text: 'MCP' },
    { id: 'ide-mcp', from: 'ide', to: 'mcp', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', offset: [0, 16], hidden: true, text: 'MCP' },
    { id: 'mcp-t', from: 'mcp', to: 'tickets', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', offset: [-20, 30], route: [[870, 420], [870, 260]], hidden: true },
    { id: 'mcp-c', from: 'mcp', to: 'cmdb', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', offset: 14, hidden: true },
  ],
  steps: [
    {
      id: 'problem', title: 'The model can’t reach your systems',
      caption: 'A language model only produces text. To look up a ticket, something has to call the ticketing API for it. The question is where that connecting code lives, and how many times you have to write it.',
      actions: [{ do: 'highlight', target: ['own', 'chat', 'ide'], colour: 'cyan' }, { do: 'highlight', target: ['tickets', 'cmdb'], colour: 'violet', at: 800 }],
    },
    {
      id: 'function', title: 'Function calling: your app, your code',
      caption: 'Here you describe the tools in each request to the model. It replies with a tool name and arguments, and your own code calls the API. It’s direct and easy to test. For one app you control, it’s often all you need.',
      actions: [{ do: 'packet', edge: 'own-code', label: 'get_ticket(…)' }, { do: 'packet', edge: 'code-t', label: 'API call', at: 900 }, { do: 'highlight', target: 'code', colour: 'lime', at: 900 }],
    },
    {
      id: 'plugin', title: 'Plugins: one per product',
      caption: 'You can’t add code to an assistant you didn’t write, so many products have their own plugin format. It works well inside that product. Supporting a second product usually means building and maintaining another one.',
      actions: [{ do: 'show', target: 'plug' }, { do: 'draw', edge: 'chat-plug', at: 500 }, { do: 'draw', edge: 'plug-t', at: 700 }, { do: 'packet', edge: 'chat-plug', label: 'its own format', colour: 'amber', at: 1000 }, { do: 'badge', target: 'ide', text: 'needs another plugin', tone: 'warn', at: 1600 }],
    },
    {
      id: 'mcp', title: 'MCP: one server, many apps',
      caption: 'An MCP server holds the connecting code and describes its tools in a standard way. Any app that speaks MCP can use it, so the desktop assistant and the code editor share one server.',
      actions: [{ do: 'show', target: 'mcp' }, { do: 'draw', edge: 'chat-mcp', at: 400 }, { do: 'draw', edge: 'ide-mcp', at: 400 }, { do: 'draw', edge: 'mcp-t', at: 800 }, { do: 'draw', edge: 'mcp-c', at: 800 }, { do: 'packet', edge: 'chat-mcp', label: 'tools/call', at: 1200 }, { do: 'packet', edge: 'ide-mcp', label: 'tools/call', at: 1200 }],
    },
    {
      id: 'together', title: 'They work together',
      caption: 'MCP doesn’t replace function calling. The app still gives the model a list of tools and gets back a name and arguments. MCP standardises the other half: how the app finds those tools and runs them.',
      actions: [{ do: 'highlight', target: ['chat', 'ide'], colour: 'lime' }, { do: 'badge', target: 'chat', text: 'function calling here', tone: 'ok', at: 500 }, { do: 'badge', target: 'mcp', text: 'MCP here', tone: 'ok', at: 900 }],
    },
    {
      id: 'api', title: 'Your APIs stay in charge',
      caption: 'The MCP server is a thin layer over APIs you already have. Keep access rules in those APIs, give the server its own least-privilege access, and offer a few clear tasks rather than copying every API method.',
      actions: [{ do: 'packet', edge: 'mcp-t', label: 'own credentials', locked: true }, { do: 'packet', edge: 'mcp-c', label: 'read only', locked: true, at: 500 }, { do: 'highlight', target: ['tickets', 'cmdb'], colour: 'violet', at: 900 }],
    },
    {
      id: 'choose', title: 'Which should you use?',
      caption: 'One app that you write: function calling. A deep feature in one product: its plugin. The same tools in several AI apps, or a service for other teams: MCP. Every MCP server is also something to patch, secure and own.',
      actions: [{ do: 'badge', target: 'code', text: 'one app of yours', tone: 'ok' }, { do: 'badge', target: 'plug', text: 'one product', tone: 'ok', at: 400 }, { do: 'badge', target: 'mcp', text: 'many apps', tone: 'ok', at: 800 }],
    },
  ],
  transcript: 'How AI applications reach existing systems: function calling inside an application’s own code, product-specific plugins, and Model Context Protocol servers (specification dated 2026-07-28, modelcontextprotocol.io) that any compatible application can use. Shown with ArchiMate application-layer elements, in our own words; Contoso is fictional.',
  related: { tools: ['tool-schema-builder', 'mcp-config-builder'], articles: ['function-calling-tool-schemas', 'mcp-servers-config-security'], walkthroughs: ['model-context-protocol', 'mcp-stdio-tool-call', 'ai-agent-tool-calls'] },
}
