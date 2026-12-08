import type { Scene } from '../types'

/**
 * No. 54 (handoff part 2 §3.2): Architecture Building Blocks (what is needed, vendor-neutral) and Solution Building
 * Blocks (the products or components that deliver it). ArchiMate: the ABB is a logical Application Component, the
 * SBB a physical one that realises it (ArchiMate allows realisation between components for logical and physical
 * views). Our own wording, summarising the TOGAF Standard, 10th Edition. Products and names are fictional.
 */
const W = 300
export const buildingBlocksAbbSbb: Scene = {
  slug: 'building-blocks-abb-sbb',
  title: 'Architecture Building Blocks to Solution Building Blocks',
  summary: 'How TOGAF separates what is needed from what delivers it: an Architecture Building Block written from requirements, candidate Solution Building Blocks judged against it, the choice, reuse across projects, and swapping a product later.',
  category: 'archimate',
  notation: 'archimate',
  canvas: { w: 1200, h: 660 },
  nodes: [
    { id: 'req', kind: 'archimate:requirement', label: 'Customers sign in once, with MFA, across web and app', x: 20, y: 40, w: W, h: 70 },
    { id: 'abb', kind: 'archimate:application-component', label: 'Customer identity management (ABB)', x: 450, y: 40, w: W, h: 70, hidden: true },
    { id: 'svc', kind: 'archimate:application-service', label: 'Sign-in, MFA and profile', x: 880, y: 40, w: W, h: 70, hidden: true },
    { id: 'c1', kind: 'archimate:application-component', label: 'Product A: self-hosted identity server', x: 20, y: 250, w: W, h: 70, hidden: true },
    { id: 'c2', kind: 'archimate:application-component', label: 'Product B: SaaS customer identity', x: 450, y: 250, w: W, h: 70, hidden: true },
    { id: 'c3', kind: 'archimate:application-component', label: 'Build it in-house', x: 880, y: 250, w: W, h: 70, hidden: true },
    { id: 'p1', kind: 'archimate:work-package', label: 'Web shop rebuild', x: 230, y: 440, w: 260, h: 64, hidden: true },
    { id: 'p2', kind: 'archimate:work-package', label: 'Mobile app launch', x: 710, y: 440, w: 260, h: 64, hidden: true },
    { id: 'repo', kind: 'archimate:business-object', label: 'Repository: approved building blocks', x: 450, y: 570, w: W, h: 64, hidden: true },
  ],
  edges: [
    { id: 'e-req', from: 'abb', to: 'req', kind: 'archimate:realization', fromSide: 'left', toSide: 'right', route: 'straight', hidden: true },
    { id: 'e-svc', from: 'abb', to: 'svc', kind: 'archimate:realization', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'e-sbb', from: 'c2', to: 'abb', kind: 'archimate:realization', fromSide: 'top', toSide: 'bottom', route: 'straight', hidden: true },
    { id: 'e-p1', from: 'p1', to: 'c2', kind: 'archimate:association', fromSide: 'top', toSide: 'bottom', offset: [0, -60], hidden: true },
    { id: 'e-p2', from: 'p2', to: 'c2', kind: 'archimate:association', fromSide: 'top', toSide: 'bottom', offset: [0, 60], hidden: true },
    { id: 'e-repo', from: 'c2', to: 'repo', kind: 'archimate:association', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
  ],
  steps: [
    {
      id: 'requirement', title: 'Start from the requirement',
      caption: 'Contoso wants customers to sign in once, with multi-factor authentication, across its web shop and new mobile app. Before anyone names a product, the architecture says what capability is needed.',
      actions: [{ do: 'highlight', target: 'req', pulse: true }],
    },
    {
      id: 'abb', title: 'The Architecture Building Block',
      caption: 'An Architecture Building Block (ABB) describes what is needed, without choosing a product: the functions and services it provides, its interfaces, and the standards it must follow, such as OpenID Connect.',
      actions: [{ do: 'show', target: ['abb', 'svc'] }, { do: 'draw', edge: 'e-req', at: 300 }, { do: 'draw', edge: 'e-svc', at: 600 }, { do: 'highlight', target: 'abb', colour: 'violet', at: 900 }],
    },
    {
      id: 'candidates', title: 'Candidate solutions',
      caption: 'Solution Building Blocks (SBBs) are the real things that could deliver it: products, services or components you build. Here there are three candidates.',
      actions: [{ do: 'show', target: ['c1', 'c2', 'c3'] }],
    },
    {
      id: 'evaluate', title: 'Judge each against the ABB',
      caption: 'Because the ABB is written down, each candidate can be judged against the same list, plus cost, risk and fit with standards. The self-hosted server costs too much to run; building in-house is too slow.',
      actions: [
        { do: 'badge', target: 'c1', text: 'Run cost too high', tone: 'fail' },
        { do: 'badge', target: 'c3', text: 'Too slow to deliver', tone: 'fail', at: 500 },
        { do: 'badge', target: 'c2', text: 'Meets the ABB', tone: 'ok', at: 1000 },
      ],
    },
    {
      id: 'select', title: 'The chosen SBB realises the ABB',
      caption: 'The SaaS product is chosen. In the model it realises the ABB: the ABB stays as the statement of need, and the SBB is how this organisation meets it today.',
      actions: [{ do: 'draw', edge: 'e-sbb' }, { do: 'dim', except: ['req', 'abb', 'svc', 'c2', 'e-req', 'e-svc', 'e-sbb'], at: 400 }, { do: 'highlight', target: ['abb', 'c2'], colour: 'lime', at: 600 }],
    },
    {
      id: 'reuse', title: 'Reuse, not reinvention',
      caption: 'The payoff is reuse. The web shop rebuild and the mobile app both use the same approved building block, instead of each project choosing its own sign-in product.',
      actions: [{ do: 'show', target: ['p1', 'p2'] }, { do: 'draw', edge: 'e-p1', at: 300 }, { do: 'draw', edge: 'e-p2', at: 300 }, { do: 'highlight', target: ['p1', 'p2', 'c2'], colour: 'cyan', at: 800 }],
    },
    {
      id: 'repository', title: 'Recorded in the repository',
      caption: 'Both are kept in the Architecture Repository. In TOGAF’s Enterprise Continuum, ABBs sit in the Architecture Continuum and SBBs in the Solutions Continuum, so the next project can find them.',
      actions: [{ do: 'show', target: 'repo' }, { do: 'draw', edge: 'e-repo', at: 300 }],
    },
    {
      id: 'swap', title: 'Swapping a product later',
      caption: 'If the product is later replaced, only the SBB changes. The ABB, its services and the requirement stay the same, which gives the replacement a ready-made checklist.',
      actions: [{ do: 'highlight', target: 'c2', colour: 'amber', pulse: true }, { do: 'badge', target: 'abb', text: 'Unchanged', tone: 'ok' }],
    },
  ],
  transcript: 'TOGAF® is a registered trademark of The Open Group. This walkthrough summarises building blocks in the TOGAF Standard, 10th Edition, in our own words. Product A and Product B are fictional placeholders, not real products.',
  related: { tools: [], cheatSheets: ['togaf-adm'], walkthroughs: ['architecture-repository-continuum', 'capability-to-application-map', 'gap-analysis'] },
}
