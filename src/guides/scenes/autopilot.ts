import type { Scene } from '../../walkthroughs/types'

/** G2 Autopilot: a registered laptop joins Entra ID, enrols in Intune and waits on the Enrollment Status Page until its apps and policies are installed. */
export const autopilotScene: Scene = {
  slug: 'guide-autopilot',
  title: 'Windows Autopilot',
  summary: 'A laptop registered by its OEM lands in the Autopilot device group. When the user switches it on and signs in, it gets the deployment profile, joins Microsoft Entra ID, enrols in Intune, and the Enrollment Status Page holds them until apps and policies are installed.',
  category: 'identity-security',
  notation: 'azure',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'device', kind: 'azure:devices', label: 'New laptop', sublabel: 'registered by the OEM', x: 40, y: 200, w: 230, h: 104 },
    { id: 'group', kind: 'azure:groups', label: '{{groupName}}', sublabel: 'dynamic: ZTDid', x: 450, y: 40, w: 250, h: 104 },
    { id: 'entra', kind: 'azure:entra-id', label: 'Microsoft Entra ID', sublabel: 'Entra joined', x: 450, y: 360, w: 250, h: 104 },
    { id: 'intune', kind: 'azure:intune', label: 'Intune', sublabel: '{{profileName}} · ESP', x: 860, y: 200, w: 250, h: 104 },
  ],
  edges: [
    { id: 'member', from: 'device', to: 'group', kind: 'net:link', route: 'straight' },
    { id: 'join', from: 'device', to: 'entra', kind: 'net:flow', route: 'straight', text: 'join' },
    { id: 'profile', from: 'intune', to: 'device', kind: 'net:flow', route: 'straight', text: 'profile, apps' },
    { id: 'enrol', from: 'entra', to: 'intune', kind: 'net:flow', route: 'straight', text: 'auto-enrol' },
  ],
  steps: [
    { id: 'register', title: 'Registered and grouped', caption: 'The hardware hash is registered, so the laptop joins {{groupName}} and gets the profile.', actions: [{ do: 'badge', target: 'group', text: '+1 device', tone: 'ok' }] },
    { id: 'join', title: 'Join and enrol', caption: 'The user signs in; the laptop joins Microsoft Entra ID and enrols in Intune automatically.', actions: [{ do: 'packet', edge: 'join', label: 'join' }, { do: 'packet', edge: 'enrol', label: 'enrol', at: 700 }] },
    { id: 'esp', title: 'Set up before the desktop', caption: 'The Enrollment Status Page waits while apps and policies install, then the user reaches the desktop as a standard user.', actions: [{ do: 'packet', edge: 'profile', label: 'apps' }, { do: 'badge', target: 'device', text: 'ready', tone: 'ok', sticky: true, at: 900 }] },
  ],
  related: { walkthroughs: ['intune-compliance-conditional-access'] },
}
