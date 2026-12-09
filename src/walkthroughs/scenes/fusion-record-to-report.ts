import type { Scene } from '../types'

/**
 * No. 111 (handoff part 2 §3.7): Record-to-Report in Oracle Fusion Cloud Financials: subledgers (Payables,
 * Receivables, Assets, Cash Management) creating accounting through Subledger Accounting, journals and allocations in
 * the General Ledger, intercompany, reconciliation, then the period close: close subledgers, revalue, translate,
 * consolidate, report and close the GL period. ArchiMate; names are fictional.
 */
const P = { w: 180, h: 80 }
export const fusionRecordToReport: Scene = {
  slug: 'fusion-record-to-report',
  title: 'Oracle Fusion Record-to-Report',
  summary: 'How Oracle Fusion gets from transactions to financial statements: subledger accounting, journals in the General Ledger, intercompany and reconciliation, then the month-end close through revaluation, consolidation and reporting.',
  category: 'enterprise-apps',
  notation: 'archimate',
  canvas: { w: 1200, h: 640 },
  nodes: [
    { id: 'ap', kind: 'archimate:application-component', label: 'Payables', x: 20, y: 40, ...P },
    { id: 'ar', kind: 'archimate:application-component', label: 'Receivables', x: 20, y: 150, ...P },
    { id: 'fa', kind: 'archimate:application-component', label: 'Assets', sublabel: 'depreciation', x: 20, y: 260, ...P },
    { id: 'cm', kind: 'archimate:application-component', label: 'Cash Management', sublabel: 'bank statements', x: 20, y: 370, ...P },
    { id: 'sla', kind: 'archimate:application-function', label: 'Subledger Accounting', sublabel: 'Create Accounting', x: 290, y: 200, w: 200, h: 90 },
    { id: 'gl', kind: 'archimate:business-object', label: 'General Ledger', sublabel: 'journals, balances', x: 580, y: 200, w: 200, h: 90 },
    { id: 'man', kind: 'archimate:business-process', label: 'Manual journals, allocations, intercompany', x: 580, y: 40, w: 200, h: 90, hidden: true },
    { id: 'close', kind: 'archimate:business-process', label: 'Period close', sublabel: 'revalue, translate, consolidate', x: 870, y: 200, w: 210, h: 90, hidden: true },
    { id: 'rep', kind: 'archimate:business-object', label: 'Financial statements', sublabel: 'Financial Reporting, Smart View', x: 870, y: 400, w: 210, h: 90, hidden: true },
    { id: 'rec', kind: 'archimate:business-process', label: 'Reconcile', sublabel: 'subledger to GL, bank to cash', x: 580, y: 400, w: 200, h: 90, hidden: true },
  ],
  edges: [
    { id: 'ap-s', from: 'ap', to: 'sla', kind: 'archimate:flow', fromSide: 'right', toSide: 'left' },
    { id: 'ar-s', from: 'ar', to: 'sla', kind: 'archimate:flow', fromSide: 'right', toSide: 'left' },
    { id: 'fa-s', from: 'fa', to: 'sla', kind: 'archimate:flow', fromSide: 'right', toSide: 'left' },
    { id: 'cm-s', from: 'cm', to: 'sla', kind: 'archimate:flow', fromSide: 'right', toSide: 'left' },
    { id: 's-g', from: 'sla', to: 'gl', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'transfer' },
    { id: 'm-g', from: 'man', to: 'gl', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
    { id: 'g-r', from: 'gl', to: 'rec', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
    { id: 'g-c', from: 'gl', to: 'close', kind: 'archimate:triggering', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'c-rep', from: 'close', to: 'rep', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
  ],
  steps: [
    {
      id: 'subledgers', title: 'Transactions start in subledgers',
      caption: 'Invoices, receipts, depreciation and bank statements are recorded in their own modules: Payables, Receivables, Assets and Cash Management. Each keeps the business detail.',
      actions: [{ do: 'highlight', target: ['ap', 'ar', 'fa', 'cm'], colour: 'violet' }],
    },
    {
      id: 'sla', title: 'Subledger Accounting creates the entries',
      caption: 'Create Accounting runs Subledger Accounting rules that turn each transaction into debits and credits on the right accounts. Rules can be changed to suit each ledger.',
      actions: [{ do: 'packet', edge: 'ap-s' }, { do: 'packet', edge: 'ar-s' }, { do: 'packet', edge: 'fa-s' }, { do: 'packet', edge: 'cm-s' }, { do: 'highlight', target: 'sla', colour: 'cyan', at: 900 }],
    },
    {
      id: 'gl', title: 'Journals in the General Ledger',
      caption: 'The entries transfer to the General Ledger as journals and are posted to balances. Drill-down from any balance goes back through the journal to the source transaction.',
      actions: [{ do: 'packet', edge: 's-g', label: 'journals' }],
    },
    {
      id: 'manual', title: 'Manual journals and allocations',
      caption: 'Accountants add accruals and adjustments, run allocations such as spreading IT costs to departments, and record intercompany transactions so both entities stay in balance.',
      actions: [{ do: 'show', target: ['man', 'm-g'] }, { do: 'packet', edge: 'm-g', label: 'accruals', at: 300 }],
    },
    {
      id: 'rec', title: 'Reconcile',
      caption: 'Before closing, teams reconcile subledgers to the GL control accounts and bank statements to cash, and fix anything unaccounted or out of balance.',
      actions: [{ do: 'show', target: ['rec', 'g-r'] }, { do: 'packet', edge: 'g-r', at: 300 }, { do: 'badge', target: 'rec', text: 'Reconciled', tone: 'ok', at: 1000 }],
    },
    {
      id: 'close', title: 'The period close',
      caption: 'Subledger periods close first. Then foreign currency balances are revalued, ledgers in other currencies translated, and entities consolidated, eliminating intercompany balances.',
      actions: [{ do: 'show', target: ['close', 'g-c'] }, { do: 'packet', edge: 'g-c', label: 'close', at: 300 }],
    },
    {
      id: 'report', title: 'Report and close the GL',
      caption: 'Financial statements come from Financial Reporting Center or Smart View in Excel. When the numbers are signed off, the GL period is closed so nothing more can post to it.',
      actions: [{ do: 'show', target: ['rep', 'c-rep'] }, { do: 'packet', edge: 'c-rep', label: 'statements', colour: 'lime', at: 300 }],
    },
  ],
  transcript: 'Record-to-Report in Oracle Fusion Cloud Financials as documented by Oracle: Payables, Receivables, Assets and Cash Management subledgers, Subledger Accounting and Create Accounting, General Ledger journals and posting, allocations, intercompany, reconciliation, the period close (revaluation, translation, consolidation), and reporting with Financial Reporting Center and Smart View. Explained in our own words; names are fictional.',
  related: { tools: ['raci-matrix-builder'], walkthroughs: ['fusion-procure-to-pay', 'fusion-order-to-cash', 'fusion-reporting-paths'] },
}
