import type { Scene } from '../types'

/**
 * No. 57 (handoff part 2 §3.2): stakeholders have concerns; a viewpoint says how to answer a kind of concern; a view
 * applies it to one model. One small ArchiMate model, three stakeholders, three views made by dimming everything a
 * view leaves out. Concepts as in TOGAF and ISO/IEC/IEEE 42010, in our own words. Names are fictional.
 */
const B = { w: 220, h: 60 }
const MODEL = ['goal', 'bp', 'app', 'data', 'node', 'req', 'e-goal', 'e-bp', 'e-data', 'e-node', 'e-req']
export const stakeholdersViewpoints: Scene = {
  slug: 'stakeholders-viewpoints',
  title: 'Stakeholders, concerns and viewpoints',
  summary: 'Why one architecture model needs many views: stakeholders with different concerns, viewpoints that decide what each view shows, and three views of the same model for an executive, a security officer and an operations engineer.',
  category: 'archimate',
  notation: 'archimate',
  canvas: { w: 1200, h: 600 },
  groups: [{ id: 'g-model', kind: 'archimate:grouping', label: 'One architecture model', x: 400, y: 20, w: 780, h: 560 }],
  nodes: [
    { id: 'ceo', kind: 'archimate:stakeholder', label: 'CEO', x: 20, y: 70, w: 200, h: 60, hidden: true },
    { id: 'sec', kind: 'archimate:stakeholder', label: 'Security officer', x: 20, y: 270, w: 200, h: 60, hidden: true },
    { id: 'ops', kind: 'archimate:stakeholder', label: 'Operations engineer', x: 20, y: 470, w: 200, h: 60, hidden: true },
    { id: 'goal', kind: 'archimate:goal', label: 'Next-day delivery for 95% of orders', x: 460, y: 70, ...B },
    { id: 'bp', kind: 'archimate:business-process', label: 'Take customer order', x: 460, y: 190, ...B },
    { id: 'app', kind: 'archimate:application-component', label: 'Order system', x: 460, y: 320, ...B },
    { id: 'data', kind: 'archimate:data-object', label: 'Customer record', x: 860, y: 320, ...B },
    { id: 'node', kind: 'archimate:node', label: 'Order VMs, UK South', x: 460, y: 470, ...B },
    { id: 'req', kind: 'archimate:requirement', label: 'Personal data encrypted at rest', x: 860, y: 470, ...B },
  ],
  edges: [
    { id: 'e-goal', from: 'bp', to: 'goal', kind: 'archimate:influence', fromSide: 'top', toSide: 'bottom', route: 'straight' },
    { id: 'e-bp', from: 'app', to: 'bp', kind: 'archimate:serving', fromSide: 'top', toSide: 'bottom', route: 'straight' },
    { id: 'e-data', from: 'app', to: 'data', kind: 'archimate:access', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'e-node', from: 'node', to: 'app', kind: 'archimate:serving', fromSide: 'top', toSide: 'bottom', route: 'straight' },
    { id: 'e-req', from: 'node', to: 'req', kind: 'archimate:realization', fromSide: 'right', toSide: 'left', route: 'straight' },
  ],
  steps: [
    {
      id: 'model', title: 'One model',
      caption: 'Architects keep one model of the architecture: goals, processes, applications, data and technology, and how they connect. Even this small one is more than any single reader wants to see at once.',
      actions: [{ do: 'highlight', target: 'g-model' }],
    },
    {
      id: 'stakeholders', title: 'Stakeholders and their concerns',
      caption: 'Stakeholders are the people with an interest in the architecture. Each has concerns: the questions they need answered. The CEO asks if the goal will be met; security asks if data is protected; operations asks what runs where.',
      actions: [
        { do: 'show', target: ['ceo', 'sec', 'ops'] },
        { do: 'badge', target: 'ceo', text: 'Will we hit the goal?', tone: 'warn', sticky: true, at: 500 },
        { do: 'badge', target: 'sec', text: 'Is data protected?', tone: 'warn', sticky: true, at: 900 },
        { do: 'badge', target: 'ops', text: 'What runs where?', tone: 'warn', sticky: true, at: 1300 },
      ],
    },
    {
      id: 'viewpoint', title: 'Viewpoints: how to answer a concern',
      caption: 'A viewpoint is a reusable recipe for answering a kind of concern: which elements to include, which to leave out, and how to present them. ArchiMate and TOGAF both provide examples to start from.',
      actions: [{ do: 'highlight', target: ['ceo', 'sec', 'ops'], colour: 'violet' }],
    },
    {
      id: 'view-ceo', title: 'The executive view',
      caption: 'Applying a viewpoint to the model gives a view. For the CEO: the goal and the process that serves it, with nothing about servers. It answers one question and nothing else.',
      actions: [{ do: 'dim', except: ['ceo', 'goal', 'bp', 'e-goal'] }, { do: 'highlight', target: ['goal', 'bp'], colour: 'lime', at: 400 }],
    },
    {
      id: 'view-sec', title: 'The security view',
      caption: 'For the security officer: the application, the personal data it handles, the infrastructure it runs on and the encryption requirement that infrastructure must meet.',
      actions: [{ do: 'dim', except: ['sec', 'app', 'data', 'node', 'req', 'e-data', 'e-node', 'e-req'] }, { do: 'highlight', target: ['data', 'req'], colour: 'amber', at: 400 }],
    },
    {
      id: 'view-ops', title: 'The operations view',
      caption: 'For the operations engineer: which application runs on which infrastructure, and where. Same model, a third, different picture.',
      actions: [{ do: 'dim', except: ['ops', 'app', 'node', 'e-node'] }, { do: 'highlight', target: ['app', 'node'], colour: 'cyan', at: 400 }],
    },
    {
      id: 'consistent', title: 'Views stay consistent',
      caption: 'Because every view is drawn from the same model, they can’t contradict each other. Move the VMs to a new region in the model and every view that shows them changes with it.',
      actions: [{ do: 'dim', except: MODEL }, { do: 'highlight', target: 'node', colour: 'amber', pulse: true, at: 300 }, { do: 'badge', target: 'node', text: 'Change once', tone: 'ok', at: 700 }],
    },
    {
      id: 'choose', title: 'Start from the concern, not the diagram',
      caption: 'Before drawing anything, ask who will read it and what they need to decide. Then pick the viewpoint that answers that, and leave out the rest. A view that tries to serve everyone serves no one.',
      actions: [{ do: 'dim', except: [...MODEL, 'ceo', 'sec', 'ops'] }, { do: 'highlight', target: ['ceo', 'sec', 'ops'], colour: 'lime' }],
    },
  ],
  transcript: 'Stakeholders, concerns, viewpoints and views are defined in ISO/IEC/IEEE 42010 and used by both TOGAF® and the ArchiMate® modelling language, which are registered trademarks of The Open Group. This walkthrough explains them in our own words; the model is fictional.',
  related: { tools: [], cheatSheets: ['archimate-notation'], walkthroughs: ['togaf-phase-a', 'request-through-all-layers', 'motivation-chain'] },
}
