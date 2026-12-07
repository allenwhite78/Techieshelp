import type { Scene } from '../types'

/**
 * Zero Trust request path after NIST SP 800-207: the policy engine (PE) decides, the policy administrator (PA)
 * acts on the decision and the policy enforcement point (PEP) opens or closes the path to the resource.
 * Decisions are per request and per session, using identity, device and threat signals.
 */
export const zeroTrustRequestPath: Scene = {
  slug: 'zero-trust-request-path',
  title: 'Zero Trust request path',
  summary: 'How a Zero Trust architecture decides each request: an enforcement point in front of every resource, a policy engine fed by identity, device and threat signals, and least-privilege sessions that can be cut at any time.',
  category: 'identity-security',
  notation: 'archimate',
  canvas: { w: 1200, h: 680 },
  groups: [
    { id: 'control', kind: 'archimate:grouping', label: 'Control plane', x: 300, y: 30, w: 560, h: 180 },
    { id: 'data', kind: 'archimate:grouping', label: 'Data plane', x: 300, y: 240, w: 560, h: 420 },
    { id: 'signals', kind: 'archimate:grouping', label: 'Signals', x: 900, y: 30, w: 270, h: 330 },
  ],
  nodes: [
    { id: 'user', kind: 'archimate:business-actor', label: 'Alex (user)', x: 40, y: 110, w: 200, h: 70 },
    { id: 'device', kind: 'archimate:device', label: 'Laptop LT-042', x: 40, y: 310, w: 200, h: 70 },
    { id: 'pa', kind: 'archimate:application-function', label: 'Policy administrator (PA)', x: 330, y: 80, w: 230, h: 90 },
    { id: 'pe', kind: 'archimate:application-function', label: 'Policy engine (PE)', x: 600, y: 80, w: 230, h: 90 },
    { id: 'idp', kind: 'archimate:application-component', label: 'Identity provider', x: 920, y: 70, w: 230, h: 70 },
    { id: 'mdm', kind: 'archimate:application-component', label: 'Device management', x: 920, y: 170, w: 230, h: 70 },
    { id: 'ti', kind: 'archimate:application-component', label: 'Threat intel + logs (SIEM)', x: 920, y: 270, w: 230, h: 70 },
    { id: 'pep', kind: 'archimate:technology-interface', label: 'Policy enforcement point (access proxy)', x: 330, y: 300, w: 230, h: 90 },
    { id: 'app', kind: 'archimate:application-component', label: 'Payroll app', x: 600, y: 430, w: 230, h: 90 },
    { id: 'other', kind: 'archimate:node', label: 'File server FS01', x: 600, y: 560, w: 230, h: 80 },
  ],
  edges: [
    { id: 'uses', from: 'user', to: 'device', kind: 'archimate:association', fromSide: 'bottom', toSide: 'top', route: 'straight' },
    { id: 'req', from: 'device', to: 'pep', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'forward', from: 'pep', to: 'pa', kind: 'archimate:flow', fromSide: 'top', toSide: 'bottom', offset: -25, route: 'straight', hidden: true },
    { id: 'enforce', from: 'pa', to: 'pep', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', offset: 25, route: 'straight', hidden: true },
    { id: 'ask', from: 'pa', to: 'pe', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', offset: -14, route: 'straight', hidden: true },
    { id: 'decide', from: 'pe', to: 'pa', kind: 'archimate:flow', fromSide: 'left', toSide: 'right', offset: 14, route: 'straight', hidden: true },
    { id: 's-idp', from: 'idp', to: 'pe', kind: 'archimate:flow', fromSide: 'left', toSide: 'right', offset: [0, -20], route: 'straight', hidden: true },
    { id: 's-mdm', from: 'mdm', to: 'pe', kind: 'archimate:flow', fromSide: 'left', toSide: 'right', offset: [0, 10], route: [[875, 205], [875, 135]], hidden: true },
    { id: 's-ti', from: 'ti', to: 'pe', kind: 'archimate:flow', fromSide: 'left', toSide: 'bottom', offset: [0, 45], route: [[760, 305]], hidden: true },
    { id: 'session', from: 'pep', to: 'app', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: [[580, 345], [580, 475]], hidden: true },
    { id: 'lateral', from: 'pep', to: 'other', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'left', route: [[445, 600]], hidden: true },
  ],
  steps: [
    {
      id: 'no-trusted-network', title: 'No trusted network',
      caption: 'In Zero Trust, being on the office network or VPN earns nothing. Every request is checked on who is asking, from what device, for what, and how risky it looks right now. The model: verify explicitly, least privilege, assume breach.',
      actions: [{ do: 'highlight', target: ['user', 'device'] }],
    },
    {
      id: 'request', title: 'The request meets an enforcement point',
      caption: 'Alex’s laptop asks for the payroll app. It can’t reach the app directly: a policy enforcement point, such as an identity-aware access proxy, sits in front of it and holds the request.',
      actions: [{ do: 'draw', edge: 'req' }, { do: 'packet', edge: 'req', label: 'request', at: 400 }, { do: 'highlight', target: 'pep', at: 1700 }],
    },
    {
      id: 'ask', title: 'Ask the control plane',
      caption: 'The enforcement point passes the request to the policy administrator, which asks the policy engine for a decision. Decisions live in the control plane; the data plane only carries traffic the control plane has allowed.',
      actions: [
        { do: 'draw', edge: 'forward' }, { do: 'packet', edge: 'forward', label: 'request', at: 300 },
        { do: 'draw', edge: 'ask', at: 1400 }, { do: 'packet', edge: 'ask', label: 'decide?', at: 1700 },
      ],
    },
    {
      id: 'signals', title: 'Weigh the signals',
      caption: 'The policy engine pulls in live signals: Alex signed in with MFA, the laptop is managed and patched, and there are no alerts for this user or device. Policy says what combination of signals each resource needs.',
      actions: [
        { do: 'draw', edge: 's-idp' }, { do: 'packet', edge: 's-idp', label: 'MFA', colour: 'cyan', at: 300 },
        { do: 'draw', edge: 's-mdm', at: 500 }, { do: 'packet', edge: 's-mdm', label: 'compliant', colour: 'cyan', at: 800 },
        { do: 'draw', edge: 's-ti', at: 1000 }, { do: 'packet', edge: 's-ti', label: 'no alerts', colour: 'cyan', at: 1300 },
      ],
    },
    {
      id: 'decide', title: 'Allow just this, for now',
      caption: 'The engine allows access to the payroll app only, for this session, not to the whole network. The administrator tells the enforcement point to open that one path. Least privilege keeps the blast radius small.',
      actions: [
        { do: 'badge', target: 'pe', text: 'Allow: payroll only', tone: 'ok' },
        { do: 'draw', edge: 'decide', at: 400 }, { do: 'packet', edge: 'decide', label: 'allow', colour: 'lime', at: 700 },
        { do: 'draw', edge: 'enforce', at: 1800 }, { do: 'packet', edge: 'enforce', label: 'open path', colour: 'lime', at: 2100 },
      ],
    },
    {
      id: 'session', title: 'A session to one resource',
      caption: 'The enforcement point connects Alex to the payroll app and nothing else. The app sees an authenticated, authorised session; it doesn’t need to trust where on the network the traffic came from.',
      actions: [{ do: 'draw', edge: 'session' }, { do: 'packet', edge: 'session', label: 'session', colour: 'lime', at: 400 }, { do: 'badge', target: 'app', text: 'Session open', tone: 'ok', sticky: true, at: 1700 }],
    },
    {
      id: 'lateral', title: 'Assume breach: no free lateral movement',
      caption: 'If malware on the laptop tries the file server, that is a new request with no matching policy, so the enforcement point refuses it. Without a flat trusted network, one compromised device can’t roam.',
      actions: [{ do: 'draw', edge: 'lateral' }, { do: 'packet', edge: 'lateral', label: 'SMB 445', colour: 'rose', at: 400 }, { do: 'badge', target: 'other', text: 'Denied', tone: 'fail', at: 1700 }],
    },
    {
      id: 'continuous', title: 'Keep checking, cut access when things change',
      caption: 'Trust is re-evaluated during the session. When device management reports the laptop has fallen out of compliance, the engine changes its decision and the enforcement point closes the session straight away.',
      actions: [
        { do: 'packet', edge: 's-mdm', label: 'non-compliant', colour: 'rose' },
        { do: 'packet', edge: 'decide', label: 'revoke', colour: 'rose', at: 1300 },
        { do: 'packet', edge: 'enforce', label: 'close path', colour: 'rose', at: 2400 },
        { do: 'badge', target: 'app', text: 'Session closed', tone: 'warn', sticky: true, at: 3600 },
      ],
    },
  ],
  related: { tools: ['conditional-access-planner'], articles: ['identity-architecture-oidc-saml-zero-trust', 'conditional-access-planning-automation'], walkthroughs: ['conditional-access-evaluation', 'vpn-vs-ztna'] },
}
