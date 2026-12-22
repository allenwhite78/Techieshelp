import type { Scene } from '../types'

/**
 * No. 157 (handoff part 2 §3.10): Model Context Protocol (MCP), client → server → tool. The host with one client per
 * server, tools/list discovery, the model choosing a tool, user approval, tools/call and the result going back to the
 * model, then the trust boundaries. Follows the MCP specification (2026-07-28). ArchiMate application elements;
 * Contoso and its servers are fictional.
 */
const B = { w: 200, h: 80 }
export const modelContextProtocol: Scene = {
  slug: 'model-context-protocol',
  title: 'Model Context Protocol (MCP)',
  summary: 'How an AI app uses tools through the Model Context Protocol: the host and its clients, servers on stdio or HTTP, discovering tools with tools/list, the user approving a call, tools/call, and why tool output is untrusted input.',
  category: 'mcp',
  notation: 'archimate',
  canvas: { w: 1200, h: 560 },
  groups: [{ id: 'host', kind: 'archimate:grouping', label: 'Host: the AI app (desktop, IDE or chat)', x: 200, y: 30, w: 500, h: 500 }],
  nodes: [
    { id: 'user', kind: 'archimate:business-actor', label: 'User', x: 20, y: 240, w: 150, h: 80 },
    { id: 'llm', kind: 'archimate:application-component', label: 'Language model', x: 225, y: 235, w: 190, h: 90 },
    { id: 'ca', kind: 'archimate:application-component', label: 'MCP client A', x: 470, y: 110, ...B },
    { id: 'cb', kind: 'archimate:application-component', label: 'MCP client B', x: 470, y: 380, ...B },
    { id: 'sa', kind: 'archimate:application-component', label: 'Ticketing MCP server', sublabel: 'local process · stdio', x: 760, y: 110, ...B },
    { id: 'sb', kind: 'archimate:application-component', label: 'Docs MCP server', sublabel: 'remote · Streamable HTTP', x: 760, y: 380, ...B },
    { id: 'ta', kind: 'archimate:application-function', label: 'Tool: search_tickets', x: 1000, y: 110, w: 180, h: 80 },
    { id: 'tb', kind: 'archimate:application-function', label: 'Tool: search_docs', x: 1000, y: 380, w: 180, h: 80 },
  ],
  edges: [
    { id: 'u-l', from: 'user', to: 'llm', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'l-ca', from: 'llm', to: 'ca', kind: 'archimate:flow', fromSide: 'top', toSide: 'left' },
    { id: 'l-cb', from: 'llm', to: 'cb', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'left' },
    { id: 'ca-sa', from: 'ca', to: 'sa', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'JSON-RPC' },
    { id: 'cb-sb', from: 'cb', to: 'sb', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'JSON-RPC' },
    { id: 'sa-ta', from: 'sa', to: 'ta', kind: 'archimate:composition', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'sb-tb', from: 'sb', to: 'tb', kind: 'archimate:composition', fromSide: 'right', toSide: 'left', route: 'straight' },
  ],
  steps: [
    {
      id: 'parts', title: 'Hosts, clients and servers',
      caption: 'The host is the AI app. For each server it connects to, it runs an MCP client. A server offers tools (actions), resources (data) and prompts. Local servers usually talk over stdio, remote ones over Streamable HTTP.',
      actions: [{ do: 'highlight', target: ['ca', 'cb'], colour: 'cyan' }, { do: 'highlight', target: ['sa', 'sb'], colour: 'violet', at: 800 }],
    },
    {
      id: 'list', title: 'Discover the tools',
      caption: 'Each client sends tools/list. The server replies with every tool’s name, a description and an input schema (JSON Schema). The host can give these to the model so it knows what it may call.',
      actions: [{ do: 'packet', edge: 'ca-sa', label: 'tools/list' }, { do: 'packet', edge: 'cb-sb', label: 'tools/list' }, { do: 'packet', edge: 'ca-sa', label: 'names, schemas', reverse: true, colour: 'violet', at: 1200 }, { do: 'packet', edge: 'cb-sb', label: 'names, schemas', reverse: true, colour: 'violet', at: 1200 }],
    },
    {
      id: 'ask', title: 'The model picks a tool',
      caption: 'The user asks: “Any open tickets about the VPN?” The model decides search_tickets fits and proposes arguments that match its schema: query “VPN”, status “open”.',
      actions: [{ do: 'packet', edge: 'u-l', label: 'question' }, { do: 'highlight', target: 'llm', colour: 'violet', pulse: true, at: 900 }, { do: 'badge', target: 'llm', text: 'search_tickets(VPN, open)', at: 1600 }],
    },
    {
      id: 'approve', title: 'A human stays in the loop',
      caption: 'The specification says there should always be a human able to deny a tool call. The host shows the tool and its arguments, and the user approves. Hosts can remember approval for low-risk, read-only tools.',
      actions: [{ do: 'packet', edge: 'u-l', label: 'approve?', reverse: true, colour: 'amber' }, { do: 'badge', target: 'user', text: 'Approved', tone: 'ok', at: 1100 }],
    },
    {
      id: 'call', title: 'Call the tool',
      caption: 'Client A sends tools/call with the tool name and arguments. The server checks them, runs the search against the ticketing system with its own credentials, and applies its own access rules.',
      actions: [{ do: 'packet', edge: 'l-ca', label: 'call' }, { do: 'packet', edge: 'ca-sa', label: 'tools/call', at: 800 }, { do: 'highlight', target: 'ta', colour: 'lime', pulse: true, at: 1600 }],
    },
    {
      id: 'result', title: 'The result goes back to the model',
      caption: 'The server returns the result as content (text, here three ticket summaries), optionally with structured data. A failure comes back with isError, so the model can correct its arguments and try again.',
      actions: [{ do: 'packet', edge: 'ca-sa', label: '3 tickets', reverse: true, colour: 'lime' }, { do: 'packet', edge: 'l-ca', label: 'result', reverse: true, colour: 'lime', at: 900 }, { do: 'packet', edge: 'u-l', label: 'answer', reverse: true, at: 1800 }],
    },
    {
      id: 'trust', title: 'Treat servers as untrusted',
      caption: 'Tools can run code and reach data, so install servers you trust, give them least privilege and keep secrets in environment variables. Tool descriptions and results can carry prompt injection: treat them as input, not instructions.',
      actions: [{ do: 'highlight', target: ['sa', 'sb', 'ta', 'tb'], colour: 'amber' }, { do: 'badge', target: 'sb', text: 'Untrusted input', tone: 'warn', at: 800 }],
    },
  ],
  transcript: 'The Model Context Protocol as defined in its specification (version 2026-07-28, modelcontextprotocol.io): hosts, clients and servers exchanging JSON-RPC 2.0 messages; tools, resources and prompts; tools/list and tools/call; tool execution errors reported with isError; and the specification’s guidance on user consent and treating tool annotations as untrusted. Explained in our own words; Contoso’s servers are fictional.',
  related: { tools: ['mcp-config-builder', 'tool-schema-builder'], articles: ['mcp-servers-config-security', 'function-calling-tool-schemas'], walkthroughs: ['mcp-stdio-tool-call', 'mcp-remote-oauth', 'where-mcp-fits', 'ai-agent-tool-calls', 'multi-agent-orchestration', 'prompt-injection-guardrails'] },
}
