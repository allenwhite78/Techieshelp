import type { Scene } from '../../walkthroughs/types'

/** G1 #1 Entra tenant baseline: emergency access, least-privilege admins, MFA, app consent, guests, logs. Azure icons. */
export const entraTenantBaselineScene: Scene = {
  slug: 'guide-entra-tenant-baseline',
  title: 'A hardened Microsoft Entra ID tenant',
  summary: 'Emergency access accounts, least-privilege admins, MFA for everyone, restricted app consent and guest access, and logs kept in your own workspace.',
  category: 'identity-security',
  notation: 'azure',
  canvas: { w: 1100, h: 600 },
  groups: [{ id: 'tenant', kind: 'zone', label: 'Tenant: {{tenantDomain}}', x: 20, y: 20, w: 760, h: 560 }],
  nodes: [
    { id: 'entra', kind: 'azure:entra-id', label: 'Microsoft Entra ID', x: 330, y: 230, w: 170, h: 104 },
    { id: 'breakglass', kind: 'azure:users', label: 'Emergency access ×2', sublabel: 'cloud-only, permanent', x: 60, y: 60, w: 170, h: 104 },
    { id: 'admins', kind: 'azure:pim', label: 'Admins', sublabel: 'least privilege, < 5 GAs', x: 330, y: 60, w: 170, h: 104, hidden: true },
    { id: 'mfa', kind: 'azure:mfa', label: 'MFA for everyone', sublabel: 'defaults or CA', x: 580, y: 60, w: 170, h: 104, hidden: true },
    { id: 'apps', kind: 'azure:enterprise-apps', label: 'App consent', sublabel: 'verified publishers only', x: 60, y: 420, w: 170, h: 104, hidden: true },
    { id: 'guests', kind: 'azure:users', label: 'Guests', sublabel: 'own objects only', x: 580, y: 420, w: 170, h: 104, hidden: true },
    { id: 'law', kind: 'azure:log-analytics', label: '{{workspaceName}}', sublabel: 'retention {{retentionDays}} days', x: 880, y: 230, w: 190, h: 104, hidden: true },
  ],
  edges: [
    { id: 'bg-entra', from: 'breakglass', to: 'entra', kind: 'net:link', route: 'straight' },
    { id: 'admins-entra', from: 'admins', to: 'entra', kind: 'net:link', route: 'straight', hidden: true },
    { id: 'mfa-entra', from: 'mfa', to: 'entra', kind: 'net:link', route: 'straight', hidden: true },
    { id: 'apps-entra', from: 'apps', to: 'entra', kind: 'net:link', route: 'straight', hidden: true },
    { id: 'guests-entra', from: 'guests', to: 'entra', kind: 'net:link', route: 'straight', hidden: true },
    { id: 'entra-law', from: 'entra', to: 'law', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'audit + sign-in logs', hidden: true },
  ],
  steps: [
    { id: 'start', title: 'Emergency access first', caption: 'Two cloud-only emergency access accounts with permanent Global Administrator are your way back in if any later change goes wrong.', actions: [{ do: 'highlight', target: 'breakglass' }] },
    { id: 'admins', title: 'Fewer, narrower admins', caption: 'Global Administrator drops to fewer than five people. Everyone else gets the least privileged role for the job, eligible through PIM where licensed.', actions: [{ do: 'show', target: ['admins', 'admins-entra'] }, { do: 'badge', target: 'admins', text: '< 5 GAs', tone: 'ok', sticky: true, at: 500 }] },
    { id: 'mfa', title: 'MFA for every sign-in that needs it', caption: 'Security defaults on the free tier, or Conditional Access with P1 or P2. Never neither.', actions: [{ do: 'show', target: ['mfa', 'mfa-entra'] }, { do: 'badge', target: 'mfa', text: 'Enforced', tone: 'ok', sticky: true, at: 500 }] },
    { id: 'apps', title: 'Consent and app registration locked down', caption: 'Users can consent only to verified publishers for low-impact permissions, and only developers can register apps.', actions: [{ do: 'show', target: ['apps', 'apps-entra'] }] },
    { id: 'guests', title: 'Guests see only their own objects', caption: 'Guest access is restricted and only admins and Guest Inviters can invite.', actions: [{ do: 'show', target: ['guests', 'guests-entra'] }] },
    { id: 'logs', title: 'Logs you keep', caption: 'A diagnostic setting copies audit and sign-in logs to your own Log Analytics workspace, well past the built-in 7 or 30 days.', actions: [{ do: 'show', target: 'law' }, { do: 'draw', edge: 'entra-law' }, { do: 'packet', edge: 'entra-law', label: 'SigninLogs', at: 900 }] },
  ],
  related: { tools: ['conditional-access-planner'] },
}
