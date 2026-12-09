import type { Scene } from '../types'

/**
 * No. 128 (handoff part 2 §3.8): mTLS in a service mesh. A mesh CA issuing short-lived workload certificates with
 * SPIFFE identities, proxies doing mutual TLS without app changes, strict mode refusing plaintext, authorisation by
 * workload identity, automatic rotation, and sidecar vs sidecarless (ambient) data planes. Names are fictional.
 */
export const serviceMeshMtls: Scene = {
  slug: 'service-mesh-mtls',
  title: 'mTLS in a service mesh',
  summary: 'How a service mesh encrypts and authenticates every call between services: workload certificates from the mesh’s CA, proxies doing mutual TLS, policies based on service identity rather than IP address, and automatic rotation.',
  category: 'identity-security',
  notation: 'archimate',
  canvas: { w: 1200, h: 620 },
  groups: [
    { id: 'pa', kind: 'archimate:grouping', label: 'Pod: frontend', x: 20, y: 200, w: 400, h: 200 },
    { id: 'pb', kind: 'archimate:grouping', label: 'Pod: orders', x: 780, y: 200, w: 400, h: 200 },
  ],
  nodes: [
    { id: 'ca', kind: 'archimate:application-component', label: 'Mesh certificate authority', sublabel: 'control plane', x: 480, y: 20, w: 240, h: 90 },
    { id: 'appa', kind: 'archimate:application-component', label: 'frontend app', sublabel: 'plain HTTP to localhost', x: 40, y: 260, w: 170, h: 90 },
    { id: 'proxya', kind: 'archimate:system-software', label: 'Proxy', sublabel: 'cert: ns/shop/sa/frontend', x: 230, y: 260, w: 170, h: 90 },
    { id: 'proxyb', kind: 'archimate:system-software', label: 'Proxy', sublabel: 'cert: ns/shop/sa/orders', x: 800, y: 260, w: 170, h: 90 },
    { id: 'appb', kind: 'archimate:application-component', label: 'orders app', x: 990, y: 260, w: 170, h: 90 },
    { id: 'pol', kind: 'archimate:constraint', label: 'Allow: only frontend’s identity may call orders', x: 780, y: 550, w: 400, h: 60, hidden: true },
    { id: 'rogue', kind: 'archimate:device', label: 'Rogue pod', sublabel: 'no mesh certificate', x: 480, y: 470, w: 240, h: 90, hidden: true },
  ],
  edges: [
    { id: 'a-pa', from: 'appa', to: 'proxya', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'pa-pb', from: 'proxya', to: 'proxyb', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'mutual TLS' },
    { id: 'pb-b', from: 'proxyb', to: 'appb', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'ca-a', from: 'ca', to: 'proxya', kind: 'archimate:flow', fromSide: 'left', toSide: 'top', hidden: true },
    { id: 'ca-b', from: 'ca', to: 'proxyb', kind: 'archimate:flow', fromSide: 'right', toSide: 'top', hidden: true },
    { id: 'r-pb', from: 'rogue', to: 'proxyb', kind: 'archimate:flow', fromSide: 'right', toSide: 'bottom', text: 'plaintext', hidden: true },
  ],
  steps: [
    {
      id: 'problem', title: 'Inside the network isn’t safe',
      caption: 'Traffic between services in a cluster is often unencrypted and trusted because of where it comes from. Anyone who gets a foothold inside can read it or call services directly.',
      actions: [{ do: 'packet', edge: 'pa-pb', label: 'plain HTTP?', colour: 'rose' }],
    },
    {
      id: 'identity', title: 'Every workload gets an identity',
      caption: 'The mesh’s control plane runs a certificate authority. It gives each workload a certificate naming its identity, in SPIFFE form, such as spiffe://cluster.local/ns/shop/sa/frontend, from its Kubernetes service account.',
      actions: [{ do: 'draw', edge: 'ca-a' }, { do: 'draw', edge: 'ca-b' }, { do: 'packet', edge: 'ca-a', label: 'certificate', colour: 'violet', at: 300 }, { do: 'packet', edge: 'ca-b', label: 'certificate', colour: 'violet', at: 300 }],
    },
    {
      id: 'proxy', title: 'Proxies do the TLS',
      caption: 'The frontend app sends ordinary HTTP. Its proxy, a sidecar in the pod or a per-node proxy in sidecarless modes, intercepts the call. The app code doesn’t change at all.',
      actions: [{ do: 'packet', edge: 'a-pa', label: 'HTTP' }],
    },
    {
      id: 'mtls', title: 'Mutual TLS between proxies',
      caption: 'The two proxies run a TLS handshake where both sides present certificates. Each checks the other was issued by the mesh CA, then traffic is encrypted end to end between them.',
      actions: [{ do: 'packet', edge: 'pa-pb', label: 'both certs checked', colour: 'lime' }, { do: 'packet', edge: 'pb-b', label: 'HTTP', at: 1000 }],
    },
    {
      id: 'authz', title: 'Authorise by identity',
      caption: 'An authorisation policy says only the frontend’s identity may call orders. It doesn’t depend on IP addresses, which change as pods come and go.',
      actions: [{ do: 'show', target: 'pol' }, { do: 'badge', target: 'proxyb', text: 'frontend: allowed', tone: 'ok', at: 500 }],
    },
    {
      id: 'strict', title: 'Strict mode refuses plaintext',
      caption: 'In strict mode, the orders proxy only accepts mutual TLS. A pod outside the mesh, with no certificate, can’t connect even if it knows the address.',
      actions: [{ do: 'show', target: ['rogue', 'r-pb'] }, { do: 'packet', edge: 'r-pb', label: 'plaintext', colour: 'rose', at: 400 }, { do: 'badge', target: 'rogue', text: 'Refused', tone: 'ok', at: 1200 }],
    },
    {
      id: 'rotate', title: 'Rotation without anyone noticing',
      caption: 'Workload certificates are short-lived, typically hours, and the mesh renews them automatically before they expire. Nobody manages these certificates by hand.',
      actions: [{ do: 'packet', edge: 'ca-a', label: 'renew', colour: 'violet' }, { do: 'packet', edge: 'ca-b', label: 'renew', colour: 'violet' }],
    },
  ],
  transcript: 'Service mesh mutual TLS as documented by Istio and the SPIFFE project: a control-plane certificate authority issuing short-lived workload certificates with SPIFFE IDs derived from Kubernetes service accounts, sidecar and sidecarless (ambient) proxies, mutual TLS between proxies, strict mode, identity-based authorisation policies and automatic certificate rotation. Explained in our own words; names are fictional.',
  related: { tools: ['kubernetes-yaml-generator', 'tls-config-generator'], articles: ['production-ready-kubernetes-yaml', 'tls-configuration-best-practice'], walkthroughs: ['tls-13-handshake', 'aks-ingress-to-pod', 'zero-trust-request-path'] },
}
