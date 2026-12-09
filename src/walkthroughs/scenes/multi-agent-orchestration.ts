import type { Scene } from '../types'

/**
 * No. 158 (handoff part 2 §3.10): multi-agent orchestration. A lead (orchestrator) agent plans, hands subtasks to
 * worker agents that run in parallel with their own context and tools, combines their findings, and a reviewer agent
 * checks the result before it goes back. Patterns as named in Anthropic’s “Building effective agents” (2024).
 * ArchiMate application elements; the task is fictional.
 */
const W = { x: 620, w: 240, h: 80 }
export const multiAgentOrchestration: Scene = {
  slug: 'multi-agent-orchestration',
  title: 'Multi-agent orchestration',
  summary: 'How a lead agent splits a large task across worker agents that run in parallel, combines what they find, and has a reviewer check it: the orchestrator-worker and evaluator patterns, and the cost of using several agents.',
  category: 'ai',
  notation: 'archimate',
  canvas: { w: 1200, h: 580 },
  nodes: [
    { id: 'user', kind: 'archimate:business-actor', label: '“Compare three backup products for our 40 servers”', x: 20, y: 240, w: 210, h: 100 },
    { id: 'plan', kind: 'archimate:data-object', label: 'Plan and findings', x: 20, y: 50, w: 210, h: 80, hidden: true },
    { id: 'lead', kind: 'archimate:application-component', label: 'Lead agent (orchestrator)', x: 300, y: 245, w: 220, h: 90 },
    { id: 'w1', kind: 'archimate:application-component', label: 'Worker: Product A', sublabel: 'own context · web search', ...W, y: 60, hidden: true },
    { id: 'w2', kind: 'archimate:application-component', label: 'Worker: Product B', sublabel: 'own context · web search', ...W, y: 250, hidden: true },
    { id: 'w3', kind: 'archimate:application-component', label: 'Worker: Product C', sublabel: 'own context · web search', ...W, y: 440, hidden: true },
    { id: 'rev', kind: 'archimate:application-component', label: 'Reviewer agent', sublabel: 'checks against the brief', x: 300, y: 450, w: 220, h: 90, hidden: true },
    { id: 'src', kind: 'archimate:business-object', label: 'Vendor docs and pricing', x: 940, y: 250, w: 220, h: 80, hidden: true },
  ],
  edges: [
    { id: 'u-l', from: 'user', to: 'lead', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'l-p', from: 'lead', to: 'plan', kind: 'archimate:access', fromSide: 'top', toSide: 'right', hidden: true },
    { id: 'l-w1', from: 'lead', to: 'w1', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', offset: [-20, 0], hidden: true },
    { id: 'l-w2', from: 'lead', to: 'w2', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'l-w3', from: 'lead', to: 'w3', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', offset: [20, 0], hidden: true },
    { id: 'w1-s', from: 'w1', to: 'src', kind: 'archimate:access', fromSide: 'right', toSide: 'top', hidden: true },
    { id: 'w2-s', from: 'w2', to: 'src', kind: 'archimate:access', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'w3-s', from: 'w3', to: 'src', kind: 'archimate:access', fromSide: 'right', toSide: 'bottom', hidden: true },
    { id: 'l-r', from: 'lead', to: 'rev', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
  ],
  steps: [
    {
      id: 'task', title: 'A task too big for one pass',
      caption: 'Some tasks split naturally into independent parts: researching three products is three separate pieces of reading. One agent would do them one after another, filling a single context window.',
      actions: [{ do: 'packet', edge: 'u-l', label: 'task' }, { do: 'highlight', target: 'lead', colour: 'violet', at: 900 }],
    },
    {
      id: 'plan', title: 'The lead agent plans',
      caption: 'The orchestrator breaks the task into subtasks, each with a clear brief: what to find, the format to return and when to stop. It keeps the plan somewhere it can come back to.',
      actions: [{ do: 'show', target: 'plan' }, { do: 'draw', edge: 'l-p', at: 300 }, { do: 'packet', edge: 'l-p', label: 'plan', at: 600 }],
    },
    {
      id: 'fan-out', title: 'Workers run in parallel',
      caption: 'Each worker is a separate model call or agent loop with its own context and tools. They work at the same time, so the whole job finishes sooner, and each context only holds its own part.',
      actions: [{ do: 'show', target: ['w1', 'w2', 'w3'] }, { do: 'draw', edge: 'l-w1', at: 300 }, { do: 'draw', edge: 'l-w2', at: 300 }, { do: 'draw', edge: 'l-w3', at: 300 }, { do: 'packet', edge: 'l-w1', label: 'brief', at: 700 }, { do: 'packet', edge: 'l-w2', label: 'brief', at: 700 }, { do: 'packet', edge: 'l-w3', label: 'brief', at: 700 }],
    },
    {
      id: 'research', title: 'Workers use their tools',
      caption: 'Each worker searches, reads and keeps only what matters, then returns a short, structured result: features, licensing, restore options and price, with sources.',
      actions: [{ do: 'show', target: 'src' }, { do: 'draw', edge: 'w1-s', at: 200 }, { do: 'draw', edge: 'w2-s', at: 200 }, { do: 'draw', edge: 'w3-s', at: 200 }, { do: 'packet', edge: 'w1-s', label: 'search', at: 600 }, { do: 'packet', edge: 'w2-s', label: 'search', at: 600 }, { do: 'packet', edge: 'w3-s', label: 'search', at: 600 }],
    },
    {
      id: 'combine', title: 'The lead combines the results',
      caption: 'Results come back to the orchestrator, which compares them side by side and writes a draft recommendation. It can send a worker back if something is missing.',
      actions: [{ do: 'packet', edge: 'l-w1', label: 'findings', reverse: true, colour: 'lime' }, { do: 'packet', edge: 'l-w2', label: 'findings', reverse: true, colour: 'lime' }, { do: 'packet', edge: 'l-w3', label: 'findings', reverse: true, colour: 'lime' }, { do: 'badge', target: 'lead', text: 'Draft ready', at: 1500 }],
    },
    {
      id: 'review', title: 'A reviewer checks the draft',
      caption: 'In the evaluator pattern, a second agent checks the draft against the brief and gives feedback: here, that Product C’s price excludes storage. The lead fixes it before answering.',
      actions: [{ do: 'show', target: 'rev' }, { do: 'draw', edge: 'l-r', at: 300 }, { do: 'packet', edge: 'l-r', label: 'draft', at: 600 }, { do: 'packet', edge: 'l-r', label: 'feedback', reverse: true, colour: 'amber', at: 1500 }, { do: 'badge', target: 'rev', text: 'Price missing storage', tone: 'warn', at: 1500 }],
    },
    {
      id: 'answer', title: 'One answer goes back',
      caption: 'The user gets one comparison with sources. They never see the workers; the orchestrator is the single point of contact.',
      actions: [{ do: 'packet', edge: 'u-l', label: 'comparison', reverse: true, colour: 'lime' }],
    },
    {
      id: 'cost', title: 'More agents, more cost',
      caption: 'Every agent reads and writes its own tokens, so multi-agent runs cost several times more and are harder to debug. Use them for broad, parallel work; a single agent with good tools is simpler for most tasks.',
      actions: [{ do: 'highlight', target: ['w1', 'w2', 'w3', 'rev'], colour: 'amber' }],
    },
  ],
  transcript: 'The orchestrator-workers and evaluator-optimiser patterns as described in Anthropic’s “Building effective agents” (December 2024), explained in our own words. The backup products and the task are fictional.',
  related: { tools: ['agent-instructions-builder', 'mcp-config-builder'], articles: ['claude-md-agents-md-ai-coding-instructions', 'function-calling-tool-schemas'], walkthroughs: ['ai-agent-tool-calls', 'model-context-protocol'] },
}
