import type { Scene } from '../types'

/**
 * No. 192 (handoff part 2 §3.13, no. 183): Hire-to-Retire with SAP SuccessFactors: recruiting, onboarding,
 * Employee Central as the core HR record, replication to payroll, identity provisioning, payroll results
 * posted to finance, and offboarding. Names are fictional.
 */
const B = { w: 190, h: 80 }
export const sapSuccessfactorsHireToRetire: Scene = {
  slug: 'sap-successfactors-hire-to-retire',
  title: 'Hire-to-Retire with SAP SuccessFactors',
  summary: 'Follow one employee through SAP SuccessFactors: recruiting and onboarding, Employee Central as the system of record, replication to payroll, accounts created from HR data, payroll posted to finance, and offboarding.',
  category: 'enterprise-apps',
  notation: 'archimate',
  canvas: { w: 1200, h: 620 },
  groups: [{ id: 'sf', kind: 'archimate:grouping', label: 'SAP SuccessFactors', x: 20, y: 30, w: 700, h: 300 }],
  nodes: [
    { id: 'rcm', kind: 'archimate:application-component', label: 'Recruiting', sublabel: 'offer accepted', x: 50, y: 80, ...B },
    { id: 'onb', kind: 'archimate:application-component', label: 'Onboarding', sublabel: 'tasks before day 1', x: 280, y: 80, ...B, hidden: true },
    { id: 'ec', kind: 'archimate:application-component', label: 'Employee Central', sublabel: 'core HR record', x: 500, y: 80, w: 190, h: 80, hidden: true },
    { id: 'emp', kind: 'archimate:business-object', label: 'Employee', sublabel: 'Priya Shah · position, pay', x: 500, y: 220, w: 190, h: 80, hidden: true },
    { id: 'pay', kind: 'archimate:application-component', label: 'Payroll', sublabel: 'EC Payroll or on-premise', x: 800, y: 80, ...B, hidden: true },
    { id: 'idm', kind: 'archimate:application-component', label: 'Identity provisioning', sublabel: 'accounts and access', x: 800, y: 220, ...B, hidden: true },
    { id: 'fi', kind: 'archimate:application-component', label: 'S/4HANA Finance', sublabel: 'payroll postings', x: 800, y: 420, ...B, hidden: true },
    { id: 'off', kind: 'archimate:business-event', label: 'Leaves the company', x: 500, y: 420, w: 190, h: 80, hidden: true },
  ],
  edges: [
    { id: 'r-o', from: 'rcm', to: 'onb', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'new hire', hidden: true },
    { id: 'o-e', from: 'onb', to: 'ec', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'hire', hidden: true },
    { id: 'e-emp', from: 'ec', to: 'emp', kind: 'archimate:access', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
    { id: 'e-p', from: 'ec', to: 'pay', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'replicate', hidden: true },
    { id: 'e-i', from: 'emp', to: 'idm', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'joiner', hidden: true },
    { id: 'p-f', from: 'pay', to: 'fi', kind: 'archimate:flow', fromSide: 'right', toSide: 'right', route: [[1030, 120], [1030, 460]], text: 'posting', hidden: true },
    { id: 'off-e', from: 'off', to: 'emp', kind: 'archimate:triggering', fromSide: 'top', toSide: 'bottom', route: 'straight', text: 'termination', hidden: true },
  ],
  steps: [
    {
      id: 'recruit', title: 'Recruiting',
      caption: 'Priya applies for an engineering role through SuccessFactors Recruiting, is interviewed and accepts an offer. Her candidate data does not need to be typed in again.',
      actions: [{ do: 'highlight', target: 'rcm', colour: 'violet' }, { do: 'badge', target: 'rcm', text: 'Offer accepted', tone: 'ok', at: 600 }],
    },
    {
      id: 'onboard', title: 'Onboarding',
      caption: 'Onboarding takes over: she signs documents and gives bank and tax details, while her manager and IT get tasks for a laptop and a buddy. On completion she is hired into Employee Central.',
      actions: [{ do: 'show', target: ['onb', 'ec', 'r-o', 'o-e'] }, { do: 'packet', edge: 'r-o', label: 'new hire' }, { do: 'packet', edge: 'o-e', label: 'hire', at: 800 }],
    },
    {
      id: 'record', title: 'The system of record',
      caption: 'Employee Central holds her core record: position, organisation, job, pay components and effective-dated history. Everything downstream takes its data from here.',
      actions: [{ do: 'show', target: ['emp', 'e-emp'] }, { do: 'highlight', target: 'emp', colour: 'cyan', at: 300 }],
    },
    {
      id: 'payroll', title: 'Replicated to payroll',
      caption: 'Employee and pay data replicate to payroll, either Employee Central Payroll or an existing SAP HCM payroll on-premise, with point-to-point replication running every few minutes.',
      actions: [{ do: 'show', target: ['pay', 'e-p'] }, { do: 'packet', edge: 'e-p', label: 'Priya + pay' }],
    },
    {
      id: 'identity', title: 'Accounts from HR data',
      caption: 'The hire event also drives identity provisioning, for example through SAP Cloud Identity Services or Entra ID, so her accounts and access groups are ready on day one, based on her position.',
      actions: [{ do: 'show', target: ['idm', 'e-i'] }, { do: 'packet', edge: 'e-i', label: 'joiner' }],
    },
    {
      id: 'post', title: 'Payroll to finance',
      caption: 'Each pay period, payroll runs and its results are posted to S/4HANA Finance as salary costs on her cost centre, with liabilities for tax and pension.',
      actions: [{ do: 'show', target: ['fi', 'p-f'] }, { do: 'packet', edge: 'p-f', label: 'salaries' }],
    },
    {
      id: 'leave', title: 'Retire, or leave',
      caption: 'Years later Priya leaves. A termination in Employee Central flows to payroll for the final pay and to identity provisioning, which disables her accounts on her last day.',
      actions: [{ do: 'show', target: ['off', 'off-e'] }, { do: 'packet', edge: 'off-e', label: 'termination' }, { do: 'packet', edge: 'e-p', label: 'final pay', at: 700 }, { do: 'packet', edge: 'e-i', label: 'leaver', at: 700 }, { do: 'badge', target: 'idm', text: 'Accounts disabled', tone: 'ok', at: 1200 }],
    },
  ],
  transcript: 'Hire-to-Retire with SAP SuccessFactors as documented by SAP: Recruiting, Onboarding, Employee Central as the core HR system of record, point-to-point replication to Employee Central Payroll or SAP HCM on-premise payroll, identity provisioning through SAP Cloud Identity Services, payroll posting to SAP S/4HANA Finance, and terminations. Explained in our own words. SAP and SuccessFactors are trademarks of SAP SE; the employee is fictional.',
  related: { tools: ['jml-access-checklist', 'raci-matrix-builder'], articles: ['joiners-movers-leavers-process'], walkthroughs: ['fusion-hire-to-retire', 'entra-connect-sync', 'sap-integration-options'] },
}
