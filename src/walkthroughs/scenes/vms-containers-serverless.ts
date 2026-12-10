import type { Scene } from '../types'

/**
 * No. 178 (handoff part 2 §3.11, no. 169): the same order API run three ways: on VMs, in containers on an
 * orchestrator and as serverless functions. What you manage, how it scales and how you pay. Numbers illustrative.
 */
const B = { w: 300, h: 70 }
const X = [40, 450, 860]
export const vmsContainersServerless: Scene = {
  slug: 'vms-containers-serverless',
  title: 'VMs vs containers vs serverless',
  summary: 'One order API deployed three ways: on virtual machines, in containers on Kubernetes and as serverless functions. Compare what you manage, how each scales for a traffic spike, and what you pay when nobody is using it.',
  category: 'cloud-infrastructure',
  notation: 'archimate',
  canvas: { w: 1200, h: 620 },
  groups: [
    { id: 'g-vm', kind: 'archimate:grouping', label: 'Virtual machines', x: 20, y: 30, w: 340, h: 570 },
    { id: 'g-ct', kind: 'archimate:grouping', label: 'Containers', x: 430, y: 30, w: 340, h: 570, hidden: true },
    { id: 'g-fn', kind: 'archimate:grouping', label: 'Serverless functions', x: 840, y: 30, w: 340, h: 570, hidden: true },
  ],
  nodes: [
    { id: 'vm-app', kind: 'archimate:application-component', label: 'Order API', sublabel: 'installed on the VM', x: X[0], y: 80, ...B },
    { id: 'vm-rt', kind: 'archimate:system-software', label: 'Runtime and OS', sublabel: 'you patch both', x: X[0], y: 170, ...B },
    { id: 'vm-host', kind: 'archimate:node', label: '2 VMs behind a load balancer', sublabel: 'always on', x: X[0], y: 260, ...B },
    { id: 'vm-scale', kind: 'archimate:technology-process', label: 'Scale', sublabel: 'add VMs in minutes', x: X[0], y: 390, ...B, hidden: true },
    { id: 'vm-pay', kind: 'archimate:business-object', label: 'Pay', sublabel: 'per VM-hour, idle or busy', x: X[0], y: 500, ...B, hidden: true },
    { id: 'ct-app', kind: 'archimate:artifact', label: 'Order API image', sublabel: 'app and runtime together', x: X[1], y: 80, ...B, hidden: true },
    { id: 'ct-rt', kind: 'archimate:system-software', label: 'Kubernetes', sublabel: 'you run or rent the cluster', x: X[1], y: 170, ...B, hidden: true },
    { id: 'ct-host', kind: 'archimate:node', label: 'Node pool', sublabel: '3 nodes, 6 pods', x: X[1], y: 260, ...B, hidden: true },
    { id: 'ct-scale', kind: 'archimate:technology-process', label: 'Scale', sublabel: 'add pods in seconds', x: X[1], y: 390, ...B, hidden: true },
    { id: 'ct-pay', kind: 'archimate:business-object', label: 'Pay', sublabel: 'for the nodes, shared by many apps', x: X[1], y: 500, ...B, hidden: true },
    { id: 'fn-app', kind: 'archimate:application-function', label: 'Order functions', sublabel: 'one handler per route', x: X[2], y: 80, ...B, hidden: true },
    { id: 'fn-rt', kind: 'archimate:technology-service', label: 'Function platform', sublabel: 'provider runs OS and runtime', x: X[2], y: 170, ...B, hidden: true },
    { id: 'fn-host', kind: 'archimate:node', label: 'No servers to see', sublabel: 'instances per request', x: X[2], y: 260, ...B, hidden: true },
    { id: 'fn-scale', kind: 'archimate:technology-process', label: 'Scale', sublabel: 'automatic, down to zero', x: X[2], y: 390, ...B, hidden: true },
    { id: 'fn-pay', kind: 'archimate:business-object', label: 'Pay', sublabel: 'per request and duration', x: X[2], y: 500, ...B, hidden: true },
  ],
  edges: [
    { id: 'vm1', from: 'vm-app', to: 'vm-rt', kind: 'archimate:serving', fromSide: 'bottom', toSide: 'top', route: 'straight' },
    { id: 'vm2', from: 'vm-rt', to: 'vm-host', kind: 'archimate:serving', fromSide: 'bottom', toSide: 'top', route: 'straight' },
    { id: 'ct1', from: 'ct-app', to: 'ct-rt', kind: 'archimate:serving', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
    { id: 'ct2', from: 'ct-rt', to: 'ct-host', kind: 'archimate:serving', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
    { id: 'fn1', from: 'fn-app', to: 'fn-rt', kind: 'archimate:serving', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
    { id: 'fn2', from: 'fn-rt', to: 'fn-host', kind: 'archimate:serving', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
  ],
  steps: [
    {
      id: 'vm', title: 'On virtual machines',
      caption: 'The order API is installed on two VMs behind a load balancer. You choose the size, patch the operating system and runtime, and the VMs run all day whether or not anyone orders.',
      actions: [{ do: 'highlight', target: ['vm-rt', 'vm-host'], colour: 'violet' }],
    },
    {
      id: 'ct', title: 'In containers',
      caption: 'The API and its runtime are packed into one image that runs the same everywhere. Kubernetes places six copies, called pods, on a pool of nodes and restarts any that fail.',
      actions: [{ do: 'show', target: ['g-ct', 'ct-app', 'ct-rt', 'ct-host', 'ct1', 'ct2'] }, { do: 'highlight', target: ['ct-rt', 'ct-host'], colour: 'violet' }],
    },
    {
      id: 'fn', title: 'As serverless functions',
      caption: 'Each route is a function. The provider runs the operating system, runtime and servers; you upload code and set memory and a timeout.',
      actions: [{ do: 'show', target: ['g-fn', 'fn-app', 'fn-rt', 'fn-host', 'fn1', 'fn2'] }, { do: 'highlight', target: ['fn-rt', 'fn-host'], colour: 'cyan' }],
    },
    {
      id: 'spike', title: 'A Black Friday spike',
      caption: 'Traffic jumps tenfold. New VMs take minutes to boot, pods start in seconds if the nodes have room, and functions add instances per request, though the first call to a new instance may wait on a cold start.',
      actions: [{ do: 'show', target: ['vm-scale', 'ct-scale', 'fn-scale'] }, { do: 'badge', target: 'vm-scale', text: 'Minutes', tone: 'warn', at: 400 }, { do: 'badge', target: 'ct-scale', text: 'Seconds', tone: 'ok', at: 700 }, { do: 'badge', target: 'fn-scale', text: 'Per request, cold starts', tone: 'ok', at: 1000 }],
    },
    {
      id: 'idle', title: 'Three in the morning',
      caption: 'Overnight there are almost no orders. The VMs still cost the same, the node pool costs what it costs but is shared with other apps, and the functions cost close to nothing.',
      actions: [{ do: 'show', target: ['vm-pay', 'ct-pay', 'fn-pay'] }, { do: 'badge', target: 'vm-pay', text: 'Full price', tone: 'fail', at: 400 }, { do: 'badge', target: 'ct-pay', text: 'Shared', tone: 'warn', at: 700 }, { do: 'badge', target: 'fn-pay', text: 'Near zero', tone: 'ok', at: 1000 }],
    },
    {
      id: 'tradeoffs', title: 'The trade-offs',
      caption: 'Serverless is not always cheapest: steady heavy load can cost more than VMs, and there are limits on run time and local state. VMs suit legacy and licensed software; containers suit many services sharing a platform.',
      actions: [{ do: 'highlight', target: ['vm-host', 'ct-host', 'fn-host'], colour: 'amber' }],
    },
  ],
  transcript: 'Compute models as described in the AWS, Azure and Google Cloud compute decision guides and the Kubernetes documentation, explained in our own words: who manages the operating system and runtime, how each scales, cold starts for functions, and per-hour versus per-request billing. Figures are illustrative.',
  related: { tools: ['cloud-service-selector', 'vm-rightsizing-calculator', 'k8s-cost-estimator'], articles: ['choosing-cloud-compute-aws-azure-gcp', 'kubernetes-cost-allocation-namespaces'], walkthroughs: ['shared-responsibility-model', 'aws-serverless-request', 'kubernetes-service-request'] },
}
