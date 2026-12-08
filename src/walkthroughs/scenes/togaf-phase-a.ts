import type { Scene } from '../types'

/**
 * No. 52 (handoff part 2 §3.2): ADM Phase A, from a Request for Architecture Work to an approved Statement of
 * Architecture Work. ArchiMate: people are Business Actors and Stakeholders, documents are Business Objects, the
 * phase is a Business Process, goals, drivers and principles are Motivation elements. Our own wording,
 * summarising the steps of Phase A in the TOGAF Standard, 10th Edition. Names are fictional.
 */
const B = { w: 200, h: 64 }
export const togafPhaseA: Scene = {
  slug: 'togaf-phase-a',
  title: 'ADM Phase A: from request to Statement of Architecture Work',
  summary: 'Follow TOGAF Phase A, Architecture Vision, from a sponsor’s request for architecture work through stakeholders, goals, scope, readiness and risks to an approved Statement of Architecture Work.',
  category: 'archimate',
  notation: 'archimate',
  canvas: { w: 1200, h: 660 },
  nodes: [
    { id: 'sponsor', kind: 'archimate:business-actor', label: 'Sponsor: COO, Contoso', x: 20, y: 30, ...B },
    { id: 'rfaw', kind: 'archimate:business-object', label: 'Request for Architecture Work', x: 280, y: 30, ...B },
    { id: 'phase', kind: 'archimate:business-process', label: 'Phase A: Architecture Vision', x: 540, y: 30, w: 260, h: 64 },
    { id: 'stake', kind: 'archimate:stakeholder', label: 'Stakeholders and concerns', x: 20, y: 170, ...B, hidden: true },
    { id: 'driver', kind: 'archimate:driver', label: 'Driver: customer complaints about delivery', x: 280, y: 170, ...B, hidden: true },
    { id: 'goal', kind: 'archimate:goal', label: 'Goal: next-day delivery for 95% of orders', x: 540, y: 170, w: 260, h: 64, hidden: true },
    { id: 'principle', kind: 'archimate:principle', label: 'Principles and constraints', x: 860, y: 170, w: 300, h: 64, hidden: true },
    { id: 'scope', kind: 'archimate:assessment', label: 'Scope: order-to-delivery, UK only', x: 20, y: 310, ...B, hidden: true },
    { id: 'ready', kind: 'archimate:assessment', label: 'Readiness for transformation', x: 280, y: 310, ...B, hidden: true },
    { id: 'vision', kind: 'archimate:business-object', label: 'Architecture Vision', x: 540, y: 310, w: 260, h: 64, hidden: true },
    { id: 'risk', kind: 'archimate:assessment', label: 'Transformation risks and mitigations', x: 860, y: 310, w: 300, h: 64, hidden: true },
    { id: 'sow', kind: 'archimate:business-object', label: 'Statement of Architecture Work', x: 540, y: 460, w: 260, h: 64, hidden: true },
    { id: 'comms', kind: 'archimate:business-object', label: 'Communications plan', x: 860, y: 460, w: 300, h: 64, hidden: true },
    { id: 'board', kind: 'archimate:business-actor', label: 'Sponsor and Architecture Board', x: 540, y: 580, w: 260, h: 64, hidden: true },
  ],
  edges: [
    { id: 'e-req', from: 'sponsor', to: 'rfaw', kind: 'archimate:access', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'e-trig', from: 'rfaw', to: 'phase', kind: 'archimate:triggering', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'e-stake', from: 'stake', to: 'driver', kind: 'archimate:association', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'e-goal', from: 'driver', to: 'goal', kind: 'archimate:influence', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'e-vision', from: 'phase', to: 'vision', kind: 'archimate:access', fromSide: 'bottom', toSide: 'right', route: [[670, 140], [830, 140], [830, 342]], hidden: true },
    { id: 'e-realise', from: 'vision', to: 'goal', kind: 'archimate:realization', fromSide: 'top', toSide: 'bottom', route: 'straight', hidden: true },
    { id: 'e-sow', from: 'vision', to: 'sow', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
    { id: 'e-approve', from: 'board', to: 'sow', kind: 'archimate:association', fromSide: 'top', toSide: 'bottom', route: 'straight', hidden: true },
  ],
  steps: [
    {
      id: 'request', title: 'A request arrives',
      caption: 'Phase A starts when a sponsor sends a Request for Architecture Work. Here Contoso’s COO wants faster deliveries. The request says what the sponsor wants, the budget and constraints, and who to involve.',
      actions: [{ do: 'packet', edge: 'e-req', label: 'request' }, { do: 'packet', edge: 'e-trig', label: 'starts', at: 1100 }, { do: 'highlight', target: 'phase', at: 2000 }],
    },
    {
      id: 'stakeholders', title: 'Who cares, and what about?',
      caption: 'Identify the stakeholders, their concerns and the business requirements: operations wants fewer late vans, finance wants the cost, security wants customer data protected. These shape everything after.',
      actions: [{ do: 'show', target: ['stake', 'driver'] }, { do: 'draw', edge: 'e-stake', at: 400 }, { do: 'highlight', target: 'stake', at: 800 }],
    },
    {
      id: 'goals', title: 'Goals, drivers and principles',
      caption: 'Confirm the business goals and drivers behind the request, and the constraints and architecture principles that apply. A clear, measurable goal, such as next-day delivery for 95% of orders, keeps the work honest.',
      actions: [{ do: 'show', target: ['goal', 'principle'] }, { do: 'draw', edge: 'e-goal', at: 300 }, { do: 'highlight', target: ['driver', 'goal'], colour: 'violet', at: 700 }],
    },
    {
      id: 'scope', title: 'Scope and readiness',
      caption: 'Define the scope: which parts of the business, how much detail, over what time. Evaluate current capabilities and assess how ready the organisation is for this change, because readiness limits what is realistic.',
      actions: [{ do: 'show', target: ['scope', 'ready'] }, { do: 'highlight', target: ['scope', 'ready'], colour: 'amber', at: 500 }],
    },
    {
      id: 'vision', title: 'The Architecture Vision',
      caption: 'Now sketch the target at a high level: the Architecture Vision. It shows how the change realises the goals, with the value it will bring and the measures that will show success. It is a pitch, not a design.',
      actions: [{ do: 'show', target: 'vision' }, { do: 'draw', edge: 'e-vision', at: 300 }, { do: 'draw', edge: 'e-realise', at: 900 }, { do: 'highlight', target: ['vision', 'goal'], colour: 'lime', at: 1300 }],
    },
    {
      id: 'risks', title: 'Risks up front',
      caption: 'Identify the risks of the transformation, such as a peak-season cut-over or a supplier contract ending, and how each will be reduced. Stakeholders should hear these now, not in Phase G.',
      actions: [{ do: 'show', target: 'risk' }, { do: 'highlight', target: 'risk', colour: 'rose', at: 400 }],
    },
    {
      id: 'sow', title: 'Statement of Architecture Work',
      caption: 'The Statement of Architecture Work is the agreement for this cycle: scope, approach, deliverables, plan, roles and acceptance criteria. A communications plan says how each stakeholder will be kept informed.',
      actions: [{ do: 'show', target: ['sow', 'comms'] }, { do: 'draw', edge: 'e-sow', at: 300 }, { do: 'highlight', target: 'sow', at: 800 }],
    },
    {
      id: 'approval', title: 'Approval to proceed',
      caption: 'Phase A ends when the sponsor, and usually the Architecture Board, approve the Statement of Architecture Work. Then the detailed work of Phases B, C and D begins, within the agreed scope.',
      actions: [{ do: 'show', target: 'board' }, { do: 'draw', edge: 'e-approve', at: 300 }, { do: 'badge', target: 'sow', text: 'Approved', tone: 'ok', sticky: true, at: 900 }],
    },
  ],
  transcript: 'TOGAF® is a registered trademark of The Open Group. This walkthrough summarises Phase A of the TOGAF Standard, 10th Edition, in our own words: establishing the project, stakeholders and concerns, goals, drivers and constraints, capability and readiness, scope, principles, the Architecture Vision, risks, and the Statement of Architecture Work. Contoso is fictional.',
  related: { tools: ['architecture-principles'], cheatSheets: ['togaf-adm'], walkthroughs: ['togaf-adm-cycle', 'motivation-chain', 'stakeholders-viewpoints'] },
}
