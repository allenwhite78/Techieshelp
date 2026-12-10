import type { Scene } from '../../walkthroughs/types'

/** G2 SSPR: a user proves who they are twice at aka.ms/sspr and resets; users and admins are notified. Azure icons. */
export const entraSsprScene: Scene = {
  slug: 'guide-entra-sspr',
  title: 'Self-service password reset',
  summary: 'Members of the enabled group register two methods at sign-in; when they forget their password they verify twice at aka.ms/sspr, set a new one, and get a notification email.',
  category: 'identity-security',
  notation: 'azure',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'pilot', kind: 'azure:users', label: '{{pilotGroup}}', sublabel: 'SSPR enabled', x: 60, y: 200, w: 200, h: 104 },
    { id: 'methods', kind: 'azure:mfa', label: 'Two methods', sublabel: 'Authentication methods policy', x: 440, y: 40, w: 230, h: 104, hidden: true },
    { id: 'entra', kind: 'azure:entra-id', label: 'Microsoft Entra ID', sublabel: 'aka.ms/sspr', x: 460, y: 300, w: 200, h: 104 },
    { id: 'notify', kind: 'azure:users', label: 'Notification', sublabel: 'user and admins', x: 880, y: 200, w: 200, h: 104, hidden: true },
  ],
  edges: [
    { id: 'register', from: 'pilot', to: 'methods', kind: 'net:flow', route: 'straight', text: 'register at sign-in', hidden: true },
    { id: 'reset', from: 'pilot', to: 'entra', kind: 'net:flow', route: 'straight', text: 'reset' },
    { id: 'verify', from: 'entra', to: 'methods', kind: 'net:link', fromSide: 'top', toSide: 'bottom', route: 'straight', text: 'verify ×2', hidden: true },
    { id: 'mail', from: 'entra', to: 'notify', kind: 'net:flow', route: 'straight', hidden: true },
  ],
  steps: [
    { id: 'enable', title: 'SSPR on for a pilot group', caption: 'Password reset is enabled for {{pilotGroup}}; everyone else is unchanged.', actions: [{ do: 'badge', target: 'pilot', text: 'Selected', tone: 'ok', sticky: true }] },
    { id: 'register', title: 'People register two methods', caption: 'At sign-in, members are asked to register methods from the Authentication methods policy, and to reconfirm them every {{reconfirmDays}} days.', actions: [{ do: 'show', target: ['methods', 'register'] }, { do: 'packet', edge: 'register', label: 'register' }] },
    { id: 'reset', title: 'Forgot it? Verify twice and reset', caption: 'At aka.ms/sspr the user proves who they are with two methods, then sets a new password.', actions: [{ do: 'show', target: 'verify' }, { do: 'packet', edge: 'reset', label: 'reset' }, { do: 'badge', target: 'methods', text: '2 of 2 ✓', tone: 'ok', at: 1100 }] },
    { id: 'notify', title: 'Everyone hears about it', caption: 'The user gets an email for every reset, and admins are told when another admin resets, so an unexpected reset stands out.', actions: [{ do: 'show', target: ['notify', 'mail'] }, { do: 'packet', edge: 'mail', label: 'email', colour: 'lime' }] },
  ],
  related: { walkthroughs: ['mfa-number-matching'] },
}
