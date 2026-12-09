import type { Scene } from '../types'

/**
 * No. 114 (handoff part 2 §3.7): integration with Oracle Fusion through Oracle Integration (OIC). Connections using
 * adapters (Oracle ERP Cloud, REST, FTP, database), a Fusion business event triggering an app-driven integration,
 * mapping and lookups, calling the target, the connectivity agent for on-premises systems, a scheduled FBDI load back
 * into Fusion, and tracking and resubmission. ArchiMate; names are fictional.
 */
export const fusionOracleIntegration: Scene = {
  slug: 'fusion-oracle-integration',
  title: 'Integration via Oracle Integration (OIC)',
  summary: 'How Oracle Integration connects Oracle Fusion to other systems: adapters and connections, a Fusion business event starting an integration, mapping, the connectivity agent for on-premises systems, bulk loads back into Fusion, and error handling.',
  category: 'enterprise-apps',
  notation: 'archimate',
  canvas: { w: 1200, h: 620 },
  groups: [
    { id: 'oic', kind: 'archimate:grouping', label: 'Oracle Integration', x: 360, y: 30, w: 480, h: 560 },
    { id: 'dc', kind: 'archimate:grouping', label: 'On-premises', x: 900, y: 330, w: 280, h: 260, hidden: true },
  ],
  nodes: [
    { id: 'fusion', kind: 'archimate:application-component', label: 'Oracle Fusion', sublabel: 'Procurement', x: 20, y: 250, w: 200, h: 100 },
    { id: 'trig', kind: 'archimate:application-interface', label: 'ERP Cloud adapter trigger', sublabel: 'business event subscription', x: 390, y: 90, w: 200, h: 90, hidden: true },
    { id: 'map', kind: 'archimate:application-function', label: 'Map and look up', sublabel: 'PO → warehouse format', x: 390, y: 260, w: 200, h: 90, hidden: true },
    { id: 'track', kind: 'archimate:application-function', label: 'Tracking and errors', sublabel: 'resubmit failed instances', x: 390, y: 450, w: 200, h: 90, hidden: true },
    { id: 'rest', kind: 'archimate:application-interface', label: 'REST adapter', x: 620, y: 90, w: 190, h: 90, hidden: true },
    { id: 'agent', kind: 'archimate:system-software', label: 'Connectivity agent', sublabel: 'outbound only', x: 620, y: 360, w: 190, h: 90, hidden: true },
    { id: 'wms', kind: 'archimate:application-component', label: 'Warehouse system', sublabel: 'SaaS', x: 940, y: 90, w: 220, h: 90, hidden: true },
    { id: 'db', kind: 'archimate:system-software', label: 'Legacy finance database', x: 940, y: 400, w: 220, h: 90, hidden: true },
  ],
  edges: [
    { id: 'f-t', from: 'fusion', to: 'trig', kind: 'archimate:flow', fromSide: 'top', toSide: 'left', text: 'PO approved event', hidden: true },
    { id: 't-m', from: 'trig', to: 'map', kind: 'archimate:triggering', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
    { id: 'm-r', from: 'map', to: 'rest', kind: 'archimate:flow', fromSide: 'right', toSide: 'bottom', hidden: true },
    { id: 'r-w', from: 'rest', to: 'wms', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'a-d', from: 'agent', to: 'db', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', hidden: true },
    { id: 'm-a', from: 'map', to: 'agent', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', hidden: true },
    { id: 'm-f', from: 'map', to: 'fusion', kind: 'archimate:flow', fromSide: 'left', toSide: 'right', route: 'straight', text: 'FBDI via adapter', hidden: true },
    { id: 'm-tr', from: 'map', to: 'track', kind: 'archimate:association', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
  ],
  steps: [
    {
      id: 'oic', title: 'An integration platform for Fusion',
      caption: 'Oracle Integration (OIC) is Oracle’s integration platform as a service. It connects Fusion to other SaaS apps and on-premises systems through adapters, so integrations are built and monitored in one place.',
      actions: [{ do: 'highlight', target: 'oic', colour: 'violet' }],
    },
    {
      id: 'adapter', title: 'Connections use adapters',
      caption: 'A connection pairs an adapter with an endpoint and credentials. The Oracle ERP Cloud adapter knows Fusion’s services, events and bulk import; others cover REST, SOAP, FTP, databases and many SaaS apps.',
      actions: [{ do: 'show', target: ['trig', 'rest'] }],
    },
    {
      id: 'event', title: 'A Fusion business event starts it',
      caption: 'When a purchase order is approved, Fusion raises a business event. An app-driven integration subscribed to it through the ERP Cloud adapter starts straight away, with no polling.',
      actions: [{ do: 'draw', edge: 'f-t' }, { do: 'packet', edge: 'f-t', label: 'event', colour: 'violet', at: 300 }],
    },
    {
      id: 'map', title: 'Map and transform',
      caption: 'The integration fetches any extra details it needs, maps the PO into the warehouse system’s format in the visual mapper, and converts codes with lookups such as Fusion location to warehouse site.',
      actions: [{ do: 'show', target: ['map', 't-m'] }, { do: 'packet', edge: 't-m', at: 300 }],
    },
    {
      id: 'send', title: 'Send it on',
      caption: 'The REST adapter calls the warehouse system’s API to create the expected delivery. The response is checked, and a business identifier such as the PO number is recorded for tracking.',
      actions: [{ do: 'show', target: ['wms', 'm-r', 'r-w'] }, { do: 'packet', edge: 'm-r', at: 300 }, { do: 'packet', edge: 'r-w', label: 'POST delivery', at: 900 }],
    },
    {
      id: 'agent', title: 'Reach on-premises systems',
      caption: 'For a database in the data centre, the connectivity agent runs on-premises and opens outbound connections to OIC, so no inbound firewall ports are needed.',
      actions: [{ do: 'show', target: ['dc', 'agent', 'db', 'm-a', 'a-d'] }, { do: 'packet', edge: 'm-a', at: 400 }, { do: 'packet', edge: 'a-d', at: 1000 }],
    },
    {
      id: 'bulk', title: 'Bulk loads back into Fusion',
      caption: 'For high volumes, such as nightly invoices from the legacy system, a scheduled integration builds an FBDI file and uses the ERP Cloud adapter to upload and import it, waiting for the callback.',
      actions: [{ do: 'draw', edge: 'm-f' }, { do: 'packet', edge: 'm-f', label: 'FBDI', at: 300 }],
    },
    {
      id: 'errors', title: 'Track and resubmit',
      caption: 'Every run is tracked by its business identifiers. Failed instances show the error and payload, can be resubmitted after a fix, and can trigger notifications, so failures are not silently lost.',
      actions: [{ do: 'show', target: ['track', 'm-tr'] }, { do: 'badge', target: 'track', text: '1 failed: resubmit', tone: 'warn', at: 500 }],
    },
  ],
  transcript: 'Oracle Integration as documented by Oracle: connections and adapters (Oracle ERP Cloud, REST, FTP, database), app-driven integrations triggered by Oracle Fusion business events, the mapper and lookups, scheduled integrations, the connectivity agent for on-premises systems, bulk import through the ERP Cloud adapter, and instance tracking with resubmission. Explained in our own words; names are fictional.',
  related: { tools: ['integration-pattern-advisor', 'integration-retry-builder'], articles: ['data-integration-patterns', 'rest-graphql-grpc-events-integration-patterns'], walkthroughs: ['ipaas-integration-flow', 'fusion-fbdi-bulk-load', 'event-driven-pub-sub'] },
}
