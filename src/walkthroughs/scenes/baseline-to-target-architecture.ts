import type { Scene } from '../types'

/**
 * ArchiMate implementation and migration: Plateaus (baseline, transition, target), gap analysis between them,
 * and Work Packages that move the architecture from one plateau to the next (triggering shows sequence).
 */
const col = (x: number) => ({ x, w: 280, h: 70 })
export const baselineToTargetArchitecture: Scene = {
  slug: 'baseline-to-target-architecture',
  title: 'Baseline → transition → target architecture',
  summary: 'How architects plan change in ArchiMate: describe today, describe the target, find the gaps, and reach the target through a working transition state with work packages.',
  category: 'archimate',
  notation: 'archimate',
  canvas: { w: 1200, h: 660 },
  nodes: [
    { id: 'p0', kind: 'archimate:plateau', label: 'Baseline (today)', x: 20, y: 20, w: 360, h: 380, container: true },
    { id: 'p1', kind: 'archimate:plateau', label: 'Transition (mid-year)', x: 420, y: 20, w: 360, h: 380, container: true },
    { id: 'p2', kind: 'archimate:plateau', label: 'Target (year end)', x: 820, y: 20, w: 360, h: 380, container: true },
    { id: 'b-crm', kind: 'archimate:application-component', label: 'CRM (on-premises)', ...col(60), y: 90 },
    { id: 'b-bill', kind: 'archimate:application-component', label: 'Legacy billing', ...col(60), y: 200 },
    { id: 'b-files', kind: 'archimate:technology-service', label: 'File shares', ...col(60), y: 310 },
    { id: 't-crm', kind: 'archimate:application-component', label: 'CRM (SaaS)', ...col(460), y: 90, hidden: true },
    { id: 't-bill', kind: 'archimate:application-component', label: 'Legacy billing', ...col(460), y: 200, hidden: true },
    { id: 't-files', kind: 'archimate:application-service', label: 'SharePoint Online', ...col(460), y: 310, hidden: true },
    { id: 'g-crm', kind: 'archimate:application-component', label: 'CRM (SaaS)', ...col(860), y: 90, hidden: true },
    { id: 'g-bill', kind: 'archimate:application-component', label: 'ERP billing module', ...col(860), y: 200, hidden: true },
    { id: 'g-files', kind: 'archimate:application-service', label: 'SharePoint Online', ...col(860), y: 310, hidden: true },
    { id: 'wp1', kind: 'archimate:work-package', label: 'Migrate CRM to SaaS', x: 60, y: 460, w: 280, h: 70, hidden: true },
    { id: 'wp2', kind: 'archimate:work-package', label: 'Move file shares', x: 60, y: 560, w: 280, h: 70, hidden: true },
    { id: 'wp3', kind: 'archimate:work-package', label: 'Replace legacy billing', x: 460, y: 460, w: 280, h: 70, hidden: true },
  ],
  edges: [
    { id: 'seq1', from: 'wp1', to: 'wp3', kind: 'archimate:triggering', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'seq2', from: 'wp2', to: 'wp3', kind: 'archimate:triggering', fromSide: 'right', toSide: 'left', offset: [0, 20], route: [[400, 595], [400, 515]], hidden: true },
  ],
  steps: [
    {
      id: 'baseline', title: 'Baseline: what exists today',
      caption: 'Start by describing the current state honestly: an on-premises CRM, an ageing billing system and file shares. In ArchiMate, a stable state of the architecture is a Plateau.',
      actions: [{ do: 'highlight', target: ['b-crm', 'b-bill', 'b-files'] }],
    },
    {
      id: 'target', title: 'Target: where we want to be',
      caption: 'Then describe the target agreed with the business: CRM as a SaaS service, billing inside the ERP, and files in SharePoint Online. The target is driven by goals, not by technology for its own sake.',
      actions: [{ do: 'show', target: ['g-crm', 'g-bill', 'g-files'] }, { do: 'highlight', target: ['g-crm', 'g-bill', 'g-files'], at: 500 }],
    },
    {
      id: 'gaps', title: 'Gap analysis',
      caption: 'Compare the two, element by element. Each difference is a gap: the CRM must be migrated, the files moved, and legacy billing replaced and retired. Unchanged elements need no work.',
      actions: [
        { do: 'badge', target: 'b-crm', text: 'Migrate', tone: 'warn', sticky: true }, { do: 'badge', target: 'b-bill', text: 'Replace', tone: 'fail', sticky: true },
        { do: 'badge', target: 'b-files', text: 'Move', tone: 'warn', sticky: true },
      ],
    },
    {
      id: 'transition', title: 'A transition architecture',
      caption: 'Doing everything at once is too risky, so plan a transition plateau halfway. It must be a state the business can run on: CRM and files moved, legacy billing still running for now.',
      actions: [{ do: 'show', target: ['t-crm', 't-bill', 't-files'] }, { do: 'highlight', target: 'p1', at: 500 }],
    },
    {
      id: 'wp-first', title: 'Work packages get us there',
      caption: 'Work packages are the projects that change the architecture. Migrate CRM to SaaS and Move file shares take the baseline to the transition plateau, and can run in parallel.',
      actions: [{ do: 'show', target: ['wp1', 'wp2'] }, { do: 'highlight', target: ['wp1', 'wp2', 't-crm', 't-files'], colour: 'lime', at: 500 }],
    },
    {
      id: 'interim', title: 'Live with the interim state',
      caption: 'In the transition, the SaaS CRM must still exchange data with legacy billing. Interim integrations like this are real costs, so name them in the plan instead of discovering them later.',
      actions: [{ do: 'highlight', target: ['t-crm', 't-bill'], colour: 'amber', pulse: true }, { do: 'badge', target: 't-bill', text: 'Interim integration', tone: 'warn' }],
    },
    {
      id: 'wp-last', title: 'Then the final step',
      caption: 'Replace legacy billing can only start once the CRM migration is done, which the Triggering arrows show. When it finishes, legacy billing is retired and the target plateau is reached.',
      actions: [
        { do: 'show', target: 'wp3' }, { do: 'draw', edge: 'seq1', at: 400 }, { do: 'draw', edge: 'seq2', at: 600 },
        { do: 'highlight', target: ['wp3', 'g-bill'], colour: 'lime', at: 1300 },
      ],
    },
    {
      id: 'living', title: 'Keep the roadmap alive',
      caption: 'Targets move as the business changes. Revisit the plateaus each quarter, keep every transition state runnable, and track the work packages against the gaps they close.',
      actions: [{ do: 'highlight', target: ['p0', 'p1', 'p2'], colour: 'lime' }],
    },
  ],
  related: { tools: ['architecture-diagram-generator'], articles: [], walkthroughs: ['capability-to-application-map', 'motivation-chain'] },
}
