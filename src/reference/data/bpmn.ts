import type { FrameworkNode, FrameworkRef } from '../engine/types'

/**
 * Reference R8: BPMN 2.0 notation (claude/build-handoff-reference-guides.md §R8). Written by build chat 2.
 * Every element of the process-modelling notation in OMG's BPMN 2.0.2 (formal/13-12-09, January 2014; also
 * ISO/IEC 19510), in our own words with how to use it well. The specification text is OMG's and isn't copied.
 * BPMN 2.0.2 is still OMG's current formal version (checked on omg.org, 16 Dec 2026).
 */

const CHECKED = '2026-12-16'
const SPEC = 'https://www.omg.org/spec/BPMN/2.0.2/PDF'

const SOURCES = {
  spec: { title: 'Business Process Model and Notation (BPMN) 2.0.2, formal/13-12-09 (OMG, January 2014)', url: SPEC },
  about: { title: 'BPMN specification page: versions and documents (OMG)', url: 'https://www.omg.org/spec/BPMN/' },
}

const el = (id: string, name: string, summary: string, good?: string): FrameworkNode => ({
  id,
  name,
  summary,
  ...(good ? { good } : {}),
  src: ['spec'],
})
const group = (id: string, name: string, summary: string, children: FrameworkNode[]): FrameworkNode => ({
  id,
  name,
  summary,
  src: ['spec'],
  ownerUrl: SPEC,
  children,
})

