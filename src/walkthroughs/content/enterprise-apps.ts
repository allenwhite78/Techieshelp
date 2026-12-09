import type { WalkthroughContent } from './types'

/** Wave 18 (handoff part 2 §3.7 and §3.13): Oracle Fusion and SAP walkthroughs. */
export const ENTERPRISE_APPS: Record<string, WalkthroughContent> = {
  'fusion-security-model': {
    topic: 'Oracle Fusion security model',
    description: 'See how Oracle Fusion decides who can do what: abstract, job and duty roles that grant privileges, plus data access by business unit or ledger.',
    inShort: 'Oracle Fusion Cloud Applications use role-based access control in two parts. Function security comes from roles: abstract roles such as Employee, job roles such as Accounts Payable Specialist, and the duty roles and privileges they inherit. Data security limits which records a role can act on, through data access for a security context such as a business unit or ledger. A task needs both.',
    keyPoints: [
      'Job and abstract roles inherit duty roles, which hold privileges.',
      'Privileges decide which tasks appear for a user.',
      'Data access ties a role to a business unit, ledger or similar.',
      'HCM uses security profiles to scope people and organisations.',
      'A task needs both the privilege and the data access.',
    ],
    faqs: [
      { question: 'What is the difference between a job role and a duty role in Oracle Fusion?', answer: 'A job role matches a job, such as Accounts Payable Specialist, and is assigned to users. Duty roles group the privileges for particular duties and are inherited by job roles rather than assigned directly.' },
      { question: 'Why can a Fusion user see a task but not a business unit?', answer: 'The role grants the privilege for the task, but the user hasn’t been given data access for that business unit with that role.' },
      { question: 'What is an abstract role in Oracle Fusion?', answer: 'A role based on who someone is rather than their job, such as Employee, Contingent Worker or Line Manager, giving the access everyone in that group needs.' },
    ],
    teaches: ['Function security', 'Data security', 'Role design'],
    level: 'Intermediate',
  },
  'fusion-procure-to-pay': {
    topic: 'Oracle Fusion Procure-to-Pay',
    description: 'Follow a purchase through Oracle Fusion: requisition and approval, purchase order, receipt, supplier invoice and three-way match, payment and accounting.',
    inShort: 'In Oracle Fusion, Procure-to-Pay starts with a requisition in Self Service Procurement, routed by approval rules, which becomes a purchase order sent to the supplier. Goods are received, and the supplier invoice is entered in Payables and matched to the PO and receipt. Invoices outside tolerance go on hold; validated ones are paid by a payment process request and accounted to the General Ledger.',
    keyPoints: [
      'Requisitions are approved by rules on amount and cost centre.',
      'The purchase order is the commitment later steps check.',
      'Three-way matching compares PO, receipt and invoice.',
      'Differences beyond tolerance put the invoice on hold.',
      'Subledger Accounting sends journals to the General Ledger.',
    ],
    faqs: [
      { question: 'What is three-way matching in Oracle Fusion Payables?', answer: 'Checking that the supplier invoice agrees with both the purchase order and the receipt, within tolerances, before it can be paid.' },
      { question: 'What happens if an invoice doesn’t match the purchase order?', answer: 'It is placed on hold during validation and can’t be paid until the hold is released or the difference is resolved.' },
      { question: 'How do Payables transactions reach the General Ledger?', answer: 'Create Accounting uses Subledger Accounting rules to make accounting entries, which are transferred to the General Ledger as journals.' },
    ],
    teaches: ['Procure-to-Pay', 'Invoice matching', 'Subledger accounting'],
    level: 'Beginner',
  },
  'fusion-order-to-cash': {
    topic: 'Oracle Fusion Order-to-Cash',
    description: 'Follow a customer order through Oracle Fusion: Order Management, a credit check, shipping, AutoInvoice in Receivables, cash application and revenue recognition.',
    inShort: 'In Oracle Fusion, Order-to-Cash starts with a sales order in Order Management. A credit check runs, then orchestration schedules, reserves and releases the order for picking and shipping. Fulfilled lines go to Receivables, where AutoInvoice bills the customer. Payments are applied, Revenue Management recognises revenue under IFRS 15 and ASC 606, and it is all accounted in the GL.',
    keyPoints: [
      'Orders are entered in Order Management with prices and terms.',
      'A credit check can hold an order before fulfilment.',
      'Orchestration runs the steps from scheduling to shipping.',
      'AutoInvoice creates Receivables invoices from fulfilled lines.',
      'Receipts are applied to invoices, closing them.',
    ],
    faqs: [
      { question: 'What is AutoInvoice in Oracle Fusion?', answer: 'A Receivables process that imports billing lines, such as fulfilled order lines, and creates customer invoices, credit memos and debit memos from them.' },
      { question: 'What is orchestration in Oracle Fusion Order Management?', answer: 'The defined sequence of fulfilment steps, such as scheduling, reserving, shipping and invoicing, that an order follows, with statuses you can track.' },
      { question: 'How is revenue recognised in Oracle Fusion?', answer: 'Revenue Management identifies performance obligations and recognises revenue as they are met, in line with IFRS 15 and ASC 606.' },
    ],
    teaches: ['Order-to-Cash', 'AutoInvoice', 'Cash application'],
    level: 'Beginner',
  },
  'fusion-record-to-report': {
    topic: 'Oracle Fusion Record-to-Report',
    description: 'See how Oracle Fusion turns transactions into financial statements: subledger accounting, General Ledger journals, reconciliation and the period close.',
    inShort: 'In Oracle Fusion, Record-to-Report starts with transactions in subledgers such as Payables, Receivables and Assets. Create Accounting uses Subledger Accounting rules to make entries, transferred to the General Ledger as journals. Accountants add journals and allocations, reconcile, then close: revalue, translate, consolidate, report and close the period.',
    keyPoints: [
      'Subledgers hold the business detail of transactions.',
      'Subledger Accounting rules create the debits and credits.',
      'Every GL balance can be drilled back to its source.',
      'Reconcile subledgers and bank before closing.',
      'Close: revalue, translate, consolidate, report, then close the GL.',
    ],
    faqs: [
      { question: 'What is Subledger Accounting in Oracle Fusion?', answer: 'The engine that turns subledger transactions, such as invoices and receipts, into accounting entries using configurable rules, before they transfer to the General Ledger.' },
      { question: 'What are the steps in an Oracle Fusion period close?', answer: 'Close the subledger periods, create and post accounting, reconcile, revalue foreign currency balances, translate and consolidate, produce financial statements, then close the GL period.' },
      { question: 'How do I report on Oracle Fusion General Ledger data?', answer: 'Use Financial Reporting Center for formatted statements, or Smart View to work with balances in Excel.' },
    ],
    teaches: ['Record-to-Report', 'Period close', 'General Ledger'],
    level: 'Intermediate',
  },
  'fusion-hire-to-retire': {
    topic: 'Hire-to-Retire in Oracle Fusion HCM',
    description: 'Follow an employee through Oracle Fusion HCM: recruiting, the person, work relationship and assignment records, onboarding, promotions, pay and termination.',
    inShort: 'In Oracle Fusion HCM, Hire-to-Retire starts with a job requisition in Oracle Recruiting. Hiring the chosen candidate creates a person, a work relationship with the legal employer and an assignment holding the job, department and manager. Journeys handle onboarding, changes such as promotions are date-effective, and a termination ends the work relationship and should trigger access removal.',
    keyPoints: [
      'Recruiting manages requisitions, candidates and offers.',
      'A hire creates a person, work relationship and assignment.',
      'Journeys assign onboarding tasks to the starter, manager and IT.',
      'Changes are date-effective, so history is kept.',
      'Termination should drive removal of the leaver’s access.',
    ],
    faqs: [
      { question: 'What is a work relationship in Oracle Fusion HCM?', answer: 'The employment relationship between a person and a legal employer. It contains one or more assignments that hold the job, position and manager.' },
      { question: 'What are journeys in Oracle Fusion HCM?', answer: 'Guided sets of tasks, formerly called checklists, for events such as onboarding or leaving, assigned to the worker, their manager and other teams.' },
      { question: 'Can Oracle Fusion HCM drive user provisioning?', answer: 'Yes. HCM is often the source for joiners, movers and leavers, with changes such as hires and terminations feeding identity provisioning to directories and applications.' },
    ],
    teaches: ['Hire-to-Retire', 'HCM core records', 'Joiner, mover, leaver'],
    level: 'Beginner',
  },
}
