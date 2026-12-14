import type { Scene } from '../../walkthroughs/types'

/** G5 SSO: Slack members sign in through Entra; workspace owners can still use email and password. Azure icons + generic nodes. */
export const slackSsoScene: Scene = {
  slug: 'guide-slack-sso',
  title: 'Slack single sign-on with Entra',
  summary: 'A member opens the workspace and chooses single sign-on. Slack sends them to Microsoft Entra, which posts a signed SAML response to the workspace’s /sso/saml URL. Workspace owners can still sign in with email and password if Entra has a problem.',
  category: 'identity-security',
  notation: 'azure',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'user', kind: 'azure:users', label: 'Member', sublabel: '{{pilotGroup}}', x: 40, y: 200, w: 230, h: 104 },
    { id: 'slack', kind: 'net:server', label: 'Slack workspace', sublabel: '{{workspace}}.slack.com', x: 440, y: 200, w: 260, h: 104 },
    { id: 'entra', kind: 'azure:enterprise-apps', label: 'Microsoft Entra ID', sublabel: 'Slack app', x: 860, y: 200, w: 250, h: 104 },
    { id: 'owners', kind: 'azure:users', label: 'Workspace owners', sublabel: 'email + password bypass', x: 440, y: 30, w: 260, h: 104, hidden: true },
  ],
  edges: [
    { id: 'open', from: 'user', to: 'slack', kind: 'net:flow', route: 'straight', text: 'sign in with SSO' },
    { id: 'redirect', from: 'slack', to: 'entra', kind: 'net:flow', route: 'straight', text: 'SAML 2.0 endpoint' },
    { id: 'post', from: 'entra', to: 'slack', kind: 'net:flow', fromSide: 'bottom', toSide: 'bottom', route: [[985, 380], [570, 380]], text: '/sso/saml', hidden: true },
    { id: 'direct', from: 'owners', to: 'slack', kind: 'net:link', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
  ],
  steps: [
    { id: 'redirect', title: 'Slack sends the member to Entra', caption: 'Choosing single sign-on redirects to the Microsoft Entra Login URL configured in Slack.', actions: [{ do: 'packet', edge: 'open', label: 'GET' }, { do: 'packet', edge: 'redirect', label: 'SAML request', at: 700 }] },
    { id: 'respond', title: 'Entra posts a signed response', caption: 'After sign-in and MFA, Entra posts its SAML response to the workspace’s /sso/saml URL and Slack signs the member in.', actions: [{ do: 'show', target: ['post'] }, { do: 'packet', edge: 'post', label: 'SAML response', colour: 'lime' }, { do: 'badge', target: 'slack', text: 'signed in', tone: 'ok', sticky: true, at: 900 }] },
    { id: 'owners', title: 'Owners keep a password route', caption: 'Workspace owners can bypass SSO with email and password, so they can change the SSO setting if Entra fails.', actions: [{ do: 'show', target: ['owners', 'direct'] }, { do: 'badge', target: 'owners', text: 'way back in', tone: 'ok' }] },
  ],
  related: { walkthroughs: ['saml-single-sign-on'] },
}
