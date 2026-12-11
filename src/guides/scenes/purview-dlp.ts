import type { Scene } from '../../walkthroughs/types'

/** G2 DLP: one policy watches email, SharePoint/OneDrive and Teams; it runs in simulation first, then shows policy tips, then enforces. Generic nodes (no Purview icon). */
export const purviewDlpScene: Scene = {
  slug: 'guide-purview-dlp',
  title: 'Data loss prevention',
  summary: 'A DLP policy checks email, SharePoint and OneDrive files, and Teams messages for the sensitive information you chose. It starts in simulation, recording matches without acting; then shows policy tips to a pilot group; then enforces its action for everyone.',
  category: 'identity-security',
  notation: 'azure',
  canvas: { w: 1150, h: 540 },
  nodes: [
    { id: 'users', kind: 'azure:users', label: 'People', sublabel: 'share email and files', x: 40, y: 210, w: 220, h: 104 },
    { id: 'exchange', kind: 'net:server', label: 'Exchange email', sublabel: 'Outlook', x: 440, y: 40, w: 240, h: 104 },
    { id: 'spo', kind: 'net:database', label: 'SharePoint and OneDrive', sublabel: 'files', x: 440, y: 210, w: 240, h: 104 },
    { id: 'teams', kind: 'net:server', label: 'Teams', sublabel: 'chat and channels', x: 440, y: 380, w: 240, h: 104 },
    { id: 'policy', kind: 'net:firewall', label: '{{policyName}}', sublabel: '{{sensitiveType}}', x: 870, y: 210, w: 240, h: 104 },
  ],
  edges: [
    { id: 'send', from: 'users', to: 'exchange', kind: 'net:flow', route: 'straight', text: 'send' },
    { id: 'share', from: 'users', to: 'spo', kind: 'net:flow', route: 'straight', text: 'share' },
    { id: 'chat', from: 'users', to: 'teams', kind: 'net:flow', route: 'straight', text: 'post' },
    { id: 'c1', from: 'exchange', to: 'policy', kind: 'net:link', route: 'straight' },
    { id: 'c2', from: 'spo', to: 'policy', kind: 'net:link', route: 'straight' },
    { id: 'c3', from: 'teams', to: 'policy', kind: 'net:link', route: 'straight' },
  ],
  steps: [
    { id: 'simulate', title: 'Simulation first', caption: 'The policy checks every location and records matches, but blocks nothing.', actions: [{ do: 'packet', edge: 'share', label: 'file' }, { do: 'badge', target: 'policy', text: 'simulation', tone: 'warn', at: 600 }] },
    { id: 'tips', title: 'Policy tips for the pilot', caption: 'Pilot users see a tip when what they’re sending contains {{sensitiveType}}.', actions: [{ do: 'packet', edge: 'send', label: 'email' }, { do: 'badge', target: 'users', text: 'policy tip', tone: 'warn', at: 700 }] },
    { id: 'enforce', title: 'Then it enforces', caption: 'Once tuned, the policy applies its action, such as block with override, for everyone in scope.', actions: [{ do: 'badge', target: 'policy', text: 'on', tone: 'ok', sticky: true }] },
  ],
  related: { walkthroughs: ['sensitivity-labels-dlp'] },
}
