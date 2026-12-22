import type { Scene } from '../types'
import { lifelines, messages } from './_build'

/**
 * M-W1 (content plan §6): one MCP tool call on the wire, over stdio. Follows the specification dated 2026-07-28, which
 * removed the initialize handshake: every request carries its protocol version and client capabilities in _meta,
 * server/discover is optional but recommended as a probe on stdio, results carry resultType, and tools/list results
 * carry ttlMs and cacheScope (Transports → stdio, Discovery, Tools, Key Changes). Older servers (2025-11-25 and
 * earlier) still use initialize. The overview is in model-context-protocol; this one is the messages. Names fictional.
 */
export const mcpStdioToolCall: Scene = {
  slug: 'mcp-stdio-tool-call',
  title: 'An MCP tool call, message by message',
  summary: 'What an AI app and a local MCP server say to each other over stdio: starting the process, server/discover, tools/list, the approved tools/call, the result and shutting down, using the current specification.',
  category: 'mcp',
  notation: 'sequence',
  canvas: { w: 1200, h: 740 },
  nodes: lifelines([{ id: 'user', label: 'User' }, { id: 'model', label: 'Language model' }, { id: 'app', label: 'AI app (MCP client)' }, { id: 'server', label: 'MCP server process' }], 1200, { w: 220 }),
  edges: messages([
    ['launch', 'app', 'server', 'start the process'],
    ['discover', 'app', 'server', 'server/discover'],
    ['versions', 'server', 'app', 'versions, capabilities', true],
    ['list', 'app', 'server', 'tools/list'],
    ['tools', 'server', 'app', 'names, descriptions, schemas', true],
    ['ask', 'user', 'app', 'How many hosts fit in 10.0.0.0/26?'],
    ['prompt', 'app', 'model', 'question + tools'],
    ['choose', 'model', 'app', 'use subnet_info', true],
    ['call', 'app', 'server', 'tools/call · id 3'],
    ['result', 'server', 'app', 'result · id 3', true],
    ['answer', 'app', 'user', '62 usable addresses', true],
  ], { y0: 130, step: 53 }),
  steps: [
    {
      id: 'launch', title: 'The app starts the server',
      caption: 'A local MCP server is just a program. The AI app starts it, then writes to its standard input and reads its standard output, one JSON-RPC message per line. No port is opened. Logs go to standard error, never standard output.',
      actions: [{ do: 'draw', edge: 'launch' }, { do: 'packet', edge: 'launch', label: 'command + env', colour: 'violet' }, { do: 'badge', target: 'server', text: 'stdin / stdout', tone: 'ok', at: 900 }],
    },
    {
      id: 'discover', title: 'Which version do you speak?',
      caption: 'The app sends server/discover, and the server lists its protocol versions and what it offers. Since the July 2026 version there’s no opening handshake: every request states its own version. For older servers, the app falls back to initialize.',
      actions: [{ do: 'draw', edge: 'discover' }, { do: 'packet', edge: 'discover', label: '2026-07-28?' }, { do: 'draw', edge: 'versions', at: 900 }, { do: 'packet', edge: 'versions', label: 'yes, tools', colour: 'lime', at: 900 }],
    },
    {
      id: 'list', title: 'What can you do?',
      caption: 'tools/list returns each tool’s name, a description and a JSON Schema for its inputs. The reply also says how long it may be cached (ttlMs), so the app needn’t ask again before every question.',
      actions: [{ do: 'draw', edge: 'list' }, { do: 'packet', edge: 'list', label: 'tools/list' }, { do: 'draw', edge: 'tools', at: 900 }, { do: 'packet', edge: 'tools', label: 'subnet_info', colour: 'violet', at: 900 }],
    },
    {
      id: 'choose', title: 'The model chooses, the app calls',
      caption: 'The app gives the model your question and the tool list. The model answers with a tool name and arguments. It can’t run anything itself: it never talks to the server, only to the app.',
      actions: [{ do: 'draw', edge: 'ask' }, { do: 'packet', edge: 'ask', label: 'question' }, { do: 'draw', edge: 'prompt', at: 800 }, { do: 'packet', edge: 'prompt', label: 'question + tools', at: 800 }, { do: 'draw', edge: 'choose', at: 1600 }, { do: 'packet', edge: 'choose', label: 'subnet_info', colour: 'violet', at: 1600 }],
    },
    {
      id: 'approve', title: 'You can say no',
      caption: 'Before calling, the app should show the tool and its arguments and let you refuse. The specification says there should always be a person able to deny a call. Many apps let you pre-approve tools that only read.',
      actions: [{ do: 'badge', target: 'app', text: 'allow subnet_info?', tone: 'warn' }, { do: 'badge', target: 'user', text: 'approved', tone: 'ok', at: 900 }, { do: 'highlight', target: 'user', colour: 'lime', at: 900 }],
    },
    {
      id: 'call', title: 'One line out, one line back',
      caption: 'The app writes a tools/call request with an id, the tool’s name and its arguments. The reply carries the same id, so answers can come back in any order. It holds the text for the model, and isError if the tool failed.',
      actions: [{ do: 'draw', edge: 'call' }, { do: 'packet', edge: 'call', label: 'cidr: 10.0.0.0/26' }, { do: 'draw', edge: 'result', at: 1000 }, { do: 'packet', edge: 'result', label: 'usable: 62', colour: 'lime', at: 1000 }],
    },
    {
      id: 'answer', title: 'From result to answer',
      caption: 'The app passes the result to the model, which writes the reply you see. Treat what a server returns as data, not instructions: text in a result could be trying to steer the model.',
      actions: [{ do: 'highlight', target: ['app', 'model'], colour: 'cyan' }, { do: 'draw', edge: 'answer', at: 800 }, { do: 'packet', edge: 'answer', label: 'answer', colour: 'lime', at: 800 }],
    },
    {
      id: 'close', title: 'Closing down, or crashing',
      caption: 'To finish, the app closes the server’s input and waits for it to exit. If the server crashes instead, the app should start it again and can retry the lost request: the protocol keeps no session, so there’s nothing to rebuild.',
      actions: [{ do: 'badge', target: 'server', text: 'input closed: exit', tone: 'warn' }, { do: 'highlight', target: 'server', colour: 'amber' }],
    },
  ],
  transcript: 'One tool call between an AI application and a local MCP server over the stdio transport, following the Model Context Protocol specification dated 2026-07-28 (modelcontextprotocol.io): newline-delimited JSON-RPC messages, server/discover, tools/list with caching hints, tools/call matched by id, isError, and shutdown by closing standard input. Explained in our own words.',
  related: { tools: ['mcp-config-builder', 'tool-schema-builder'], articles: ['mcp-servers-config-security', 'function-calling-tool-schemas'], walkthroughs: ['model-context-protocol', 'mcp-remote-oauth', 'where-mcp-fits'] },
}
