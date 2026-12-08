import type { Scene } from '../types'

/**
 * No. 53 (handoff part 2 §3.2): TOGAF gap analysis done the way the standard describes it, as a matrix: every
 * baseline element is matched to a target element, kept, changed, eliminated, or new, and eliminated items are
 * checked for accidental omissions. Each gap becomes a work package. ArchiMate Application Components and Work
 * Packages; names are fictional. Our own wording, summarising the TOGAF Standard, 10th Edition.
 */
const L = { x: 40, w: 300, h: 56 }
const R = { x: 860, w: 300, h: 56 }
const Y = [80, 160, 240, 320, 400]
export const gapAnalysis: Scene = {
  slug: 'gap-analysis',
  title: 'Gap analysis: baseline vs target',
  summary: 'How TOGAF gap analysis works: match every baseline element to the target, mark what is kept, changed, eliminated or new, catch the things that were dropped by accident, and turn each gap into a work package.',
  category: 'archimate',
  notation: 'archimate',
  canvas: { w: 1200, h: 680 },
  groups: [
    { id: 'g-base', kind: 'archimate:grouping', label: 'Baseline architecture', x: 20, y: 20, w: 340, h: 460 },
    { id: 'g-target', kind: 'archimate:grouping', label: 'Target architecture', x: 840, y: 20, w: 340, h: 460 },
  ],
  nodes: [
    { id: 'b-crm', kind: 'archimate:application-component', label: 'CRM v8 (on-premises)', ...L, y: Y[0]! },
    { id: 'b-order', kind: 'archimate:application-component', label: 'Order entry', ...L, y: Y[1]! },
    { id: 'b-wms', kind: 'archimate:application-component', label: 'Warehouse system', ...L, y: Y[2]! },
    { id: 'b-fax', kind: 'archimate:application-component', label: 'Fax ordering', ...L, y: Y[3]! },
    { id: 'b-credit', kind: 'archimate:application-component', label: 'Credit check service', ...L, y: Y[4]! },
    { id: 't-crm', kind: 'archimate:application-component', label: 'CRM (SaaS)', ...R, y: Y[0]!, hidden: true },
    { id: 't-order', kind: 'archimate:application-component', label: 'Order entry', ...R, y: Y[1]!, hidden: true },
    { id: 't-wms', kind: 'archimate:application-component', label: 'Warehouse system with API', ...R, y: Y[2]!, hidden: true },
    { id: 't-portal', kind: 'archimate:application-component', label: 'Customer portal', ...R, y: Y[3]!, hidden: true },
    { id: 't-credit', kind: 'archimate:application-component', label: 'Credit check service', ...R, y: Y[4]!, hidden: true },
    { id: 'wp-crm', kind: 'archimate:work-package', label: 'Migrate CRM to SaaS', x: 40, y: 560, w: 250, h: 64, hidden: true },
    { id: 'wp-wms', kind: 'archimate:work-package', label: 'Add warehouse API', x: 330, y: 560, w: 250, h: 64, hidden: true },
    { id: 'wp-portal', kind: 'archimate:work-package', label: 'Build customer portal', x: 620, y: 560, w: 250, h: 64, hidden: true },
    { id: 'wp-fax', kind: 'archimate:work-package', label: 'Retire fax ordering', x: 910, y: 560, w: 250, h: 64, hidden: true },
  ],
  edges: [
    { id: 'm-crm', from: 'b-crm', to: 't-crm', kind: 'archimate:association', fromSide: 'right', toSide: 'left', route: 'straight', text: 'replaced', hidden: true },
    { id: 'm-order', from: 'b-order', to: 't-order', kind: 'archimate:association', fromSide: 'right', toSide: 'left', route: 'straight', text: 'kept as is', hidden: true },
    { id: 'm-wms', from: 'b-wms', to: 't-wms', kind: 'archimate:association', fromSide: 'right', toSide: 'left', route: 'straight', text: 'enhanced', hidden: true },
    { id: 'm-credit', from: 'b-credit', to: 't-credit', kind: 'archimate:association', fromSide: 'right', toSide: 'left', route: 'straight', text: 'kept as is', hidden: true },
  ],
  steps: [
    {
      id: 'baseline', title: 'Start from the baseline',
      caption: 'Gap analysis compares two descriptions of the same area: the baseline, as it is today, and the target, as agreed in the architecture work. Here the baseline is the applications behind Contoso’s ordering.',
      actions: [{ do: 'highlight', target: 'g-base' }],
    },
    {
      id: 'target', title: 'Line up the target',
      caption: 'TOGAF suggests a simple matrix: baseline elements down one side, target elements across the other. Every element on each side has to end up somewhere, which is what makes the check thorough.',
      actions: [{ do: 'show', target: ['t-crm', 't-order', 't-wms', 't-portal'] }, { do: 'highlight', target: 'g-target', at: 500 }],
    },
    {
      id: 'match', title: 'Match what carries over',
      caption: 'Where a baseline element continues into the target, link them and say how: kept as it is, enhanced, or replaced by something new. Kept elements need no work; enhanced and replaced ones do.',
      actions: [{ do: 'draw', edge: 'm-order' }, { do: 'draw', edge: 'm-wms', at: 600 }, { do: 'draw', edge: 'm-crm', at: 1200 }],
    },
    {
      id: 'eliminated', title: 'Eliminated: on purpose?',
      caption: 'Baseline elements with no match are eliminated. Fax ordering is meant to go. But the credit check service has no match either, and nobody decided to drop it. TOGAF warns that eliminated items may be accidental omissions.',
      actions: [
        { do: 'badge', target: 'b-fax', text: 'Eliminated, agreed', tone: 'ok', sticky: true },
        { do: 'badge', target: 'b-credit', text: 'Eliminated?', tone: 'fail', at: 800 },
        { do: 'highlight', target: 'b-credit', colour: 'rose', pulse: true, at: 800 },
      ],
    },
    {
      id: 'omission', title: 'Fix the omission',
      caption: 'Checking with the finance team confirms the credit check is still needed, so it is added to the target. Catching this now costs a conversation; catching it after go-live costs orders.',
      actions: [{ do: 'show', target: 't-credit' }, { do: 'draw', edge: 'm-credit', at: 300 }, { do: 'highlight', target: ['b-credit', 't-credit'], colour: 'lime', at: 800 }],
    },
    {
      id: 'new', title: 'New in the target',
      caption: 'Target elements with no baseline match are new. The customer portal has to be built or bought from scratch, so it is a gap too.',
      actions: [{ do: 'badge', target: 't-portal', text: 'New', tone: 'warn', sticky: true }, { do: 'highlight', target: 't-portal', colour: 'amber' }],
    },
    {
      id: 'packages', title: 'Gaps become work packages',
      caption: 'Every gap, replaced, enhanced, new or eliminated, needs work to close it. Grouped into work packages, they feed Phase E, where they are sequenced into transition architectures and a roadmap.',
      actions: [{ do: 'show', target: ['wp-crm', 'wp-wms', 'wp-portal', 'wp-fax'] }, { do: 'highlight', target: ['t-crm', 't-wms', 't-portal', 'b-fax'], colour: 'lime', at: 600 }],
    },
    {
      id: 'domains', title: 'Repeat for every domain',
      caption: 'The same matrix works for business capabilities, data, applications and technology, in Phases B, C and D. Gaps in one domain often reveal gaps in another, such as new data the portal will need.',
      actions: [{ do: 'highlight', target: ['g-base', 'g-target'], colour: 'cyan' }],
    },
  ],
  transcript: 'TOGAF® is a registered trademark of The Open Group. This walkthrough summarises the gap analysis technique in the TOGAF Standard, 10th Edition, in our own words. Contoso and its applications are fictional.',
  related: { tools: [], cheatSheets: ['togaf-adm'], walkthroughs: ['baseline-to-target-architecture', 'togaf-adm-cycle', 'building-blocks-abb-sbb'] },
}
