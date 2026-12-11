import type { Scene } from '../../walkthroughs/types'

/** G2 Entra B2B guest settings: named inviters bring in guests from allowed partners, guests see only themselves, partner MFA is trusted. Azure icons + generic nodes. */
export const entraB2bScene: Scene = {
  slug: 'guide-entra-b2b',
  title: 'B2B guest settings',
  summary: 'Only people with the Guest Inviter (or another named) role can invite guests. Invitations go only to allowed partner domains. Guests see only their own directory objects, and partners that enforce MFA have their MFA trusted through cross-tenant access settings.',
  category: 'identity-security',
  notation: 'azure',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'inviter', kind: 'azure:users', label: 'Guest Inviter', sublabel: '{{inviterUpn}}', x: 40, y: 60, w: 230, h: 104 },
    { id: 'tenant', kind: 'azure:entra-id', label: 'Your tenant', sublabel: 'external collaboration settings', x: 440, y: 200, w: 240, h: 104 },
    { id: 'partners', kind: 'net:cloud', label: '{{partnerDomain}}', sublabel: 'MFA trusted', x: 880, y: 60, w: 230, h: 104 },
    { id: 'guests', kind: 'azure:users', label: 'Guests', sublabel: 'see only their own objects', x: 880, y: 340, w: 230, h: 104, hidden: true },
  ],
  edges: [
    { id: 'invite', from: 'inviter', to: 'tenant', kind: 'net:flow', route: 'straight', text: 'invite' },
    { id: 'trust', from: 'partners', to: 'tenant', kind: 'net:link', route: 'straight', text: 'cross-tenant trust' },
    { id: 'join', from: 'tenant', to: 'guests', kind: 'net:flow', route: 'straight', text: 'guest account', hidden: true },
  ],
  steps: [
    { id: 'invite', title: 'Only named people invite', caption: 'Invitations are limited to specific roles; {{inviterUpn}} has Guest Inviter.', actions: [{ do: 'packet', edge: 'invite', label: 'invite' }] },
    { id: 'partner', title: 'Allowed, trusted partners', caption: '{{partnerDomain}} is an allowed domain, and its MFA is trusted, so guests aren’t prompted twice.', actions: [{ do: 'badge', target: 'partners', text: 'MFA trusted', tone: 'ok', sticky: true }] },
    { id: 'guests', title: 'Guests see only themselves', caption: 'Guest accounts can read only their own directory objects.', actions: [{ do: 'show', target: ['guests', 'join'] }, { do: 'packet', edge: 'join', label: 'guest', colour: 'lime' }, { do: 'badge', target: 'guests', text: 'restricted', tone: 'ok', sticky: true, at: 800 }] },
  ],
  related: { walkthroughs: ['conditional-access-evaluation'] },
}