const NODES: FrameworkNode[] = [
  group('events', 'Events', 'Circles: something that happens. The border shows where in the process it sits; the symbol inside shows what kind of trigger or result it is.', [
    el('start-event', 'Start event', 'A thin single circle where a process or sub-process begins. With no symbol inside it has no defined trigger.', 'One start event per process unless there are genuinely different triggers; name it with what happened (“Order received”).'),
    el('intermediate-catch-event', 'Intermediate catching event', 'A double-bordered circle with an outlined symbol: the flow waits here until the event happens (a message arrives, a time passes).'),
    el('intermediate-throw-event', 'Intermediate throwing event', 'A double-bordered circle with a filled symbol: the process causes something, such as sending a message or a signal, then carries on.'),
    el('boundary-event', 'Boundary event (interrupting)', 'A catching event attached to an activity’s edge, drawn with a solid double border. If it fires, the activity stops and the flow leaves from the event.', 'Use for time-outs and errors on a task, with a labelled exception path.'),
    el('boundary-event-non-interrupting', 'Boundary event (non-interrupting)', 'Like the interrupting version but with a dashed double border: the activity carries on and a parallel path starts from the event (a reminder, for example).'),
    el('end-event', 'End event', 'A thick single circle where a path finishes. A filled symbol inside shows what the end produces, such as a message or an error.', 'Name each end event with the outcome (“Order shipped”, “Order rejected”) so readers see every way the process can finish.'),
  ]),
  group('event-triggers', 'Event triggers and results', 'The symbols inside events. Outlined symbols catch (wait for something); filled symbols throw (cause something).', [
    el('message-event', 'Message', 'An envelope: a message to or from another participant, such as a customer or a partner system.'),
    el('timer-event', 'Timer', 'A clock: a date, a duration or a repeating cycle. Only ever caught, never thrown.'),
    el('error-event', 'Error', 'A lightning bolt: a named error that ends the current activity. Thrown by end events and caught by boundary events or event sub-processes.'),
    el('escalation-event', 'Escalation', 'An upward arrow: tells a parent level something needs attention, without necessarily stopping the work.'),
    el('cancel-event', 'Cancel', 'A cross: used only with transaction sub-processes, to cancel the transaction and run its compensation.'),
    el('compensation-event', 'Compensation', 'A rewind symbol: undoes work that already completed, by running each activity’s compensation handler.'),
    el('conditional-event', 'Conditional', 'A lined page: fires when a business condition becomes true, such as stock falling below a level.'),
    el('link-event', 'Link', 'An arrow: an off-page connector joining two parts of the same process level, to tidy large diagrams.'),
    el('signal-event', 'Signal', 'A triangle: a broadcast any interested process can catch, unlike a message, which goes to one recipient.'),
    el('terminate-event', 'Terminate', 'A filled circle in an end event: ends the whole process level immediately, including any parallel paths still running.', 'Use sparingly; a plain end event is usually what’s meant.'),
    el('multiple-event', 'Multiple', 'A pentagon: any one of several triggers (when catching) or all of several results (when throwing).'),
    el('parallel-multiple-event', 'Parallel multiple', 'A plus sign: catches only when all of several triggers have happened.'),
  ]),
  group('activities', 'Activities', 'Rounded rectangles: work done in the process.', [
    el('task', 'Task', 'A single unit of work that isn’t broken down further in this model.', 'Name tasks verb-object (“Check credit”), one action each.'),
    el('sub-process', 'Sub-process', 'An activity that contains its own process. Shown collapsed (with a plus marker) or expanded to show the steps inside.'),
    el('call-activity', 'Call activity', 'A thick-bordered activity that calls a reusable process or task defined elsewhere.', 'Use for shared processes (“Approve purchase”) so they’re modelled once.'),
    el('event-sub-process', 'Event sub-process', 'A dotted-bordered sub-process started by an event (an error, a message, a timer) while its parent is running, rather than by sequence flow.'),
    el('transaction', 'Transaction', 'A double-bordered sub-process whose steps succeed or fail together, with cancel and compensation handling.'),
    el('ad-hoc-sub-process', 'Ad-hoc sub-process', 'A sub-process with a tilde marker whose activities can run in any order, as many times as needed, chosen by the performer.'),
  ]),
  group('task-types', 'Task types', 'The small icon in a task’s top-left corner says who or what does the work.', [
    el('user-task', 'User task', 'A person does the work with the help of software, such as approving a request in an app.'),
    el('manual-task', 'Manual task', 'A person does the work without any software, such as packing a box.'),
    el('service-task', 'Service task', 'An automated service or application does the work, such as calling an API.'),
    el('script-task', 'Script task', 'The process engine runs a script itself.'),
    el('business-rule-task', 'Business rule task', 'Work done by a business rules engine, such as a decision table (often modelled in DMN).'),
    el('send-task', 'Send task', 'Sends a message to another participant and then completes.'),
    el('receive-task', 'Receive task', 'Waits for a message from another participant, then completes.'),
  ]),
  group('activity-markers', 'Activity markers', 'Marks at the bottom centre of an activity that change how it runs.', [
    el('loop-marker', 'Standard loop', 'A circular arrow: the activity repeats while (or until) a condition holds.'),
    el('parallel-multi-instance', 'Parallel multi-instance', 'Three vertical lines: several copies run at the same time, one per item (each order line, say).'),
    el('sequential-multi-instance', 'Sequential multi-instance', 'Three horizontal lines: one copy per item, one after another.'),
    el('compensation-marker', 'Compensation', 'A rewind symbol: this activity undoes another, reached by an association from a compensation boundary event.'),
  ]),
  group('gateways', 'Gateways', 'Diamonds that split or merge the flow. The symbol inside says how.', [
    el('exclusive-gateway', 'Exclusive gateway', 'An X (or an empty diamond): exactly one outgoing path is taken, based on conditions. Merging, it passes each arrival straight on.', 'Label the gateway with a question and each outgoing flow with an answer; mark one path as the default.'),
    el('inclusive-gateway', 'Inclusive gateway', 'A circle: one or more paths are taken, every one whose condition is true. The matching merge waits for every path that was started.'),
    el('parallel-gateway', 'Parallel gateway', 'A plus sign: splits into paths that all run at once, or waits for all of them to arrive before carrying on.', 'Close every parallel split with a parallel merge, or the process may never finish as intended.'),
    el('complex-gateway', 'Complex gateway', 'An asterisk: custom split or merge rules, such as “carry on when three of five reviewers have replied”.'),
    el('event-based-gateway', 'Event-based gateway', 'A pentagon in a circle: the path is chosen by whichever following event happens first, such as a reply or a time-out.'),
    el('parallel-event-based-gateway', 'Parallel event-based gateway', 'Starts a process when all of several events have happened (used only as a start).'),
  ]),
  group('data', 'Data', 'What the process reads and produces. Data doesn’t drive the flow; it’s connected by dotted associations.', [
    el('data-object', 'Data object', 'A page with a folded corner: information used or produced within one run of the process, such as an invoice. Can show a state, e.g. [approved].'),
    el('data-collection', 'Data object collection', 'A data object with three vertical lines: a list of items, such as order lines.'),
    el('data-input', 'Data input', 'A data object with an empty arrow: data the process needs when it starts.'),
    el('data-output', 'Data output', 'A data object with a filled arrow: data the process produces as its result.'),
    el('data-store', 'Data store', 'A cylinder: a place that outlives a single run, such as a database or CRM.'),
    el('message', 'Message', 'An envelope on a message flow: what’s passed between participants. A white envelope starts an exchange; a shaded one is a reply.'),
  ]),
  group('connecting-objects', 'Connecting objects', 'Lines that join everything up. Each kind may only connect certain things.', [
    el('sequence-flow', 'Sequence flow', 'A solid line with a filled arrowhead: the order of steps within one pool. It never crosses a pool boundary.'),
    el('conditional-flow', 'Conditional flow', 'A sequence flow with a small diamond at its start: taken only when its condition is true.'),
    el('default-flow', 'Default flow', 'A sequence flow with a slash at its start: taken when no other condition from that gateway or activity is true.'),
    el('message-flow', 'Message flow', 'A dashed line with an open circle at its start and an open arrowhead: a message between two participants. It always crosses between pools.', 'If you find yourself drawing sequence flow between pools, you need message flow instead.'),
    el('association', 'Association', 'A dotted line linking artefacts, such as text annotations, to other elements.'),
    el('data-association', 'Data association', 'A dotted line with an arrowhead showing data moving into or out of an activity or event.'),
  ]),
  group('swimlanes', 'Swimlanes', 'Who does what.', [
    el('pool', 'Pool', 'A participant in a collaboration, such as your organisation, a customer or a supplier. Each pool holds its own process, or is shown empty as a “black box”.', 'Use one pool for your organisation and separate pools for outside parties, joined by message flow.'),
    el('lane', 'Lane', 'A subdivision of a pool, usually a role or department, showing who does each activity.'),
  ]),
  group('artifacts', 'Artifacts', 'Extra information that doesn’t change how the process runs.', [
    el('group', 'Group', 'A dashed rounded rectangle grouping elements for documentation or analysis. It doesn’t affect the flow and can cross lanes and pools.'),
    el('text-annotation', 'Text annotation', 'An open bracket with text, linked by an association: a comment for the reader.'),
  ]),
  group('other-diagrams', 'Other BPMN diagram types', 'BPMN 2.0 has views beyond the process and collaboration diagrams.', [
    el('conversation', 'Conversation diagram', 'Hexagons showing which participants exchange messages, without the detail of each message.'),
    el('choreography', 'Choreography diagram', 'Rounded boxes with participant bands, showing the agreed sequence of message exchanges between participants, with no single owner.'),
  ]),
]

