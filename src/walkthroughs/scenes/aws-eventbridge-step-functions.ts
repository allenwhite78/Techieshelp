import type { Scene } from '../types'

/**
 * No. 82 (handoff part 2 §3.3): Amazon EventBridge fan-out and AWS Step Functions orchestration. An event on a bus,
 * rules with event patterns, several targets, retries and a dead-letter queue, then a state machine with tasks,
 * Retry and Catch for a compensating step, and Standard vs Express workflows. Official AWS Architecture Icons; the
 * shop is fictional.
 */
const N = { w: 150, h: 104 }
export const awsEventbridgeStepFunctions: Scene = {
  slug: 'aws-eventbridge-step-functions',
  title: 'EventBridge fan-out and Step Functions',
  summary: 'Two ways to connect services on AWS: Amazon EventBridge fanning one event out to independent consumers, and AWS Step Functions running a workflow in order with retries and a compensating step when payment fails.',
  category: 'cloud-infrastructure',
  notation: 'aws',
  canvas: { w: 1200, h: 680 },
  groups: [{ id: 'sm', kind: 'zone', label: 'Fulfilment state machine', x: 760, y: 20, w: 420, h: 640, hidden: true }],
  nodes: [
    { id: 'orders', kind: 'aws:lambda', label: 'Orders service', x: 20, y: 280, ...N },
    { id: 'bus', kind: 'aws:eventbridge', label: 'Event bus', x: 250, y: 280, ...N },
    { id: 'email', kind: 'aws:sqs', label: 'Email queue', x: 520, y: 60, ...N, hidden: true },
    { id: 'stats', kind: 'aws:lambda', label: 'Analytics', x: 520, y: 280, ...N, hidden: true },
    { id: 'sf', kind: 'aws:step-functions', label: 'Fulfilment workflow', x: 520, y: 500, ...N, hidden: true },
    { id: 'reserve', kind: 'aws:lambda', label: 'Reserve stock', x: 800, y: 70, ...N, hidden: true },
    { id: 'pay', kind: 'aws:lambda', label: 'Take payment', x: 800, y: 280, ...N, hidden: true },
    { id: 'ship', kind: 'aws:lambda', label: 'Book courier', x: 800, y: 500, ...N, hidden: true },
    { id: 'release', kind: 'aws:lambda', label: 'Release stock', x: 1010, y: 280, w: 150, h: 104, hidden: true },
  ],
  edges: [
    { id: 'o-b', from: 'orders', to: 'bus', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'b-e', from: 'bus', to: 'email', kind: 'net:flow', fromSide: 'top', toSide: 'left', hidden: true },
    { id: 'b-s', from: 'bus', to: 'stats', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'b-f', from: 'bus', to: 'sf', kind: 'net:flow', fromSide: 'bottom', toSide: 'left', hidden: true },
    { id: 'f-r', from: 'sf', to: 'reserve', kind: 'net:flow', fromSide: 'right', toSide: 'left', hidden: true },
    { id: 'r-p', from: 'reserve', to: 'pay', kind: 'net:flow', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
    { id: 'p-s', from: 'pay', to: 'ship', kind: 'net:flow', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
    { id: 'p-rel', from: 'pay', to: 'release', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'Catch', hidden: true },
  ],
  steps: [
    {
      id: 'event', title: 'Publish an event',
      caption: 'When an order is placed, the orders service puts one event, OrderPlaced, on an Amazon EventBridge bus. It doesn’t know or care who is interested.',
      actions: [{ do: 'packet', edge: 'o-b', label: 'OrderPlaced' }],
    },
    {
      id: 'rules', title: 'Rules match event patterns',
      caption: 'Each rule on the bus has an event pattern, such as source “contoso.orders” and detail-type “OrderPlaced”, and up to five targets. Every rule that matches gets its own copy of the event.',
      actions: [{ do: 'show', target: ['email', 'stats', 'sf'] }, { do: 'highlight', target: 'bus', colour: 'violet', pulse: true, at: 300 }],
    },
    {
      id: 'fanout', title: 'Fan out to independent consumers',
      caption: 'An email queue, an analytics function and the fulfilment workflow each receive the event. They run independently: a slow analytics job doesn’t delay the email.',
      actions: [{ do: 'draw', edge: 'b-e' }, { do: 'draw', edge: 'b-s' }, { do: 'draw', edge: 'b-f' }, { do: 'packet', edge: 'b-e', label: 'copy', at: 400 }, { do: 'packet', edge: 'b-s', label: 'copy', at: 400 }, { do: 'packet', edge: 'b-f', label: 'copy', at: 400 }],
    },
    {
      id: 'retry', title: 'Retries and a dead-letter queue',
      caption: 'If a target is unavailable, EventBridge retries with backoff, by default for up to 24 hours. Events that still fail can go to a dead-letter queue to be inspected and replayed rather than lost.',
      actions: [{ do: 'badge', target: 'stats', text: 'Throttled: retrying', tone: 'warn' }, { do: 'packet', edge: 'b-s', label: 'retry', colour: 'amber', at: 900 }],
    },
    {
      id: 'orchestrate', title: 'Orchestrate the steps that must happen in order',
      caption: 'Fulfilment has an order to it, so AWS Step Functions runs it as a state machine: reserve stock, take payment, book a courier. The state machine, not the functions, knows the sequence.',
      actions: [{ do: 'show', target: ['sm', 'reserve', 'pay', 'ship'] }, { do: 'draw', edge: 'f-r', at: 300 }, { do: 'draw', edge: 'r-p', at: 400 }, { do: 'draw', edge: 'p-s', at: 500 }, { do: 'packet', edge: 'f-r', label: 'start', at: 800 }, { do: 'packet', edge: 'r-p', at: 1500 }],
    },
    {
      id: 'retry-pay', title: 'Retry what is temporary',
      caption: 'The payment provider times out. A Retry rule on the task tries again with backoff, for timeouts only. Each attempt and its input and output are recorded in the execution history.',
      actions: [{ do: 'badge', target: 'pay', text: 'Timeout: retry 1 of 3', tone: 'warn' }, { do: 'highlight', target: 'pay', colour: 'amber', pulse: true, at: 600 }],
    },
    {
      id: 'catch', title: 'Catch and compensate',
      caption: 'The card is declined, which won’t fix itself. A Catch rule sends the workflow to a compensating step that releases the reserved stock, so nothing is left half done: the saga pattern.',
      actions: [{ do: 'show', target: 'release' }, { do: 'draw', edge: 'p-rel', at: 300 }, { do: 'badge', target: 'pay', text: 'Card declined', tone: 'fail', at: 300 }, { do: 'packet', edge: 'p-rel', label: 'error', colour: 'rose', at: 700 }, { do: 'badge', target: 'release', text: 'Stock released', tone: 'ok', at: 1500 }],
    },
    {
      id: 'types', title: 'Standard or Express',
      caption: 'Standard workflows run for up to a year with exactly-once steps and full history, which suits orders. Express workflows run for up to five minutes at high volume with at-least-once steps.',
      actions: [{ do: 'highlight', target: 'sf', colour: 'cyan' }],
    },
  ],
  transcript: 'Amazon EventBridge event buses, rules with event patterns (up to five targets per rule), retry policies (24 hours by default) and dead-letter queues; and AWS Step Functions state machines with Task, Retry and Catch, and Standard (up to one year, exactly-once) vs Express (up to five minutes, at-least-once) workflows, as documented by AWS. Explained in our own words with official AWS Architecture Icons; the shop is fictional.',
  related: { tools: ['integration-retry-builder', 'integration-pattern-advisor'], articles: ['data-integration-patterns', 'rest-graphql-grpc-events-integration-patterns'], walkthroughs: ['event-driven-pub-sub', 'saga-pattern', 'aws-serverless-request'] },
}
