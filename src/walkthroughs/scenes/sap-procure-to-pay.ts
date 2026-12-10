import type { Scene } from '../types'

/**
 * No. 188 (handoff part 2 §3.13, no. 179): Procure-to-Pay in S/4HANA: purchase requisition, purchase order,
 * goods receipt, supplier invoice with three-way match, payment run, and the accounting documents each step
 * creates. Transaction codes are given as facts; names and amounts are fictional.
 */
const P = { w: 180, h: 90 }
export const sapProcureToPay: Scene = {
  slug: 'sap-procure-to-pay',
  title: 'Procure-to-Pay in S/4HANA',
  summary: 'Follow a purchase through SAP S/4HANA: a purchase requisition and its release, a purchase order, the goods receipt, the supplier invoice and three-way match, the payment run, and the accounting each step posts.',
  category: 'enterprise-apps',
  notation: 'archimate',
  canvas: { w: 1200, h: 620 },
  nodes: [
    { id: 'pr', kind: 'archimate:business-object', label: 'Purchase requisition', sublabel: 'ME51N · 20 monitors', x: 20, y: 60, ...P },
    { id: 'rel', kind: 'archimate:business-process', label: 'Release', sublabel: 'release strategy', x: 250, y: 60, ...P },
    { id: 'po', kind: 'archimate:business-object', label: 'Purchase order', sublabel: 'ME21N · £4,800', x: 480, y: 60, ...P, hidden: true },
    { id: 'sup', kind: 'archimate:business-actor', label: 'Supplier', sublabel: 'Fabrikam', x: 710, y: 60, ...P, hidden: true },
    { id: 'gr', kind: 'archimate:business-process', label: 'Goods receipt', sublabel: 'MIGO · movement 101', x: 710, y: 270, ...P, hidden: true },
    { id: 'inv', kind: 'archimate:business-process', label: 'Supplier invoice', sublabel: 'MIRO · three-way match', x: 480, y: 270, ...P, hidden: true },
    { id: 'pay', kind: 'archimate:business-process', label: 'Payment run', sublabel: 'F110', x: 250, y: 270, ...P, hidden: true },
    { id: 'je', kind: 'archimate:business-object', label: 'Universal Journal', sublabel: 'ACDOCA', x: 480, y: 470, w: 410, h: 90, hidden: true },
  ],
  edges: [
    { id: 'pr-r', from: 'pr', to: 'rel', kind: 'archimate:triggering', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'r-po', from: 'rel', to: 'po', kind: 'archimate:triggering', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'po-s', from: 'po', to: 'sup', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'sent', hidden: true },
    { id: 's-gr', from: 'sup', to: 'gr', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', route: 'straight', text: 'goods', hidden: true },
    { id: 's-inv', from: 'sup', to: 'inv', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', offset: [-50, 0], route: [[750, 210], [570, 210]], text: 'invoice', hidden: true },
    { id: 'gr-inv', from: 'gr', to: 'inv', kind: 'archimate:flow', fromSide: 'left', toSide: 'right', route: 'straight', hidden: true },
    { id: 'inv-p', from: 'inv', to: 'pay', kind: 'archimate:triggering', fromSide: 'left', toSide: 'right', route: 'straight', hidden: true },
    { id: 'gr-je', from: 'gr', to: 'je', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', offset: [0, 115], route: 'straight', hidden: true },
    { id: 'inv-je', from: 'inv', to: 'je', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', offset: [0, -115], route: 'straight', hidden: true },
    { id: 'p-je', from: 'pay', to: 'je', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'left', route: [[340, 515]], hidden: true },
  ],
  steps: [
    {
      id: 'pr', title: 'A purchase requisition',
      caption: 'An office manager needs 20 monitors. She creates a purchase requisition, in the Manage Purchase Requisitions app or ME51N, with the material, quantity, plant and cost centre.',
      actions: [{ do: 'highlight', target: 'pr', colour: 'violet' }],
    },
    {
      id: 'release', title: 'Release',
      caption: 'A release strategy, or flexible workflow in newer releases, sends it for approval based on value and cost centre. Once released, purchasing can act on it.',
      actions: [{ do: 'packet', edge: 'pr-r' }, { do: 'badge', target: 'rel', text: 'Released', tone: 'ok', at: 700 }],
    },
    {
      id: 'po', title: 'A purchase order',
      caption: 'Purchasing converts the requisition into a purchase order to Fabrikam, at the price from the contract or info record, and outputs it to the supplier. The PO is the legal commitment.',
      actions: [{ do: 'show', target: ['po', 'sup', 'r-po', 'po-s'] }, { do: 'packet', edge: 'r-po', at: 200 }, { do: 'packet', edge: 'po-s', label: 'PO', at: 700 }],
    },
    {
      id: 'gr', title: 'Goods receipt',
      caption: 'The monitors arrive and the warehouse posts a goods receipt against the PO with movement type 101. Stock goes up and, at the same moment, an accounting entry posts to the GR/IR clearing account.',
      actions: [{ do: 'show', target: ['gr', 's-gr', 'je', 'gr-je'] }, { do: 'packet', edge: 's-gr', label: '20 monitors' }, { do: 'packet', edge: 'gr-je', label: 'Dr stock · Cr GR/IR', at: 800 }],
    },
    {
      id: 'invoice', title: 'Invoice and three-way match',
      caption: 'Fabrikam’s invoice is entered in MIRO, or arrives electronically, referencing the PO. SAP compares invoice, PO price and received quantity. Differences beyond tolerance block it for payment.',
      actions: [{ do: 'show', target: ['inv', 's-inv', 'gr-inv', 'inv-je'] }, { do: 'packet', edge: 's-inv', label: 'invoice' }, { do: 'packet', edge: 'gr-inv', label: '20 received', at: 400 }, { do: 'badge', target: 'inv', text: 'Matched', tone: 'ok', at: 1000 }, { do: 'packet', edge: 'inv-je', label: 'Dr GR/IR · Cr supplier', at: 1200 }],
    },
    {
      id: 'pay', title: 'The payment run',
      caption: 'The automatic payment run, F110, selects open supplier items that are due and not blocked, creates the payments and the bank file, and clears the supplier’s open item.',
      actions: [{ do: 'show', target: ['pay', 'inv-p', 'p-je'] }, { do: 'packet', edge: 'inv-p', label: 'due' }, { do: 'packet', edge: 'p-je', label: 'Dr supplier · Cr bank', at: 700 }],
    },
    {
      id: 'journal', title: 'One journal for it all',
      caption: 'Every step that moved value posted to the Universal Journal, table ACDOCA, where finance and controlling share one line item. From any posting you can drill back to the PO and goods receipt.',
      actions: [{ do: 'highlight', target: 'je', colour: 'cyan', pulse: true }],
    },
  ],
  transcript: 'Procure-to-Pay in SAP S/4HANA as documented by SAP: purchase requisitions (ME51N), release strategies and flexible workflow, purchase orders (ME21N), goods receipt with movement type 101 (MIGO) posting to GR/IR, logistics invoice verification with three-way match and tolerances (MIRO), the automatic payment program (F110), and postings to the Universal Journal (ACDOCA). Explained in our own words. SAP and S/4HANA are trademarks of SAP SE; names and amounts are fictional.',
  related: { tools: ['raci-matrix-builder', 'integration-pattern-advisor'], articles: ['data-integration-patterns'], walkthroughs: ['fusion-procure-to-pay', 'sap-universal-journal', 'sap-order-to-cash'] },
}
