/** C4 model starter templates (decision-studio-multi-notation.md, C4 1–5). Fictional names only. */
import { diagram, type StudioTemplate } from './build'

const ref = { label: 'C4 model reference', href: '/reference/c4' }

export const C4_TEMPLATES: StudioTemplate[] = [
  {
    id: 'c4-context-online-shop', notation: 'c4', level: 'starter', tags: ['context', 'retail'], learnMore: ref,
    name: 'System context: online shop',
    description: 'The online shop in the middle, the people who use it and the systems it depends on.',
    build: () => diagram('c4', 'Contoso online shop: system context', {
      customer: { type: 'person', name: 'Customer', description: 'Buys products online.', at: [80, 40, 200, 150] },
      staff: { type: 'person', name: 'Customer service agent', description: 'Helps customers with orders.', at: [560, 40, 200, 150] },
      shop: { type: 'software-system', name: 'Contoso Online Shop', description: 'Lets customers browse, order and track deliveries.', at: [300, 280, 240, 150] },
      payments: { type: 'external-system', name: 'Payment provider', description: 'Takes card and wallet payments.', at: [20, 520, 220, 130] },
      erp: { type: 'external-system', name: 'Fabrikam ERP', description: 'Stock, pricing and fulfilment.', at: [310, 520, 220, 130] },
      email: { type: 'external-system', name: 'Email service', description: 'Sends order confirmations.', at: [600, 520, 220, 130] },
    }, [
      ['customer', 'shop', 'rel', 'Browses and orders'],
      ['staff', 'shop', 'rel', 'Looks up orders'],
      ['shop', 'payments', 'rel', 'Takes payment', 'HTTPS'],
      ['shop', 'erp', 'rel', 'Checks stock, places orders', 'HTTPS'],
      ['shop', 'email', 'rel', 'Sends emails', 'SMTP'],
    ], { view: 'System context' }),
  },
  {
    id: 'c4-containers-online-shop', notation: 'c4', level: 'starter', tags: ['containers', 'retail'], learnMore: ref,
    name: 'Containers: online shop',
    description: 'Inside the shop: web app, API, database and message queue, and what each talks to.',
    build: () => diagram('c4', 'Contoso online shop: containers', {
      customer: { type: 'person', name: 'Customer', at: [380, 0, 200, 130] },
      boundary: { type: 'boundary', name: 'Contoso Online Shop', at: [60, 180, 840, 480], container: true },
      web: { type: 'container', name: 'Web app', technology: 'React', description: 'Pages for browsing and checkout.', at: [100, 220, 220, 130] },
      api: { type: 'container', name: 'Shop API', technology: 'Node.js', description: 'Products, baskets and orders.', at: [380, 220, 220, 130] },
      worker: { type: 'container', name: 'Order worker', technology: 'Node.js', description: 'Sends orders to the ERP.', at: [660, 220, 200, 130] },
      db: { type: 'database', name: 'Shop database', technology: 'PostgreSQL', description: 'Products, baskets and orders.', at: [380, 440, 220, 130] },
      queue: { type: 'container', name: 'Order queue', technology: 'Message queue', at: [660, 440, 200, 110] },
      erp: { type: 'external-system', name: 'Fabrikam ERP', at: [960, 300, 200, 120] },
    }, [
      ['customer', 'web', 'rel', 'Uses', 'HTTPS'],
      ['web', 'api', 'rel', 'Calls', 'JSON/HTTPS'],
      ['api', 'db', 'rel', 'Reads and writes', 'SQL'],
      ['api', 'queue', 'rel', 'Publishes orders'],
      ['queue', 'worker', 'rel', 'Delivers orders'],
      ['worker', 'erp', 'rel', 'Creates sales orders', 'HTTPS'],
    ], { view: 'Containers' }),
  },
  {
    id: 'c4-components-order-api', notation: 'c4', level: 'intermediate', tags: ['components', 'api'], learnMore: ref,
    name: 'Components: order API',
    description: 'The parts inside one API: controllers, services and the adapters to other systems.',
    build: () => diagram('c4', 'Shop API: components', {
      web: { type: 'container', name: 'Web app', technology: 'React', at: [360, 0, 220, 110] },
      boundary: { type: 'boundary', name: 'Shop API', at: [40, 160, 880, 460], container: true },
      ctrl: { type: 'component', name: 'Orders controller', technology: 'REST', description: 'Takes order requests.', at: [360, 200, 220, 120] },
      basket: { type: 'component', name: 'Basket service', description: 'Prices the basket.', at: [80, 360, 220, 120] },
      orders: { type: 'component', name: 'Order service', description: 'Creates and tracks orders.', at: [360, 360, 220, 120] },
      payments: { type: 'component', name: 'Payment adapter', description: 'Talks to the payment provider.', at: [640, 360, 220, 120] },
      repo: { type: 'component', name: 'Order repository', description: 'Saves orders.', at: [360, 490, 220, 110] },
      db: { type: 'database', name: 'Shop database', technology: 'PostgreSQL', at: [360, 680, 220, 110] },
      psp: { type: 'external-system', name: 'Payment provider', at: [960, 360, 200, 120] },
    }, [
      ['web', 'ctrl', 'rel', 'Places orders', 'JSON/HTTPS'],
      ['ctrl', 'orders', 'rel', 'Uses'],
      ['orders', 'basket', 'rel', 'Gets totals'],
      ['orders', 'payments', 'rel', 'Takes payment'],
      ['orders', 'repo', 'rel', 'Saves'],
      ['repo', 'db', 'rel', 'Reads and writes', 'SQL'],
      ['payments', 'psp', 'rel', 'Charges card', 'HTTPS'],
    ], { view: 'Components' }),
  },
  {
    id: 'c4-context-online-banking', notation: 'c4', level: 'starter', tags: ['context', 'finance'], learnMore: ref,
    name: 'System context: online banking',
    description: 'A bank’s online banking system with its customers, staff and the core systems behind it.',
    build: () => diagram('c4', 'Contoso Bank online banking: system context', {
      customer: { type: 'person', name: 'Personal customer', description: 'Checks balances and makes payments.', at: [60, 20, 200, 150] },
      staff: { type: 'person', name: 'Branch colleague', description: 'Helps customers in branch.', at: [600, 20, 200, 150] },
      banking: { type: 'software-system', name: 'Online banking', description: 'Web and mobile banking for customers.', at: [310, 260, 240, 150] },
      core: { type: 'external-system', name: 'Core banking system', description: 'Accounts, balances and transactions.', at: [40, 500, 220, 130] },
      payments: { type: 'external-system', name: 'Payments hub', description: 'Sends and receives payments.', at: [320, 500, 220, 130] },
      idp: { type: 'external-system', name: 'Identity provider', description: 'Customer sign-in and MFA.', at: [600, 500, 220, 130] },
    }, [
      ['customer', 'banking', 'rel', 'Views accounts, pays'],
      ['staff', 'core', 'rel', 'Serves customers'],
      ['banking', 'core', 'rel', 'Reads accounts', 'HTTPS'],
      ['banking', 'payments', 'rel', 'Makes payments', 'HTTPS'],
      ['banking', 'idp', 'rel', 'Signs customers in', 'OIDC'],
    ], { view: 'System context' }),
  },
  {
    id: 'c4-containers-online-banking', notation: 'c4', level: 'intermediate', tags: ['containers', 'finance', 'mobile'], learnMore: ref,
    name: 'Containers: online banking with mobile app',
    description: 'Web and mobile front ends sharing one API, with a cache and the core banking system behind.',
    build: () => diagram('c4', 'Online banking: containers', {
      customer: { type: 'person', name: 'Personal customer', at: [400, 0, 200, 130] },
      boundary: { type: 'boundary', name: 'Online banking', at: [60, 170, 900, 460], container: true },
      spa: { type: 'container', name: 'Web banking', technology: 'Single-page app', description: 'Banking in the browser.', at: [120, 210, 220, 130] },
      mobile: { type: 'container', name: 'Mobile app', technology: 'iOS and Android', description: 'Banking on the phone.', at: [660, 210, 220, 130] },
      api: { type: 'container', name: 'Banking API', technology: 'Java', description: 'Accounts and payments for both apps.', at: [390, 360, 220, 130] },
      cache: { type: 'database', name: 'Session cache', technology: 'Redis', at: [120, 470, 200, 120] },
      core: { type: 'external-system', name: 'Core banking system', at: [1020, 380, 200, 120] },
    }, [
      ['customer', 'spa', 'rel', 'Uses', 'HTTPS'],
      ['customer', 'mobile', 'rel', 'Uses'],
      ['spa', 'api', 'rel', 'Calls', 'JSON/HTTPS'],
      ['mobile', 'api', 'rel', 'Calls', 'JSON/HTTPS'],
      ['api', 'cache', 'rel', 'Stores sessions'],
      ['api', 'core', 'rel', 'Reads and posts', 'HTTPS'],
    ], { view: 'Containers' }),
  },
]
