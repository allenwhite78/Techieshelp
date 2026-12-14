import type { Scene } from '../../walkthroughs/types'

/** G5 Okta admin baseline: admins reach the Admin Console only with a phishing-resistant factor; protected actions prompt again. Generic network notation. */
export const oktaAdminBaselineScene: Scene = {
  slug: 'guide-okta-admin-baseline',
  title: 'Okta admin security baseline',
  summary: 'An admin signs in to the Okta Admin Console. The Admin App Policy demands two factor types including a phishing-resistant one, so a passkey or Okta FastPass is required. Critical changes such as assigning the super admin role prompt for authentication again, and the session is bound to the admin’s IP address.',
  category: 'identity-security',
  notation: 'network',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'admins', kind: 'net:user', label: 'Okta admin', sublabel: 'passkey or FastPass', x: 40, y: 200, w: 230, h: 104 },
    { id: 'okta', kind: 'net:server', label: 'Okta sign-in', sublabel: '{{orgUrl}}', x: 440, y: 200, w: 260, h: 104 },
    { id: 'console', kind: 'net:server', label: 'Okta Admin Console', sublabel: 'Admin App Policy · IP binding', x: 860, y: 200, w: 250, h: 104 },
  ],
  edges: [
    { id: 'signin', from: 'admins', to: 'okta', kind: 'net:flow', route: 'straight', text: 'sign in' },
    { id: 'access', from: 'okta', to: 'console', kind: 'net:flow', route: 'straight', text: 'phishing-resistant' },
    { id: 'stepup', from: 'console', to: 'admins', kind: 'net:flow', fromSide: 'bottom', toSide: 'bottom', route: [[985, 400], [155, 400]], text: 'protected action: authenticate again', hidden: true },
  ],
  steps: [
    { id: 'policy', title: 'A phishing-resistant factor every time', caption: 'The Admin App Policy rule asks for two factor types with a phishing-resistant possession factor, so a stolen password plus an SMS code isn’t enough.', actions: [{ do: 'packet', edge: 'signin', label: 'passkey' }, { do: 'packet', edge: 'access', label: 'allowed', at: 700 }, { do: 'badge', target: 'console', text: 'signed in', tone: 'ok', sticky: true, at: 900 }] },
    { id: 'protected', title: 'Critical changes prompt again', caption: 'Assigning the super admin role, editing sign-in policies or creating an API token asks the admin to authenticate again.', actions: [{ do: 'show', target: ['stepup'] }, { do: 'packet', edge: 'stepup', label: 're-authenticate', colour: 'amber' }] },
    { id: 'binding', title: 'Sessions stay where they started', caption: 'IP binding signs the admin out if the session’s IP address changes, and logs it in the System Log.', actions: [{ do: 'badge', target: 'console', text: 'IP bound', tone: 'ok' }] },
  ],
  related: { walkthroughs: ['passkeys-webauthn'] },
}
