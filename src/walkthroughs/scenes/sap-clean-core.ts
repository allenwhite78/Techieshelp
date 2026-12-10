import type { Scene } from '../types'

/**
 * No. 187 (handoff part 2 §3.13, no. 178): S/4HANA clean core: why modifications hurt upgrades, and the three
 * extension options: key user (in-app), developer extensibility with ABAP Cloud on released APIs, and side-by-side
 * on SAP BTP. Names are fictional.
 */
const B = { w: 200, h: 80 }
export const sapCleanCore: Scene = {
  slug: 'sap-clean-core',
  title: 'S/4HANA clean core and SAP BTP extensions',
  summary: 'Why SAP pushes a clean core: modifications in the standard code make every upgrade a project. See the three cleaner ways to extend S/4HANA: key user tools in the app, ABAP Cloud on released APIs, and side-by-side apps on SAP BTP.',
  category: 'enterprise-apps',
  notation: 'archimate',
  canvas: { w: 1200, h: 620 },
  groups: [
    { id: 's4', kind: 'archimate:grouping', label: 'S/4HANA', x: 20, y: 30, w: 620, h: 570 },
    { id: 'btp', kind: 'archimate:grouping', label: 'SAP BTP', x: 760, y: 30, w: 420, h: 570, hidden: true },
  ],
  nodes: [
    { id: 'std', kind: 'archimate:application-component', label: 'SAP standard', sublabel: 'sales, finance, procurement', x: 60, y: 90, w: 540, h: 90 },
    { id: 'mod', kind: 'archimate:application-function', label: 'Modification', sublabel: 'changed SAP code', x: 60, y: 230, ...B },
    { id: 'api', kind: 'archimate:application-interface', label: 'Released APIs', sublabel: 'stable, versioned', x: 400, y: 230, ...B, hidden: true },
    { id: 'key', kind: 'archimate:application-function', label: 'Key user extension', sublabel: 'custom field + logic', x: 60, y: 380, ...B, hidden: true },
    { id: 'dev', kind: 'archimate:application-component', label: 'ABAP Cloud extension', sublabel: 'on-stack, released objects only', x: 400, y: 380, ...B, hidden: true },
    { id: 'ev', kind: 'archimate:application-event', label: 'Business event', sublabel: 'SalesOrder.Created', x: 400, y: 510, w: 200, h: 70, hidden: true },
    { id: 'app', kind: 'archimate:application-component', label: 'Side-by-side app', sublabel: 'CAP on BTP', x: 860, y: 230, ...B, hidden: true },
    { id: 'upg', kind: 'archimate:work-package', label: 'Yearly upgrade', sublabel: 'new SAP release', x: 60, y: 510, w: 200, h: 70, hidden: true },
  ],
  edges: [
    { id: 'm-s', from: 'mod', to: 'std', kind: 'archimate:composition', fromSide: 'top', toSide: 'bottom', offset: [0, -170], route: 'straight' },
    { id: 'k-s', from: 'key', to: 'std', kind: 'archimate:association', fromSide: 'left', toSide: 'left', route: [[40, 420], [40, 135]], text: 'in the app', hidden: true },
    { id: 'd-a', from: 'dev', to: 'api', kind: 'archimate:serving', fromSide: 'top', toSide: 'bottom', route: 'straight', hidden: true },
    { id: 'a-s', from: 'api', to: 'std', kind: 'archimate:realization', fromSide: 'top', toSide: 'bottom', offset: [0, 170], route: 'straight', hidden: true },
    { id: 'app-a', from: 'app', to: 'api', kind: 'archimate:flow', fromSide: 'left', toSide: 'right', route: 'straight', text: 'OData', hidden: true },
    { id: 'ev-app', from: 'ev', to: 'app', kind: 'archimate:flow', fromSide: 'right', toSide: 'bottom', route: [[960, 545]], text: 'event', hidden: true },
  ],
  steps: [
    {
      id: 'modify', title: 'The old way: modify SAP',
      caption: 'For years, ERP teams changed SAP’s own code to fit their process. It works until the upgrade: every modification has to be checked, adjusted and retested, so upgrades are delayed for years.',
      actions: [{ do: 'highlight', target: 'mod', colour: 'rose' }, { do: 'badge', target: 'mod', text: 'Breaks on upgrade', tone: 'fail', at: 600 }],
    },
    {
      id: 'clean', title: 'Clean core',
      caption: 'A clean core keeps SAP’s standard code untouched and up to date. Extensions only use stable, released interfaces, so SAP can upgrade underneath them without breaking them.',
      actions: [{ do: 'hide', target: ['mod', 'm-s'] }, { do: 'show', target: ['api', 'a-s'] }, { do: 'highlight', target: ['std', 'api'], colour: 'cyan' }],
    },
    {
      id: 'key', title: 'Key user extensibility',
      caption: 'A business analyst adds a custom field, “Delivery window”, to sales orders, with a little validation logic, using Fiori apps in S/4HANA. No developer and no transport of changed SAP code.',
      actions: [{ do: 'show', target: ['key', 'k-s'] }, { do: 'highlight', target: 'key', colour: 'violet' }],
    },
    {
      id: 'dev', title: 'Developer extensibility on the stack',
      caption: 'Heavier logic that must run close to the data is built in ABAP Cloud inside S/4HANA. It may only call released APIs and objects, which the system enforces, so it survives upgrades.',
      actions: [{ do: 'show', target: ['dev', 'd-a'] }, { do: 'packet', edge: 'd-a', label: 'released API' }],
    },
    {
      id: 'side', title: 'Side-by-side on SAP BTP',
      caption: 'A new customer portal is built as a separate app on SAP Business Technology Platform. It reads and writes orders through OData APIs and runs on its own release cycle.',
      actions: [{ do: 'show', target: ['btp', 'app', 'app-a'] }, { do: 'packet', edge: 'app-a', label: 'OData' }],
    },
    {
      id: 'events', title: 'React to events',
      caption: 'Instead of polling, the portal subscribes to standard business events such as SalesOrder.Created, so S/4HANA tells it when something changes.',
      actions: [{ do: 'show', target: ['ev', 'ev-app'] }, { do: 'packet', edge: 'ev-app', label: 'Created' }],
    },
    {
      id: 'upgrade', title: 'Upgrades become routine',
      caption: 'At the yearly upgrade SAP’s code changes, but the released APIs keep their contract. The extensions keep working, testing is lighter, and the business gets new features sooner.',
      actions: [{ do: 'show', target: 'upg' }, { do: 'highlight', target: ['upg', 'std'], colour: 'amber' }, { do: 'badge', target: 'app', text: 'Still works', tone: 'ok', at: 900 }, { do: 'badge', target: 'dev', text: 'Still works', tone: 'ok', at: 900 }],
    },
  ],
  transcript: 'SAP’s clean core approach and S/4HANA extensibility options (key user extensibility, developer extensibility with ABAP Cloud and released APIs, and side-by-side extensions on SAP Business Technology Platform using APIs and events), as described in SAP’s extensibility guidance, explained in our own words. SAP, S/4HANA and SAP BTP are trademarks of SAP SE. The example field and app are fictional.',
  related: { tools: ['integration-pattern-advisor', 'adr-generator', 'architecture-principles'], articles: ['data-integration-patterns', 'managing-technical-debt'], walkthroughs: ['sap-integration-options', 'sap-event-mesh', 'strangler-fig-migration'] },
}
