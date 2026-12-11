import type { Scene } from '../../walkthroughs/types'

/** G2 MAM: one app protection policy per platform protects work data inside the Microsoft apps on any phone, enrolled or not. */
export const intuneMamScene: Scene = {
  slug: 'guide-intune-mam',
  title: 'App protection policies',
  summary: 'Intune sends an iOS/iPadOS and an Android app protection policy to the Microsoft apps on the pilot group’s phones, enrolled or not. Work data stays encrypted behind a PIN, and can’t be backed up or pasted into personal apps.',
  category: 'identity-security',
  notation: 'azure',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'policy', kind: 'azure:intune', label: '{{policyPrefix}} policies', sublabel: 'Level 2', x: 40, y: 200, w: 250, h: 104 },
    { id: 'ios', kind: 'azure:devices', label: 'iPhone and iPad', sublabel: 'Outlook · Teams · OneDrive', x: 460, y: 60, w: 250, h: 104 },
    { id: 'android', kind: 'azure:devices', label: 'Android phones', sublabel: 'Outlook · Teams · OneDrive', x: 460, y: 340, w: 250, h: 104 },
    { id: 'users', kind: 'azure:users', label: '{{pilotGroup}}', sublabel: 'personal or company phones', x: 880, y: 200, w: 230, h: 104 },
  ],
  edges: [
    { id: 'toIos', from: 'policy', to: 'ios', kind: 'net:flow', route: 'straight', text: 'iOS policy' },
    { id: 'toAndroid', from: 'policy', to: 'android', kind: 'net:flow', route: 'straight', text: 'Android policy' },
    { id: 'u1', from: 'users', to: 'ios', kind: 'net:link', route: 'straight' },
    { id: 'u2', from: 'users', to: 'android', kind: 'net:link', route: 'straight' },
  ],
  steps: [
    { id: 'deliver', title: 'Policies reach the apps', caption: 'Each platform gets its own policy, targeted at the core Microsoft apps. No enrolment needed.', actions: [{ do: 'packet', edge: 'toIos', label: 'policy' }, { do: 'packet', edge: 'toAndroid', label: 'policy', at: 300 }] },
    { id: 'pin', title: 'Work data behind a PIN', caption: 'Opening Outlook asks for an app PIN; work data is encrypted.', actions: [{ do: 'badge', target: 'ios', text: 'PIN', tone: 'ok' }, { do: 'badge', target: 'android', text: 'PIN', tone: 'ok', at: 300 }] },
    { id: 'contain', title: 'Data stays in managed apps', caption: 'Backups are blocked and work data can only be pasted into other protected apps.', actions: [{ do: 'badge', target: 'users', text: 'paste blocked', tone: 'warn', sticky: true }] },
  ],
  related: { walkthroughs: ['zero-trust-request-path'] },
}
