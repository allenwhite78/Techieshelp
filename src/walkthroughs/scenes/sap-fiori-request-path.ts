import type { Scene } from '../types'

/**
 * No. 196 (handoff part 2 §3.13, no. 187): the Fiori request path: browser and Fiori launchpad, Web Dispatcher,
 * the SAP Gateway OData service, back-end logic on CDS views over SAP HANA, and the three authorisation layers.
 * Names are fictional.
 */
const B = { w: 180, h: 80 }
export const sapFioriRequestPath: Scene = {
  slug: 'sap-fiori-request-path',
  title: 'Fiori request path to S/4HANA',
  summary: 'What happens when a user opens a Fiori app: the launchpad and its tiles, the Web Dispatcher, an OData call through SAP Gateway, back-end logic on CDS views over SAP HANA, and the three places authorisation is checked.',
  category: 'enterprise-apps',
  notation: 'archimate',
  canvas: { w: 1200, h: 620 },
  groups: [{ id: 's4', kind: 'archimate:grouping', label: 'S/4HANA (embedded deployment)', x: 640, y: 160, w: 540, h: 440 }],
  nodes: [
    { id: 'user', kind: 'archimate:business-actor', label: 'Buyer', sublabel: 'browser', x: 20, y: 40, ...B },
    { id: 'flp', kind: 'archimate:application-interface', label: 'Fiori launchpad', sublabel: 'spaces, pages, tiles', x: 20, y: 250, ...B },
    { id: 'wd', kind: 'archimate:system-software', label: 'SAP Web Dispatcher', sublabel: 'TLS · load balance', x: 330, y: 250, ...B },
    { id: 'gw', kind: 'archimate:system-software', label: 'SAP Gateway', sublabel: 'OData service', x: 680, y: 250, ...B, hidden: true },
    { id: 'rap', kind: 'archimate:application-component', label: 'Back-end logic', sublabel: 'RAP / ABAP', x: 960, y: 250, ...B, hidden: true },
    { id: 'cds', kind: 'archimate:data-object', label: 'CDS view', sublabel: 'C_PurchaseOrder…', x: 960, y: 380, ...B, hidden: true },
    { id: 'hana', kind: 'archimate:system-software', label: 'SAP HANA', x: 960, y: 500, w: 180, h: 70, hidden: true },
    { id: 'ui5', kind: 'archimate:artifact', label: 'SAPUI5 app', sublabel: 'Manage Purchase Orders', x: 680, y: 40, ...B, hidden: true },
  ],
  edges: [
    { id: 'u-f', from: 'user', to: 'flp', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', route: 'straight', text: 'sign in' },
    { id: 'f-w', from: 'flp', to: 'wd', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'w-u', from: 'wd', to: 'ui5', kind: 'archimate:flow', fromSide: 'top', toSide: 'left', route: [[420, 80]], text: 'app files', hidden: true },
    { id: 'w-g', from: 'wd', to: 'gw', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'OData', hidden: true },
    { id: 'g-r', from: 'gw', to: 'rap', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'r-c', from: 'rap', to: 'cds', kind: 'archimate:access', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
    { id: 'c-h', from: 'cds', to: 'hana', kind: 'archimate:access', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
  ],
  steps: [
    {
      id: 'launch', title: 'The launchpad',
      caption: 'A buyer signs in, often with single sign-on, and the Fiori launchpad shows the spaces, pages and tiles her roles allow. Tiles come from business catalogues assigned to her roles.',
      actions: [{ do: 'packet', edge: 'u-f', label: 'SSO' }, { do: 'highlight', target: 'flp', colour: 'violet', at: 600 }],
    },
    {
      id: 'app', title: 'Open an app',
      caption: 'She clicks Manage Purchase Orders. The browser loads the SAPUI5 app’s files through the SAP Web Dispatcher, which terminates TLS and spreads load across application servers.',
      actions: [{ do: 'show', target: ['ui5', 'w-u'] }, { do: 'packet', edge: 'f-w' }, { do: 'packet', edge: 'w-u', label: 'JS, XML views', at: 500 }],
    },
    {
      id: 'odata', title: 'Data comes from OData',
      caption: 'The app itself has no data. It sends OData requests, such as GET PurchaseOrder?$filter=…, which the Web Dispatcher passes to the SAP Gateway service registered for that app.',
      actions: [{ do: 'show', target: ['gw', 'w-g'] }, { do: 'packet', edge: 'f-w', label: 'GET …' }, { do: 'packet', edge: 'w-g', label: 'OData', at: 500 }],
    },
    {
      id: 'backend', title: 'Back-end logic and CDS',
      caption: 'Gateway hands the request to the back-end implementation, typically the ABAP RESTful application programming model, reading through a CDS view that is pushed down to SAP HANA.',
      actions: [{ do: 'show', target: ['rap', 'cds', 'hana', 'g-r', 'r-c', 'c-h'] }, { do: 'packet', edge: 'g-r' }, { do: 'packet', edge: 'r-c', at: 500 }, { do: 'packet', edge: 'c-h', label: 'SQL', at: 900 }],
    },
    {
      id: 'auth', title: 'Three authorisation checks',
      caption: 'Seeing the tile needs the catalogue in a role. Calling the service needs S_SERVICE for that OData service. Reading the orders needs the usual back-end objects, such as purchasing organisation.',
      actions: [{ do: 'badge', target: 'flp', text: '1 Catalogue', tone: 'ok' }, { do: 'badge', target: 'gw', text: '2 S_SERVICE', tone: 'ok', at: 400 }, { do: 'badge', target: 'rap', text: '3 Back-end objects', tone: 'ok', at: 800 }],
    },
    {
      id: 'back', title: 'The response',
      caption: 'Matching rows come back as JSON and the app renders the list. Most “I can’t see my data” tickets come from a missing piece in one of the three checks, not from the app.',
      actions: [{ do: 'packet', edge: 'g-r', reverse: true, label: 'rows' }, { do: 'packet', edge: 'w-g', reverse: true, label: 'JSON', at: 500 }, { do: 'packet', edge: 'f-w', reverse: true, at: 900 }],
    },
  ],
  transcript: 'The SAP Fiori architecture as documented by SAP: the SAP Fiori launchpad with spaces, pages and business catalogues, SAPUI5 apps, the SAP Web Dispatcher, OData services through SAP Gateway (embedded or hub deployment), back-end logic with the ABAP RESTful application programming model and CDS views on SAP HANA, and authorisation through launchpad catalogues, S_SERVICE and back-end objects. Explained in our own words. SAP, Fiori and S/4HANA are trademarks of SAP SE.',
  related: { tools: ['http-reference', 'reverse-proxy-generator'], articles: ['http-status-codes-troubleshooting-502-504', 'reverse-proxy-configuration-guide'], walkthroughs: ['sap-authorisation-concept', 'api-gateway-lifecycle', 'sap-integration-options'] },
}
