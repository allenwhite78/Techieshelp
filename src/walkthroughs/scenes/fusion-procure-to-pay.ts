import type { Scene } from '../types'

/**
 * No. 109 (handoff part 2 §3.7): Procure-to-Pay in Oracle Fusion Cloud: a requisition in Self Service Procurement,
 * approval, a purchase order, the receipt, the supplier invoice and matching (two, three or four-way), holds and
 * validation, a payment process request, and accounting through Subledger Accounting to the General Ledger.
 * ArchiMate business processes; names and amounts are fictional.
 */
const P = { w: 180, h: 90 }
export const fusionProcureToPay: Scene = {
  slug: 'fusion-procure-to-pay',
  title: 'Oracle Fusion Procure-to-Pay',
  summary: 'Follow a purchase through Oracle Fusion from request to payment: a requisition and its approval, a purchase order, receiving the goods, the supplier invoice and three-way match, holds, payment, and the accounting it creates.',
  category: 'enterprise-apps',
  notation: 'archimate',
  canvas: { w: 1200, h: 620 },
  nodes: [
    { id: 'req', kind: 'archimate:business-process', label: 'Requisition', sublabel: 'Self Service Procurement', x: 20, y: 60, ...P },
    { id: 'appr', kind: 'archimate:business-process', label: 'Approval', sublabel: 'by amount and cost centre', x: 250, y: 60, ...P },
    { id: 'po', kind: 'archimate:business-object', label: 'Purchase order', sublabel: '20 laptops at £900', x: 480, y: 60, ...P, hidden: true },
    { id: 'sup', kind: 'archimate:business-actor', label: 'Supplier', sublabel: 'Fabrikam', x: 710, y: 60, ...P, hidden: true },
    { id: 'rcv', kind: 'archimate:business-process', label: 'Receipt', sublabel: '20 received', x: 710, y: 270, ...P, hidden: true },
    { id: 'inv', kind: 'archimate:business-object', label: 'Supplier invoice', sublabel: 'Payables', x: 480, y: 270, ...P, hidden: true },
    { id: 'match', kind: 'archimate:business-process', label: 'Match and validate', sublabel: 'PO · receipt · invoice', x: 250, y: 270, ...P, hidden: true },
    { id: 'pay', kind: 'archimate:business-process', label: 'Payment process request', sublabel: 'payment run', x: 20, y: 270, ...P, hidden: true },
    { id: 'sla', kind: 'archimate:application-function', label: 'Subledger Accounting', x: 20, y: 470, ...P, hidden: true },
    { id: 'gl', kind: 'archimate:business-object', label: 'General Ledger', sublabel: 'journals', x: 250, y: 470, ...P, hidden: true },
  ],
  edges: [
    { id: 'r-a', from: 'req', to: 'appr', kind: 'archimate:triggering', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'a-p', from: 'appr', to: 'po', kind: 'archimate:triggering', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'p-s', from: 'po', to: 'sup', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'sent', hidden: true },
    { id: 's-r', from: 'sup', to: 'rcv', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', offset: [40, 40], text: 'goods', hidden: true },
    { id: 's-i', from: 'sup', to: 'inv', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', route: [[780, 215], [570, 215]], text: 'invoice', hidden: true },
    { id: 'i-m', from: 'inv', to: 'match', kind: 'archimate:triggering', fromSide: 'left', toSide: 'right', route: 'straight', hidden: true },
    { id: 'r-m', from: 'rcv', to: 'match', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'bottom', route: [[800, 400], [340, 400]], hidden: true },
    { id: 'm-p', from: 'match', to: 'pay', kind: 'archimate:triggering', fromSide: 'left', toSide: 'right', route: 'straight', hidden: true },
    { id: 'p-sla', from: 'pay', to: 'sla', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
    { id: 'sla-gl', from: 'sla', to: 'gl', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
  ],
  steps: [
    {
      id: 'req', title: 'A requisition',
      caption: 'An IT team lead needs 20 laptops. She raises a requisition in Self Service Procurement, choosing from a supplier catalogue so the price and supplier are already agreed.',
      actions: [{ do: 'highlight', target: 'req', colour: 'violet' }],
    },
    {
      id: 'approve', title: 'Approval rules',
      caption: 'Approval rules route it by amount and cost centre: her manager, then the budget holder because it is over £10,000. Funds can be checked or reserved against the budget at this point.',
      actions: [{ do: 'packet', edge: 'r-a', label: 'submit' }, { do: 'badge', target: 'appr', text: 'Approved', tone: 'ok', at: 900 }],
    },
    {
      id: 'po', title: 'A purchase order',
      caption: 'The approved requisition becomes a purchase order in Purchasing, often automatically, and is sent to Fabrikam. The PO is the commitment the later documents are checked against.',
      actions: [{ do: 'show', target: ['po', 'sup', 'a-p', 'p-s'] }, { do: 'packet', edge: 'p-s', label: 'PO', at: 500 }],
    },
    {
      id: 'receive', title: 'Receive the goods',
      caption: 'The laptops arrive and the receiving team records a receipt for 20 in Receiving. For services, the requester may confirm receipt themselves.',
      actions: [{ do: 'show', target: ['rcv', 's-r'] }, { do: 'packet', edge: 's-r', label: '20 laptops', at: 300 }],
    },
    {
      id: 'invoice', title: 'The supplier invoice',
      caption: 'Fabrikam’s invoice arrives and is entered in Payables, by hand, through a supplier portal or by scanning with intelligent document recognition, and matched to the PO.',
      actions: [{ do: 'show', target: ['inv', 's-i'] }, { do: 'packet', edge: 's-i', label: 'invoice', at: 300 }],
    },
    {
      id: 'match', title: 'Three-way match',
      caption: 'Validation compares invoice, PO and receipt. Two-way matching checks the PO only, three-way adds the receipt, and four-way adds inspection. A difference beyond tolerance puts the invoice on hold.',
      actions: [{ do: 'show', target: ['match', 'i-m', 'r-m'] }, { do: 'packet', edge: 'i-m', at: 300 }, { do: 'packet', edge: 'r-m', at: 300 }, { do: 'badge', target: 'match', text: 'Matched, no holds', tone: 'ok', at: 1200 }],
    },
    {
      id: 'pay', title: 'Pay',
      caption: 'A scheduled payment process request selects validated invoices that are due, builds payments, and creates the payment file for the bank.',
      actions: [{ do: 'show', target: ['pay', 'm-p'] }, { do: 'packet', edge: 'm-p', label: 'due', at: 300 }],
    },
    {
      id: 'account', title: 'Accounting to the ledger',
      caption: 'Subledger Accounting turns the invoice and payment into accounting entries using its rules, and transfers them to the General Ledger as journals. Each step can be traced back to its source document.',
      actions: [{ do: 'show', target: ['sla', 'gl', 'p-sla', 'sla-gl'] }, { do: 'packet', edge: 'p-sla', at: 300 }, { do: 'packet', edge: 'sla-gl', label: 'journals', at: 900 }],
    },
  ],
  transcript: 'Procure-to-Pay in Oracle Fusion Cloud Procurement and Payables as documented by Oracle: requisitions in Self Service Procurement, approval rules, purchase orders, receipts, supplier invoices, two-, three- and four-way matching with tolerances and holds, invoice validation, payment process requests, and Subledger Accounting transferring journals to the General Ledger. Explained in our own words; names and amounts are fictional.',
  related: { tools: ['raci-matrix-builder', 'integration-pattern-advisor'], articles: ['data-integration-patterns'], walkthroughs: ['fusion-record-to-report', 'fusion-order-to-cash', 'fusion-security-model'] },
}
