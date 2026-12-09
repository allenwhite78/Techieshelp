import type { Scene } from '../types'

/**
 * No. 91 (handoff part 2 §3.4): an identity flowing from Active Directory to Microsoft Entra ID with Entra Connect
 * Sync or Cloud Sync. OU scoping, the 30-minute sync cycle, the source anchor, password hash sync every two minutes,
 * the sign-in choices, a leaver being disabled, and Cloud Sync's lightweight agents. Official Azure icons; names are
 * fictional.
 */
const N = { w: 160, h: 110 }
export const entraConnectSync: Scene = {
  slug: 'entra-connect-sync',
  title: 'Entra Connect and Cloud Sync: AD to Entra ID',
  summary: 'Follow a new starter from Active Directory to Microsoft Entra ID: which OUs are in scope, the sync cycle, how the cloud account stays matched to the AD one, password hash sync, and how disabling a leaver flows through.',
  category: 'identity-security',
  notation: 'azure',
  canvas: { w: 1200, h: 620 },
  groups: [{ id: 'onprem', kind: 'zone', label: 'On-premises: contoso.local', x: 20, y: 30, w: 560, h: 560 }],
  nodes: [
    { id: 'hr', kind: 'azure:users', label: 'OU=Staff', sublabel: 'new user: Priya Shah', x: 60, y: 90, ...N },
    { id: 'svc', kind: 'azure:users', label: 'OU=Service accounts', sublabel: 'not in scope', x: 60, y: 400, ...N, hidden: true },
    { id: 'ad', kind: 'net:server', label: 'Domain controller', x: 60, y: 250, w: 160, h: 104 },
    { id: 'sync', kind: 'azure:entra-connect-sync', label: 'Entra Connect Sync server', x: 370, y: 250, w: 180, h: 120 },
    { id: 'entra', kind: 'azure:entra-id', label: 'Microsoft Entra ID', sublabel: 'contoso.com tenant', x: 760, y: 270, w: 190, h: 80 },
    { id: 'user', kind: 'azure:users', label: 'priya@contoso.com', sublabel: 'synced user', x: 990, y: 90, w: 180, h: 110, hidden: true },
    { id: 'm365', kind: 'net:cloud', label: 'Microsoft 365', x: 990, y: 440, w: 180, h: 110, hidden: true },
  ],
  edges: [
    { id: 'hr-ad', from: 'hr', to: 'ad', kind: 'net:link', fromSide: 'bottom', toSide: 'top', route: 'straight' },
    { id: 'ad-sync', from: 'ad', to: 'sync', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'LDAP' },
    { id: 'sync-e', from: 'sync', to: 'entra', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'HTTPS out' },
    { id: 'e-u', from: 'entra', to: 'user', kind: 'net:link', fromSide: 'top', toSide: 'left', hidden: true },
    { id: 'u-m', from: 'user', to: 'm365', kind: 'net:flow', fromSide: 'bottom', toSide: 'top', route: 'straight', text: 'sign in', hidden: true },
  ],
  steps: [
    {
      id: 'why', title: 'One identity, two directories',
      caption: 'Contoso’s staff accounts live in Active Directory. Microsoft 365 needs them in Microsoft Entra ID. Synchronisation copies them up and keeps them matched, so AD stays the place to manage them.',
      actions: [{ do: 'highlight', target: ['ad', 'entra'], colour: 'violet' }],
    },
    {
      id: 'scope', title: 'Choose what syncs',
      caption: 'The sync is scoped to OUs or groups. Staff are in scope; service accounts aren’t, so they never appear in the cloud. Only objects in scope are created in Entra ID.',
      actions: [{ do: 'show', target: 'svc' }, { do: 'badge', target: 'hr', text: 'In scope', tone: 'ok', at: 300 }, { do: 'badge', target: 'svc', text: 'Filtered out', tone: 'warn', at: 600 }],
    },
    {
      id: 'cycle', title: 'The sync cycle',
      caption: 'Entra Connect Sync runs a delta sync every 30 minutes by default. It reads changes from AD, works out what to change and writes them to Entra ID over an outbound HTTPS connection. Nothing comes in from the internet.',
      actions: [{ do: 'packet', edge: 'ad-sync', label: 'changes' }, { do: 'packet', edge: 'sync-e', label: 'new user', colour: 'violet', at: 900 }],
    },
    {
      id: 'anchor', title: 'Matched by a source anchor',
      caption: 'The cloud user is created and linked to the AD account by a source anchor, by default ms-DS-ConsistencyGuid. Renames and moves in AD update the same cloud account rather than creating a new one.',
      actions: [{ do: 'show', target: 'user' }, { do: 'draw', edge: 'e-u', at: 300 }, { do: 'badge', target: 'user', text: 'Linked to AD account', tone: 'ok', at: 900 }],
    },
    {
      id: 'phs', title: 'Password hash sync',
      caption: 'With password hash sync, a hash of the AD password hash is sent to Entra ID, every two minutes when passwords change. The password itself never leaves AD. Pass-through authentication and federation are the alternatives.',
      actions: [{ do: 'packet', edge: 'sync-e', label: 'hash of hash', colour: 'amber' }],
    },
    {
      id: 'signin', title: 'Sign in to the cloud',
      caption: 'Priya signs in to Microsoft 365 with her usual username and password. Entra ID checks it against the synced hash, then Conditional Access and MFA apply as for any cloud user.',
      actions: [{ do: 'show', target: 'm365' }, { do: 'draw', edge: 'u-m', at: 300 }, { do: 'packet', edge: 'u-m', label: 'sign in', colour: 'lime', at: 600 }],
    },
    {
      id: 'leaver', title: 'A leaver is disabled in AD',
      caption: 'When someone leaves, IT disables the AD account and the next sync disables the cloud account. Until then, existing sessions may continue, which is why leavers also need their sessions revoked.',
      actions: [{ do: 'packet', edge: 'ad-sync', label: 'disabled', colour: 'rose' }, { do: 'packet', edge: 'sync-e', label: 'disable', colour: 'rose', at: 900 }, { do: 'badge', target: 'user', text: 'Disabled at next sync', tone: 'warn', at: 1800 }],
    },
    {
      id: 'cloud-sync', title: 'Or Cloud Sync',
      caption: 'Entra Cloud Sync does the same job with lightweight agents and configuration held in the cloud, and handles disconnected forests well. Entra Connect Sync still covers some advanced scenarios.',
      actions: [{ do: 'morph', target: 'sync', to: { label: 'Cloud Sync agents', sublabel: 'config in the cloud' } }],
    },
  ],
  transcript: 'Microsoft Entra Connect Sync and Microsoft Entra Cloud Sync as documented by Microsoft: OU and group scoping, the default 30-minute sync cycle, the ms-DS-ConsistencyGuid source anchor, password hash synchronisation (a hash of the hash, every two minutes), pass-through authentication and federation as alternatives, and Cloud Sync’s lightweight provisioning agents. Explained in our own words with official Azure icons; names are fictional.',
  related: { tools: ['jml-access-checklist', 'ldap-filter-builder', 'conditional-access-planner'], articles: ['identity-architecture-oidc-saml-zero-trust'], walkthroughs: ['kerberos-authentication', 'conditional-access-evaluation', 'entra-pim-activation'] },
}
