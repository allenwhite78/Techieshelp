import type { Scene } from '../../walkthroughs/types'

/** G5 SSO: GitHub Enterprise Cloud organisation members link and then use an Entra identity; enforcement comes last. Azure icons + generic nodes. */
export const githubSsoScene: Scene = {
  slug: 'guide-github-sso',
  title: 'GitHub Enterprise Cloud SAML SSO with Entra',
  summary: 'A member opens the organisation on GitHub and is sent to its /sso URL, then to Microsoft Entra. Entra signs a SAML response with SHA-256 and posts it to the organisation’s /saml/consume URL, linking the member’s identity. Once everyone has linked, the owner requires SAML SSO.',
  category: 'identity-security',
  notation: 'azure',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'user', kind: 'azure:users', label: 'Member', sublabel: '{{devGroup}}', x: 40, y: 200, w: 230, h: 104 },
    { id: 'github', kind: 'net:server', label: 'GitHub organisation', sublabel: 'github.com/orgs/{{org}}', x: 440, y: 200, w: 270, h: 104 },
    { id: 'entra', kind: 'azure:enterprise-apps', label: 'Microsoft Entra ID', sublabel: 'GitHub Enterprise Cloud app', x: 860, y: 200, w: 250, h: 104 },
  ],
  edges: [
    { id: 'open', from: 'user', to: 'github', kind: 'net:flow', route: 'straight', text: '/sso' },
    { id: 'redirect', from: 'github', to: 'entra', kind: 'net:flow', route: 'straight', text: 'Login URL' },
    { id: 'post', from: 'entra', to: 'github', kind: 'net:flow', fromSide: 'bottom', toSide: 'bottom', route: [[985, 380], [575, 380]], text: '/saml/consume', hidden: true },
  ],
  steps: [
    { id: 'redirect', title: 'GitHub sends the member to Entra', caption: 'With SAML enabled, the organisation’s /sso URL redirects the member to the Microsoft Entra Login URL.', actions: [{ do: 'packet', edge: 'open', label: 'GET' }, { do: 'packet', edge: 'redirect', label: 'SAML request', at: 700 }] },
    { id: 'link', title: 'A signed response links their identity', caption: 'Entra posts an RSA-SHA256 signed response to /saml/consume and GitHub links the member’s account to their Entra identity.', actions: [{ do: 'show', target: ['post'] }, { do: 'packet', edge: 'post', label: 'SAML response', colour: 'lime' }, { do: 'badge', target: 'github', text: 'identity linked', tone: 'ok', sticky: true, at: 900 }] },
    { id: 'enforce', title: 'Enforce once everyone has linked', caption: 'Requiring SAML SSO removes members without a linked identity, so the owner ticks it last, with recovery codes stored safely.', actions: [{ do: 'badge', target: 'github', text: 'SSO required', tone: 'warn' }] },
  ],
  related: { walkthroughs: ['saml-single-sign-on'] },
}
