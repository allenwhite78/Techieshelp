import type { Scene } from '../types'

/**
 * No. 110 (handoff part 2 §3.7): Order-to-Cash in Oracle Fusion Cloud: a sales order in Order Management, a credit
 * check, orchestration, pick and ship, invoicing through AutoInvoice in Receivables, the customer receipt and cash
 * application, revenue recognition, and accounting to the General Ledger. ArchiMate business processes; names are
 * fictional.
 */
const P = { w: 180, h: 90 }
export const fusionOrderToCash: Scene = {
  slug: 'fusion-order-to-cash',
  title: 'Oracle Fusion Order-to-Cash',
  summary: 'Follow a customer order through Oracle Fusion: entering it in Order Management, a credit check, fulfilment and shipping, an invoice in Receivables, the customer’s payment being applied, revenue recognition and accounting.',
  category: 'enterprise-apps',
  notation: 'archimate',
  canvas: { w: 1200, h: 620 },
  nodes: [
    { id: 'cust', kind: 'archimate:business-actor', label: 'Customer', sublabel: 'Contoso Retail', x: 20, y: 60, ...P },
    { id: 'so', kind: 'archimate:business-object', label: 'Sales order', sublabel: 'Order Management', x: 250, y: 60, ...P },
    { id: 'credit', kind: 'archimate:business-process', label: 'Credit check', x: 480, y: 60, ...P, hidden: true },
    { id: 'orch', kind: 'archimate:business-process', label: 'Orchestration', sublabel: 'schedule, reserve, pick', x: 710, y: 60, ...P, hidden: true },
    { id: 'ship', kind: 'archimate:business-process', label: 'Ship', sublabel: 'confirm shipment', x: 940, y: 60, ...P, hidden: true },
    { id: 'inv', kind: 'archimate:business-object', label: 'Invoice', sublabel: 'Receivables, AutoInvoice', x: 940, y: 270, ...P, hidden: true },
    { id: 'rev', kind: 'archimate:business-process', label: 'Revenue recognition', sublabel: 'IFRS 15 / ASC 606', x: 710, y: 270, ...P, hidden: true },
    { id: 'rcpt', kind: 'archimate:business-process', label: 'Receipt and cash application', x: 480, y: 270, ...P, hidden: true },
    { id: 'gl', kind: 'archimate:business-object', label: 'General Ledger', sublabel: 'via Subledger Accounting', x: 480, y: 470, ...P, hidden: true },
  ],
  edges: [
    { id: 'c-s', from: 'cust', to: 'so', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'order' },
    { id: 's-c', from: 'so', to: 'credit', kind: 'archimate:triggering', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'c-o', from: 'credit', to: 'orch', kind: 'archimate:triggering', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'o-sh', from: 'orch', to: 'ship', kind: 'archimate:triggering', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'sh-i', from: 'ship', to: 'inv', kind: 'archimate:triggering', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
    { id: 'i-c', from: 'inv', to: 'cust', kind: 'archimate:flow', fromSide: 'right', toSide: 'top', route: [[1160, 315], [1160, 20], [110, 20]], text: 'invoice sent', hidden: true },
    { id: 'i-rv', from: 'inv', to: 'rev', kind: 'archimate:flow', fromSide: 'left', toSide: 'right', route: 'straight', hidden: true },
    { id: 'c-r', from: 'cust', to: 'rcpt', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'left', text: 'payment', hidden: true },
    { id: 'r-gl', from: 'rcpt', to: 'gl', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
    { id: 'rv-gl', from: 'rev', to: 'gl', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'right', hidden: true },
  ],
  steps: [
    {
      id: 'order', title: 'The order comes in',
      caption: 'Contoso Retail orders 500 units, by EDI, a web store or a sales rep. It becomes a sales order in Order Management, with prices from the price list and the customer’s terms.',
      actions: [{ do: 'packet', edge: 'c-s', label: 'order' }],
    },
    {
      id: 'credit', title: 'Credit check',
      caption: 'Before fulfilment, a credit check compares the order with the customer’s credit limit and open balance. If it fails, the order is held for the credit team to review.',
      actions: [{ do: 'show', target: ['credit', 's-c'] }, { do: 'packet', edge: 's-c', at: 300 }, { do: 'badge', target: 'credit', text: 'Within limit', tone: 'ok', at: 900 }],
    },
    {
      id: 'orch', title: 'Orchestration',
      caption: 'Orchestration runs the fulfilment steps the order needs: schedule against stock, reserve it, and release it to the warehouse for picking. Each order line’s status can be followed.',
      actions: [{ do: 'show', target: ['orch', 'c-o'] }, { do: 'packet', edge: 'c-o', at: 300 }],
    },
    {
      id: 'ship', title: 'Pick and ship',
      caption: 'The warehouse picks, packs and confirms shipment. Shipping reduces inventory and tells Order Management the lines are fulfilled, ready to bill.',
      actions: [{ do: 'show', target: ['ship', 'o-sh'] }, { do: 'packet', edge: 'o-sh', label: 'release', at: 300 }],
    },
    {
      id: 'invoice', title: 'Invoice through AutoInvoice',
      caption: 'Fulfilled lines flow to Receivables, where AutoInvoice creates the invoice with the customer’s billing details and payment terms, and it is sent to Contoso Retail.',
      actions: [{ do: 'show', target: ['inv', 'sh-i', 'i-c'] }, { do: 'packet', edge: 'sh-i', label: 'bill', at: 300 }, { do: 'packet', edge: 'i-c', label: 'invoice', at: 900 }],
    },
    {
      id: 'revenue', title: 'Recognise revenue',
      caption: 'Revenue Management recognises revenue when obligations are met, following IFRS 15 and ASC 606, which matters when an order bundles products with services or support.',
      actions: [{ do: 'show', target: ['rev', 'i-rv'] }, { do: 'packet', edge: 'i-rv', at: 300 }],
    },
    {
      id: 'cash', title: 'Get paid and apply the cash',
      caption: 'The customer pays. The receipt is created from a bank file or lockbox and applied to the invoice, automatically where references match, closing the invoice.',
      actions: [{ do: 'show', target: ['rcpt', 'c-r'] }, { do: 'packet', edge: 'c-r', label: 'payment', colour: 'lime', at: 300 }, { do: 'badge', target: 'inv', text: 'Paid', tone: 'ok', at: 1100 }],
    },
    {
      id: 'gl', title: 'Accounting',
      caption: 'Subledger Accounting creates entries for revenue, receivables, cash and cost of goods, and transfers them to the General Ledger, ready for the period close.',
      actions: [{ do: 'show', target: ['gl', 'r-gl', 'rv-gl'] }, { do: 'packet', edge: 'r-gl', at: 300 }, { do: 'packet', edge: 'rv-gl', at: 300 }],
    },
  ],
  transcript: 'Order-to-Cash in Oracle Fusion Cloud Order Management, Inventory and Receivables as documented by Oracle: sales orders, credit checks, orchestration processes, pick, pack and ship, AutoInvoice, receipts and cash application, Revenue Management for IFRS 15 and ASC 606, and Subledger Accounting to the General Ledger. Explained in our own words; names are fictional.',
  related: { tools: ['raci-matrix-builder', 'integration-pattern-advisor'], articles: ['data-integration-patterns'], walkthroughs: ['fusion-procure-to-pay', 'fusion-record-to-report', 'fusion-oracle-integration'] },
}
