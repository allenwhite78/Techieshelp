import type { Scene } from '../types'

/**
 * S2 (handoff part 2 §3.0): the C4 model in five minutes. One fictional online shop, zooming from System Context
 * to Container to Component, with a note on Code diagrams. At the Component level the web app and the database
 * move outside the API's boundary, because they are other containers.
 */
export const c4In5Minutes: Scene = {
  slug: 'c4-in-5-minutes',
  title: 'C4 in 5 minutes',
  summary: 'Zoom into one software system with the C4 model, from the System Context through its containers to the components inside one of them, and see what each level is for.',
  category: 'archimate',
  notation: 'c4',
  canvas: { w: 1200, h: 680 },
  groups: [
    { id: 'shopB', kind: 'zone', label: 'Online shop [Software System]', x: 300, y: 70, w: 600, h: 590, hidden: true },
    { id: 'apiB', kind: 'zone', label: 'Order API [Container]', x: 300, y: 70, w: 600, h: 590, hidden: true },
  ],
  nodes: [
    { id: 'cust', kind: 'c4:person', label: 'Customer', sublabel: 'Person', x: 40, y: 270, w: 190, h: 150 },
    { id: 'shop', kind: 'c4:system', label: 'Online shop', sublabel: 'Software System', x: 470, y: 290, w: 260, h: 110 },
    { id: 'pay', kind: 'c4:external', label: 'Payment provider', sublabel: 'External system', x: 960, y: 170, w: 210, h: 110 },
    { id: 'mail', kind: 'c4:external', label: 'Email service', sublabel: 'External system', x: 960, y: 450, w: 210, h: 110 },
    { id: 'web', kind: 'c4:container', label: 'Web shop', sublabel: 'Container: Next.js', x: 340, y: 120, w: 230, h: 110, hidden: true },
    { id: 'api', kind: 'c4:container', label: 'Order API', sublabel: 'Container: Node.js', x: 630, y: 300, w: 230, h: 110, hidden: true },
    { id: 'db', kind: 'c4:database', label: 'Orders DB', sublabel: 'Container: PostgreSQL', x: 340, y: 480, w: 230, h: 130, hidden: true },
    { id: 'ctrl', kind: 'c4:component', label: 'Orders controller', sublabel: 'Component', x: 360, y: 130, w: 200, h: 100, hidden: true },
    { id: 'payc', kind: 'c4:component', label: 'Payment component', sublabel: 'Component', x: 680, y: 130, w: 200, h: 100, hidden: true },
    { id: 'repo', kind: 'c4:component', label: 'Order repository', sublabel: 'Component', x: 360, y: 500, w: 200, h: 100, hidden: true },
    { id: 'notif', kind: 'c4:component', label: 'Notification component', sublabel: 'Component', x: 680, y: 500, w: 200, h: 100, hidden: true },
  ],
  edges: [
    { id: 'r1', from: 'cust', to: 'shop', kind: 'c4:rel', text: 'Browses and buys', hidden: true },
    { id: 'r2', from: 'shop', to: 'pay', kind: 'c4:rel', text: 'Takes payments', hidden: true },
    { id: 'r3', from: 'shop', to: 'mail', kind: 'c4:rel', text: 'Sends order emails', hidden: true },
    { id: 'c1', from: 'cust', to: 'web', kind: 'c4:rel', text: 'Browses and buys [HTTPS]', hidden: true },
    { id: 'c2', from: 'web', to: 'api', kind: 'c4:rel', text: 'Places orders [HTTPS/JSON]', hidden: true },
    { id: 'c3', from: 'api', to: 'db', kind: 'c4:rel', text: 'Reads and writes [SQL]', hidden: true },
    { id: 'c4', from: 'api', to: 'pay', kind: 'c4:rel', text: 'Takes payments [HTTPS]', hidden: true },
    { id: 'c5', from: 'api', to: 'mail', kind: 'c4:rel', text: 'Sends emails [SMTP]', hidden: true },
    { id: 'k1', from: 'web', to: 'ctrl', kind: 'c4:rel', text: 'Orders [JSON]', fromSide: 'right', toSide: 'left', hidden: true },
    { id: 'k2', from: 'ctrl', to: 'payc', kind: 'c4:rel', text: 'Charges card', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'k3', from: 'ctrl', to: 'repo', kind: 'c4:rel', text: 'Saves order', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
    { id: 'k4', from: 'repo', to: 'db', kind: 'c4:rel', text: 'SQL', fromSide: 'left', toSide: 'right', hidden: true },
    { id: 'k5', from: 'payc', to: 'pay', kind: 'c4:rel', text: '[HTTPS]', hidden: true },
    { id: 'k6', from: 'ctrl', to: 'notif', kind: 'c4:rel', text: 'Order placed', fromSide: 'bottom', toSide: 'top', offset: [60, 0], hidden: true },
    { id: 'k7', from: 'notif', to: 'mail', kind: 'c4:rel', text: '[SMTP]', hidden: true },
  ],
  steps: [
    {
      id: 'idea', title: 'Maps at different zoom levels',
      caption: 'The C4 model describes software the way a map app shows a city: zoom out for context, zoom in for detail. There are four levels: Context, Container, Component and Code. We start fully zoomed out.',
      actions: [{ do: 'highlight', target: 'shop' }],
    },
    {
      id: 'context', title: 'Level 1: System Context',
      caption: 'A System Context diagram shows the system as one box, the people who use it and the other systems it depends on. No technology yet, so anyone can read it. External systems are drawn grey.',
      actions: [{ do: 'draw', edge: 'r1' }, { do: 'draw', edge: 'r2', at: 400 }, { do: 'draw', edge: 'r3', at: 800 }],
    },
    {
      id: 'labels', title: 'Label every arrow',
      caption: 'Every arrow is one-way and says what happens: browses and buys, takes payments. Unlabelled arrows are the most common C4 mistake, because readers can’t tell what flows or why.',
      actions: [{ do: 'packet', edge: 'r1', label: 'order' }, { do: 'packet', edge: 'r2', at: 900, label: 'payment' }],
    },
    {
      id: 'container', title: 'Level 2: Containers',
      caption: 'Zoom into the shop. A container is anything separately deployable or runnable: a web app, an API, a database. Not a Docker container. Now technology choices appear: Next.js, Node.js, PostgreSQL.',
      actions: [
        { do: 'hide', target: ['shop', 'r1', 'r2', 'r3'] },
        { do: 'show', target: 'shopB', at: 200 },
        { do: 'show', target: ['web', 'api', 'db'], at: 500 },
        { do: 'draw', edge: 'c1', at: 900 }, { do: 'draw', edge: 'c2', at: 1100 }, { do: 'draw', edge: 'c3', at: 1300 }, { do: 'draw', edge: 'c4', at: 1500 }, { do: 'draw', edge: 'c5', at: 1700 },
      ],
    },
    {
      id: 'protocols', title: 'Say how, too',
      caption: 'At the container level, arrows also say how: HTTPS/JSON between the web shop and the API, SQL to the database, SMTP to the email service. Developers and operations teams use this diagram most.',
      actions: [{ do: 'packet', edge: 'c2', label: 'JSON' }, { do: 'packet', edge: 'c3', at: 700, label: 'SQL' }],
    },
    {
      id: 'component', title: 'Level 3: Components',
      caption: 'Zoom into the Order API. Components are groups of related code behind an interface, inside one container. The web shop and database now sit outside the boundary, because they are other containers.',
      actions: [
        { do: 'hide', target: ['cust', 'shopB', 'api', 'c1', 'c2', 'c3', 'c4', 'c5'] },
        { do: 'move', target: 'web', to: { x: 20, y: 125 }, at: 200 },
        { do: 'move', target: 'db', to: { x: 20, y: 485 }, at: 200 },
        { do: 'show', target: 'apiB', at: 400 },
        { do: 'show', target: ['ctrl', 'payc', 'repo', 'notif'], at: 700 },
        { do: 'draw', edge: 'k1', at: 1100 }, { do: 'draw', edge: 'k2', at: 1250 }, { do: 'draw', edge: 'k3', at: 1400 }, { do: 'draw', edge: 'k4', at: 1550 }, { do: 'draw', edge: 'k5', at: 1700 }, { do: 'draw', edge: 'k6', at: 1850 }, { do: 'draw', edge: 'k7', at: 2000 },
      ],
    },
    {
      id: 'flow', title: 'Follow an order through',
      caption: 'An order arrives at the controller, which charges the card through the payment component, saves the order through the repository and tells the notification component to email the customer.',
      actions: [{ do: 'packet', edge: 'k1', label: 'order' }, { do: 'packet', edge: 'k2', at: 700 }, { do: 'packet', edge: 'k3', at: 1300 }, { do: 'packet', edge: 'k6', at: 1900 }],
    },
    {
      id: 'code', title: 'Level 4: Code',
      caption: 'The last level is code: the classes or tables inside one component. Teams rarely draw it by hand; if anyone needs it, generate it from the code. Most teams only need Context and Container diagrams.',
      actions: [{ do: 'highlight', target: 'repo', colour: 'violet', pulse: true }],
    },
    {
      id: 'rules', title: 'Title, key, labels',
      caption: 'Whatever the level, give each diagram a title, a key for your colours and shapes, and labelled one-way arrows. C4 doesn’t fix the notation, so the key does the explaining. Hover any shape to learn more.',
      actions: [{ do: 'highlight', target: ['ctrl', 'payc', 'repo', 'notif'], colour: 'lime' }],
    },
  ],
  related: { tools: ['architecture-diagram-generator', 'hld-generator'], cheatSheets: ['c4-model'], walkthroughs: ['container-build-deploy', 'archimate-in-5-minutes'] },
}
