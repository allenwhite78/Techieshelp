import type { Scene } from '../types'
import { lifelines, messages } from './_build'

/**
 * A tool-using agent loop: the model receives tool definitions (name, description, JSON schema), returns
 * structured tool calls instead of text, the application executes them and returns results, until the model
 * produces a final answer. Consequential actions gated by human approval; tool output treated as untrusted.
 */
export const aiAgentToolCalls: Scene = {
  slug: 'ai-agent-tool-calls',
  title: 'An AI agent calling tools',
  summary: 'How an AI agent gets things done: the model asks for tools, the application runs them and returns results, in a loop, with approval before anything consequential happens.',
  category: 'ai',
  notation: 'sequence',
  canvas: { w: 1200, h: 620 },
  nodes: lifelines([{ id: 'user', label: 'User' }, { id: 'app', label: 'Agent app (runs tools)' }, { id: 'llm', label: 'Language model' }, { id: 'tool', label: 'Helpdesk API (tool)' }], 1200),
  edges: messages([
    ['ask', 'user', 'app', 'Close ticket 4711 if it’s fixed'],
    ['prompt', 'app', 'llm', 'request + tool definitions'],
    ['call1', 'llm', 'app', 'tool call: get_ticket(4711)', true],
    ['exec1', 'app', 'tool', 'GET /tickets/4711'],
    ['res1', 'tool', 'app', 'status: fixed, confirmed by user', true],
    ['feed1', 'app', 'llm', 'tool result'],
    ['call2', 'llm', 'app', 'tool call: close_ticket(4711)', true],
    ['approve', 'app', 'user', 'Approve closing 4711?', true],
    ['yes', 'user', 'app', 'Approve'],
    ['exec2', 'app', 'tool', 'POST /tickets/4711/close'],
    ['feed2', 'app', 'llm', 'tool result: closed'],
    ['final', 'llm', 'app', 'final answer', true],
    ['reply', 'app', 'user', 'Ticket 4711 is closed', true],
  ], { y0: 118, step: 36 }),
  steps: [
    {
      id: 'loop', title: 'An agent is a model in a loop',
      caption: 'An agent pairs a language model with tools it can ask to use. The model never touches systems itself: it proposes tool calls, and the agent app decides whether to run them and with what permissions.',
      actions: [{ do: 'highlight', target: ['app', 'llm'] }],
    },
    {
      id: 'request', title: 'The request and the tool list',
      caption: 'The user asks the agent to close a ticket if it’s fixed. The app sends the model the request plus the tools available, each with a name, a description and a schema for its arguments.',
      actions: [{ do: 'draw', edge: 'ask' }, { do: 'packet', edge: 'ask', label: 'request', at: 300 }, { do: 'draw', edge: 'prompt', at: 1300 }, { do: 'packet', edge: 'prompt', label: 'prompt + tools', at: 1600 }],
    },
    {
      id: 'tool-call', title: 'The model asks for a tool',
      caption: 'The model can’t know the ticket’s status, so instead of answering it returns a structured tool call: get_ticket with id 4711. The app checks the call is well formed and allowed before running it.',
      actions: [{ do: 'draw', edge: 'call1' }, { do: 'packet', edge: 'call1', label: 'get_ticket(4711)', colour: 'violet', at: 300 }, { do: 'badge', target: 'app', text: 'Allowed: read-only', tone: 'ok', at: 1500 }],
    },
    {
      id: 'execute', title: 'The app runs it and reports back',
      caption: 'The app calls the helpdesk API with its own credentials and passes the result back to the model. The model now knows the ticket is fixed and the user confirmed it.',
      actions: [
        { do: 'draw', edge: 'exec1' }, { do: 'packet', edge: 'exec1', label: 'GET', at: 300 },
        { do: 'draw', edge: 'res1', at: 1200 }, { do: 'packet', edge: 'res1', label: 'status: fixed', colour: 'lime', at: 1500 },
        { do: 'draw', edge: 'feed1', at: 2400 }, { do: 'packet', edge: 'feed1', label: 'result', at: 2700 },
      ],
    },
    {
      id: 'next', title: 'The next step changes something',
      caption: 'With that information the model asks to call close_ticket. Unlike a lookup, this has a side effect. The loop of call, run, return carries on until the model has what it needs.',
      actions: [{ do: 'draw', edge: 'call2' }, { do: 'packet', edge: 'call2', label: 'close_ticket(4711)', colour: 'amber', at: 300 }],
    },
    {
      id: 'approve', title: 'A human approves consequential actions',
      caption: 'The app is set to ask before any action that changes data, sends messages or spends money. The user sees exactly what will happen and approves. Read-only tools can run without asking.',
      actions: [
        { do: 'draw', edge: 'approve' }, { do: 'packet', edge: 'approve', label: 'approve?', colour: 'amber', at: 300 },
        { do: 'draw', edge: 'yes', at: 1300 }, { do: 'packet', edge: 'yes', label: 'yes', colour: 'lime', at: 1600 },
      ],
    },
    {
      id: 'finish', title: 'Act, then answer',
      caption: 'The app closes the ticket and returns the result. Having nothing left to do, the model writes a final answer instead of another tool call, and the app shows it to the user.',
      actions: [
        { do: 'draw', edge: 'exec2' }, { do: 'packet', edge: 'exec2', label: 'POST close', at: 300 },
        { do: 'draw', edge: 'feed2', at: 1200 }, { do: 'packet', edge: 'feed2', label: 'closed', at: 1500 },
        { do: 'draw', edge: 'final', at: 2400 }, { do: 'packet', edge: 'final', label: 'answer', colour: 'lime', at: 2700 },
        { do: 'draw', edge: 'reply', at: 3600 }, { do: 'packet', edge: 'reply', label: 'done', colour: 'lime', at: 3900 },
      ],
    },
    {
      id: 'guardrails', title: 'Guardrails',
      caption: 'Give tools the least access they need. Treat tool results as untrusted data: a ticket could contain text crafted to trick the model into other actions (prompt injection). Cap the number of steps and log every call.',
      actions: [{ do: 'highlight', target: ['app', 'tool'], colour: 'amber', pulse: true }, { do: 'badge', target: 'tool', text: 'Least privilege', tone: 'ok' }],
    },
  ],
  related: { tools: ['token-counter'], articles: ['llm-tokens-context-window-explained'], walkthroughs: ['llm-request-flow', 'rag-retrieval-augmented-generation'] },
}
