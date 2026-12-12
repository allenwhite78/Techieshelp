import type { Scene } from '../types'
import { lifelines, messages } from './_build'

/**
 * Alert to post-mortem: symptom-based alert, page with acknowledgement timeout and escalation, incident declared
 * with a severity, mitigation first (rollback), resolution notice, then a blameless post-mortem with actions.
 */
export const alertOnCallPostmortem: Scene = {
  slug: 'alert-on-call-postmortem',
  title: 'Alert → on-call → post-mortem',
  summary: 'What happens from the moment an alert fires to the post-mortem afterwards: paging, acknowledging, mitigating first, keeping people informed and learning without blame.',
  category: 'itsm-sre',
  notation: 'sequence',
  canvas: { w: 1200, h: 600 },
  nodes: lifelines([{ id: 'mon', label: 'Monitoring' }, { id: 'pager', label: 'Paging tool' }, { id: 'eng', label: 'On-call engineer' }, { id: 'svc', label: 'Checkout service' }, { id: 'stake', label: 'Stakeholders' }], 1200, { w: 160 }),
  edges: messages([
    ['fire', 'mon', 'pager', 'Alert: errors > 2% for 5 min'],
    ['page', 'pager', 'eng', 'Page: call + push'],
    ['ack', 'eng', 'pager', 'Acknowledge', true],
    ['declare', 'eng', 'stake', 'Incident declared: SEV2'],
    ['look', 'eng', 'svc', 'Dashboards, recent deploys'],
    ['mitigate', 'eng', 'svc', 'Roll back release 2.14'],
    ['resolved', 'mon', 'pager', 'Alert resolved'],
    ['update', 'eng', 'stake', 'Resolved: bad config in 2.14'],
    ['pm', 'eng', 'stake', 'Post-mortem + actions'],
  ], { y0: 125, step: 50 }),
  steps: [
    {
      id: 'fire', title: 'An alert fires',
      caption: 'Monitoring sees checkout errors above 2% for five minutes. Good alerts fire on symptoms users feel, such as errors and slowness, not on every busy CPU, so a page always means real trouble.',
      actions: [{ do: 'draw', edge: 'fire' }, { do: 'packet', edge: 'fire', label: 'alert', colour: 'rose', at: 300 }],
    },
    {
      id: 'page', title: 'Page the on-call engineer',
      caption: 'The paging tool looks up who is on call and pages them by phone call and push notification. If nobody acknowledges within a few minutes, it escalates to the secondary on call automatically.',
      actions: [{ do: 'draw', edge: 'page' }, { do: 'packet', edge: 'page', label: 'page', colour: 'rose', at: 300 }, { do: 'badge', target: 'pager', text: 'Escalate if no ack in 5 min', tone: 'warn', at: 1500 }],
    },
    {
      id: 'ack', title: 'Acknowledge and take ownership',
      caption: 'The engineer acknowledges, which stops escalation and tells everyone the problem has an owner. The alert links to a runbook with first checks for this kind of failure.',
      actions: [{ do: 'draw', edge: 'ack' }, { do: 'packet', edge: 'ack', label: 'ack', colour: 'lime', at: 300 }],
    },
    {
      id: 'declare', title: 'Declare an incident',
      caption: 'Customers are affected, so the engineer declares an incident with a severity, opens an incident channel and posts a first update. Early, honest communication saves a lot of interruptions later.',
      actions: [{ do: 'draw', edge: 'declare' }, { do: 'packet', edge: 'declare', label: 'SEV2', colour: 'amber', at: 300 }],
    },
    {
      id: 'mitigate', title: 'Mitigate first, investigate later',
      caption: 'Dashboards show errors began with release 2.14 twenty minutes ago. The fastest safe fix is to roll it back. Understanding exactly why can wait until customers are no longer affected.',
      actions: [
        { do: 'draw', edge: 'look' }, { do: 'packet', edge: 'look', label: 'check', at: 300 },
        { do: 'draw', edge: 'mitigate', at: 1300 }, { do: 'packet', edge: 'mitigate', label: 'rollback', colour: 'lime', at: 1600 },
      ],
    },
    {
      id: 'resolve', title: 'Confirm recovery and tell people',
      caption: 'Error rates return to normal and the alert resolves itself. The engineer confirms with the metrics, posts that the incident is resolved, and notes the likely cause for follow-up.',
      actions: [
        { do: 'draw', edge: 'resolved' }, { do: 'packet', edge: 'resolved', label: 'resolved', colour: 'lime', at: 300 },
        { do: 'draw', edge: 'update', at: 1300 }, { do: 'packet', edge: 'update', label: 'resolved', colour: 'lime', at: 1600 },
      ],
    },
    {
      id: 'postmortem', title: 'A blameless post-mortem',
      caption: 'Within a few days the team writes a post-mortem: timeline, impact, causes and what helped or hindered. It asks how the system let this happen, not who to blame, so people share what really happened.',
      actions: [{ do: 'draw', edge: 'pm' }, { do: 'packet', edge: 'pm', label: 'post-mortem', colour: 'violet', at: 300 }],
    },
    {
      id: 'actions', title: 'Actions that prevent a repeat',
      caption: 'Each post-mortem ends with owned, dated actions, here a config check in the pipeline and a canary stage for releases. Tracking them to completion is what turns incidents into fewer incidents.',
      actions: [{ do: 'highlight', target: ['eng', 'stake'], colour: 'lime' }, { do: 'badge', target: 'stake', text: '2 actions, owners, dates', tone: 'ok' }],
    },
  ],
  related: { tools: ['alert-rule-builder', 'postmortem-generator', 'oncall-rota-planner'], articles: ['major-incident-communication-templates', 'incident-priority-matrix-impact-urgency'], walkthroughs: ['slo-error-budget-burn', 'incident-lifecycle', 'blue-green-vs-canary'] },
}
