import type { Scene } from '../types'

/**
 * SLI/SLO/error budget after the Google SRE books: availability SLI = good requests / valid requests; a 99.9%
 * SLO over 30 days leaves a 0.1% error budget (about 43 minutes of total downtime). Burn rate = observed error
 * rate / budgeted error rate; multiwindow burn-rate alerts (e.g. 14.4x over 1 h for a page). Figures illustrative.
 */
export const sloErrorBudgetBurn: Scene = {
  slug: 'slo-error-budget-burn',
  title: 'SLOs and error budget burn',
  summary: 'How service level objectives turn reliability into a budget: measuring good requests, spending the error budget, alerting on how fast it burns, and what happens when it runs out.',
  category: 'itsm-sre',
  notation: 'c4',
  canvas: { w: 1200, h: 600 },
  nodes: [
    { id: 'users', kind: 'c4:person', label: 'Customers', x: 40, y: 220, w: 170, h: 150 },
    { id: 'svc', kind: 'c4:container', label: 'Checkout service', x: 320, y: 240, w: 220, h: 110 },
    { id: 'metrics', kind: 'c4:database', label: 'Metrics', sublabel: 'good and bad requests', x: 620, y: 225, w: 220, h: 140 },
    { id: 'slo', kind: 'c4:component', label: 'SLO: 99.9% over 30 days', sublabel: 'error budget', x: 920, y: 40, w: 250, h: 110 },
    { id: 'alerts', kind: 'c4:container', label: 'Burn-rate alerts', x: 920, y: 240, w: 250, h: 110 },
    { id: 'oncall', kind: 'c4:person', label: 'On-call engineer', x: 955, y: 420, w: 180, h: 150 },
  ],
  edges: [
    { id: 'use', from: 'users', to: 'svc', kind: 'c4:rel', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'emit', from: 'svc', to: 'metrics', kind: 'c4:rel', fromSide: 'right', toSide: 'left', route: 'straight', text: 'outcomes' },
    { id: 'to-slo', from: 'metrics', to: 'slo', kind: 'c4:rel', fromSide: 'top', toSide: 'left', route: [[730, 95]] },
    { id: 'to-alerts', from: 'metrics', to: 'alerts', kind: 'c4:rel', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'page', from: 'alerts', to: 'oncall', kind: 'c4:rel', fromSide: 'bottom', toSide: 'top', route: 'straight', text: 'page', hidden: true },
    { id: 'rollback', from: 'oncall', to: 'svc', kind: 'c4:rel', fromSide: 'left', toSide: 'bottom', offset: [20, 0], route: [[430, 515]], text: 'roll back', hidden: true },
  ],
  steps: [
    {
      id: 'sli', title: 'Measure what users feel',
      caption: 'A service level indicator measures reliability from the user’s side. For checkout: the share of valid requests that succeed quickly enough. Every request is counted as good or bad.',
      actions: [{ do: 'packet', edge: 'use', count: 3 }, { do: 'packet', edge: 'emit', label: 'good / bad', count: 3, at: 1100 }],
    },
    {
      id: 'slo', title: 'Set an objective',
      caption: 'The service level objective is the target: 99.9% of requests good over a rolling 30 days. Not 100%: users can’t tell the difference past a point, and chasing perfection would stop all change.',
      actions: [{ do: 'packet', edge: 'to-slo', label: 'SLI 99.97%' }, { do: 'highlight', target: 'slo', at: 1200 }],
    },
    {
      id: 'budget', title: 'The gap is an error budget',
      caption: 'A 99.9% target allows 0.1% bad requests: about 43 minutes of complete downtime in 30 days, or a longer partial problem. That allowance is the error budget, and the team is free to spend it.',
      actions: [{ do: 'badge', target: 'slo', text: 'Budget left: 100%', tone: 'ok', sticky: true }],
    },
    {
      id: 'spend', title: 'Spending the budget on change',
      caption: 'Releases, experiments and maintenance each cost a little budget when they cause errors. While plenty remains, the team ships at full speed. Reliability and speed are balanced by numbers, not arguments.',
      actions: [{ do: 'packet', edge: 'emit', label: 'a few errors', colour: 'amber' }, { do: 'badge', target: 'slo', text: 'Budget left: 82%', tone: 'ok', sticky: true, at: 1300 }],
    },
    {
      id: 'burn', title: 'A bad release burns fast',
      caption: 'A release pushes errors to 2%, twenty times the budgeted 0.1%. That burn rate of 20 would use the whole 30-day budget in about a day and a half.',
      actions: [
        { do: 'packet', edge: 'emit', label: '2% errors', colour: 'rose', count: 4 },
        { do: 'badge', target: 'metrics', text: 'Burn rate 20×', tone: 'fail', at: 1500 }, { do: 'packet', edge: 'to-alerts', label: 'burn 20×', colour: 'rose', at: 1700 },
      ],
    },
    {
      id: 'page', title: 'Alert on the burn rate',
      caption: 'Paging on burn rate catches fast, serious burns within minutes, but ignores tiny blips. A common rule pages if the last hour burned over 14 times the budget rate, and the last five minutes still are.',
      actions: [{ do: 'draw', edge: 'page' }, { do: 'packet', edge: 'page', label: 'page', colour: 'rose', at: 300 }, { do: 'badge', target: 'alerts', text: '1 h and 5 min > 14.4×', tone: 'fail', at: 300 }],
    },
    {
      id: 'mitigate', title: 'Roll back, stop the burn',
      caption: 'The on-call engineer rolls back the release and errors return to normal. The incident cost 18% of the budget, which is recorded so the team can see how this month is going.',
      actions: [{ do: 'draw', edge: 'rollback' }, { do: 'packet', edge: 'rollback', label: 'rollback', colour: 'lime', at: 300 }, { do: 'badge', target: 'slo', text: 'Budget left: 64%', tone: 'warn', sticky: true, at: 1600 }],
    },
    {
      id: 'policy', title: 'When the budget runs out',
      caption: 'An agreed error budget policy says what happens at zero: pause risky releases and spend the time on reliability until the service is back within its objective. It makes the trade-off automatic.',
      actions: [{ do: 'badge', target: 'slo', text: '0%: freeze risky releases', tone: 'fail' }, { do: 'highlight', target: ['slo', 'svc'], colour: 'amber' }],
    },
  ],
  related: { tools: ['slo-error-budget', 'sla-ola-builder'], articles: ['incident-priority-matrix-impact-urgency'], walkthroughs: ['alert-on-call-postmortem', 'incident-lifecycle'] },
}
