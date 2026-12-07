import type { Scene } from '../types'

/**
 * Change control (ITIL 4 "change enablement"): request for change with risk, impact and backout plan;
 * standard (pre-authorised), normal (assessed by a change authority, often advised by a CAB) and emergency
 * (expedited, ECAB) changes; change calendar and freeze periods; post-implementation review.
 */
const X = [30, 225, 420, 615, 810, 1005]
const P = { y: 260, w: 165, h: 80 }
export const changeAdvisoryBoard: Scene = {
  slug: 'change-advisory-board',
  title: 'Change advisory board (CAB) flow',
  summary: 'How a change request moves through assessment, CAB review, scheduling, implementation and review, and how standard and emergency changes take different routes.',
  category: 'itsm-sre',
  notation: 'archimate',
  canvas: { w: 1200, h: 580 },
  nodes: [
    { id: 'req', kind: 'archimate:business-actor', label: 'Change requester', x: X[0], y: 60, w: 165, h: 70 },
    { id: 'cab', kind: 'archimate:business-collaboration', label: 'Change advisory board', x: X[2], y: 60, w: 165, h: 70 },
    { id: 'p1', kind: 'archimate:business-process', label: 'Raise RFC', x: X[0], ...P },
    { id: 'p2', kind: 'archimate:business-process', label: 'Assess risk and impact', x: X[1], ...P },
    { id: 'p3', kind: 'archimate:business-process', label: 'CAB review and approval', x: X[2], ...P },
    { id: 'p4', kind: 'archimate:business-process', label: 'Schedule', x: X[3], ...P },
    { id: 'p5', kind: 'archimate:business-process', label: 'Implement', x: X[4], ...P },
    { id: 'p6', kind: 'archimate:business-process', label: 'Post-implementation review', x: X[5], ...P },
    { id: 'rfc', kind: 'archimate:business-object', label: 'RFC + backout plan', x: X[0], y: 470, w: 165, h: 70 },
    { id: 'cal', kind: 'archimate:business-object', label: 'Change calendar', x: X[3], y: 470, w: 165, h: 70 },
  ],
  edges: [
    { id: 'a-req', from: 'req', to: 'p1', kind: 'archimate:assignment', fromSide: 'bottom', toSide: 'top', route: 'straight' },
    { id: 'a-cab', from: 'cab', to: 'p3', kind: 'archimate:assignment', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
    ...[1, 2, 3, 4, 5].map((i) => ({ id: `t${i}`, from: `p${i}`, to: `p${i + 1}`, kind: 'archimate:triggering' as const, fromSide: 'right' as const, toSide: 'left' as const, route: 'straight' as const, hidden: true })),
    { id: 'writes', from: 'p1', to: 'rfc', kind: 'archimate:access', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
    { id: 'standard', from: 'p2', to: 'p4', kind: 'archimate:triggering', fromSide: 'bottom', toSide: 'bottom', offset: [20, -40], route: [[327.5, 410], [657.5, 410]], text: 'standard: pre-approved', hidden: true },
    { id: 'books', from: 'p4', to: 'cal', kind: 'archimate:access', fromSide: 'bottom', toSide: 'top', offset: 40, route: 'straight', hidden: true },
  ],
  steps: [
    {
      id: 'why', title: 'Why control change?',
      caption: 'A large share of outages follow a change someone made. Change control balances two needs: let changes flow quickly, and catch the risky ones before they hurt the business.',
      actions: [{ do: 'highlight', target: ['p1', 'p3', 'p5'] }],
    },
    {
      id: 'rfc', title: 'Raise a request for change',
      caption: 'The requester records what will change, why, which services are affected, how it will be tested and, crucially, how to back it out if it goes wrong.',
      actions: [{ do: 'draw', edge: 'writes' }, { do: 'packet', edge: 'writes', label: 'RFC', at: 300 }, { do: 'highlight', target: 'rfc', at: 1300 }],
    },
    {
      id: 'assess', title: 'Assess and classify',
      caption: 'The change is assessed for risk and impact and classified. Standard changes are low-risk and repeatable. Normal changes need authorising. Emergency changes fix something urgent and take a fast route.',
      actions: [{ do: 'draw', edge: 't1' }, { do: 'packet', edge: 't1', at: 300 }, { do: 'badge', target: 'p2', text: 'Normal, medium risk', tone: 'warn', sticky: true, at: 1300 }],
    },
    {
      id: 'standard', title: 'Standard changes skip the board',
      caption: 'A standard change, such as monthly patching using an agreed procedure, is pre-approved. It goes straight to scheduling. Turning common changes into standard ones is how teams speed up safely.',
      actions: [{ do: 'draw', edge: 'standard' }, { do: 'packet', edge: 'standard', label: 'patching', colour: 'lime', at: 400 }],
    },
    {
      id: 'cab', title: 'CAB review',
      caption: 'Normal changes go to the change advisory board: people from affected teams who review risk, timing and conflicts. The CAB advises; a named change authority makes the decision.',
      actions: [{ do: 'draw', edge: 't2' }, { do: 'draw', edge: 'a-cab', at: 300 }, { do: 'packet', edge: 't2', at: 300 }, { do: 'badge', target: 'p3', text: 'Approved', tone: 'ok', sticky: true, at: 1500 }],
    },
    {
      id: 'schedule', title: 'Schedule around the calendar',
      caption: 'The change is booked into the change calendar for an agreed window, avoiding busy periods, freezes such as year end, and other changes to the same services.',
      actions: [{ do: 'draw', edge: 't3' }, { do: 'packet', edge: 't3', at: 300 }, { do: 'draw', edge: 'books', at: 1000 }, { do: 'badge', target: 'cal', text: 'Sat 06:00–08:00', tone: 'ok', sticky: true, at: 1500 }],
    },
    {
      id: 'implement', title: 'Implement, with a way back',
      caption: 'The change is made in its window and verified. If checks fail, the backout plan is used straight away. An emergency change follows the same steps faster, approved by a smaller emergency CAB.',
      actions: [{ do: 'draw', edge: 't4' }, { do: 'packet', edge: 't4', at: 300 }, { do: 'badge', target: 'p5', text: 'Verified', tone: 'ok', sticky: true, at: 1500 }],
    },
    {
      id: 'review', title: 'Review and improve',
      caption: 'A post-implementation review checks whether the change met its goal and whether anything went wrong. Teams with strong automated testing and deployment can let the pipeline approve most changes.',
      actions: [{ do: 'draw', edge: 't5' }, { do: 'packet', edge: 't5', at: 300 }, { do: 'highlight', target: 'p6', colour: 'lime', at: 1300 }],
    },
  ],
  related: { tools: [], articles: [], walkthroughs: ['incident-lifecycle', 'cicd-pipeline-stages'] },
}
