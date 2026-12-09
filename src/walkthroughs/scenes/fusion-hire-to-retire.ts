import type { Scene } from '../types'

/**
 * No. 112 (handoff part 2 §3.7): Hire-to-Retire in Oracle Fusion Cloud HCM: a job requisition and candidate in
 * Recruiting, the hire creating a person, work relationship and assignment, onboarding journeys, changes such as
 * promotions with approvals, pay and absences, performance, and termination ending the work relationship and
 * triggering access removal. ArchiMate; names are fictional.
 */
const P = { w: 190, h: 90 }
export const fusionHireToRetire: Scene = {
  slug: 'fusion-hire-to-retire',
  title: 'Hire-to-Retire in Oracle Fusion HCM',
  summary: 'Follow an employee through Oracle Fusion HCM from job opening to leaving: recruiting, the hire and its person, work relationship and assignment records, onboarding, promotions, pay and absence, and termination.',
  category: 'enterprise-apps',
  notation: 'archimate',
  canvas: { w: 1200, h: 620 },
  nodes: [
    { id: 'req', kind: 'archimate:business-process', label: 'Job requisition', sublabel: 'Recruiting', x: 20, y: 60, ...P },
    { id: 'cand', kind: 'archimate:business-actor', label: 'Candidate', sublabel: 'apply, interview, offer', x: 260, y: 60, ...P },
    { id: 'hire', kind: 'archimate:business-event', label: 'Hire', x: 500, y: 60, ...P, hidden: true },
    { id: 'rec', kind: 'archimate:business-object', label: 'Person, work relationship, assignment', sublabel: 'the core HR record', x: 500, y: 250, w: 220, h: 100, hidden: true },
    { id: 'onb', kind: 'archimate:business-process', label: 'Onboarding journey', sublabel: 'tasks for new starter, manager, IT', x: 780, y: 60, w: 220, h: 90, hidden: true },
    { id: 'chg', kind: 'archimate:business-process', label: 'Promotion', sublabel: 'approval workflow', x: 260, y: 270, ...P, hidden: true },
    { id: 'pay', kind: 'archimate:business-process', label: 'Pay, absence, performance', x: 780, y: 270, w: 220, h: 90, hidden: true },
    { id: 'term', kind: 'archimate:business-event', label: 'Termination', sublabel: 'leaving date, reason', x: 500, y: 470, w: 220, h: 90, hidden: true },
    { id: 'idm', kind: 'archimate:application-component', label: 'Identity provisioning', sublabel: 'accounts removed', x: 840, y: 470, w: 220, h: 90, hidden: true },
  ],
  edges: [
    { id: 'r-c', from: 'req', to: 'cand', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'c-h', from: 'cand', to: 'hire', kind: 'archimate:triggering', fromSide: 'right', toSide: 'left', route: 'straight', text: 'offer accepted', hidden: true },
    { id: 'h-r', from: 'hire', to: 'rec', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
    { id: 'h-o', from: 'hire', to: 'onb', kind: 'archimate:triggering', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'c-r', from: 'chg', to: 'rec', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'update', hidden: true },
    { id: 'r-p', from: 'rec', to: 'pay', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 't-r', from: 'term', to: 'rec', kind: 'archimate:flow', fromSide: 'top', toSide: 'bottom', route: 'straight', text: 'end', hidden: true },
    { id: 't-i', from: 'term', to: 'idm', kind: 'archimate:triggering', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
  ],
  steps: [
    {
      id: 'recruit', title: 'Recruit',
      caption: 'A manager opens a job requisition for a service desk analyst. Candidates apply, are screened and interviewed in Oracle Recruiting, and the chosen candidate receives an offer.',
      actions: [{ do: 'packet', edge: 'r-c', label: 'job posted' }],
    },
    {
      id: 'hire', title: 'Hire',
      caption: 'When the offer is accepted, the candidate is hired. In Fusion HCM that creates a person record, a work relationship with the legal employer, and an assignment holding the job, position, department, manager and grade.',
      actions: [{ do: 'show', target: ['hire', 'c-h'] }, { do: 'packet', edge: 'c-h', label: 'accepted', at: 300 }, { do: 'show', target: ['rec', 'h-r'], at: 900 }, { do: 'packet', edge: 'h-r', at: 1100 }],
    },
    {
      id: 'onboard', title: 'Onboarding journey',
      caption: 'A journey (formerly a checklist) assigns tasks to the new starter, the manager and IT: sign policies, set up equipment, book training. The hire event can also start account creation.',
      actions: [{ do: 'show', target: ['onb', 'h-o'] }, { do: 'packet', edge: 'h-o', at: 300 }],
    },
    {
      id: 'change', title: 'Changes over time',
      caption: 'A year later she is promoted. The change goes through approvals, then updates the assignment with a new job and grade from an effective date, keeping the history of what was true when.',
      actions: [{ do: 'show', target: ['chg', 'c-r'] }, { do: 'packet', edge: 'c-r', label: 'promotion', at: 300 }, { do: 'badge', target: 'rec', text: 'Date-effective history', tone: 'ok', at: 1100 }],
    },
    {
      id: 'pay', title: 'Pay, absence and performance',
      caption: 'The assignment drives pay, in Fusion Payroll or a third-party payroll fed by an extract, plus absence plans and performance goals and reviews.',
      actions: [{ do: 'show', target: ['pay', 'r-p'] }, { do: 'packet', edge: 'r-p', at: 300 }],
    },
    {
      id: 'leave', title: 'Termination',
      caption: 'When she leaves, a termination records the date and reason and ends the work relationship. Final pay is worked out and her record stays for history and reporting.',
      actions: [{ do: 'show', target: ['term', 't-r'] }, { do: 'packet', edge: 't-r', label: 'end', colour: 'amber', at: 300 }],
    },
    {
      id: 'access', title: 'Access goes with her',
      caption: 'The termination should trigger removal of her access, through identity provisioning from HCM to the directory, so leavers don’t keep accounts. HCM is often the source of truth for joiners, movers and leavers.',
      actions: [{ do: 'show', target: ['idm', 't-i'] }, { do: 'packet', edge: 't-i', label: 'leaver', colour: 'rose', at: 300 }, { do: 'badge', target: 'idm', text: 'Accounts disabled', tone: 'ok', at: 1100 }],
    },
  ],
  transcript: 'Hire-to-Retire in Oracle Fusion Cloud HCM as documented by Oracle: job requisitions, candidates and offers in Oracle Recruiting, hires creating a person, work relationship and assignment, journeys for onboarding, date-effective changes with approvals, payroll, absence and performance, and terminations, with HCM as a source for identity provisioning. Explained in our own words; names are fictional.',
  related: { tools: ['jml-access-checklist', 'raci-matrix-builder'], walkthroughs: ['fusion-security-model', 'entra-connect-sync', 'fusion-sso-entra'] },
}
