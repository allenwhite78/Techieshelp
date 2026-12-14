import type { Scene } from '../../walkthroughs/types'

/** G5 SSO: Google Workspace users in the assigned org unit or group are sent to Entra; super admins still sign in with Google. Azure icons + generic nodes. */
export const googleWorkspaceSsoScene: Scene = {
  slug: 'guide-google-workspace-sso',
  title: 'Google Workspace single sign-on with Entra',
  summary: 'A user in the pilot opens Gmail. Google sees their SSO profile assignment and sends them to the Microsoft Entra sign-in page. Entra signs a SAML response naming their email address and posts it to Google’s ACS URL. Super admins aren’t redirected and keep signing in with Google.',
  category: 'identity-security',
  notation: 'azure',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'user', kind: 'azure:users', label: '{{testUser}}', sublabel: '{{pilotGroup}}', x: 40, y: 200, w: 240, h: 104 },
    { id: 'google', kind: 'net:server', label: 'Google Workspace', sublabel: '{{domain}} · SAML profile', x: 440, y: 200, w: 260, h: 104 },
    { id: 'entra', kind: 'azure:enterprise-apps', label: 'Microsoft Entra ID', sublabel: 'G Suite Connector app', x: 860, y: 200, w: 250, h: 104 },
    { id: 'admins', kind: 'azure:users', label: 'Super admins', sublabel: 'Google password + 2SV', x: 440, y: 30, w: 260, h: 104, hidden: true },
  ],
  edges: [
    { id: 'open', from: 'user', to: 'google', kind: 'net:flow', route: 'straight', text: 'open Gmail' },
    { id: 'redirect', from: 'google', to: 'entra', kind: 'net:flow', route: 'straight', text: 'sign-in page URL' },
    { id: 'post', from: 'entra', to: 'google', kind: 'net:flow', fromSide: 'bottom', toSide: 'bottom', route: [[985, 380], [570, 380]], text: 'ACS URL', hidden: true },
    { id: 'direct', from: 'admins', to: 'google', kind: 'net:link', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
  ],
  steps: [
    { id: 'redirect', title: 'Google sends the pilot to Entra', caption: '{{testUser}} is in {{pilotGroup}}, which is assigned the Entra SAML profile, so Google redirects them to Microsoft.', actions: [{ do: 'packet', edge: 'open', label: 'GET' }, { do: 'packet', edge: 'redirect', label: 'SAML request', at: 700 }] },
    { id: 'respond', title: 'Entra answers with their email', caption: 'After sign-in and MFA, Entra signs a SAML response whose name ID is user.mail and posts it to Google’s ACS URL.', actions: [{ do: 'show', target: ['post'] }, { do: 'packet', edge: 'post', label: 'SAML response', colour: 'lime' }, { do: 'badge', target: 'google', text: 'signed in', tone: 'ok', sticky: true, at: 900 }] },
    { id: 'breakglass', title: 'Super admins stay on Google sign-in', caption: 'Newer SSO profiles never redirect super admins, so they can always get into the Admin console to undo a bad assignment.', actions: [{ do: 'show', target: ['admins', 'direct'] }, { do: 'badge', target: 'admins', text: 'way back in', tone: 'ok' }] },
  ],
  related: { walkthroughs: ['saml-single-sign-on'] },
}
