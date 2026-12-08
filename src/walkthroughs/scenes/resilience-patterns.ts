import type { Scene } from '../types'

/**
 * No. 68 (handoff part 2 §3.2): resilience patterns for calls between services: timeouts, retry with exponential
 * backoff and jitter, the circuit breaker (closed, open, half-open; popularised by Michael Nygard's “Release It!”)
 * and bulkheads. ArchiMate Application Components and Flows; the shop and its numbers are fictional.
 */
export const resiliencePatterns: Scene = {
  slug: 'resilience-patterns',
  title: 'Resilience patterns: retry, circuit breaker, bulkhead',
  summary: 'Keep one failing dependency from taking a whole system down: timeouts, retries with exponential backoff and jitter, a circuit breaker that fails fast and tests recovery, and bulkheads that isolate resources.',
  category: 'archimate',
  notation: 'archimate',
  canvas: { w: 1200, h: 600 },
  nodes: [
    { id: 'checkout', kind: 'archimate:application-component', label: 'Checkout service', x: 20, y: 250, w: 230, h: 80 },
    { id: 'cb', kind: 'archimate:application-component', label: 'Circuit breaker: closed', x: 480, y: 70, w: 260, h: 80, hidden: true },
    { id: 'poolA', kind: 'archimate:node', label: 'Pool: payment calls (20)', x: 480, y: 240, w: 260, h: 64, hidden: true },
    { id: 'pay', kind: 'archimate:application-component', label: 'Payments API', x: 920, y: 70, w: 260, h: 80 },
    { id: 'poolB', kind: 'archimate:node', label: 'Pool: recommendation calls (5)', x: 480, y: 440, w: 260, h: 64, hidden: true },
    { id: 'rec', kind: 'archimate:application-component', label: 'Recommendations API', x: 920, y: 432, w: 260, h: 80, hidden: true },
  ],
  edges: [
    { id: 'e-direct', from: 'checkout', to: 'pay', kind: 'archimate:flow', fromSide: 'top', toSide: 'left' },
    { id: 'e-a', from: 'checkout', to: 'poolA', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', offset: [-18, 0], hidden: true },
    { id: 'e-acb', from: 'poolA', to: 'cb', kind: 'archimate:flow', fromSide: 'top', toSide: 'bottom', route: 'straight', hidden: true },
    { id: 'e-cbp', from: 'cb', to: 'pay', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'e-b', from: 'checkout', to: 'poolB', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'left', hidden: true },
    { id: 'e-brec', from: 'poolB', to: 'rec', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
  ],
  steps: [
    {
      id: 'fail', title: 'Calls between services fail',
      caption: 'Checkout calls the Payments API over the network. Sometimes a call fails for a moment: a dropped connection, a busy instance, a restart. Sometimes the API is down for minutes. Both will happen.',
      actions: [{ do: 'packet', edge: 'e-direct', label: 'charge' }, { do: 'packet', edge: 'e-direct', label: 'error', colour: 'rose', reverse: true, at: 1600 }],
    },
    {
      id: 'timeout', title: 'Always set a timeout',
      caption: 'First, never wait forever. Without a timeout, a hung call holds a thread or connection until something else runs out. Set a timeout based on what the caller can afford to wait.',
      actions: [{ do: 'badge', target: 'checkout', text: 'Timeout: 2 s', tone: 'ok', sticky: true }, { do: 'highlight', target: 'checkout', colour: 'cyan' }],
    },
    {
      id: 'retry', title: 'Retry with backoff and jitter',
      caption: 'For brief failures, retry, but wait longer each time (1 s, 2 s, 4 s) and add a random jitter so thousands of clients don’t retry in step. Cap the attempts, and only retry operations that are safe to repeat.',
      actions: [
        { do: 'packet', edge: 'e-direct', label: 'try 1', colour: 'rose' }, { do: 'packet', edge: 'e-direct', label: 'try 2', colour: 'amber', at: 1700 },
        { do: 'packet', edge: 'e-direct', label: 'try 3', colour: 'lime', at: 3900 }, { do: 'badge', target: 'pay', text: 'Third try succeeds', tone: 'ok', at: 5200 },
      ],
      duration: 8000,
    },
    {
      id: 'storm', title: 'When retries make it worse',
      caption: 'If Payments is down for minutes, every caller retrying only adds load to a struggling service and ties up the callers too. Failures spread upstream. This is what the circuit breaker is for.',
      actions: [{ do: 'packet', edge: 'e-direct', label: 'retry', colour: 'rose', count: 5 }, { do: 'highlight', target: ['pay', 'checkout'], colour: 'rose', pulse: true, at: 600 }],
    },
    {
      id: 'open', title: 'Circuit breaker: trip open',
      caption: 'A circuit breaker wraps the call and counts failures. Past a threshold, say half of calls in ten seconds, it trips open: calls fail immediately without touching Payments, giving it room to recover.',
      actions: [
        { do: 'hide', target: 'e-direct' }, { do: 'show', target: ['cb', 'poolA'] }, { do: 'draw', edge: 'e-a', at: 300 }, { do: 'draw', edge: 'e-acb', at: 500 }, { do: 'draw', edge: 'e-cbp', at: 700 },
        { do: 'morph', target: 'cb', to: { label: 'Circuit breaker: open' }, at: 1200 }, { do: 'highlight', target: 'cb', colour: 'rose', pulse: true, at: 1200 },
        { do: 'packet', edge: 'e-acb', label: 'charge', at: 1600 }, { do: 'badge', target: 'cb', text: 'Fail fast', tone: 'fail', at: 2600 },
      ],
    },
    {
      id: 'half', title: 'Half-open: test, then close',
      caption: 'After a wait, the breaker goes half-open and lets a few trial calls through. If they succeed it closes and traffic flows again; if they fail it opens for another wait.',
      actions: [
        { do: 'morph', target: 'cb', to: { label: 'Circuit breaker: half-open' } }, { do: 'packet', edge: 'e-cbp', label: 'trial', colour: 'amber', at: 400 },
        { do: 'morph', target: 'cb', to: { label: 'Circuit breaker: closed' }, at: 2200 }, { do: 'highlight', target: 'cb', colour: 'lime', at: 2200 },
      ],
    },
    {
      id: 'bulkhead', title: 'Bulkheads isolate resources',
      caption: 'Checkout also calls a slow recommendations service. If both share one connection pool, slow recommendations can use it all and block payments. Separate pools, like a ship’s bulkheads, keep one failure contained.',
      actions: [
        { do: 'show', target: ['poolB', 'rec'] }, { do: 'draw', edge: 'e-b', at: 300 }, { do: 'draw', edge: 'e-brec', at: 500 },
        { do: 'highlight', target: 'rec', colour: 'rose', pulse: true, at: 900 }, { do: 'badge', target: 'poolB', text: 'Full', tone: 'fail', at: 1300 },
        { do: 'packet', edge: 'e-acb', label: 'charge', colour: 'lime', at: 1300 }, { do: 'badge', target: 'poolA', text: 'Unaffected', tone: 'ok', at: 2200 },
      ],
    },
    {
      id: 'fallback', title: 'Fallbacks and the full set',
      caption: 'When a call fails anyway, degrade gracefully: show bestsellers instead of recommendations, or queue the order for later payment. Timeouts, retries, breakers, bulkheads and fallbacks work best together.',
      actions: [{ do: 'badge', target: 'rec', text: 'Fallback: bestsellers', tone: 'ok' }, { do: 'highlight', target: ['cb', 'poolA', 'poolB'], colour: 'lime', at: 400 }],
    },
  ],
  transcript: 'Timeouts, retries with exponential backoff and jitter, circuit breakers and bulkheads are widely documented stability patterns; the circuit breaker and bulkhead were popularised by Michael Nygard’s book “Release It!”. This walkthrough explains them in our own words; the services and thresholds are fictional examples.',
  related: { tools: ['integration-retry-builder'], walkthroughs: ['saga-pattern', 'load-balancer-backend-choice', 'slo-error-budget-burn'] },
}
