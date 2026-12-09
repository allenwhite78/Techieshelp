import type { Scene } from '../types'

/**
 * No. 121 (handoff part 2 §3.8): the tiered admin model and privileged access workstations. Tier 0 (identity), Tier 1
 * (servers and apps), Tier 2 (workstations), separate admin accounts per tier, the rule that higher-tier credentials
 * are never used on lower-tier machines, PAWs, and Microsoft's newer enterprise access model. Names are fictional.
 */
export const tieredAdminPaws: Scene = {
  slug: 'tiered-admin-paws',
  title: 'Tiered admin model and privileged access workstations',
  summary: 'How tiering stops one compromised laptop leading to the whole domain: Tier 0, 1 and 2, a separate admin account for each, never signing in down a tier, privileged access workstations, and Microsoft’s enterprise access model.',
  category: 'identity-security',
  notation: 'archimate',
  canvas: { w: 1200, h: 640 },
  groups: [
    { id: 't0', kind: 'archimate:grouping', label: 'Tier 0: identity (AD, DCs, Entra Connect, PKI)', x: 360, y: 20, w: 820, h: 170 },
    { id: 't1', kind: 'archimate:grouping', label: 'Tier 1: servers and applications', x: 360, y: 230, w: 820, h: 170 },
    { id: 't2', kind: 'archimate:grouping', label: 'Tier 2: workstations and users', x: 360, y: 440, w: 820, h: 170 },
  ],
  nodes: [
    { id: 'dc', kind: 'archimate:node', label: 'Domain controllers', x: 680, y: 70, w: 200, h: 80 },
    { id: 'srv', kind: 'archimate:device', label: 'App and file servers', x: 680, y: 280, w: 200, h: 80 },
    { id: 'pc', kind: 'archimate:device', label: 'Staff laptops', x: 680, y: 490, w: 200, h: 80 },
    { id: 'a0', kind: 'archimate:business-role', label: 'sam-t0', sublabel: 'domain admin', x: 400, y: 70, w: 180, h: 80, hidden: true },
    { id: 'a1', kind: 'archimate:business-role', label: 'sam-t1', sublabel: 'server admin', x: 400, y: 280, w: 180, h: 80, hidden: true },
    { id: 'a2', kind: 'archimate:business-role', label: 'sam', sublabel: 'everyday account', x: 400, y: 490, w: 180, h: 80, hidden: true },
    { id: 'paw', kind: 'archimate:device', label: 'Privileged access workstation', sublabel: 'no email, no browsing', x: 960, y: 60, w: 200, h: 100, hidden: true },
    { id: 'sam', kind: 'archimate:business-actor', label: 'Sam, IT admin', x: 60, y: 270, w: 200, h: 90 },
  ],
  edges: [
    { id: 's-a0', from: 'sam', to: 'a0', kind: 'archimate:assignment', fromSide: 'top', toSide: 'left', hidden: true },
    { id: 's-a1', from: 'sam', to: 'a1', kind: 'archimate:assignment', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 's-a2', from: 'sam', to: 'a2', kind: 'archimate:assignment', fromSide: 'bottom', toSide: 'left', hidden: true },
    { id: 'a0-pc', from: 'a0', to: 'pc', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'right', route: [[490, 205], [640, 205], [640, 530]], text: 'sign-in down a tier', hidden: true },
    { id: 'paw-a0', from: 'paw', to: 'dc', kind: 'archimate:flow', fromSide: 'left', toSide: 'right', text: 'manages', hidden: true },
  ],
  steps: [
    {
      id: 'problem', title: 'Credentials left behind',
      caption: 'When an admin signs in to a machine, credentials can be left in its memory. If that machine is compromised, an attacker can reuse them, so a domain admin signing in to a laptop puts the whole domain at risk.',
      actions: [{ do: 'highlight', target: 'pc', colour: 'rose' }],
    },
    {
      id: 'tiers', title: 'Three tiers',
      caption: 'Tier 0 is anything that controls identity: domain controllers, AD, Entra Connect, PKI. Tier 1 is servers and applications. Tier 2 is user workstations and devices.',
      actions: [{ do: 'highlight', target: ['t0', 't1', 't2'], colour: 'violet' }],
    },
    {
      id: 'accounts', title: 'An account per tier',
      caption: 'Sam gets a separate admin account for each tier he manages, plus his everyday account for email and browsing. Each admin account only has rights in its own tier.',
      actions: [{ do: 'show', target: ['a0', 'a1', 'a2', 's-a0', 's-a1', 's-a2'] }],
    },
    {
      id: 'rule', title: 'Never sign in down a tier',
      caption: 'Higher-tier accounts must never be used on lower-tier machines: sam-t0 never signs in to a server or a laptop. Logon restrictions in Group Policy or authentication policies enforce it.',
      actions: [{ do: 'draw', edge: 'a0-pc' }, { do: 'packet', edge: 'a0-pc', colour: 'rose', at: 300 }, { do: 'badge', target: 'pc', text: 'Tier 0 sign-in blocked', tone: 'ok', at: 1100 }],
    },
    {
      id: 'paw', title: 'Privileged access workstations',
      caption: 'Tier 0 work is done from a privileged access workstation: a hardened, locked-down device with no email or web browsing, used only for admin tasks, so the admin’s own device isn’t the weak point.',
      actions: [{ do: 'hide', target: 'a0-pc' }, { do: 'show', target: ['paw', 'paw-a0'], at: 300 }, { do: 'highlight', target: 'paw', colour: 'lime', at: 600 }],
    },
    {
      id: 'contain', title: 'A compromise stays contained',
      caption: 'If a laptop is compromised, only Tier 2 credentials can be found on it. The attacker can’t jump straight to servers or domain controllers.',
      actions: [{ do: 'badge', target: 'pc', text: 'Only Tier 2 creds here', tone: 'ok' }, { do: 'highlight', target: 't0', colour: 'lime', at: 600 }],
    },
    {
      id: 'eam', title: 'The enterprise access model',
      caption: 'Microsoft now describes this as the enterprise access model: a control plane, management plane and workload planes, plus user and app access, extending tiering to cloud services. The principle is the same.',
      actions: [{ do: 'morph', target: 'dc', to: { label: 'Control plane' } }, { do: 'morph', target: 'srv', to: { label: 'Management and workloads' } }, { do: 'morph', target: 'pc', to: { label: 'User and app access' } }],
    },
  ],
  transcript: 'The Active Directory tiered administration model (Tier 0, 1 and 2, separate admin accounts, no logon down a tier, logon restrictions), privileged access workstations, and Microsoft’s enterprise access model with its control, management and data/workload planes, as documented by Microsoft. Explained in our own words; names are fictional.',
  related: { tools: ['entra-role-finder', 'jml-access-checklist'], articles: ['identity-architecture-oidc-saml-zero-trust'], walkthroughs: ['ad-attack-paths-defender-view', 'entra-pim-activation', 'windows-laps'] },
}
