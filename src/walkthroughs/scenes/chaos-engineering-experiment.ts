import type { Scene } from '../types'

/**
 * No. 186 (handoff part 2 §3.12, no. 177): a chaos engineering experiment: a steady-state hypothesis, a small
 * blast radius, injected latency, abort conditions, a finding (retry storm), the fix and a passing re-run.
 * Services and numbers are fictional.
 */
const B = { w: 180, h: 80 }
export const chaosEngineeringExperiment: Scene = {
  slug: 'chaos-engineering-experiment',
  title: 'A chaos engineering experiment',
  summary: 'Run a chaos experiment safely: define steady state as an SLO, form a hypothesis, inject latency into one dependency for a small slice of traffic, watch the abort conditions, find a retry storm, fix it and prove the fix.',
  category: 'itsm-sre',
  notation: 'archimate',
  canvas: { w: 1200, h: 620 },
  nodes: [
    { id: 'hyp', kind: 'archimate:goal', label: 'Hypothesis', sublabel: 'checkout stays 99.5% OK', x: 20, y: 40, w: 200, h: 80 },
    { id: 'users', kind: 'archimate:business-actor', label: 'Shoppers', sublabel: '5% in the experiment', x: 20, y: 260, ...B },
    { id: 'chk', kind: 'archimate:application-component', label: 'Checkout service', x: 290, y: 260, ...B },
    { id: 'pay', kind: 'archimate:application-component', label: 'Payments service', x: 560, y: 260, ...B },
    { id: 'psp', kind: 'archimate:application-interface', label: 'Card provider', x: 830, y: 260, ...B },
    { id: 'fault', kind: 'archimate:technology-function', label: 'Fault injection', sublabel: '+800 ms on payments', x: 560, y: 450, ...B, hidden: true },
    { id: 'mon', kind: 'archimate:application-service', label: 'SLO dashboard', sublabel: 'success rate · p99', x: 290, y: 40, ...B },
    { id: 'abort', kind: 'archimate:constraint', label: 'Abort if', sublabel: 'success < 99% for 2 min', x: 560, y: 40, ...B, hidden: true },
  ],
  edges: [
    { id: 'u-c', from: 'users', to: 'chk', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'c-p', from: 'chk', to: 'pay', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'p-x', from: 'pay', to: 'psp', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'f-p', from: 'fault', to: 'pay', kind: 'archimate:influence', fromSide: 'top', toSide: 'bottom', route: 'straight', hidden: true },
    { id: 'c-m', from: 'chk', to: 'mon', kind: 'archimate:flow', fromSide: 'top', toSide: 'bottom', route: 'straight', text: 'metrics' },
    { id: 'm-a', from: 'mon', to: 'abort', kind: 'archimate:association', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
  ],
  steps: [
    {
      id: 'steady', title: 'Define steady state',
      caption: 'Start from what customers notice, not from servers: checkout succeeds 99.5% of the time with p99 under 1.5 seconds. That measurable steady state is what the experiment must not break.',
      actions: [{ do: 'packet', edge: 'u-c', count: 2 }, { do: 'packet', edge: 'c-m', at: 600 }, { do: 'badge', target: 'mon', text: '99.8% · p99 0.9 s', tone: 'ok', at: 900 }],
    },
    {
      id: 'hypothesis', title: 'State the hypothesis',
      caption: 'The team believes checkout copes with a slow payments service, because there are timeouts and retries. Hypothesis: with 800 ms extra latency on payments, checkout stays above 99.5%.',
      actions: [{ do: 'highlight', target: 'hyp', colour: 'violet' }],
    },
    {
      id: 'radius', title: 'Limit the blast radius',
      caption: 'The experiment runs in production but only for 5% of shoppers, for ten minutes, during working hours with the team watching. An automatic abort rule stops it if success drops below 99%.',
      actions: [{ do: 'show', target: ['abort', 'm-a'] }, { do: 'highlight', target: ['users', 'abort'], colour: 'amber' }],
    },
    {
      id: 'inject', title: 'Inject the fault',
      caption: 'A fault injection tool adds 800 ms to every payments call for the experiment group. Nothing is broken on purpose beyond that one, well-understood condition.',
      actions: [{ do: 'show', target: ['fault', 'f-p'] }, { do: 'packet', edge: 'f-p', label: '+800 ms' }, { do: 'packet', edge: 'c-p', count: 2, at: 700 }],
    },
    {
      id: 'finding', title: 'The hypothesis fails',
      caption: 'Checkout’s 1-second timeout fires, it retries three times, and every retry is slow too. Load on payments quadruples, its queue grows and success drops to 98.6%. The abort rule ends the run.',
      actions: [{ do: 'packet', edge: 'c-p', label: 'retry', count: 4 }, { do: 'badge', target: 'pay', text: '4× load', tone: 'fail', at: 700 }, { do: 'badge', target: 'mon', text: '98.6%', tone: 'fail', at: 1000 }, { do: 'badge', target: 'abort', text: 'Aborted', tone: 'fail', at: 1300 }],
    },
    {
      id: 'fix', title: 'Fix what was found',
      caption: 'The fix is design, not luck: retries with exponential backoff and jitter, a retry budget, and a circuit breaker that fails fast and shows “try again shortly” when payments is struggling.',
      actions: [{ do: 'morph', target: 'chk', to: { sublabel: 'backoff · circuit breaker' } }, { do: 'highlight', target: 'chk', colour: 'lime' }],
    },
    {
      id: 'rerun', title: 'Run it again',
      caption: 'The same experiment now passes: checkout stays at 99.6% and payments load stays flat. The experiment is added to a regular game day so the protection is checked after every major change.',
      actions: [{ do: 'packet', edge: 'f-p', label: '+800 ms' }, { do: 'packet', edge: 'c-p', at: 500 }, { do: 'badge', target: 'mon', text: '99.6% · hypothesis holds', tone: 'ok', at: 1000 }],
    },
  ],
  transcript: 'Chaos engineering as described in the Principles of Chaos Engineering (principlesofchaos.org): steady state, hypotheses, real-world events, running in production, minimising blast radius and automating experiments; retries with backoff and jitter and circuit breakers as described in the AWS Builders’ Library. Explained in our own words; services and numbers are fictional.',
  related: { tools: ['slo-error-budget', 'integration-retry-builder', 'synthetic-check-planner'], articles: ['retry-backoff-jitter-guide', 'slo-error-budget-burn-rate-alerts'], walkthroughs: ['resilience-patterns', 'opentelemetry-trace', 'problem-management'] },
}
