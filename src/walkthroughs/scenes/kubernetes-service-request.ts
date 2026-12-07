import type { Scene } from '../types'

/**
 * Kubernetes: the scheduler binds unscheduled pods to nodes after filtering and scoring; kubelet starts the
 * containers; ready pods are added to the Service's EndpointSlices; kube-proxy (iptables/IPVS) or an eBPF
 * data plane load-balances the ClusterIP to a ready pod. Ingress NGINX was retired in March 2026; Gateway API
 * is the successor to Ingress. Pod and Service CIDRs are illustrative.
 */
export const kubernetesServiceRequest: Scene = {
  slug: 'kubernetes-service-request',
  title: 'Kubernetes: pod scheduling and a Service request',
  summary: 'How Kubernetes places a new pod on a node and adds it to a Service, then how a request travels from the edge of the cluster to one ready pod.',
  category: 'cloud-infrastructure',
  notation: 'network',
  canvas: { w: 1200, h: 680 },
  groups: [
    { id: 'cp', kind: 'zone', label: 'Control plane', x: 400, y: 20, w: 520, h: 150 },
    { id: 'node1', kind: 'zone', label: 'Node 1', x: 700, y: 210, w: 470, h: 210 },
    { id: 'node2', kind: 'zone', label: 'Node 2', x: 700, y: 450, w: 470, h: 210 },
  ],
  nodes: [
    { id: 'api', kind: 'net:server', label: 'API server', x: 440, y: 42, w: 160, h: 104 },
    { id: 'sched', kind: 'net:server', label: 'Scheduler', x: 700, y: 42, w: 160, h: 104 },
    { id: 'user', kind: 'net:user', label: 'User', x: 30, y: 400, w: 120, h: 104 },
    { id: 'ingress', kind: 'net:load-balancer', label: 'Ingress / gateway', x: 200, y: 400, w: 170, h: 104 },
    { id: 'svc', kind: 'net:switch', label: 'Service “web”', sublabel: 'ClusterIP 10.96.0.20', x: 440, y: 400, w: 190, h: 104 },
    { id: 'p1', kind: 'net:server', label: 'web pod 1', sublabel: '10.244.1.5', x: 740, y: 250, w: 150, h: 104 },
    { id: 'p2', kind: 'net:server', label: 'web pod 2', sublabel: '10.244.1.6', x: 960, y: 250, w: 150, h: 104 },
    { id: 'p3', kind: 'net:server', label: 'web pod 3', sublabel: '10.244.2.7', x: 740, y: 500, w: 150, h: 104, hidden: true },
  ],
  edges: [
    { id: 'watch', from: 'api', to: 'sched', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'watch' },
    { id: 'bind', from: 'sched', to: 'p3', kind: 'net:flow', fromSide: 'right', toSide: 'right', route: [[1185, 94], [1185, 552]], hidden: true },
    { id: 'u-in', from: 'user', to: 'ingress', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'in-svc', from: 'ingress', to: 'svc', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 's-1', from: 'svc', to: 'p1', kind: 'net:flow', fromSide: 'right', toSide: 'left', offset: [-20, 0], route: [[670, 432], [670, 302]] },
    { id: 's-2', from: 'svc', to: 'p2', kind: 'net:flow', fromSide: 'right', toSide: 'bottom', route: [[690, 452], [690, 390], [1035, 390]] },
    { id: 's-3', from: 'svc', to: 'p3', kind: 'net:flow', fromSide: 'right', toSide: 'left', offset: [20, 0], route: [[670, 472], [670, 552]], hidden: true },
  ],
  steps: [
    {
      id: 'desired', title: 'Desired state: three replicas',
      caption: 'A Deployment says the web app should run three replicas. Two pods are running on node 1. The control plane notices one is missing and creates a new pod object, which has no node yet.',
      actions: [{ do: 'highlight', target: ['api', 'p1', 'p2'] }, { do: 'badge', target: 'api', text: '2 of 3 running', tone: 'warn' }],
    },
    {
      id: 'schedule', title: 'The scheduler picks a node',
      caption: 'The scheduler watches the API server for unscheduled pods. It rules out nodes without enough CPU and memory or with conflicting rules, scores the rest, and binds the pod to node 2.',
      actions: [{ do: 'packet', edge: 'watch', label: 'new pod' }, { do: 'highlight', target: 'sched', pulse: true, at: 1100 }, { do: 'draw', edge: 'bind', at: 1600 }, { do: 'packet', edge: 'bind', label: 'bind → node 2', at: 1900 }],
    },
    {
      id: 'start', title: 'Kubelet starts the pod',
      caption: 'The kubelet on node 2 sees the pod assigned to it, pulls the container image and starts it with its own pod IP. Only when the readiness probe passes is the pod added to the Service’s endpoints.',
      actions: [{ do: 'show', target: 'p3' }, { do: 'badge', target: 'p3', text: 'Starting', tone: 'warn', at: 400 }, { do: 'badge', target: 'p3', text: 'Ready', tone: 'ok', sticky: true, at: 2000 }, { do: 'draw', edge: 's-3', at: 2100 }],
    },
    {
      id: 'ingress', title: 'A request enters the cluster',
      caption: 'A user’s HTTPS request reaches the ingress controller or gateway, which routes by host name and path to the Service called web. Gateway API is the newer successor to Ingress.',
      actions: [{ do: 'packet', edge: 'u-in', label: 'GET /' }, { do: 'packet', edge: 'in-svc', label: 'to web:80', at: 1100 }],
    },
    {
      id: 'service', title: 'A Service is a stable virtual address',
      caption: 'Pods come and go, but the Service keeps one name and virtual IP. Apps inside the cluster can also reach it by DNS as web.default.svc.cluster.local. No process listens on the ClusterIP itself.',
      actions: [{ do: 'highlight', target: 'svc', pulse: true }, { do: 'badge', target: 'svc', text: '3 ready endpoints', tone: 'ok', at: 500 }],
    },
    {
      id: 'endpoint', title: 'Rules on the node pick a pod',
      caption: 'kube-proxy rules (or an eBPF data plane) on each node rewrite the ClusterIP to one ready pod’s IP, here pod 3 on node 2. Traffic crosses the pod network to that node, and the reply returns the same way.',
      actions: [{ do: 'packet', edge: 's-3', label: '→ 10.244.2.7', colour: 'lime' }, { do: 'packet', edge: 's-3', label: 'reply', colour: 'lime', reverse: true, at: 1500 }],
    },
    {
      id: 'unready', title: 'An unhealthy pod gets no traffic',
      caption: 'If pod 2 fails its readiness probe, it’s removed from the endpoints and new requests go only to pods 1 and 3. If its liveness probe fails too, the kubelet restarts the container.',
      actions: [
        { do: 'badge', target: 'p2', text: 'Not ready', tone: 'fail', sticky: true },
        { do: 'dim', except: ['svc', 'p1', 'p3', 's-1', 's-3', 'user', 'ingress', 'u-in', 'in-svc'], at: 400 },
        { do: 'packet', edge: 's-1', label: 'request', colour: 'lime', at: 900 },
      ],
    },
    {
      id: 'scale', title: 'Scaling changes nothing for clients',
      caption: 'A Horizontal Pod Autoscaler can change the replica count based on load. New pods join the endpoints when ready and old ones leave, while clients keep using the same Service name and IP.',
      actions: [{ do: 'badge', target: 'p2', text: 'Ready', tone: 'ok', sticky: true }, { do: 'highlight', target: ['p1', 'p2', 'p3'], colour: 'lime' }],
    },
  ],
  related: { tools: ['cidr-subnet-planner'], articles: [], walkthroughs: ['load-balancer-backend-choice', 'autoscaling-under-load', 'container-build-deploy'] },
}
