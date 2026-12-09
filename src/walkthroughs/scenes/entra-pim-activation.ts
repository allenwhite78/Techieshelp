import type { Scene } from '../types'

/**
 * No. 92 (handoff part 2 §3.4): Microsoft Entra Privileged Identity Management just-in-time activation. Eligible vs
 * active assignments, activation with MFA, justification and a ticket, approval, a time-limited active role,
 * expiry, audit history and access reviews. Official Azure icons; names are fictional.
 */
const N = { w: 160, h: 110 }
export const entraPimActivation: Scene = {
  slug: 'entra-pim-activation',
  title: 'Privileged Identity Management: just-in-time activation',
  summary: 'How Microsoft Entra Privileged Identity Management gives admins rights only when they need them: eligible roles, activation with MFA and a reason, approval, a time limit, automatic expiry, audit history and access reviews.',
  category: 'identity-security',
  notation: 'azure',
  canvas: { w: 1200, h: 600 },
  nodes: [
    { id: 'admin', kind: 'azure:users', label: 'Sam (helpdesk lead)', sublabel: 'eligible: Exchange Administrator', x: 40, y: 240, w: 190, h: 120 },
    { id: 'pim', kind: 'azure:pim', label: 'PIM', x: 420, y: 240, ...N },
    { id: 'mfa', kind: 'azure:mfa', label: 'MFA prompt', x: 420, y: 30, ...N, hidden: true },
    { id: 'appr', kind: 'azure:users', label: 'Approver', sublabel: 'IT security', x: 420, y: 450, w: 160, h: 110, hidden: true },
    { id: 'role', kind: 'azure:entra-id', label: 'Exchange Administrator', sublabel: 'active until 15:00', x: 780, y: 255, w: 190, h: 80, hidden: true },
    { id: 'exo', kind: 'net:cloud', label: 'Exchange admin centre', x: 1020, y: 240, w: 160, h: 110, hidden: true },
  ],
  edges: [
    { id: 'a-p', from: 'admin', to: 'pim', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'p-m', from: 'pim', to: 'mfa', kind: 'net:flow', fromSide: 'top', toSide: 'bottom', route: 'straight', hidden: true },
    { id: 'p-ap', from: 'pim', to: 'appr', kind: 'net:flow', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
    { id: 'p-r', from: 'pim', to: 'role', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'activate', hidden: true },
    { id: 'r-x', from: 'role', to: 'exo', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
  ],
  steps: [
    {
      id: 'standing', title: 'Standing admin rights are a risk',
      caption: 'An account that is always an administrator is a prize for attackers, whether or not the admin is working. PIM replaces standing access with roles that are switched on only when needed.',
      actions: [{ do: 'highlight', target: 'admin', colour: 'amber' }],
    },
    {
      id: 'eligible', title: 'Eligible, not active',
      caption: 'Sam is eligible for Exchange Administrator. Eligible means he can activate it, but until he does, he has none of its permissions.',
      actions: [{ do: 'badge', target: 'admin', text: 'No admin rights now', tone: 'ok' }],
    },
    {
      id: 'request', title: 'Request activation',
      caption: 'A mailbox migration needs Exchange admin rights. Sam opens PIM and asks to activate the role for two hours, with a justification and the change ticket number, as the role’s settings require.',
      actions: [{ do: 'packet', edge: 'a-p', label: 'activate, 2 h, CHG-2291' }],
    },
    {
      id: 'mfa', title: 'Prove it’s really Sam',
      caption: 'The role’s settings require multifactor authentication on activation, so even a stolen password can’t switch the role on.',
      actions: [{ do: 'show', target: 'mfa' }, { do: 'draw', edge: 'p-m', at: 300 }, { do: 'packet', edge: 'p-m', label: 'MFA', colour: 'violet', at: 600 }, { do: 'badge', target: 'mfa', text: 'Approved on phone', tone: 'ok', at: 1400 }],
    },
    {
      id: 'approve', title: 'Approval, if required',
      caption: 'This role needs approval. IT security gets the request with Sam’s reason and ticket, and approves it. Roles can be set up without approval where the risk is lower.',
      actions: [{ do: 'show', target: 'appr' }, { do: 'draw', edge: 'p-ap', at: 300 }, { do: 'packet', edge: 'p-ap', label: 'request', at: 600 }, { do: 'packet', edge: 'p-ap', label: 'approved', reverse: true, colour: 'lime', at: 1400 }],
    },
    {
      id: 'active', title: 'Active, for a limited time',
      caption: 'The role becomes active for the time requested, up to the maximum the role allows. Sam can now do the migration in the Exchange admin centre.',
      actions: [{ do: 'show', target: ['role', 'exo'] }, { do: 'draw', edge: 'p-r', at: 300 }, { do: 'draw', edge: 'r-x', at: 600 }, { do: 'packet', edge: 'p-r', at: 600 }, { do: 'packet', edge: 'r-x', label: 'admin work', colour: 'lime', at: 1200 }],
    },
    {
      id: 'expire', title: 'It switches itself off',
      caption: 'At the end of the window the role is removed automatically. Sam can also deactivate it early when the job is done. Nobody has to remember to take the rights away.',
      actions: [{ do: 'morph', target: 'role', to: { sublabel: 'expired' } }, { do: 'hide', target: ['p-r', 'r-x'], at: 600 }, { do: 'badge', target: 'admin', text: 'Back to eligible', tone: 'ok', at: 900 }],
    },
    {
      id: 'audit', title: 'Everything is recorded',
      caption: 'PIM keeps a history of every activation, reason and approval, and access reviews ask owners regularly whether people still need to be eligible. PIM needs Microsoft Entra ID P2 or Entra ID Governance licences.',
      actions: [{ do: 'highlight', target: 'pim', colour: 'cyan', pulse: true }],
    },
  ],
  transcript: 'Microsoft Entra Privileged Identity Management as documented by Microsoft: eligible and active assignments, activation with justification, ticket information and multifactor authentication, approval workflows, time-bound activation and automatic expiry, audit history and access reviews, and the licensing requirement. Explained in our own words with official Azure icons; names are fictional.',
  related: { tools: ['entra-role-finder', 'jml-access-checklist', 'conditional-access-planner'], articles: ['identity-architecture-oidc-saml-zero-trust'], walkthroughs: ['entra-connect-sync', 'tiered-admin-paws', 'conditional-access-evaluation'] },
}
