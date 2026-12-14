import type { Scene } from '../../walkthroughs/types'

/** G8 ServiceNow: a PDI from the Developer Site, a catalogue item with two questions, fulfilled by a flow. Generic notation. */
export const servicenowPdiCatalogScene: Scene = {
  slug: 'guide-servicenow-pdi-catalog',
  title: 'ServiceNow developer instance and a first catalogue item',
  summary: 'The Developer Site assigns a Personal Developer Instance. On it, a catalogue item asks the requester two questions, and a flow fulfils each request.',
  category: 'itsm-sre',
  notation: 'network',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'devsite', kind: 'net:cloud', label: 'Developer Site', sublabel: 'Request Instance', x: 40, y: 90, w: 260, h: 104 },
    { id: 'pdi', kind: 'net:server', label: 'Your PDI', sublabel: 'sign in every 10 days', x: 440, y: 90, w: 260, h: 104 },
    { id: 'requester', kind: 'net:user', label: 'Requester', sublabel: 'Preview Item', x: 40, y: 330, w: 260, h: 104 },
    { id: 'item', kind: 'net:client', label: '{{itemName}}', sublabel: 'two questions', x: 440, y: 330, w: 260, h: 104 },
    { id: 'flow', kind: 'net:server', label: 'Flow', sublabel: 'fulfils the request', x: 840, y: 330, w: 260, h: 104 },
  ],
  edges: [
    { id: 'assign', from: 'devsite', to: 'pdi', kind: 'net:flow', route: 'straight', text: 'assigns' },
    { id: 'host', from: 'pdi', to: 'item', kind: 'net:link', route: 'straight' },
    { id: 'order', from: 'requester', to: 'item', kind: 'net:flow', route: 'straight', text: 'order' },
    { id: 'fulfil', from: 'item', to: 'flow', kind: 'net:flow', route: 'straight', text: 'request' },
  ],
  steps: [
    { id: 'pdi', title: 'Your own instance', caption: 'The Developer Site assigns a PDI on the release you pick.', actions: [{ do: 'packet', edge: 'assign', label: 'PDI' }] },
    { id: 'keep', title: 'Keep it active', caption: 'Idle PDIs hibernate and are reclaimed after ten days unused, so sign in and save work in update sets.', actions: [{ do: 'badge', target: 'pdi', text: '10 days', tone: 'warn', sticky: true }] },
    { id: 'order', title: 'Questions, then a flow', caption: 'The requester answers the item’s questions; the flow fulfils the request.', actions: [{ do: 'packet', edge: 'order', label: 'answers' }, { do: 'packet', edge: 'fulfil', label: 'request', at: 400 }] },
  ],
  related: { walkthroughs: ['incident-lifecycle'] },
}
