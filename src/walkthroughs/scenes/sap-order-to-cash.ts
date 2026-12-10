import type { Scene } from '../types'

/**
 * No. 189 (handoff part 2 §3.13, no. 180): Order-to-Cash in S/4HANA: sales order with pricing and credit check,
 * outbound delivery, picking and goods issue, billing, the accounting document, and the incoming payment.
 * Transaction codes are given as facts; names and amounts are fictional.
 */
const P = { w: 180, h: 90 }
export const sapOrderToCash: Scene = {
  slug: 'sap-order-to-cash',
  title: 'Order-to-Cash in S/4HANA',
  summary: 'Follow a customer order through SAP S/4HANA: a sales order with pricing and a credit check, the outbound delivery, picking and goods issue, billing, the accounting document it creates, and the customer’s payment clearing it.',
  category: 'enterprise-apps',
  notation: 'archimate',
  canvas: { w: 1200, h: 620 },
  nodes: [
    { id: 'cust', kind: 'archimate:business-actor', label: 'Customer', sublabel: 'Contoso Retail', x: 20, y: 60, ...P },
    { id: 'so', kind: 'archimate:business-object', label: 'Sales order', sublabel: 'VA01 · 200 units', x: 250, y: 60, ...P },
    { id: 'cr', kind: 'archimate:business-process', label: 'Credit check', sublabel: 'credit management', x: 480, y: 60, ...P, hidden: true },
    { id: 'dl', kind: 'archimate:business-object', label: 'Outbound delivery', sublabel: 'VL01N', x: 710, y: 60, ...P, hidden: true },
    { id: 'gi', kind: 'archimate:business-process', label: 'Pick and goods issue', sublabel: 'movement 601', x: 940, y: 60, w: 220, h: 90, hidden: true },
    { id: 'bill', kind: 'archimate:business-object', label: 'Billing document', sublabel: 'VF01 · invoice', x: 710, y: 280, ...P, hidden: true },
    { id: 'je', kind: 'archimate:business-object', label: 'Universal Journal', sublabel: 'ACDOCA', x: 480, y: 470, w: 410, h: 90, hidden: true },
    { id: 'pay', kind: 'archimate:business-process', label: 'Incoming payment', sublabel: 'bank statement · clearing', x: 250, y: 470, ...P, hidden: true },
  ],
  edges: [
    { id: 'c-so', from: 'cust', to: 'so', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'order' },
    { id: 'so-cr', from: 'so', to: 'cr', kind: 'archimate:triggering', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'cr-dl', from: 'cr', to: 'dl', kind: 'archimate:triggering', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'dl-gi', from: 'dl', to: 'gi', kind: 'archimate:triggering', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'gi-b', from: 'gi', to: 'bill', kind: 'archimate:triggering', fromSide: 'bottom', toSide: 'right', offset: [-40, 0], route: [[1010, 325]], hidden: true },
    { id: 'gi-je', from: 'gi', to: 'je', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'right', offset: [60, -20], route: [[1110, 495]], hidden: true },
    { id: 'b-je', from: 'bill', to: 'je', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', offset: [0, 115], route: 'straight', hidden: true },
    { id: 'b-c', from: 'bill', to: 'cust', kind: 'archimate:flow', fromSide: 'left', toSide: 'bottom', route: [[110, 325]], text: 'invoice', hidden: true },
    { id: 'p-je', from: 'pay', to: 'je', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
  ],
  steps: [
    {
      id: 'order', title: 'A sales order',
      caption: 'Contoso Retail orders 200 units. A sales order is created, by hand in VA01 or the Manage Sales Orders app, or by EDI, and pricing conditions work out the price, discounts and tax.',
      actions: [{ do: 'packet', edge: 'c-so', label: 'order' }, { do: 'highlight', target: 'so', colour: 'violet', at: 600 }],
    },
    {
      id: 'credit', title: 'Credit check and availability',
      caption: 'Credit management checks the order against the customer’s credit limit and open items, and an availability check confirms a delivery date. A failed credit check blocks the order for review.',
      actions: [{ do: 'show', target: ['cr', 'so-cr'] }, { do: 'packet', edge: 'so-cr' }, { do: 'badge', target: 'cr', text: 'Within limit', tone: 'ok', at: 700 }],
    },
    {
      id: 'delivery', title: 'Outbound delivery',
      caption: 'When the goods are due to ship, an outbound delivery is created from the order. It drives the warehouse work: picking, packing and shipping.',
      actions: [{ do: 'show', target: ['dl', 'cr-dl'] }, { do: 'packet', edge: 'cr-dl' }],
    },
    {
      id: 'gi', title: 'Goods issue',
      caption: 'After picking, posting goods issue reduces stock with movement type 601 and posts the cost of goods sold. Ownership passes to the customer.',
      actions: [{ do: 'show', target: ['gi', 'dl-gi', 'je', 'gi-je'] }, { do: 'packet', edge: 'dl-gi' }, { do: 'packet', edge: 'gi-je', label: 'Dr COGS · Cr stock', at: 700 }],
    },
    {
      id: 'bill', title: 'Billing',
      caption: 'Billing creates the invoice from the delivery, often in a nightly billing run. Releasing it to accounting posts revenue and a receivable on the customer’s account.',
      actions: [{ do: 'show', target: ['bill', 'gi-b', 'b-je', 'b-c'] }, { do: 'packet', edge: 'gi-b' }, { do: 'packet', edge: 'b-je', label: 'Dr customer · Cr revenue', at: 600 }, { do: 'packet', edge: 'b-c', label: 'invoice', at: 900 }],
    },
    {
      id: 'cash', title: 'Cash',
      caption: 'The customer pays. The bank statement is imported, the payment is matched to the open invoice, and the receivable is cleared. Unmatched items go to a clarification worklist.',
      actions: [{ do: 'show', target: ['pay', 'p-je'] }, { do: 'packet', edge: 'p-je', label: 'Dr bank · Cr customer' }, { do: 'badge', target: 'pay', text: 'Cleared', tone: 'ok', at: 800 }],
    },
    {
      id: 'flow', title: 'One document flow',
      caption: 'Order, delivery, goods issue, invoice and payment are linked in the document flow, and every value posting sits in the Universal Journal, so sales and finance read the same numbers.',
      actions: [{ do: 'highlight', target: ['so', 'dl', 'gi', 'bill', 'je'], colour: 'cyan' }],
    },
  ],
  transcript: 'Order-to-Cash in SAP S/4HANA as documented by SAP: sales orders (VA01) with pricing conditions, SAP Credit Management and availability checks, outbound deliveries (VL01N), picking and post goods issue with movement type 601, billing (VF01) and its release to accounting, incoming payments and bank statement clearing, the document flow, and the Universal Journal. Explained in our own words. SAP and S/4HANA are trademarks of SAP SE; names and amounts are fictional.',
  related: { tools: ['raci-matrix-builder', 'integration-pattern-advisor'], articles: ['data-integration-patterns'], walkthroughs: ['fusion-order-to-cash', 'sap-procure-to-pay', 'sap-universal-journal'] },
}
