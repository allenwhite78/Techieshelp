import type { Scene } from '../../walkthroughs/types'

/** G2 Teams external access + guests: partner orgs chat via external access, unmanaged accounts can't start chats, guests join teams. Azure icons + generic nodes. */
export const teamsExternalGuestScene: Scene = {
  slug: 'guide-teams-external-guest',
  title: 'Teams external access and guests',
  summary: 'Partner organisations reach your users through external access (all domains, or an allow list). Unmanaged personal Teams accounts can’t start chats. Guests join your teams with a Microsoft Entra guest account, subject to Entra, Groups and SharePoint settings.',
  category: 'identity-security',
  notation: 'azure',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'tenant', kind: 'azure:users', label: 'Your organisation', sublabel: 'Teams users', x: 460, y: 200, w: 230, h: 104 },
    { id: 'partners', kind: 'net:cloud', label: '{{partnerDomain}}', sublabel: 'external access', x: 40, y: 60, w: 220, h: 104 },
    { id: 'unmanaged', kind: 'net:user', label: 'Unmanaged Teams account', sublabel: 'not tied to an organisation', x: 40, y: 340, w: 220, h: 104 },
    { id: 'guests', kind: 'azure:users', label: 'Guests', sublabel: 'Entra guest accounts', x: 880, y: 200, w: 220, h: 104, hidden: true },
  ],
  edges: [
    { id: 'federate', from: 'partners', to: 'tenant', kind: 'net:flow', route: 'straight', text: 'chat + meet' },
    { id: 'inbound', from: 'unmanaged', to: 'tenant', kind: 'net:flow', route: 'straight', text: 'start chat' },
    { id: 'join', from: 'guests', to: 'tenant', kind: 'net:flow', route: 'straight', text: 'join teams', hidden: true },
  ],
  steps: [
    { id: 'external', title: 'Other organisations', caption: 'External access lets your people chat and meet with {{partnerDomain}}: all domains by default, or an allow list.', actions: [{ do: 'packet', edge: 'federate', label: 'chat' }, { do: 'badge', target: 'partners', text: 'allowed', tone: 'ok', sticky: true }] },
    { id: 'unmanaged', title: 'Unmanaged accounts can’t start chats', caption: 'Personal Teams accounts can be created by anyone, so they can’t open conversations with your users.', actions: [{ do: 'packet', edge: 'inbound', label: 'hi!' }, { do: 'badge', target: 'unmanaged', text: 'blocked', tone: 'fail', sticky: true, at: 700 }] },
    { id: 'guests', title: 'Guests join your teams', caption: 'With guest access on, outsiders join teams with an Entra guest account, if Entra, Groups and SharePoint settings allow it too.', actions: [{ do: 'show', target: ['guests', 'join'] }, { do: 'packet', edge: 'join', label: 'guest', colour: 'lime' }] },
  ],
  related: { walkthroughs: ['conditional-access-evaluation'] },
}
