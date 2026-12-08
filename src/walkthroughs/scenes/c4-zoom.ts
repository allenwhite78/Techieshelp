import type { Edge, Scene } from '../types'

/**
 * No. 60 (handoff part 2 §3.2): the C4 model as one continuous zoom on a single canvas: the system in its context,
 * then the camera moves into the system (containers), into one container (components) and into one component
 * (code). S2 introduces the levels side by side; this one keeps the reader in one picture. C4 notation (c4model.com,
 * Simon Brown, CC BY 4.0), our own drawing. The shop is fictional.
 */
const rel = (id: string, from: string, to: string, text: string, extra: Partial<Edge> = {}): Edge => ({ id, from, to, kind: 'c4:rel', text, hidden: true, ...extra })
export const c4Zoom: Scene = {
  slug: 'c4-zoom',
  title: 'C4 zoom: context to code',
  summary: 'Zoom through the C4 model in one continuous picture: a shop in its system context, into its containers, into the API’s components, and down to the code of one component, plus the supplementary diagrams and when to stop zooming.',
  category: 'archimate',
  notation: 'c4',
  canvas: { w: 1400, h: 900 },
  groups: [
    { id: 'g-sys', kind: 'zone', label: 'Contoso Shop [software system]', x: 260, y: 60, w: 880, h: 780, hidden: true },
    { id: 'g-api', kind: 'zone', label: 'Orders API [container]', x: 600, y: 100, w: 500, h: 700, hidden: true },
    { id: 'g-c2', kind: 'zone', label: 'Pricing [component]', x: 630, y: 290, w: 440, h: 300, hidden: true },
  ],
  nodes: [
    { id: 'person', kind: 'c4:person', label: 'Customer', sublabel: 'Person', x: 30, y: 360, w: 190, h: 170 },
    { id: 'sys', kind: 'c4:system', label: 'Contoso Shop', sublabel: 'Software system', x: 260, y: 60, w: 880, h: 780 },
    { id: 'pay', kind: 'c4:external', label: 'Payment provider', sublabel: 'External system', x: 1180, y: 200, w: 200, h: 120 },
    { id: 'mail', kind: 'c4:external', label: 'Email service', sublabel: 'External system', x: 1180, y: 600, w: 200, h: 120 },
    { id: 'web', kind: 'c4:container', label: 'Web app', sublabel: 'Next.js', x: 300, y: 110, w: 240, h: 120, hidden: true },
    { id: 'db', kind: 'c4:database', label: 'Orders database', sublabel: 'PostgreSQL', x: 300, y: 630, w: 240, h: 150, hidden: true },
    { id: 'api', kind: 'c4:container', label: 'Orders API', sublabel: 'Java, Spring Boot', x: 640, y: 330, w: 420, h: 160, hidden: true },
    { id: 'c1', kind: 'c4:component', label: 'Order controller', sublabel: 'REST controller', x: 630, y: 150, w: 440, h: 100, hidden: true },
    { id: 'c2', kind: 'c4:component', label: 'Pricing', sublabel: 'Spring service', x: 630, y: 290, w: 440, h: 300, hidden: true },
    { id: 'c3', kind: 'c4:component', label: 'Payment client', sublabel: 'HTTP client', x: 630, y: 640, w: 440, h: 100, hidden: true },
    { id: 'k1', kind: 'c4:component', label: 'PricingService', sublabel: 'class', x: 650, y: 340, w: 190, h: 80, hidden: true },
    { id: 'k2', kind: 'c4:component', label: 'DiscountRule', sublabel: 'interface', x: 860, y: 340, w: 190, h: 80, hidden: true },
    { id: 'k3', kind: 'c4:component', label: 'PriceRepository', sublabel: 'class', x: 750, y: 480, w: 190, h: 80, hidden: true },
  ],
  edges: [
    rel('l1-person', 'person', 'sys', 'Places orders', { hidden: false, fromSide: 'right', toSide: 'left', route: 'straight' }),
    rel('l1-pay', 'sys', 'pay', 'Takes payments with', { hidden: false, fromSide: 'right', toSide: 'left', offset: [-190, 0], route: 'straight' }),
    rel('l1-mail', 'sys', 'mail', 'Sends emails with', { hidden: false, fromSide: 'right', toSide: 'left', offset: [210, 0], route: 'straight' }),
    rel('l2-web', 'person', 'web', 'Uses [HTTPS]', { fromSide: 'top', toSide: 'left' }),
    rel('l2-api', 'web', 'api', 'JSON [HTTPS]', { fromSide: 'right', toSide: 'left' }),
    rel('l2-db', 'api', 'db', 'Reads and writes [SQL]', { fromSide: 'bottom', toSide: 'right' }),
    rel('l2-pay', 'api', 'pay', 'Charges cards [HTTPS]', { fromSide: 'right', toSide: 'left', offset: [-40, 0] }),
    rel('l2-mail', 'api', 'mail', 'Sends receipts [SMTP]', { fromSide: 'right', toSide: 'left', offset: [40, 0] }),
    rel('l3-ctrl', 'web', 'c1', 'POST /orders', { fromSide: 'right', toSide: 'left', offset: [30, 0], route: 'straight' }),
    rel('l3-price', 'c1', 'c2', 'Gets price', { fromSide: 'bottom', toSide: 'top', route: 'straight' }),
    rel('l3-pay', 'c1', 'c3', 'Charges', { fromSide: 'right', toSide: 'right', route: [[1085, 200], [1085, 690]] }),
    rel('l4-rule', 'k1', 'k2', 'applies', { fromSide: 'right', toSide: 'left', route: 'straight' }),
    rel('l4-repo', 'k1', 'k3', 'loads prices', { fromSide: 'bottom', toSide: 'top' }),
  ],
  steps: [
    {
      id: 'context', title: 'Level 1: the system in its world',
      caption: 'Start zoomed out: one software system as a single box, the people who use it and the other systems it depends on. This is the System Context diagram, and anyone in the business should understand it.',
      actions: [{ do: 'highlight', target: 'sys' }],
    },
    {
      id: 'into-system', title: 'Zoom into the system',
      caption: 'Zoom into Contoso Shop and the box opens up. The relationships to the customer and the external systems stay, but now they connect to the parts inside.',
      actions: [
        { do: 'hide', target: ['sys', 'l1-person', 'l1-pay', 'l1-mail'] }, { do: 'show', target: 'g-sys' },
        { do: 'show', target: ['web', 'api', 'db'], at: 300 }, { do: 'camera', focus: ['g-sys', 'person', 'pay', 'mail'], at: 300 },
      ],
    },
    {
      id: 'containers', title: 'Level 2: containers',
      caption: 'Containers are the separately running or deployable parts: the web app, the API, the database. Each arrow says what flows and how. This is the diagram most developers and operations staff need.',
      actions: [{ do: 'draw', edge: 'l2-web' }, { do: 'draw', edge: 'l2-api', at: 300 }, { do: 'draw', edge: 'l2-db', at: 600 }, { do: 'draw', edge: 'l2-pay', at: 900 }, { do: 'draw', edge: 'l2-mail', at: 900 }],
    },
    {
      id: 'into-api', title: 'Zoom into one container',
      caption: 'Now zoom into the Orders API. Inside a container are components: groups of related code behind a clear interface. Only zoom into the containers where the detail helps someone.',
      actions: [
        { do: 'hide', target: ['api', 'l2-api', 'l2-db', 'l2-pay', 'l2-mail'] }, { do: 'show', target: 'g-api' }, { do: 'show', target: ['c1', 'c2', 'c3'], at: 300 },
        { do: 'camera', focus: ['g-api', 'web'], at: 300 },
      ],
    },
    {
      id: 'components', title: 'Level 3: components',
      caption: 'The order controller takes requests from the web app, asks the pricing component for the price, and uses the payment client to charge the card. Component diagrams suit the team that owns this code.',
      actions: [{ do: 'draw', edge: 'l3-ctrl' }, { do: 'draw', edge: 'l3-price', at: 300 }, { do: 'draw', edge: 'l3-pay', at: 600 }, { do: 'packet', edge: 'l3-ctrl', label: 'order', at: 1200 }, { do: 'packet', edge: 'l3-price', label: 'price?', at: 2000 }],
    },
    {
      id: 'into-code', title: 'Level 4: code',
      caption: 'Zoom into Pricing and you reach code: classes and interfaces. C4 suggests drawing this level only when it really helps, ideally generated from the code by your IDE or tools, because it goes out of date fastest.',
      actions: [
        { do: 'hide', target: ['c2', 'l3-price'] }, { do: 'show', target: 'g-c2' }, { do: 'show', target: ['k1', 'k2', 'k3'], at: 300 },
        { do: 'camera', focus: ['g-c2'], at: 300 }, { do: 'draw', edge: 'l4-rule', at: 900 }, { do: 'draw', edge: 'l4-repo', at: 900 },
      ],
    },
    {
      id: 'back-out', title: 'Zoom back out',
      caption: 'Because each level sits inside the one above, readers can move between them without losing their place. The same names and boxes appear at every level, so nothing has to be translated.',
      actions: [{ do: 'camera', focus: 'all' }, { do: 'highlight', target: ['g-sys', 'g-api', 'g-c2'], colour: 'cyan', at: 600 }],
    },
    {
      id: 'more', title: 'Supplementary diagrams',
      caption: 'C4 adds a few supplementary diagrams: a system landscape of all your systems, dynamic diagrams for a particular flow, and deployment diagrams showing where containers run. Draw the ones your readers need.',
      actions: [{ do: 'highlight', target: ['person', 'pay', 'mail'], colour: 'violet' }],
    },
  ],
  transcript: 'The C4 model was created by Simon Brown and is described at c4model.com (Creative Commons Attribution 4.0). This walkthrough explains its four levels and supplementary diagrams in our own words, with our own drawing. The shop is fictional.',
  related: { tools: ['architecture-diagram-generator'], cheatSheets: ['c4-model'], walkthroughs: ['c4-in-5-minutes', 'monolith-to-microservices', 'stakeholders-viewpoints'] },
}
