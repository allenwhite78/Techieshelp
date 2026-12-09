import type { Scene } from '../types'

/**
 * No. 94 (handoff part 2 §3.4): an AKS request from ingress to pod. A public Azure Load Balancer created for the
 * ingress controller's LoadBalancer Service, the ingress controller routing by host and path, a ClusterIP Service
 * choosing a ready pod, Azure CNI Overlay pod addressing, readiness probes, network policy, and the Gateway API.
 * Official Azure icons; names are fictional and addresses illustrative.
 */
const N = { w: 150, h: 104 }
export const aksIngressToPod: Scene = {
  slug: 'aks-ingress-to-pod',
  title: 'AKS: ingress to pod',
  summary: 'Follow an HTTPS request into Azure Kubernetes Service: the Azure load balancer, the ingress controller routing by host and path, a Service picking a ready pod, how pods get addresses, readiness probes and network policy.',
  category: 'cloud-infrastructure',
  notation: 'azure',
  canvas: { w: 1200, h: 640 },
  groups: [{ id: 'aks', kind: 'azure:aks', label: 'AKS cluster: aks-shop', x: 330, y: 30, w: 850, h: 590 }],
  nodes: [
    { id: 'user', kind: 'azure:users', label: 'Shoppers', x: 20, y: 250, ...N },
    { id: 'lb', kind: 'azure:load-balancer', label: 'Public load balancer', sublabel: '203.0.113.10', x: 360, y: 250, ...N },
    { id: 'ing', kind: 'net:server', label: 'Ingress controller pods', sublabel: 'namespace: ingress', x: 570, y: 250, ...N },
    { id: 'svc', kind: 'net:load-balancer', label: 'Service: basket', sublabel: 'ClusterIP 10.0.142.7', x: 780, y: 250, ...N, hidden: true },
    { id: 'p1', kind: 'net:server', label: 'basket pod 1', sublabel: '10.244.1.12', x: 1000, y: 80, ...N, hidden: true },
    { id: 'p2', kind: 'net:server', label: 'basket pod 2', sublabel: '10.244.2.9', x: 1000, y: 250, ...N, hidden: true },
    { id: 'p3', kind: 'net:server', label: 'basket pod 3', sublabel: 'starting', x: 1000, y: 420, ...N, hidden: true },
    { id: 'cat', kind: 'net:server', label: 'catalogue pods', x: 780, y: 470, ...N, hidden: true },
  ],
  edges: [
    { id: 'u-lb', from: 'user', to: 'lb', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'lb-i', from: 'lb', to: 'ing', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'i-s', from: 'ing', to: 'svc', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: '/basket', hidden: true },
    { id: 's-1', from: 'svc', to: 'p1', kind: 'net:flow', fromSide: 'right', toSide: 'left', hidden: true },
    { id: 's-2', from: 'svc', to: 'p2', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 's-3', from: 'svc', to: 'p3', kind: 'net:flow', fromSide: 'right', toSide: 'left', hidden: true },
    { id: 'i-c', from: 'ing', to: 'cat', kind: 'net:flow', fromSide: 'bottom', toSide: 'left', text: '/products', hidden: true },
  ],
  steps: [
    {
      id: 'lb', title: 'In through an Azure load balancer',
      caption: 'shop.contoso.com resolves to a public IP on an Azure Load Balancer. AKS created it because the ingress controller is exposed by a Kubernetes Service of type LoadBalancer. It spreads connections across the nodes.',
      actions: [{ do: 'packet', edge: 'u-lb', label: 'HTTPS' }, { do: 'packet', edge: 'lb-i', label: 'TCP 443', at: 900 }],
    },
    {
      id: 'ingress', title: 'The ingress controller reads the request',
      caption: 'The ingress controller, such as AKS’s application routing add-on, terminates TLS and matches the host and path against Ingress rules: /basket goes to the basket Service, /products to the catalogue.',
      actions: [{ do: 'show', target: ['svc', 'cat'] }, { do: 'draw', edge: 'i-s', at: 300 }, { do: 'draw', edge: 'i-c', at: 300 }, { do: 'highlight', target: 'ing', colour: 'violet', pulse: true, at: 600 }],
    },
    {
      id: 'service', title: 'A Service is a stable address',
      caption: 'Pods come and go, so the controller sends traffic to a Service. A ClusterIP Service has a fixed virtual IP inside the cluster and a list of endpoints: the ready pods that match its label selector.',
      actions: [{ do: 'show', target: ['p1', 'p2', 'p3'] }, { do: 'draw', edge: 's-1', at: 300 }, { do: 'draw', edge: 's-2', at: 300 }, { do: 'draw', edge: 's-3', at: 300 }, { do: 'packet', edge: 'i-s', label: '/basket', at: 600 }],
    },
    {
      id: 'ready', title: 'Only ready pods get traffic',
      caption: 'Pod 3 has just started and its readiness probe hasn’t passed yet, so it isn’t an endpoint. Traffic goes only to pods 1 and 2 until it is ready.',
      actions: [{ do: 'badge', target: 'p3', text: 'Not ready', tone: 'warn' }, { do: 'packet', edge: 's-2', label: 'request', colour: 'lime', at: 600 }, { do: 'badge', target: 'p2', text: 'Ready', tone: 'ok', at: 1200 }],
    },
    {
      id: 'ips', title: 'Where pod addresses come from',
      caption: 'With Azure CNI Overlay, nodes get addresses from the virtual network and pods get addresses from a separate private range, here 10.244.0.0/16, so pods don’t use up the subnet.',
      actions: [{ do: 'highlight', target: ['p1', 'p2', 'p3'], colour: 'cyan' }],
    },
    {
      id: 'reply', title: 'The response goes back',
      caption: 'The pod answers, and the response returns through the ingress controller and the load balancer. Each hop can be traced, and the controller’s logs show which rule matched.',
      actions: [{ do: 'packet', edge: 's-2', label: 'basket', reverse: true, colour: 'lime' }, { do: 'packet', edge: 'i-s', reverse: true, colour: 'lime', at: 600 }, { do: 'packet', edge: 'u-lb', reverse: true, colour: 'lime', at: 1300 }],
    },
    {
      id: 'netpol', title: 'Network policy limits who can talk',
      caption: 'By default any pod can reach any other. A Kubernetes network policy lets basket pods accept traffic only from the ingress namespace, so a compromised catalogue pod can’t call them directly.',
      actions: [{ do: 'badge', target: 'p1', text: 'Only from ingress', tone: 'ok' }],
    },
    {
      id: 'gateway', title: 'Gateway API and Azure alternatives',
      caption: 'The newer Kubernetes Gateway API describes the same routing with more control. On Azure, Application Gateway for Containers can do this job outside the cluster instead of an in-cluster controller.',
      actions: [{ do: 'highlight', target: ['lb', 'ing'], colour: 'amber' }],
    },
  ],
  transcript: 'Azure Kubernetes Service request flow as documented by Microsoft and Kubernetes: a LoadBalancer Service creating an Azure Load Balancer for an ingress controller (such as the application routing add-on), Ingress host and path rules, ClusterIP Services and endpoints, readiness probes, Azure CNI Overlay pod addressing, Kubernetes network policies, the Gateway API and Application Gateway for Containers. Explained in our own words with official Azure icons; names and addresses are illustrative.',
  related: { tools: ['kubernetes-yaml-generator', 'k8s-cost-estimator', 'load-balancer-health-check-planner'], articles: ['docker-compose-best-practices', 'dockerfile-best-practices'], walkthroughs: ['kubernetes-service-request', 'container-build-deploy', 'azure-front-door-app-gateway'] },
}
