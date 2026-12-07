import type { Scene } from '../types'

/**
 * ArchiMate 3.2 motivation elements: Stakeholder associated with a Driver; Assessment of the driver;
 * Goal influenced by the assessment; Outcome realizes Goal; Principle realizes Outcome; Requirement realizes
 * Principle; an Application Component realizes the Requirement and a Constraint. Figures are fictional.
 */
const W = { w: 230, h: 80 }
export const motivationChain: Scene = {
  slug: 'motivation-chain',
  title: 'Motivation chain: stakeholder to requirement',
  summary: 'How ArchiMate’s motivation elements explain why a system exists, tracing a stakeholder’s concern through drivers, goals and outcomes down to a requirement and the application that meets it.',
  category: 'archimate',
  notation: 'archimate',
  canvas: { w: 1200, h: 600 },
  nodes: [
    { id: 'stake', kind: 'archimate:stakeholder', label: 'CFO', x: 40, y: 70, ...W },
    { id: 'driver', kind: 'archimate:driver', label: 'Card fraud', x: 330, y: 70, ...W, hidden: true },
    { id: 'assess', kind: 'archimate:assessment', label: 'Fraud losses up 40% this year', x: 620, y: 70, ...W, hidden: true },
    { id: 'goal', kind: 'archimate:goal', label: 'Reduce fraud losses', x: 910, y: 70, ...W, hidden: true },
    { id: 'outcome', kind: 'archimate:outcome', label: 'Fraud losses down 25% by year end', x: 910, y: 270, ...W, hidden: true },
    { id: 'principle', kind: 'archimate:principle', label: 'Check every payment before it settles', x: 620, y: 270, ...W, hidden: true },
    { id: 'req', kind: 'archimate:requirement', label: 'Score each card payment for fraud risk', x: 330, y: 270, ...W, hidden: true },
    { id: 'app', kind: 'archimate:application-component', label: 'Fraud scoring service', x: 330, y: 470, ...W, hidden: true },
    { id: 'constraint', kind: 'archimate:constraint', label: 'Decide within 200 ms', x: 40, y: 470, ...W, hidden: true },
  ],
  edges: [
    { id: 'e1', from: 'stake', to: 'driver', kind: 'archimate:association', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'e2', from: 'assess', to: 'driver', kind: 'archimate:association', fromSide: 'left', toSide: 'right', route: 'straight', hidden: true },
    { id: 'e3', from: 'assess', to: 'goal', kind: 'archimate:influence', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'e4', from: 'outcome', to: 'goal', kind: 'archimate:realization', fromSide: 'top', toSide: 'bottom', route: 'straight', hidden: true },
    { id: 'e5', from: 'principle', to: 'outcome', kind: 'archimate:realization', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'e6', from: 'req', to: 'principle', kind: 'archimate:realization', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'e7', from: 'app', to: 'req', kind: 'archimate:realization', fromSide: 'top', toSide: 'bottom', route: 'straight', hidden: true },
    { id: 'e8', from: 'app', to: 'constraint', kind: 'archimate:realization', fromSide: 'left', toSide: 'right', route: 'straight', hidden: true },
  ],
  steps: [
    {
      id: 'why', title: 'Why does this system exist?',
      caption: 'Most diagrams show what a system is. ArchiMate’s motivation elements record why: whose concern it answers and which goal it serves. That makes it possible to justify, prioritise or retire systems.',
      actions: [{ do: 'highlight', target: 'stake' }],
    },
    {
      id: 'driver', title: 'A stakeholder and a driver',
      caption: 'The CFO is a stakeholder. Their concern is a driver: card fraud, something internal or external that pushes the organisation to change. An Association links the two.',
      actions: [{ do: 'show', target: 'driver' }, { do: 'draw', edge: 'e1', at: 400 }],
    },
    {
      id: 'assessment', title: 'An assessment of the driver',
      caption: 'An assessment records what analysis found about the driver: fraud losses are up 40% this year. Assessments turn a vague worry into a fact that can be acted on.',
      actions: [{ do: 'show', target: 'assess' }, { do: 'draw', edge: 'e2', at: 400 }],
    },
    {
      id: 'goal', title: 'A goal',
      caption: 'In response the organisation sets a goal: reduce fraud losses. Goals state intent at a high level. The assessment influences the goal, drawn as a dashed arrow.',
      actions: [{ do: 'show', target: 'goal' }, { do: 'draw', edge: 'e3', at: 400 }],
    },
    {
      id: 'outcome', title: 'A measurable outcome',
      caption: 'An outcome is a concrete, measurable result that realizes the goal: fraud losses down 25% by year end. Without an outcome, nobody can tell whether the goal was met.',
      actions: [{ do: 'show', target: 'outcome' }, { do: 'draw', edge: 'e4', at: 400 }],
    },
    {
      id: 'principle-req', title: 'A principle, then a requirement',
      caption: 'A principle sets a general rule that realizes the outcome: check every payment before it settles. A requirement makes it specific enough to build: score each card payment for fraud risk.',
      actions: [{ do: 'show', target: 'principle' }, { do: 'draw', edge: 'e5', at: 400 }, { do: 'show', target: 'req', at: 1100 }, { do: 'draw', edge: 'e6', at: 1500 }],
    },
    {
      id: 'app', title: 'The system that meets it',
      caption: 'The fraud scoring service realizes the requirement, and also a constraint, a requirement that limits the design: decide within 200 ms so card payments aren’t slowed down.',
      actions: [{ do: 'show', target: 'app' }, { do: 'draw', edge: 'e7', at: 400 }, { do: 'show', target: 'constraint', at: 1100 }, { do: 'draw', edge: 'e8', at: 1500 }],
    },
    {
      id: 'trace', title: 'Trace in either direction',
      caption: 'Read upward from the service to see why it exists and whose concern it answers. Read downward from a goal to check something actually realizes it. A goal with nothing below it is a plan without delivery.',
      actions: [{ do: 'highlight', target: ['app', 'req', 'principle', 'outcome', 'goal'], colour: 'lime', pulse: true }],
    },
  ],
  related: { tools: ['architecture-diagram-generator'], articles: [], walkthroughs: ['request-through-all-layers', 'baseline-to-target-architecture'] },
}
