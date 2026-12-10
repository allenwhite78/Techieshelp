import type { Scene } from '../../walkthroughs/types'

/** G2 Defender for Cloud baseline: free CSPM assesses the subscription, alerts go to a mailbox, score drives fixes, paid plans chosen. Azure icons + generic nodes. */
export const defenderForCloudScene: Scene = {
  slug: 'guide-defender-for-cloud',
  title: 'Defender for Cloud baseline',
  summary: 'Defender for Cloud assesses the subscription against the Microsoft cloud security benchmark for free and produces recommendations and a secure score. Alerts are emailed to the security mailbox, the top controls are fixed and then enforced, and paid plans are turned on only where needed.',
  category: 'identity-security',
  notation: 'azure',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'subscription', kind: 'azure:subscription', label: 'Subscription', sublabel: '{{subscriptionId}}', x: 40, y: 200, w: 230, h: 104 },
    { id: 'dfc', kind: 'net:server', label: 'Defender for Cloud', sublabel: 'Foundational CSPM (free)', x: 420, y: 200, w: 240, h: 104 },
    { id: 'recommendations', kind: 'azure:policy', label: 'Recommendations', sublabel: 'secure score · Fix · Enforce', x: 420, y: 30, w: 240, h: 104, hidden: true },
    { id: 'mailbox', kind: 'azure:users', label: '{{securityEmail}}', sublabel: 'Medium and above', x: 860, y: 200, w: 240, h: 104, hidden: true },
    { id: 'plans', kind: 'net:server', label: 'Paid plans', sublabel: 'only where needed · 30-day trial', x: 420, y: 380, w: 240, h: 104, hidden: true },
  ],
  edges: [
    { id: 'assess', from: 'subscription', to: 'dfc', kind: 'net:flow', route: 'straight', text: 'assess' },
    { id: 'alerts', from: 'dfc', to: 'mailbox', kind: 'net:flow', route: 'straight', text: 'alerts', hidden: true },
    { id: 'recs', from: 'dfc', to: 'recommendations', kind: 'net:link', fromSide: 'top', toSide: 'bottom', route: 'straight', hidden: true },
    { id: 'paid', from: 'dfc', to: 'plans', kind: 'net:link', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
  ],
  steps: [
    { id: 'free', title: 'Free foundations', caption: 'The subscription is assessed against the Microsoft cloud security benchmark at no cost.', actions: [{ do: 'packet', edge: 'assess', label: 'resources' }] },
    { id: 'email', title: 'Alerts reach a person', caption: 'Alerts at Medium and above go to {{securityEmail}}, not just subscription owners.', actions: [{ do: 'show', target: ['mailbox', 'alerts'] }, { do: 'packet', edge: 'alerts', label: 'alert', colour: 'lime' }] },
    { id: 'score', title: 'Fix by score, then enforce', caption: 'The controls with the biggest potential increase are fixed completely, then Enforce or Deny keeps them fixed.', actions: [{ do: 'show', target: ['recommendations', 'recs'] }, { do: 'badge', target: 'recommendations', text: 'score ↑', tone: 'ok', sticky: true }] },
    { id: 'plans', title: 'Paid plans by choice', caption: 'Paid Defender plans are turned on where their alerts will be acted on, and reviewed before the trial ends.', actions: [{ do: 'show', target: ['plans', 'paid'] }] },
  ],
  related: { walkthroughs: ['azure-policy-effects'] },
}
