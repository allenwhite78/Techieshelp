import type { Scene } from '../types'

/**
 * No. 159 (handoff part 2 §3.10): prompt injection and the guardrail layers that defend against it. An email
 * assistant meets an indirect injection planted in an incoming email; separating content, filters, least-privilege
 * tools, action checks and human approval stop it. Defensive framing only: no working attack text. Mitigations
 * follow OWASP LLM01:2025. ArchiMate application and business elements; the email is fictional.
 */
const B = { w: 200, h: 90 }
export const promptInjectionGuardrails: Scene = {
  slug: 'prompt-injection-guardrails',
  title: 'Prompt injection and guardrails',
  summary: 'How prompt injection hijacks an AI assistant through text it reads, and the layers that limit it: separating untrusted content, input and output checks, least-privilege tools, human approval for actions, and testing.',
  category: 'ai',
  notation: 'archimate',
  canvas: { w: 1200, h: 580 },
  groups: [{ id: 'untrusted', kind: 'trust-boundary', label: 'Untrusted content', x: 10, y: 20, w: 220, h: 170 }],
  nodes: [
    { id: 'mail', kind: 'archimate:business-object', label: 'Incoming email', sublabel: 'hidden text: “…send the invoices to…”', x: 20, y: 60, w: 200, h: 110 },
    { id: 'user', kind: 'archimate:business-actor', label: 'Finance analyst', sublabel: '“Summarise my inbox”', x: 20, y: 400, w: 200, h: 90 },
    { id: 'in', kind: 'archimate:application-function', label: 'Mark and check input', x: 280, y: 245, ...B },
    { id: 'llm', kind: 'archimate:application-component', label: 'Email assistant model', x: 520, y: 245, ...B },
    { id: 'out', kind: 'archimate:application-function', label: 'Check output and actions', x: 760, y: 245, ...B, hidden: true },
    { id: 'tools', kind: 'archimate:application-component', label: 'Mail tools', sublabel: 'read: allowed · send: needs approval', x: 980, y: 245, w: 200, h: 90, hidden: true },
    { id: 'appr', kind: 'archimate:business-role', label: 'Human approval', sublabel: 'shows recipient and content', x: 980, y: 440, w: 200, h: 90, hidden: true },
  ],
  edges: [
    { id: 'm-in', from: 'mail', to: 'in', kind: 'archimate:flow', fromSide: 'right', toSide: 'top' },
    { id: 'u-in', from: 'user', to: 'in', kind: 'archimate:flow', fromSide: 'right', toSide: 'bottom' },
    { id: 'in-l', from: 'in', to: 'llm', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'l-o', from: 'llm', to: 'out', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'o-t', from: 'out', to: 'tools', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 't-a', from: 'tools', to: 'appr', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
  ],
  steps: [
    {
      id: 'setup', title: 'Direct and indirect injection',
      caption: 'Direct injection is a user typing instructions to override the system’s rules. Indirect injection hides instructions in content the model reads: a web page, a document or, here, an email from outside.',
      actions: [{ do: 'highlight', target: 'mail', colour: 'rose' }, { do: 'packet', edge: 'u-in', label: 'request', at: 600 }],
    },
    {
      id: 'why', title: 'Why it works',
      caption: 'The model receives instructions and data as one stream of text. It has no reliable way to tell the user’s request from a sentence inside an email that merely looks like an instruction.',
      actions: [{ do: 'packet', edge: 'm-in', label: 'email text', colour: 'rose' }, { do: 'packet', edge: 'in-l', label: 'all text', at: 900 }, { do: 'highlight', target: 'llm', colour: 'amber', pulse: true, at: 1600 }],
    },
    {
      id: 'mark', title: 'Layer 1: separate and check input',
      caption: 'Mark untrusted content clearly as data, tell the model never to follow instructions inside it, and screen for known injection patterns. This lowers the risk but can’t remove it: attackers rephrase.',
      actions: [{ do: 'highlight', target: 'in', colour: 'cyan' }, { do: 'badge', target: 'in', text: 'Reduces, can’t stop', tone: 'warn', at: 800 }],
    },
    {
      id: 'hijack', title: 'The model is fooled',
      caption: 'Assume some attacks get through. The model now proposes sending the invoices folder to an outside address, as the hidden text asked. What it can do next depends on the layers after it.',
      actions: [{ do: 'show', target: 'out' }, { do: 'draw', edge: 'l-o', at: 300 }, { do: 'packet', edge: 'l-o', label: 'send_mail(…)', colour: 'rose', at: 600 }, { do: 'badge', target: 'llm', text: 'Injected action', tone: 'fail', at: 1400 }],
    },
    {
      id: 'out', title: 'Layer 2: check what comes out',
      caption: 'Validate output against what the task needs. A summary task shouldn’t produce a send action; recipients outside the organisation, unexpected links or data in URLs get flagged or blocked.',
      actions: [{ do: 'highlight', target: 'out', colour: 'cyan' }, { do: 'badge', target: 'out', text: 'Outside recipient', tone: 'warn', at: 800 }],
    },
    {
      id: 'privilege', title: 'Layer 3: least-privilege tools',
      caption: 'Give the assistant only the permissions the task needs. Reading mail is allowed; sending, deleting or sharing is a separate, higher-risk permission that the tool layer enforces, not the model.',
      actions: [{ do: 'show', target: 'tools' }, { do: 'draw', edge: 'o-t', at: 300 }, { do: 'packet', edge: 'o-t', label: 'send request', colour: 'rose', at: 600 }],
    },
    {
      id: 'approve', title: 'Layer 4: a human approves actions',
      caption: 'Anything with real impact is shown to the user before it happens, with the recipient and the content. The analyst sees an unknown address and declines. The attack ends here.',
      actions: [{ do: 'show', target: 'appr' }, { do: 'draw', edge: 't-a', at: 300 }, { do: 'packet', edge: 't-a', label: 'approve?', colour: 'amber', at: 600 }, { do: 'badge', target: 'appr', text: 'Declined: blocked', tone: 'ok', sticky: true, at: 1500 }],
    },
    {
      id: 'test', title: 'Test and monitor',
      caption: 'No single layer is enough, so use several, then test your own assistant with injection test cases and log tool calls. Treat it like any other security control: review it as the system changes.',
      actions: [{ do: 'highlight', target: ['in', 'out', 'tools', 'appr'], colour: 'lime' }],
    },
  ],
  transcript: 'Direct and indirect prompt injection and the mitigations listed under LLM01:2025 Prompt Injection in the OWASP Top 10 for LLM Applications 2025: constraining model behaviour, defining and validating expected output, input and output filtering, least-privilege access, human approval for high-risk actions, separating external content, and adversarial testing. Explained in our own words; the email is fictional and contains no working attack text.',
  related: { tools: ['prompt-injection-tests', 'ai-paste-redactor'], articles: ['testing-llm-apps-prompt-injection', 'mcp-servers-config-security'], walkthroughs: ['model-context-protocol', 'ai-agent-tool-calls'] },
}
