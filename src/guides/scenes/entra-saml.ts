import type { Scene } from '../../walkthroughs/types'

/** G2 SAML SSO: an assigned user opens the app, is sent to Entra, and returns with a signed SAML response the app trusts. Azure icons + generic nodes. */
export const entraSamlScene: Scene = {
  slug: 'guide-entra-saml',
  title: 'SAML single sign-on',
  summary: 'An assigned user opens the application, which sends them to the Microsoft Entra Login URL. Entra checks they’re assigned, signs a SAML response with its certificate and posts it to the app’s Reply URL. The app trusts it because it holds the same certificate and identifier.',
  category: 'identity-security',
  notation: 'azure',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'users', kind: 'azure:users', label: '{{groupName}}', sublabel: 'assigned', x: 40, y: 200, w: 230, h: 104 },
    { id: 'app', kind: 'net:server', label: '{{appName}}', sublabel: '{{entityId}}', x: 440, y: 200, w: 250, h: 104 },
    { id: 'entra', kind: 'azure:enterprise-apps', label: 'Microsoft Entra ID', sublabel: 'Assignment required: Yes', x: 860, y: 200, w: 250, h: 104 },
    { id: 'cert', kind: 'net:server', label: 'Signing certificate', sublabel: '3 years · alerts 60/30/7 days', x: 860, y: 30, w: 250, h: 104, hidden: true },
  ],
  edges: [
    { id: 'open', from: 'users', to: 'app', kind: 'net:flow', route: 'straight', text: 'open app' },
    { id: 'redirect', from: 'app', to: 'entra', kind: 'net:flow', route: 'straight', text: 'Login URL' },
    { id: 'post', from: 'entra', to: 'app', kind: 'net:flow', fromSide: 'bottom', toSide: 'bottom', route: [[985, 380], [565, 380]], text: 'Reply URL', hidden: true },
    { id: 'signs', from: 'cert', to: 'entra', kind: 'net:link', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
  ],
  steps: [
    { id: 'redirect', title: 'The app sends people to Entra', caption: 'Opening {{appName}} redirects to the Microsoft Entra Login URL.', actions: [{ do: 'packet', edge: 'open', label: 'GET' }, { do: 'packet', edge: 'redirect', label: 'SAML request', at: 700 }] },
    { id: 'check', title: 'Entra checks assignment', caption: 'Only members of {{groupName}} get through; everyone else is refused.', actions: [{ do: 'badge', target: 'entra', text: 'assigned ✓', tone: 'ok' }] },
    { id: 'respond', title: 'A signed response goes back', caption: 'Entra signs the SAML response with its certificate and posts it to the Reply URL; the app trusts it and signs the user in.', actions: [{ do: 'show', target: ['cert', 'signs', 'post'] }, { do: 'packet', edge: 'post', label: 'SAML response', colour: 'lime' }, { do: 'badge', target: 'app', text: 'signed in', tone: 'ok', sticky: true, at: 900 }] },
  ],
  related: { walkthroughs: ['saml-single-sign-on'] },
}
