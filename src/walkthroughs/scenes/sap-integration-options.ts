import type { Scene } from '../types'

/**
 * No. 195 (handoff part 2 §3.13, no. 186): SAP integration options compared on one need: IDoc for asynchronous
 * business documents, BAPI over RFC for synchronous calls, OData and SOAP APIs for modern apps, and SAP
 * Integration Suite as the middleware between them. Partner names are fictional.
 */
const B = { w: 190, h: 80 }
export const sapIntegrationOptions: Scene = {
  slug: 'sap-integration-options',
  title: 'SAP integration options: IDoc, BAPI, OData, Integration Suite',
  summary: 'Four ways to get data in and out of SAP S/4HANA, each on a real need: IDocs for business documents with partners, BAPIs over RFC for direct calls, OData APIs for apps, and SAP Integration Suite to connect and map between them.',
  category: 'enterprise-apps',
  notation: 'archimate',
  canvas: { w: 1200, h: 620 },
  groups: [{ id: 's4', kind: 'archimate:grouping', label: 'S/4HANA', x: 860, y: 30, w: 320, h: 570 }],
  nodes: [
    { id: 'core', kind: 'archimate:application-component', label: 'Business logic', sublabel: 'orders, invoices, stock', x: 1000, y: 250, w: 160, h: 100 },
    { id: 'idoc', kind: 'archimate:application-interface', label: 'IDoc', sublabel: 'ORDERS05 · async', x: 880, y: 60, w: 160, h: 70 },
    { id: 'bapi', kind: 'archimate:application-interface', label: 'BAPI / RFC', sublabel: 'sync call', x: 880, y: 265, w: 110, h: 70, hidden: true },
    { id: 'odata', kind: 'archimate:application-interface', label: 'OData API', sublabel: 'REST · released', x: 880, y: 380, w: 160, h: 80, hidden: true },
    { id: 'cpi', kind: 'archimate:application-component', label: 'SAP Integration Suite', sublabel: 'route · map · monitor', x: 420, y: 500, w: 240, h: 100, hidden: true },
    { id: 'edi', kind: 'archimate:business-actor', label: 'Customer EDI', sublabel: 'Contoso Retail', x: 20, y: 60, ...B },
    { id: 'mes', kind: 'archimate:application-component', label: 'Shop-floor system', sublabel: 'on-premise', x: 20, y: 220, ...B, hidden: true },
    { id: 'web', kind: 'archimate:application-component', label: 'Customer portal', sublabel: 'web app', x: 20, y: 380, ...B, hidden: true },
    { id: 'crm', kind: 'archimate:application-component', label: 'Cloud CRM', sublabel: 'SaaS', x: 20, y: 510, ...B, hidden: true },
  ],
  edges: [
    { id: 'e-i', from: 'edi', to: 'idoc', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'purchase order (EDI)' },
    { id: 'i-c', from: 'idoc', to: 'core', kind: 'archimate:serving', fromSide: 'bottom', toSide: 'top', offset: [0, 0], route: [[960, 170], [1080, 170]] },
    { id: 'm-b', from: 'mes', to: 'bapi', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: [[400, 260], [400, 300]], text: 'RFC', hidden: true },
    { id: 'b-c', from: 'bapi', to: 'core', kind: 'archimate:serving', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'w-o', from: 'web', to: 'odata', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'HTTPS / JSON', hidden: true },
    { id: 'o-c', from: 'odata', to: 'core', kind: 'archimate:serving', fromSide: 'top', toSide: 'bottom', route: [[960, 365], [1080, 365]], hidden: true },
    { id: 'crm-cpi', from: 'crm', to: 'cpi', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'cpi-o', from: 'cpi', to: 'odata', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', offset: [0, 20], route: [[760, 550], [760, 440]], text: 'mapped', hidden: true },
  ],
  steps: [
    {
      id: 'idoc', title: 'IDoc: business documents, asynchronously',
      caption: 'Contoso Retail sends purchase orders by EDI. Each becomes an IDoc, here an ORDERS05, a structured business document that S/4HANA queues and processes into a sales order. Partner profiles say who sends what.',
      actions: [{ do: 'packet', edge: 'e-i', label: 'ORDERS' }, { do: 'packet', edge: 'i-c', label: 'sales order', at: 800 }],
    },
    {
      id: 'bapi', title: 'BAPI over RFC: a direct call',
      caption: 'The shop-floor system needs stock levels now. It calls a BAPI, a stable business function, over RFC, and waits for the answer. Fast and synchronous, but tightly coupled and ABAP-specific.',
      actions: [{ do: 'show', target: ['mes', 'bapi', 'm-b', 'b-c'] }, { do: 'packet', edge: 'm-b', label: 'call' }, { do: 'packet', edge: 'b-c', at: 500 }, { do: 'packet', edge: 'm-b', label: 'stock', reverse: true, at: 1000 }],
    },
    {
      id: 'odata', title: 'OData APIs for apps',
      caption: 'The customer portal reads order status through a released OData API: REST over HTTPS with JSON, listed on the SAP Business Accelerator Hub. This is what Fiori apps use too.',
      actions: [{ do: 'show', target: ['web', 'odata', 'w-o', 'o-c'] }, { do: 'packet', edge: 'w-o', label: 'GET order' }, { do: 'packet', edge: 'o-c', at: 600 }],
    },
    {
      id: 'cpi', title: 'Integration Suite in the middle',
      caption: 'A cloud CRM speaks its own API. SAP Integration Suite’s Cloud Integration receives its events, maps fields to SAP’s model, calls the OData API, retries on failure and gives one place to monitor.',
      actions: [{ do: 'show', target: ['crm', 'cpi', 'crm-cpi', 'cpi-o'] }, { do: 'packet', edge: 'crm-cpi', label: 'new account' }, { do: 'packet', edge: 'cpi-o', label: 'mapped', at: 700 }],
    },
    {
      id: 'choose', title: 'Which to use',
      caption: 'Use released APIs and events for anything new. IDocs remain right for EDI and high-volume document exchange. Keep RFC for legacy on-premise links. Put middleware in when many systems or mappings are involved.',
      actions: [{ do: 'highlight', target: ['odata', 'cpi'], colour: 'lime' }, { do: 'highlight', target: ['idoc'], colour: 'cyan' }, { do: 'highlight', target: ['bapi'], colour: 'amber' }],
    },
  ],
  transcript: 'SAP integration technologies as documented by SAP: IDocs with ALE and partner profiles, BAPIs called over RFC, OData and SOAP APIs published on the SAP Business Accelerator Hub, and SAP Integration Suite (Cloud Integration) for mapping, routing and monitoring. Explained in our own words. SAP and S/4HANA are trademarks of SAP SE; partners are fictional.',
  related: { tools: ['integration-pattern-advisor', 'integration-retry-builder', 'data-contract-generator'], articles: ['rest-graphql-grpc-events-integration-patterns', 'data-integration-patterns'], walkthroughs: ['ipaas-integration-flow', 'sap-event-mesh', 'fusion-oracle-integration'] },
}
