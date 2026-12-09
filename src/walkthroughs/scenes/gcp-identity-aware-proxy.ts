import type { Scene } from '../types'

/**
 * No. 99 (handoff part 2 §3.5): Identity-Aware Proxy and BeyondCorp. An internal app behind an external HTTPS load
 * balancer with IAP, Google sign-in, the IAP-secured Web App User role, context-aware access levels, the signed
 * x-goog-iap-jwt-assertion header, firewall lockdown and TCP forwarding for SSH. ArchiMate (no vendor icons); names
 * are fictional.
 */
export const gcpIdentityAwareProxy: Scene = {
  slug: 'gcp-identity-aware-proxy',
  title: 'Identity-Aware Proxy and BeyondCorp',
  summary: 'How Google Cloud’s Identity-Aware Proxy lets staff reach an internal app without a VPN: sign-in at the load balancer, an IAM role per app, device and location checks, a signed header for the app, and SSH without public IPs.',
  category: 'cloud-infrastructure',
  notation: 'archimate',
  canvas: { w: 1200, h: 620 },
  groups: [{ id: 'vpc', kind: 'archimate:grouping', label: 'VPC: no public IPs on the VMs', x: 820, y: 40, w: 360, h: 540 }],
  nodes: [
    { id: 'user', kind: 'archimate:business-actor', label: 'Priya, on a managed laptop', x: 20, y: 240, w: 200, h: 90 },
    { id: 'lb', kind: 'archimate:technology-service', label: 'External HTTPS load balancer', x: 290, y: 240, w: 210, h: 90 },
    { id: 'iap', kind: 'archimate:application-function', label: 'Identity-Aware Proxy', x: 570, y: 240, w: 200, h: 90 },
    { id: 'idp', kind: 'archimate:application-component', label: 'Google sign-in', sublabel: 'Cloud Identity', x: 570, y: 40, w: 200, h: 90, hidden: true },
    { id: 'acm', kind: 'archimate:constraint', label: 'Access level: managed device, UK', x: 570, y: 450, w: 200, h: 90, hidden: true },
    { id: 'app', kind: 'archimate:node', label: 'Expenses app VMs', x: 890, y: 240, w: 220, h: 90 },
    { id: 'ssh', kind: 'archimate:device', label: 'Admin VM', sublabel: 'SSH via IAP TCP forwarding', x: 890, y: 450, w: 220, h: 90, hidden: true },
  ],
  edges: [
    { id: 'u-lb', from: 'user', to: 'lb', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'lb-iap', from: 'lb', to: 'iap', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'iap-idp', from: 'iap', to: 'idp', kind: 'archimate:flow', fromSide: 'top', toSide: 'bottom', route: 'straight', hidden: true },
    { id: 'iap-acm', from: 'iap', to: 'acm', kind: 'archimate:association', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
    { id: 'iap-app', from: 'iap', to: 'app', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'iap-ssh', from: 'iap', to: 'ssh', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', hidden: true },
  ],
  steps: [
    {
      id: 'idea', title: 'Access by identity, not network',
      caption: 'Google’s BeyondCorp model treats every network as untrusted: access depends on who you are and the state of your device, not on being on the office network or a VPN. IAP applies it to web apps.',
      actions: [{ do: 'highlight', target: 'iap', colour: 'violet' }],
    },
    {
      id: 'request', title: 'The request reaches the load balancer',
      caption: 'Priya opens expenses.contoso.com. It points to an external HTTPS load balancer with IAP turned on for the expenses back end. The VMs themselves have no public IPs.',
      actions: [{ do: 'packet', edge: 'u-lb', label: 'GET /' }, { do: 'packet', edge: 'lb-iap', at: 900 }],
    },
    {
      id: 'signin', title: 'Sign in first',
      caption: 'IAP sees no valid session, so it sends Priya to sign in with her Google identity, here Cloud Identity with MFA. Unauthenticated requests never reach the app.',
      actions: [{ do: 'show', target: 'idp' }, { do: 'draw', edge: 'iap-idp', at: 300 }, { do: 'packet', edge: 'iap-idp', label: 'sign in', at: 600 }, { do: 'badge', target: 'idp', text: 'Signed in with MFA', tone: 'ok', at: 1400 }],
    },
    {
      id: 'role', title: 'Is she allowed this app?',
      caption: 'IAP checks IAM: Priya’s group has the IAP-secured Web App User role on this back end. Other staff can sign in but are refused, so access is set per app, not per network.',
      actions: [{ do: 'badge', target: 'iap', text: 'Role: Web App User', tone: 'ok' }],
    },
    {
      id: 'context', title: 'Device and location checks',
      caption: 'A context-aware access level adds conditions: the request must come from a company-managed device and from the UK. Device details come from Endpoint Verification. Chrome Enterprise Premium adds richer device rules.',
      actions: [{ do: 'show', target: 'acm' }, { do: 'draw', edge: 'iap-acm', at: 300 }, { do: 'badge', target: 'acm', text: 'Conditions met', tone: 'ok', at: 900 }],
    },
    {
      id: 'forward', title: 'Forwarded with a signed header',
      caption: 'IAP forwards the request and adds a signed JWT in the x-goog-iap-jwt-assertion header. The app should verify it, so a request that somehow bypasses IAP is still rejected.',
      actions: [{ do: 'draw', edge: 'iap-app' }, { do: 'packet', edge: 'iap-app', label: 'request + signed JWT', colour: 'lime', at: 300 }],
    },
    {
      id: 'firewall', title: 'Lock the firewall',
      caption: 'Firewall rules let the VMs accept traffic only from Google’s load balancer and health-check ranges (35.191.0.0/16 and 130.211.0.0/22), so nothing else on the internet can reach them.',
      actions: [{ do: 'highlight', target: 'vpc', colour: 'cyan' }],
    },
    {
      id: 'ssh', title: 'SSH without a bastion',
      caption: 'IAP TCP forwarding gives admins SSH or RDP to VMs with no public IP: the connection is tunnelled through IAP, checked with IAM, and the firewall only allows IAP’s range, 35.235.240.0/20.',
      actions: [{ do: 'show', target: 'ssh' }, { do: 'draw', edge: 'iap-ssh', at: 300 }, { do: 'packet', edge: 'iap-ssh', label: 'SSH tunnel', colour: 'violet', at: 600 }],
    },
  ],
  transcript: 'Google Cloud Identity-Aware Proxy and the BeyondCorp model as documented by Google Cloud: IAP on external HTTPS load balancer back ends, sign-in with Google identities, the IAP-secured Web App User role, context-aware access levels with Access Context Manager and Endpoint Verification, the x-goog-iap-jwt-assertion header, firewall rules for 35.191.0.0/16 and 130.211.0.0/22, and TCP forwarding from 35.235.240.0/20. Chrome Enterprise Premium is the current name for BeyondCorp Enterprise. Drawn in ArchiMate rather than vendor icons; names are fictional.',
  related: { tools: ['jwt-decoder', 'conditional-access-planner', 'ssh-config-builder'], articles: ['identity-architecture-oidc-saml-zero-trust', 'decode-jwt-entra-id-claims'], walkthroughs: ['vpn-vs-ztna', 'zero-trust-request-path', 'intune-compliance-conditional-access'] },
}
