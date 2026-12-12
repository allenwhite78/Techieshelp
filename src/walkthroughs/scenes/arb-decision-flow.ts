import type { Scene } from '../types'

/**
 * No. 56 (handoff part 2 §3.2): architecture governance, one Architecture Board decision from submission to
 * compliance, dispensation or rework. ArchiMate: people are Business Actors, the review is a Business Process,
 * outcomes are Business Events, records are Business Objects. Our own wording, summarising architecture compliance
 * and governance in the TOGAF Standard, 10th Edition. The project and its choices are fictional.
 */
const B = { w: 230, h: 64 }
export const arbDecisionFlow: Scene = {
  slug: 'arb-decision-flow',
  title: 'Architecture governance: an ARB decision',
  summary: 'Follow one design through an Architecture Board review: the architecture contract, the compliance assessment against principles and standards, and the outcomes, from approval through a time-limited dispensation to rework, all recorded.',
  category: 'archimate',
  notation: 'archimate',
  canvas: { w: 1200, h: 640 },
  nodes: [
    { id: 'team', kind: 'archimate:business-actor', label: 'Project team: web shop rebuild', x: 20, y: 40, ...B },
    { id: 'contract', kind: 'archimate:business-object', label: 'Architecture contract', x: 20, y: 170, ...B },
    { id: 'submit', kind: 'archimate:business-process', label: 'Submit design for review', x: 320, y: 40, ...B, hidden: true },
    { id: 'review', kind: 'archimate:business-process', label: 'Compliance review', x: 620, y: 40, ...B, hidden: true },
    { id: 'standards', kind: 'archimate:principle', label: 'Principles, standards and target architecture', x: 620, y: 170, ...B, hidden: true },
    { id: 'board', kind: 'archimate:business-actor', label: 'Architecture Board', x: 920, y: 40, w: 260, h: 64, hidden: true },
    { id: 'o-ok', kind: 'archimate:business-event', label: 'Approved: proceed', x: 20, y: 330, w: 260, h: 64, hidden: true },
    { id: 'o-cond', kind: 'archimate:business-event', label: 'Approved with conditions', x: 320, y: 330, w: 260, h: 64, hidden: true },
    { id: 'o-disp', kind: 'archimate:business-event', label: 'Dispensation granted, time-limited', x: 620, y: 330, w: 260, h: 64, hidden: true },
    { id: 'o-no', kind: 'archimate:business-event', label: 'Not compliant: rework', x: 920, y: 330, w: 260, h: 64, hidden: true },
    { id: 'disp', kind: 'archimate:business-object', label: 'Dispensation record: expires in 12 months', x: 620, y: 450, w: 260, h: 64, hidden: true },
    { id: 'log', kind: 'archimate:business-object', label: 'Governance Repository', x: 320, y: 560, w: 560, h: 60, hidden: true },
  ],
  edges: [
    { id: 'e-sub', from: 'team', to: 'submit', kind: 'archimate:assignment', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'e-con', from: 'submit', to: 'contract', kind: 'archimate:access', fromSide: 'bottom', toSide: 'right', hidden: true },
    { id: 'e-rev', from: 'submit', to: 'review', kind: 'archimate:triggering', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'e-std', from: 'review', to: 'standards', kind: 'archimate:access', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
    { id: 'e-board', from: 'board', to: 'review', kind: 'archimate:assignment', fromSide: 'left', toSide: 'right', route: 'straight', hidden: true },
    { id: 'e-disp', from: 'o-disp', to: 'disp', kind: 'archimate:access', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
    { id: 'e-log', from: 'disp', to: 'log', kind: 'archimate:association', fromSide: 'bottom', toSide: 'top', offset: [0, 150], route: 'straight', hidden: true },
  ],
  steps: [
    {
      id: 'contract', title: 'An agreement comes first',
      caption: 'In Phase G, the architecture team and each delivery project agree an architecture contract: what the project will build and how compliance will be checked. Here the web shop rebuild has one.',
      actions: [{ do: 'highlight', target: ['team', 'contract'] }],
    },
    {
      id: 'submit', title: 'The design goes to review',
      caption: 'At an agreed checkpoint, often before a large spend or a go-live, the project submits its design for a compliance review. Reviews are cheaper early, when changes are still easy.',
      actions: [{ do: 'show', target: 'submit' }, { do: 'draw', edge: 'e-sub', at: 300 }, { do: 'draw', edge: 'e-con', at: 600 }, { do: 'show', target: 'review', at: 1000 }, { do: 'draw', edge: 'e-rev', at: 1200 }, { do: 'packet', edge: 'e-rev', label: 'design', at: 1500 }],
    },
    {
      id: 'assess', title: 'Assessed against what was agreed',
      caption: 'Reviewers check the design against the architecture principles, the standards in the Standards Library and the target architecture, usually with a checklist, and record their findings in a compliance assessment.',
      actions: [{ do: 'show', target: 'standards' }, { do: 'draw', edge: 'e-std', at: 300 }, { do: 'highlight', target: ['review', 'standards'], colour: 'amber', at: 700 }],
    },
    {
      id: 'levels', title: 'How compliant is it?',
      caption: 'TOGAF names levels of conformance: from irrelevant and consistent, through compliant and conformant, to fully conformant, or non-conformant. The web shop follows every standard but one: it needs a database not on the approved list.',
      actions: [{ do: 'badge', target: 'review', text: 'Compliant, one exception', tone: 'warn', sticky: true }],
    },
    {
      id: 'board', title: 'The Architecture Board decides',
      caption: 'The Architecture Board, a small group with the authority to make architecture decisions, considers the assessment. It weighs the exception against the cost and risk of forcing the standard.',
      actions: [{ do: 'show', target: 'board' }, { do: 'draw', edge: 'e-board', at: 300 }, { do: 'highlight', target: 'board', pulse: true, at: 600 }],
    },
    {
      id: 'outcomes', title: 'Four possible outcomes',
      caption: 'A review usually ends one of four ways: approved; approved with conditions to meet before go-live; a dispensation that allows a deviation for a limited time; or not compliant, so the design must be reworked.',
      actions: [{ do: 'show', target: ['o-ok', 'o-cond', 'o-disp', 'o-no'] }],
    },
    {
      id: 'dispensation', title: 'A dispensation, with an expiry date',
      caption: 'The board grants a dispensation for the database, because the chosen supplier only supports it. It is time-limited and has conditions: a plan to move to an approved database within twelve months.',
      actions: [{ do: 'highlight', target: 'o-disp', colour: 'lime', pulse: true }, { do: 'show', target: 'disp', at: 600 }, { do: 'draw', edge: 'e-disp', at: 800 }, { do: 'badge', target: 'o-disp', text: 'Decision', tone: 'ok', sticky: true, at: 900 }],
    },
    {
      id: 'record', title: 'Everything is recorded',
      caption: 'Assessments, decisions and dispensations go into the Governance Repository. Expiring dispensations are followed up, and repeated ones are a sign the standard itself should change, which is a job for Phase H.',
      actions: [{ do: 'show', target: 'log' }, { do: 'draw', edge: 'e-log', at: 300 }, { do: 'highlight', target: 'log', colour: 'violet', at: 700 }],
    },
  ],
  transcript: 'TOGAF® is a registered trademark of The Open Group. This walkthrough summarises architecture contracts, compliance reviews, levels of conformance, the Architecture Board and dispensations from the TOGAF Standard, 10th Edition, in our own words. The project and its decisions are fictional.',
  related: { tools: ['adr-generator', 'hld-generator'], cheatSheets: ['togaf-adm'], walkthroughs: ['architecture-repository-continuum', 'change-advisory-board', 'togaf-adm-cycle'] },
}
