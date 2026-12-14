import type { Scene } from '../../walkthroughs/types'

/** G5 SSO: Zoom users on the associated domain go through Entra; an exempted admin keeps a password route. Azure icons + generic nodes. */
export const zoomSsoScene: Scene = {
  slug: 'guide-zoom-sso',
  title: 'Zoom single sign-on with Entra',
  summary: 'A user on the associated domain opens the Zoom vanity URL and is sent to Microsoft Entra, which posts a signed SAML response to the /saml/SSO address. Zoom maps their email and name from the claims. An admin exempted from enforced SSO can still sign in at admin.zoom.us.',
  category: 'identity-security',
  notation: 'azure',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'user', kind: 'azure:users', label: 'Pilot user', sublabel: '{{pilotGroup}} · {{domain}}', x: 40, y: 200, w: 240, h: 104 },
    { id: 'zoom', kind: 'net:server', label: 'Zoom', sublabel: '{{vanity}}.zoom.us', x: 440, y: 200, w: 260, h: 104 },
    { id: 'entra', kind: 'azure:enterprise-apps', label: 'Microsoft Entra ID', sublabel: 'Zoom app', x: 860, y: 200, w: 250, h: 104 },
    { id: 'admins', kind: 'azure:users', label: 'Exempted admin', sublabel: 'admin.zoom.us · password', x: 440, y: 30, w: 260, h: 104, hidden: true },
  ],
  edges: [
    { id: 'open', from: 'user', to: 'zoom', kind: 'net:flow', route: 'straight', text: 'vanity URL' },
    { id: 'redirect', from: 'zoom', to: 'entra', kind: 'net:flow', route: 'straight', text: 'Sign-in page URL' },
    { id: 'post', from: 'entra', to: 'zoom', kind: 'net:flow', fromSide: 'bottom', toSide: 'bottom', route: [[985, 380], [570, 380]], text: '/saml/SSO', hidden: true },
    { id: 'direct', from: 'admins', to: 'zoom', kind: 'net:link', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
  ],
  steps: [
    { id: 'redirect', title: 'Zoom sends the user to Entra', caption: 'Signing in on the vanity URL with SSO redirects to the Microsoft Entra Login URL.', actions: [{ do: 'packet', edge: 'open', label: 'GET' }, { do: 'packet', edge: 'redirect', label: 'SAML request', at: 700 }] },
    { id: 'respond', title: 'Entra posts a signed response', caption: 'Entra posts its response to /saml/SSO; Zoom checks the certificate and issuer, then maps email and name from the claims.', actions: [{ do: 'show', target: ['post'] }, { do: 'packet', edge: 'post', label: 'SAML response', colour: 'lime' }, { do: 'badge', target: 'zoom', text: 'signed in', tone: 'ok', sticky: true, at: 900 }] },
    { id: 'exempt', title: 'An exempted admin keeps a way in', caption: 'With SSO required for the domain, an admin exempted from enforcement can still sign in at admin.zoom.us to fix a broken set-up.', actions: [{ do: 'show', target: ['admins', 'direct'] }, { do: 'badge', target: 'admins', text: 'way back in', tone: 'ok' }] },
  ],
  related: { walkthroughs: ['saml-single-sign-on'] },
}
