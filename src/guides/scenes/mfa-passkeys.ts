import type { Scene } from '../../walkthroughs/types'

/** G2 MFA and passkey rollout: pilot users register passkeys (via a Temporary Access Pass), then Conditional Access requires phishing-resistant MFA. Emergency accounts stay excluded. */
export const mfaPasskeysScene: Scene = {
  slug: 'guide-mfa-passkeys',
  title: 'Passkey rollout',
  summary: 'Passkeys are enabled for a pilot group, including passkeys in Microsoft Authenticator. Pilot users register one with a Temporary Access Pass, then a Conditional Access policy requires phishing-resistant MFA, report-only first. Emergency access accounts are excluded throughout.',
  category: 'identity-security',
  notation: 'azure',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'methods', kind: 'azure:mfa', label: 'Passkey (FIDO2)', sublabel: 'keys + Authenticator', x: 40, y: 60, w: 250, h: 104 },
    { id: 'users', kind: 'azure:users', label: '{{pilotGroup}}', sublabel: 'register with a TAP', x: 440, y: 200, w: 260, h: 104 },
    { id: 'ca', kind: 'azure:conditional-access', label: '{{policyName}}', sublabel: 'phishing-resistant MFA', x: 860, y: 60, w: 250, h: 104 },
    { id: 'emergency', kind: 'azure:users', label: '{{emergencyGroup}}', sublabel: 'excluded', x: 860, y: 360, w: 250, h: 104 },
  ],
  edges: [
    { id: 'enable', from: 'methods', to: 'users', kind: 'net:flow', route: 'straight', text: 'enabled for pilot' },
    { id: 'signin', from: 'users', to: 'ca', kind: 'net:flow', route: 'straight', text: 'sign-in' },
    { id: 'skip', from: 'emergency', to: 'ca', kind: 'net:link', route: 'straight', text: 'not in scope' },
  ],
  steps: [
    { id: 'enable', title: 'Passkeys switched on', caption: 'The passkey method is enabled for the pilot group, with a profile allowing Microsoft Authenticator.', actions: [{ do: 'packet', edge: 'enable', label: 'policy' }] },
    { id: 'register', title: 'Users register', caption: 'Each pilot user signs in with a Temporary Access Pass and registers a passkey, so their new method never depends on a password.', actions: [{ do: 'badge', target: 'users', text: 'passkey', tone: 'ok', sticky: true }] },
    { id: 'report', title: 'Report-only first', caption: 'The Conditional Access policy reports who would be blocked without blocking anyone.', actions: [{ do: 'packet', edge: 'signin', label: 'passkey', colour: 'lime' }] },
    { id: 'safe', title: 'A way back in', caption: 'Emergency access accounts are excluded from the policy, so a mistake can always be undone.', actions: [{ do: 'badge', target: 'emergency', text: 'excluded', tone: 'ok', sticky: true }] },
  ],
  related: { walkthroughs: ['passkeys-webauthn'] },
}
