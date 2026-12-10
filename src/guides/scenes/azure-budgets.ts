import type { Scene } from '../../walkthroughs/types'

/** G2 Azure budgets: Cost Management tracks spend against a monthly budget and emails at each threshold; nothing is stopped. Azure icons. */
export const azureBudgetsScene: Scene = {
  slug: 'guide-azure-budgets',
  title: 'Budgets and cost alerts',
  summary: 'Usage in the subscription reaches Cost Management 8–24 hours later. Once a day the budget compares actual and forecast cost with its thresholds and emails the shared mailbox, and optionally an action group. Resources keep running.',
  category: 'cloud-infrastructure',
  notation: 'azure',
  canvas: { w: 1150, h: 540 },
  nodes: [
    { id: 'subscription', kind: 'azure:subscription', label: 'Subscription', sublabel: '{{subscriptionId}}', x: 40, y: 200, w: 220, h: 104 },
    { id: 'budget', kind: 'net:server', label: '{{budgetName}}', sublabel: 'Cost Management · {{amount}} a month', x: 440, y: 200, w: 230, h: 104 },
    { id: 'mailbox', kind: 'azure:users', label: '{{alertEmail}}', sublabel: '50 / 80 / 100% + forecast', x: 860, y: 90, w: 240, h: 104, hidden: true },
    { id: 'actionGroup', kind: 'azure:monitor', label: 'Action group', sublabel: 'webhook, Logic App, runbook', x: 860, y: 320, w: 240, h: 104, hidden: true },
    { id: 'rgBudget', kind: 'azure:resource-group', label: 'Team resource group', sublabel: 'its own budget', x: 40, y: 400, w: 220, h: 104, hidden: true },
  ],
  edges: [
    { id: 'usage', from: 'subscription', to: 'budget', kind: 'net:flow', route: 'straight', text: 'cost, 8–24 h later' },
    { id: 'email', from: 'budget', to: 'mailbox', kind: 'net:flow', route: 'straight', text: 'alert', hidden: true },
    { id: 'act', from: 'budget', to: 'actionGroup', kind: 'net:flow', route: 'straight', text: 'at 100%', hidden: true },
    { id: 'team', from: 'rgBudget', to: 'subscription', kind: 'net:link', route: 'straight', hidden: true },
  ],
  steps: [
    { id: 'track', title: 'The budget tracks spend', caption: 'Cost Management collects the subscription’s cost and, once a day, compares it with the {{amount}} monthly budget.', actions: [{ do: 'packet', edge: 'usage', label: 'cost' }, { do: 'badge', target: 'budget', text: '42%', tone: 'ok', sticky: true }] },
    { id: 'alert', title: 'Thresholds send email', caption: 'At 50%, 80% and 100% of actual cost, and when the forecast says you’ll pass 100%, {{alertEmail}} gets an email.', actions: [{ do: 'show', target: ['mailbox', 'email'] }, { do: 'badge', target: 'budget', text: '81%', tone: 'warn', sticky: true }, { do: 'packet', edge: 'email', label: '80%', colour: 'lime' }] },
    { id: 'act', title: 'Optional: an action group', caption: 'For the 100% alerts, an action group can post to Teams or run automation. The budget itself never stops anything.', actions: [{ do: 'show', target: ['actionGroup', 'act'] }, { do: 'packet', edge: 'act', label: '100%' }, { do: 'badge', target: 'subscription', text: 'still running', tone: 'ok', at: 900 }] },
    { id: 'teams', title: 'Team budgets tell the right people', caption: 'Resource group budgets send alerts to the team that owns the spend.', actions: [{ do: 'show', target: ['rgBudget', 'team'] }, { do: 'badge', target: 'rgBudget', text: 'own budget', tone: 'ok' }] },
  ],
  related: { walkthroughs: ['finops-cost-allocation'] },
}
