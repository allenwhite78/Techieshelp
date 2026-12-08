import type { Scene } from '../types'

/**
 * No. 143 (handoff part 2 §3.9): one integration flow on an integration platform as a service (iPaaS): a webhook
 * trigger, field mapping, an enrichment lookup through a connector, routing, writing to the ERP, then retries, an
 * error handler and a dead-letter store. Product-neutral; ArchiMate Application Components, Processes and System
 * Software. The applications are fictional.
 */
const S = { w: 200, h: 64 }
export const ipaasIntegrationFlow: Scene = {
  slug: 'ipaas-integration-flow',
  title: 'An iPaaS integration flow',
  summary: 'Follow one order through an integration platform as a service: a webhook trigger, field mapping, a lookup in the CRM through a connector, routing, creating the order in the ERP, and what happens when the ERP is down.',
  category: 'data-integration',
  notation: 'archimate',
  canvas: { w: 1200, h: 520 },
  groups: [{ id: 'g-flow', kind: 'zone', label: 'iPaaS integration flow: new web order', x: 250, y: 90, w: 700, h: 350 }],
  nodes: [
    { id: 'shop', kind: 'archimate:application-component', label: 'Web shop', x: 20, y: 140, ...S },
    { id: 'crm', kind: 'archimate:application-component', label: 'CRM', x: 980, y: 140, ...S },
    { id: 'erp', kind: 'archimate:application-component', label: 'ERP', x: 980, y: 320, ...S },
    { id: 'dlq', kind: 'archimate:system-software', label: 'Dead-letter store', x: 20, y: 320, ...S, hidden: true },
    { id: 's1', kind: 'archimate:application-process', label: 'Webhook trigger', x: 270, y: 140, ...S },
    { id: 's2', kind: 'archimate:application-process', label: 'Map to order format', x: 500, y: 140, ...S, hidden: true },
    { id: 's3', kind: 'archimate:application-process', label: 'Look up customer', x: 730, y: 140, ...S, hidden: true },
    { id: 's4', kind: 'archimate:application-process', label: 'Route: business or consumer', x: 730, y: 320, ...S, hidden: true },
    { id: 's5', kind: 'archimate:application-process', label: 'Create sales order', x: 500, y: 320, ...S, hidden: true },
    { id: 's6', kind: 'archimate:application-process', label: 'Error handler', x: 270, y: 320, ...S, hidden: true },
  ],
  edges: [
    { id: 'e0', from: 'shop', to: 's1', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'e1', from: 's1', to: 's2', kind: 'archimate:triggering', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'e2', from: 's2', to: 's3', kind: 'archimate:triggering', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'crm-q', from: 's3', to: 'crm', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'e3', from: 's3', to: 's4', kind: 'archimate:triggering', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
    { id: 'e4', from: 's4', to: 's5', kind: 'archimate:triggering', fromSide: 'left', toSide: 'right', route: 'straight', hidden: true },
    { id: 'erp-w', from: 's5', to: 'erp', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'bottom', route: [[600, 470], [1080, 470]], hidden: true },
    { id: 'e5', from: 's5', to: 's6', kind: 'archimate:triggering', fromSide: 'left', toSide: 'right', route: 'straight', hidden: true },
    { id: 'e6', from: 's6', to: 'dlq', kind: 'archimate:flow', fromSide: 'left', toSide: 'right', route: 'straight', hidden: true },
  ],
  steps: [
    {
      id: 'why', title: 'Integration without servers',
      caption: 'An integration platform as a service (iPaaS) runs integration flows for you, with ready-made connectors for common applications. Here a new web order must reach the ERP, with customer details from the CRM.',
      actions: [{ do: 'highlight', target: ['shop', 'crm', 'erp'] }],
    },
    {
      id: 'trigger', title: 'A trigger starts the flow',
      caption: 'The web shop sends a webhook when an order is placed, and the flow starts. Other triggers poll an application on a schedule, listen to a queue, or run at a set time.',
      actions: [{ do: 'packet', edge: 'e0', label: 'order JSON' }, { do: 'highlight', target: 's1', colour: 'cyan', at: 1000 }],
    },
    {
      id: 'map', title: 'Map the fields',
      caption: 'The shop’s order looks nothing like the ERP’s. A mapping step converts it: renaming fields, splitting the address, converting currency codes and dates into the format the rest of the flow expects.',
      actions: [{ do: 'show', target: 's2' }, { do: 'draw', edge: 'e1', at: 300 }, { do: 'packet', edge: 'e1', label: 'mapped', at: 700 }],
    },
    {
      id: 'enrich', title: 'Enrich through a connector',
      caption: 'The ERP needs the CRM’s customer number. A CRM connector looks the customer up by email, handling the CRM’s authentication and API details so the flow doesn’t have to.',
      actions: [
        { do: 'show', target: 's3' }, { do: 'draw', edge: 'e2', at: 300 }, { do: 'draw', edge: 'crm-q', at: 600 },
        { do: 'packet', edge: 'crm-q', label: 'find by email', at: 1000 }, { do: 'packet', edge: 'crm-q', label: 'customer 881', colour: 'lime', reverse: true, at: 2000 },
      ],
    },
    {
      id: 'route', title: 'Route and write',
      caption: 'A router sends business and consumer orders down different paths. This one is a consumer order, so the flow creates a sales order in the ERP through the ERP connector.',
      actions: [
        { do: 'show', target: ['s4', 's5'] }, { do: 'draw', edge: 'e3', at: 300 }, { do: 'draw', edge: 'e4', at: 500 },
        { do: 'draw', edge: 'erp-w', at: 800 }, { do: 'packet', edge: 'erp-w', label: 'sales order', colour: 'lime', at: 1200 },
      ],
    },
    {
      id: 'failure', title: 'When the ERP is down',
      caption: 'One night the ERP is offline for maintenance. The connector retries a few times with growing gaps, then hands the order to the flow’s error handler rather than losing it.',
      actions: [
        { do: 'packet', edge: 'erp-w', label: 'retry 1', colour: 'rose' }, { do: 'packet', edge: 'erp-w', label: 'retry 2', colour: 'rose', at: 1500 },
        { do: 'show', target: 's6', at: 2800 }, { do: 'draw', edge: 'e5', at: 3000 }, { do: 'packet', edge: 'e5', label: 'failed order', colour: 'rose', at: 3300 },
      ],
      duration: 6500,
    },
    {
      id: 'dlq', title: 'Park it, alert, replay',
      caption: 'The error handler writes the order and the error to a dead-letter store and alerts the support team. When the ERP is back, they replay the parked orders through the flow, so none are lost or entered twice.',
      actions: [{ do: 'show', target: 'dlq' }, { do: 'draw', edge: 'e6', at: 300 }, { do: 'packet', edge: 'e6', label: 'parked', colour: 'amber', at: 700 }, { do: 'badge', target: 'dlq', text: 'Replay when ERP is up', tone: 'warn', at: 1500 }],
    },
    {
      id: 'operate', title: 'Running it properly',
      caption: 'Treat flows like code: version them, promote them from test to production, keep credentials in the platform’s vault, and watch run history and error rates. Make the ERP write idempotent, using the order number, so replays are safe.',
      actions: [{ do: 'highlight', target: 'g-flow', colour: 'cyan' }],
    },
  ],
  transcript: 'Triggers, mappings, connectors, routing, retries, error handlers and dead-letter handling as found across integration platforms as a service, explained in our own words without reference to any one product. The applications and order are fictional.',
  related: { tools: ['integration-pattern-advisor', 'integration-retry-builder'], walkthroughs: ['integration-styles-evolution', 'resilience-patterns', 'api-gateway-lifecycle'] },
}
