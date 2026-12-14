import type { Scene } from '../../walkthroughs/types'

/** G8 Jira Service Management: invited customers raise requests in a restricted portal; agents work them against an SLA on a working-hours calendar. Generic notation. */
export const jsmServiceSpaceScene: Scene = {
  slug: 'guide-jsm-service-space',
  title: 'Jira Service Management IT service space',
  summary: 'Invited customers raise requests through the portal of the service space. Agents in the team role work the requests, and an SLA on a working-hours calendar times each one.',
  category: 'itsm-sre',
  notation: 'network',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'customers', kind: 'net:user', label: 'Invited customers', sublabel: 'channel access: Restricted', x: 40, y: 200, w: 260, h: 104 },
    { id: 'portal', kind: 'net:client', label: 'Portal', sublabel: '{{requestType}}', x: 400, y: 200, w: 240, h: 104 },
    { id: 'space', kind: 'net:cloud', label: '{{space}}', sublabel: 'key {{spaceKey}}', x: 740, y: 90, w: 260, h: 104 },
    { id: 'agents', kind: 'net:user', label: 'Agents', sublabel: 'Service Desk Team', x: 740, y: 330, w: 260, h: 104 },
    { id: 'sla', kind: 'net:server', label: 'SLA', sublabel: '{{calendar}}', x: 400, y: 380, w: 240, h: 104 },
  ],
  edges: [
    { id: 'raise', from: 'customers', to: 'portal', kind: 'net:flow', route: 'straight', text: 'raise' },
    { id: 'file', from: 'portal', to: 'space', kind: 'net:flow', route: 'straight' },
    { id: 'work', from: 'agents', to: 'space', kind: 'net:link', route: 'straight', text: 'work' },
    { id: 'time', from: 'sla', to: 'agents', kind: 'net:link', route: 'straight' },
  ],
  steps: [
    { id: 'restricted', title: 'Invited customers only', caption: 'With channel access Restricted, only customers you invite can use the portal and email.', actions: [{ do: 'badge', target: 'customers', text: 'invited', tone: 'ok', sticky: true }, { do: 'packet', edge: 'raise', label: 'request' }] },
    { id: 'file', title: 'A request type per need', caption: 'The request type collects the details agents need and files the request in the space.', actions: [{ do: 'packet', edge: 'file', label: 'request' }] },
    { id: 'sla', title: 'Timed in working hours', caption: 'The SLA counts only the hours on the calendar, so nights and holidays don’t count.', actions: [{ do: 'badge', target: 'sla', text: 'working hours', tone: 'ok', sticky: true }] },
  ],
  related: { walkthroughs: ['incident-lifecycle'] },
}