export const bpmn: FrameworkRef = {
  kind: 'framework',
  id: 'bpmn',
  group: 'architecture',
  title: 'BPMN 2.0 notation: every symbol and how to use it',
  shortName: 'BPMN 2.0',
  tagline: 'Every BPMN 2.0.2 process-modelling element in plain English: events and their triggers, activities, gateways, data, flows, pools and lanes.',
  description:
    'BPMN 2.0 notation reference: every event, activity, gateway, data object, flow, pool and lane in plain English, with tips on using each one well.',
  inShort:
    'BPMN (Business Process Model and Notation) is the standard way to draw business processes so both business people and IT can read them. This page covers every element of BPMN 2.0.2 (OMG’s current version, also ISO/IEC 19510) in our own words, with a tip on using the elements people most often get wrong.',
  version: 'BPMN 2.0.2 (OMG, January 2014; ISO/IEC 19510)',
  updated: CHECKED,
  faqs: [
    {
      question: 'Is BPMN 2.0.2 the latest version?',
      answer: 'Yes. OMG’s current formal version is BPMN 2.0.2, published in January 2014; the same content is the international standard ISO/IEC 19510.',
    },
    {
      question: 'What’s the difference between sequence flow and message flow?',
      answer:
        'Sequence flow (solid) orders the steps inside one participant’s pool. Message flow (dashed) shows communication between participants and always crosses from one pool to another.',
    },
    {
      question: 'When should I use an exclusive, inclusive or parallel gateway?',
      answer:
        'Exclusive when exactly one path applies, inclusive when one or more may apply, parallel when all paths always happen. Merge with the same kind of gateway you split with.',
    },
    {
      question: 'How is BPMN different from ArchiMate?',
      answer:
        'BPMN models the detailed flow of one process; ArchiMate models the whole enterprise (business, applications and technology) at a higher level. ArchiMate’s business process element can point to a BPMN diagram for the detail.',
    },
    {
      question: 'Do I need every element?',
      answer:
        'No. Most readable process maps use start and end events, tasks, exclusive and parallel gateways, pools, lanes and a few timer and message events. Add the rest only where they make the process clearer.',
    },
  ],
  sources: SOURCES,
  mainSources: ['spec', 'about'],
  notice:
    'Based on the Business Process Model and Notation (BPMN) specification, version 2.0.2, by the Object Management Group. This page is our own summary, not OMG’s text. BPMN is a trademark of the Object Management Group, which doesn’t endorse this site.',
  termSetName: 'BPMN 2.0 elements',
  published: true,
  related: { references: ['archimate'] },
  levels: ['Element group', 'Element'],
  nodes: NODES,
}
