import type { Scene } from '../types'

/**
 * No. 190 (handoff part 2 §3.13, no. 181): Record-to-Report and the Universal Journal: postings from logistics
 * and finance land as single line items in ACDOCA with all dimensions, replacing separate FI, CO, asset and
 * material ledger tables; then period close and reporting. Table names are facts; amounts are fictional.
 */
const B = { w: 190, h: 80 }
export const sapUniversalJournal: Scene = {
  slug: 'sap-universal-journal',
  title: 'Record-to-Report and the Universal Journal',
  summary: 'How SAP S/4HANA keeps finance and controlling in one table: postings from purchasing, sales, assets and payroll land as single line items in the Universal Journal, then the period close and real-time reporting read from it.',
  category: 'enterprise-apps',
  notation: 'archimate',
  canvas: { w: 1200, h: 620 },
  nodes: [
    { id: 'mm', kind: 'archimate:business-process', label: 'Goods receipt', sublabel: 'purchasing', x: 20, y: 40, ...B },
    { id: 'sd', kind: 'archimate:business-process', label: 'Billing', sublabel: 'sales', x: 20, y: 160, ...B },
    { id: 'aa', kind: 'archimate:business-process', label: 'Depreciation run', sublabel: 'fixed assets', x: 20, y: 280, ...B },
    { id: 'hr', kind: 'archimate:business-process', label: 'Payroll posting', sublabel: 'HR', x: 20, y: 400, ...B },
    { id: 'old', kind: 'archimate:data-object', label: 'Separate tables', sublabel: 'FI · CO · assets · material ledger', x: 340, y: 520, w: 280, h: 70 },
    { id: 'acdoca', kind: 'archimate:data-object', label: 'Universal Journal (ACDOCA)', sublabel: 'one line: account · cost centre · profit centre · segment · …', x: 340, y: 200, w: 320, h: 120, hidden: true },
    { id: 'close', kind: 'archimate:business-process', label: 'Period close', sublabel: 'accruals · allocations · FX', x: 780, y: 60, ...B, hidden: true },
    { id: 'rep', kind: 'archimate:application-service', label: 'Real-time reporting', sublabel: 'P&L · margin · balance sheet', x: 780, y: 330, ...B, hidden: true },
    { id: 'grp', kind: 'archimate:business-process', label: 'Group reporting', sublabel: 'consolidation', x: 990, y: 330, w: 180, h: 80, hidden: true },
  ],
  edges: [
    { id: 'mm-o', from: 'mm', to: 'old', kind: 'archimate:flow', fromSide: 'right', toSide: 'top', offset: [0, -100], route: [[380, 80]] },
    { id: 'sd-o', from: 'sd', to: 'old', kind: 'archimate:flow', fromSide: 'right', toSide: 'top', offset: [0, -40], route: [[440, 200]] },
    { id: 'aa-o', from: 'aa', to: 'old', kind: 'archimate:flow', fromSide: 'right', toSide: 'top', offset: [0, 20], route: [[500, 320]] },
    { id: 'hr-o', from: 'hr', to: 'old', kind: 'archimate:flow', fromSide: 'right', toSide: 'top', offset: [0, 80], route: [[560, 440]] },
    { id: 'mm-u', from: 'mm', to: 'acdoca', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: [[280, 80], [280, 230]], hidden: true },
    { id: 'sd-u', from: 'sd', to: 'acdoca', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: [[300, 200], [300, 250]], hidden: true },
    { id: 'aa-u', from: 'aa', to: 'acdoca', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: [[300, 320], [300, 270]], hidden: true },
    { id: 'hr-u', from: 'hr', to: 'acdoca', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: [[280, 440], [280, 290]], hidden: true },
    { id: 'u-c', from: 'close', to: 'acdoca', kind: 'archimate:access', fromSide: 'left', toSide: 'top', route: [[500, 100]], hidden: true },
    { id: 'u-r', from: 'acdoca', to: 'rep', kind: 'archimate:serving', fromSide: 'right', toSide: 'left', offset: [50, 0], route: [[720, 310], [720, 370]], hidden: true },
    { id: 'r-g', from: 'rep', to: 'grp', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
  ],
  steps: [
    {
      id: 'old', title: 'Before: many ledgers',
      caption: 'In SAP ECC, one business event wrote to several tables: financial accounting, controlling, assets and the material ledger. Reconciling them at month end was a job in itself.',
      actions: [{ do: 'packet', edge: 'mm-o' }, { do: 'packet', edge: 'sd-o', at: 150 }, { do: 'packet', edge: 'aa-o', at: 300 }, { do: 'packet', edge: 'hr-o', at: 450 }, { do: 'badge', target: 'old', text: 'Reconcile monthly', tone: 'warn', at: 1000 }],
    },
    {
      id: 'one', title: 'One line item',
      caption: 'S/4HANA posts each event once, to the Universal Journal, table ACDOCA. One line holds the G/L account and every dimension: cost centre, profit centre, segment, functional area, quantities and currencies.',
      actions: [{ do: 'hide', target: ['old', 'mm-o', 'sd-o', 'aa-o', 'hr-o'] }, { do: 'show', target: ['acdoca', 'mm-u', 'sd-u', 'aa-u', 'hr-u'] }, { do: 'highlight', target: 'acdoca', colour: 'cyan' }],
    },
    {
      id: 'post', title: 'Every source posts there',
      caption: 'A goods receipt, a customer invoice, the depreciation run and the payroll posting all land in the same table, each traceable to its source document.',
      actions: [{ do: 'packet', edge: 'mm-u', label: 'GR' }, { do: 'packet', edge: 'sd-u', label: 'invoice', at: 200 }, { do: 'packet', edge: 'aa-u', label: 'depreciation', at: 400 }, { do: 'packet', edge: 'hr-u', label: 'salaries', at: 600 }],
    },
    {
      id: 'no-recon', title: 'Nothing to reconcile',
      caption: 'Because finance and controlling read the same line items, the general ledger and management accounts agree by design. Margin by product or profit centre is there as soon as the posting is.',
      actions: [{ do: 'badge', target: 'acdoca', text: 'FI = CO', tone: 'ok' }],
    },
    {
      id: 'close', title: 'The period close',
      caption: 'At month end the close tasks still run: accruals, allocations and settlements, foreign currency revaluation, then locking the period. They post their results to the same journal.',
      actions: [{ do: 'show', target: ['close', 'u-c'] }, { do: 'packet', edge: 'u-c', label: 'accruals', reverse: false }],
    },
    {
      id: 'report', title: 'Report in real time',
      caption: 'Financial statements and margin analysis are read straight from the journal through CDS views and Fiori apps, without waiting for an overnight extract.',
      actions: [{ do: 'show', target: ['rep', 'u-r'] }, { do: 'packet', edge: 'u-r', label: 'P&L' }],
    },
    {
      id: 'group', title: 'To the group',
      caption: 'For a group of companies, the entity results feed group reporting, where intercompany balances are eliminated and the consolidated accounts are produced.',
      actions: [{ do: 'show', target: ['grp', 'r-g'] }, { do: 'packet', edge: 'r-g', label: 'entity results' }],
    },
  ],
  transcript: 'The Universal Journal (table ACDOCA) in SAP S/4HANA Finance as documented by SAP: single line items combining financial accounting, controlling, asset accounting and material ledger data with all reporting dimensions, the period-end close, real-time reporting through CDS views, and SAP S/4HANA Finance for group reporting. Explained in our own words. SAP and S/4HANA are trademarks of SAP SE; figures are fictional.',
  related: { tools: ['it-budget-planner', 'business-case-builder'], articles: ['it-budget-run-change-capex-opex'], walkthroughs: ['fusion-record-to-report', 'sap-procure-to-pay', 'sap-order-to-cash'] },
}
