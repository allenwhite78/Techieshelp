import type { Scene } from '../../walkthroughs/types'

/** G5 SSO: Atlassian Cloud users on verified domains in an enforcing policy go through Entra; an admin on an unverified domain doesn't. Azure icons + generic nodes. */
export const atlassianSsoScene: Scene = {
  slug: 'guide-atlassian-sso',
  title: 'Atlassian Cloud single sign-on with Entra',
  summary: 'A pilot user on a verified domain opens Jira. Their authentication policy enforces single sign-on, so Atlassian sends them to Microsoft Entra, which posts a signed SAML response naming their email to Atlassian’s ACS URL. An admin on an unverified domain isn’t redirected and stays the way back in.',
  category: 'identity-security',
  notation: 'azure',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'user', kind: 'azure:users', label: 'Pilot user', sublabel: '{{pilotGroup}} · {{domain}}', x: 40, y: 200, w: 240, h: 104 },
    { id: 'atlassian', kind: 'net:server', label: 'Atlassian Cloud', sublabel: 'policy: Enforce single sign-on', x: 440, y: 200, w: 260, h: 104 },
    { id: 'entra', kind: 'azure:enterprise-apps', label: 'Microsoft Entra ID', sublabel: 'Atlassian Cloud app', x: 860, y: 200, w: 250, h: 104 },
    { id: 'backup', kind: 'azure:users', label: 'Backup org admin', sublabel: 'unverified domain · password', x: 440, y: 30, w: 260, h: 104, hidden: true },
  ],
  edges: [
    { id: 'open', from: 'user', to: 'atlassian', kind: 'net:flow', route: 'straight', text: 'open Jira' },
    { id: 'redirect', from: 'atlassian', to: 'entra', kind: 'net:flow', route: 'straight', text: 'IdP SSO URL' },
    { id: 'post', from: 'entra', to: 'atlassian', kind: 'net:flow', fromSide: 'bottom', toSide: 'bottom', route: [[985, 380], [570, 380]], text: 'ACS URL', hidden: true },
    { id: 'direct', from: 'backup', to: 'atlassian', kind: 'net:link', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
  ],
  steps: [
    { id: 'redirect', title: 'The policy sends pilot users to Entra', caption: 'Only accounts on verified domains in a policy that enforces SSO are redirected.', actions: [{ do: 'packet', edge: 'open', label: 'GET' }, { do: 'packet', edge: 'redirect', label: 'SAML request', at: 700 }] },
    { id: 'respond', title: 'Entra answers with their email', caption: 'Entra signs a SAML response naming the user’s email and posts it to Atlassian’s ACS URL.', actions: [{ do: 'show', target: ['post'] }, { do: 'packet', edge: 'post', label: 'SAML response', colour: 'lime' }, { do: 'badge', target: 'atlassian', text: 'signed in', tone: 'ok', sticky: true, at: 900 }] },
    { id: 'backup', title: 'A backup admin keeps a way in', caption: 'An organisation admin on an unverified domain isn’t redirected, so they can turn enforcement off if SAML breaks.', actions: [{ do: 'show', target: ['backup', 'direct'] }, { do: 'badge', target: 'backup', text: 'way back in', tone: 'ok' }] },
  ],
  related: { walkthroughs: ['saml-single-sign-on'] },
}
