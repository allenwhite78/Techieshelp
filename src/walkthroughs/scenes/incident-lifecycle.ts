import type { Scene } from '../types'

/**
 * ITIL-style incident management as an ArchiMate business-process chain: detect and log, categorise,
 * prioritise by impact and urgency, functional escalation to a resolver group, hierarchical escalation for
 * a major incident, resolve and recover, close, and hand over to problem management for root cause.
 */
const X = [30, 225, 420, 615, 810, 1005]
const P = { y: 260, w: 165, h: 80 }
export const incidentLifecycle: Scene = {
  slug: 'incident-lifecycle',
  title: 'Incident lifecycle and escalation',
  summary: 'How an IT incident moves from first report to closure: logging, prioritising by impact and urgency, functional and hierarchical escalation, resolution and the hand-off to problem management.',
  category: 'itsm-sre',
  notation: 'archimate',
  canvas: { w: 1200, h: 600 },
  nodes: [
    { id: 'user', kind: 'archimate:business-actor', label: 'User', x: X[0], y: 60, w: 165, h: 70 },
    { id: 'sd', kind: 'archimate:business-role', label: 'Service desk', x: X[1], y: 60, w: 165, h: 70 },
    { id: 'l2', kind: 'archimate:business-role', label: 'Messaging team (L2)', x: X[3], y: 60, w: 165, h: 70, hidden: true },
    { id: 'mim', kind: 'archimate:business-role', label: 'Major incident manager', x: X[4], y: 60, w: 165, h: 70, hidden: true },
    { id: 'ev', kind: 'archimate:business-event', label: 'Email not sending', x: X[0], y: P.y, w: P.w, h: P.h },
    { id: 'p1', kind: 'archimate:business-process', label: 'Log and categorise', x: X[1], ...P },
    { id: 'p2', kind: 'archimate:business-process', label: 'Prioritise', x: X[2], ...P },
    { id: 'p3', kind: 'archimate:business-process', label: 'Investigate and diagnose', x: X[3], ...P },
    { id: 'p4', kind: 'archimate:business-process', label: 'Resolve and recover', x: X[4], ...P },
    { id: 'p5', kind: 'archimate:business-process', label: 'Close', x: X[5], ...P },
    { id: 'rec', kind: 'archimate:business-object', label: 'Incident record', x: X[2], y: 460, w: 165, h: 70 },
    { id: 'prob', kind: 'archimate:business-object', label: 'Problem record', x: X[5], y: 460, w: 165, h: 70, hidden: true },
  ],
  edges: [
    { id: 'reports', from: 'user', to: 'ev', kind: 'archimate:association', fromSide: 'bottom', toSide: 'top', route: 'straight' },
    { id: 'a-sd', from: 'sd', to: 'p1', kind: 'archimate:assignment', fromSide: 'bottom', toSide: 'top', route: 'straight' },
    { id: 'a-l2', from: 'l2', to: 'p3', kind: 'archimate:assignment', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
    { id: 'a-mim', from: 'mim', to: 'p4', kind: 'archimate:assignment', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
    { id: 't0', from: 'ev', to: 'p1', kind: 'archimate:triggering', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    ...[1, 2, 3, 4].map((i) => ({ id: `t${i}`, from: `p${i}`, to: `p${i + 1}`, kind: 'archimate:triggering' as const, fromSide: 'right' as const, toSide: 'left' as const, route: 'straight' as const, hidden: true })),
    { id: 'writes', from: 'p2', to: 'rec', kind: 'archimate:access', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
    { id: 'handoff', from: 'p5', to: 'prob', kind: 'archimate:triggering', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
  ],
  steps: [
    {
      id: 'definition', title: 'An incident is an unplanned interruption',
      caption: 'An incident is anything that interrupts a service or reduces its quality. Incident management has one aim: restore normal service as quickly as possible. Finding the root cause comes later.',
      actions: [{ do: 'highlight', target: 'ev', colour: 'rose' }],
    },
    {
      id: 'log', title: 'Detect and log',
      caption: 'A user reports that email isn’t sending, or monitoring spots it first. The service desk logs an incident record, categorises it (Email, Sending) and checks for a known fix or a wider outage.',
      actions: [{ do: 'packet', edge: 'reports', label: 'call' }, { do: 'draw', edge: 't0', at: 1000 }, { do: 'packet', edge: 't0', at: 1300 }, { do: 'highlight', target: ['sd', 'p1'], at: 2200 }],
    },
    {
      id: 'prioritise', title: 'Prioritise: impact × urgency',
      caption: 'Priority comes from impact (how many people or how much business is affected) and urgency (how quickly it hurts). A whole department unable to send email is high impact and high urgency: priority 2.',
      actions: [{ do: 'draw', edge: 't1' }, { do: 'draw', edge: 'writes', at: 500 }, { do: 'badge', target: 'p2', text: 'P2: 4 h to resolve', tone: 'warn', sticky: true, at: 900 }, { do: 'badge', target: 'rec', text: 'INC0041872', tone: 'ok', sticky: true, at: 900 }],
    },
    {
      id: 'functional', title: 'Functional escalation',
      caption: 'The service desk can’t fix it on first contact, so it assigns the incident to the team with the right skills, the messaging team. Moving work sideways to more expertise is functional escalation.',
      actions: [{ do: 'draw', edge: 't2' }, { do: 'show', target: 'l2', at: 500 }, { do: 'draw', edge: 'a-l2', at: 900 }, { do: 'packet', edge: 't2', label: 'assign', at: 300 }],
    },
    {
      id: 'hierarchical', title: 'Hierarchical escalation',
      caption: 'It turns out the whole mail relay is down for every site. That makes it a major incident, so it escalates upward: a major incident manager takes charge of coordination and regular updates to the business.',
      actions: [{ do: 'show', target: 'mim' }, { do: 'draw', edge: 'a-mim', at: 400 }, { do: 'badge', target: 'p2', text: 'Raised to P1', tone: 'fail', sticky: true, at: 800 }],
    },
    {
      id: 'resolve', title: 'Resolve and recover',
      caption: 'The team restarts the failed relay service and mail flows again. A workaround that restores service counts as a resolution, even if the underlying cause isn’t known yet.',
      actions: [{ do: 'draw', edge: 't3' }, { do: 'packet', edge: 't3', label: 'fix', colour: 'lime', at: 300 }, { do: 'badge', target: 'p4', text: 'Service restored', tone: 'ok', sticky: true, at: 1500 }],
    },
    {
      id: 'close', title: 'Confirm and close',
      caption: 'The service desk confirms with users that mail is working, records the resolution and closes the incident. Accurate categories and resolution notes make the next similar incident faster to fix.',
      actions: [{ do: 'draw', edge: 't4' }, { do: 'packet', edge: 't4', label: 'confirm', colour: 'lime', at: 300 }, { do: 'badge', target: 'p5', text: 'Closed', tone: 'ok', sticky: true, at: 1500 }],
    },
    {
      id: 'problem', title: 'Hand over to problem management',
      caption: 'Why did the relay fail? That question belongs to problem management, which finds and removes root causes. A problem record is opened so the incident team can stay focused on restoring service.',
      actions: [{ do: 'show', target: 'prob' }, { do: 'draw', edge: 'handoff', at: 400 }, { do: 'highlight', target: 'prob', colour: 'amber', at: 1100 }],
    },
  ],
  related: { tools: ['incident-comms-builder'], articles: ['incident-priority-matrix-impact-urgency', 'major-incident-communication-templates'], walkthroughs: ['alert-on-call-postmortem', 'change-advisory-board'] },
}
