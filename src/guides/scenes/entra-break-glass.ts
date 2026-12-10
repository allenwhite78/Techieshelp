import type { Scene } from '../../walkthroughs/types'

/** G1 #2 break-glass accounts: two accounts, a group, passkeys in safes, CA exclusion, sign-in alert. Azure icons. */
export const entraBreakGlassScene: Scene = {
  slug: 'guide-entra-break-glass',
  title: 'Emergency access accounts',
  summary: 'Two cloud-only Global Administrator accounts with passkeys in separate safes, excluded from blocking Conditional Access, with an alert on every sign-in.',
  category: 'identity-security',
  notation: 'azure',
  canvas: { w: 1100, h: 560 },
  nodes: [
    { id: 'keys', kind: 'net:certificate', label: 'Security keys ×4', sublabel: 'two safes, split custody', x: 40, y: 230, w: 170, h: 104, hidden: true },
    { id: 'ea1', kind: 'azure:users', label: '{{account1}}', sublabel: 'Global Administrator', x: 280, y: 90, w: 180, h: 104, hidden: true },
    { id: 'ea2', kind: 'azure:users', label: '{{account2}}', sublabel: 'Global Administrator', x: 280, y: 370, w: 180, h: 104, hidden: true },
    { id: 'group', kind: 'azure:groups', label: '{{groupName}}', x: 530, y: 230, w: 170, h: 104, hidden: true },
    { id: 'ca', kind: 'azure:conditional-access', label: 'Conditional Access', sublabel: 'group excluded', x: 770, y: 90, w: 170, h: 104 },
    { id: 'alert', kind: 'azure:monitor', label: 'Critical alert', sublabel: '{{alertEmail}}', x: 770, y: 370, w: 190, h: 104, hidden: true },
  ],
  edges: [
    { id: 'k-1', from: 'keys', to: 'ea1', kind: 'net:link', route: 'straight', hidden: true },
    { id: 'k-2', from: 'keys', to: 'ea2', kind: 'net:link', route: 'straight', hidden: true },
    { id: 'e1-g', from: 'ea1', to: 'group', kind: 'net:link', route: 'straight', hidden: true },
    { id: 'e2-g', from: 'ea2', to: 'group', kind: 'net:link', route: 'straight', hidden: true },
    { id: 'g-ca', from: 'group', to: 'ca', kind: 'net:link', route: 'straight', text: 'exclude', hidden: true },
    { id: 'g-alert', from: 'group', to: 'alert', kind: 'net:flow', route: 'straight', text: 'any sign-in', hidden: true },
  ],
  steps: [
    { id: 'accounts', title: 'Two cloud-only accounts', caption: 'Two accounts on the onmicrosoft.com domain, never synced or federated, with permanent Global Administrator.', actions: [{ do: 'show', target: ['ea1', 'ea2'] }] },
    { id: 'group', title: 'One group to exclude', caption: 'Both accounts go in one assigned security group, so every policy can exclude the same thing.', actions: [{ do: 'show', target: ['group', 'e1-g', 'e2-g'] }] },
    { id: 'keys', title: 'Passkeys, stored apart', caption: 'Each account has two FIDO2 security keys, kept in separate safes so no single person can use an account alone.', actions: [{ do: 'show', target: ['keys', 'k-1', 'k-2'] }, { do: 'badge', target: 'keys', text: 'Phishing-resistant', tone: 'ok', sticky: true, at: 500 }] },
    { id: 'ca', title: 'Never blocked by Conditional Access', caption: 'The group is excluded from every enabled policy that could block sign-in, so a policy mistake can’t lock you out.', actions: [{ do: 'show', target: 'g-ca' }, { do: 'highlight', target: 'ca', at: 400 }] },
    { id: 'alert', title: 'Every sign-in alerts', caption: 'A log search alert on the accounts’ Object IDs sends a Critical alert whenever either one signs in.', actions: [{ do: 'show', target: ['alert', 'g-alert'] }, { do: 'packet', edge: 'g-alert', label: 'sign-in', colour: 'amber', at: 600 }] },
  ],
  related: {},
}
