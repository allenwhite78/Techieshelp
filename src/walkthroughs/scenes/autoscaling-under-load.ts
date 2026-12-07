import type { Scene } from '../types'

/**
 * Metric-based horizontal autoscaling (for example Azure VM Scale Sets with Azure Monitor autoscale, or AWS
 * Auto Scaling groups): scale-out and scale-in rules on an averaged metric over a time window, instance
 * limits, cooldown, health probes before traffic, and slower scale-in with connection draining.
 */
export const autoscalingUnderLoad: Scene = {
  slug: 'autoscaling-under-load',
  title: 'Autoscaling under load',
  summary: 'How an autoscaling group adds servers when load rises and removes them when it falls: metrics, rules, warm-up, cooldown and safe scale-in.',
  category: 'cloud-infrastructure',
  notation: 'network',
  canvas: { w: 1200, h: 660 },
  groups: [{ id: 'set', kind: 'zone', label: 'Scale set: 2–6', x: 640, y: 20, w: 280, h: 620 }],
  nodes: [
    { id: 'users', kind: 'net:user', label: 'Users', x: 40, y: 270, w: 150, h: 104 },
    { id: 'lb', kind: 'net:load-balancer', label: 'Load balancer', x: 300, y: 270, w: 180, h: 104 },
    { id: 'i1', kind: 'net:server', label: 'web-1', x: 700, y: 50, w: 160, h: 104 },
    { id: 'i2', kind: 'net:server', label: 'web-2', x: 700, y: 200, w: 160, h: 104 },
    { id: 'i3', kind: 'net:server', label: 'web-3', x: 700, y: 350, w: 160, h: 104, hidden: true },
    { id: 'i4', kind: 'net:server', label: 'web-4', x: 700, y: 500, w: 160, h: 104, hidden: true },
    { id: 'mon', kind: 'net:cloud', label: 'Autoscale rules', sublabel: 'CPU > 70% → +2', x: 980, y: 270, w: 190, h: 104 },
  ],
  edges: [
    { id: 'u-lb', from: 'users', to: 'lb', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'lb-1', from: 'lb', to: 'i1', kind: 'net:flow', fromSide: 'right', toSide: 'left', offset: [-36, 0], route: [[560, 286], [560, 102]] },
    { id: 'lb-2', from: 'lb', to: 'i2', kind: 'net:flow', fromSide: 'right', toSide: 'left', offset: [-12, 0], route: [[590, 310], [590, 252]] },
    { id: 'lb-3', from: 'lb', to: 'i3', kind: 'net:flow', fromSide: 'right', toSide: 'left', offset: [12, 0], route: [[590, 334], [590, 402]], hidden: true },
    { id: 'lb-4', from: 'lb', to: 'i4', kind: 'net:flow', fromSide: 'right', toSide: 'left', offset: [36, 0], route: [[560, 358], [560, 552]], hidden: true },
    { id: 'metrics', from: 'i2', to: 'mon', kind: 'net:flow', fromSide: 'right', toSide: 'left', offset: [0, -30], route: [[940, 252], [940, 292]] },
    { id: 'scale', from: 'mon', to: 'i3', kind: 'net:flow', fromSide: 'bottom', toSide: 'right', offset: [-30, 0], route: [[1045, 402]], hidden: true },
  ],
  steps: [
    {
      id: 'baseline', title: 'Quiet time: two servers',
      caption: 'The web tier runs as a scale set of identical servers behind a load balancer. Overnight two are enough, and the set never goes below that minimum, so one failure doesn’t take the site down.',
      actions: [{ do: 'packet', edge: 'u-lb', label: 'light load' }, { do: 'packet', edge: 'lb-1', at: 1100 }, { do: 'packet', edge: 'lb-2', at: 1100 }],
    },
    {
      id: 'load', title: 'Load rises',
      caption: 'At 9am traffic jumps. Both servers get busier and their average CPU climbs to 85%. Each server reports metrics every minute or so to the monitoring service that evaluates the autoscale rules.',
      actions: [
        { do: 'packet', edge: 'u-lb', label: 'requests', count: 4 }, { do: 'packet', edge: 'lb-1', count: 3, at: 1100 }, { do: 'packet', edge: 'lb-2', count: 3, at: 1100 },
        { do: 'badge', target: 'i1', text: 'CPU 85%', tone: 'warn', sticky: true, at: 1500 }, { do: 'badge', target: 'i2', text: 'CPU 85%', tone: 'warn', sticky: true, at: 1500 },
        { do: 'packet', edge: 'metrics', label: 'CPU 85%', colour: 'amber', at: 2600 },
      ],
    },
    {
      id: 'rule', title: 'The scale-out rule fires',
      caption: 'The rule says: if average CPU stays above 70% for 5 minutes, add two servers. Averaging over a window stops a brief spike from triggering a scale-out. The maximum of six caps the cost.',
      actions: [{ do: 'highlight', target: 'mon', pulse: true }, { do: 'badge', target: 'mon', text: 'Scale out +2', tone: 'ok', at: 600 }],
    },
    {
      id: 'boot', title: 'New servers take time to be ready',
      caption: 'Two new servers are created from the same image, boot and start the app. That can take several minutes, so scale on early signals and keep some headroom rather than waiting until servers are already overloaded.',
      actions: [
        { do: 'draw', edge: 'scale' }, { do: 'packet', edge: 'scale', label: 'create', at: 300 },
        { do: 'show', target: ['i3', 'i4'], at: 1400 }, { do: 'badge', target: 'i3', text: 'Starting', tone: 'warn', at: 1500 }, { do: 'badge', target: 'i4', text: 'Starting', tone: 'warn', at: 1500 },
      ],
    },
    {
      id: 'join', title: 'Healthy, then in rotation',
      caption: 'The load balancer only sends traffic to a new server once it passes its health probe. Now four servers share the load and average CPU falls to about 45%.',
      actions: [
        { do: 'draw', edge: 'lb-3' }, { do: 'draw', edge: 'lb-4', at: 200 },
        { do: 'packet', edge: 'lb-3', label: 'probe', at: 400 }, { do: 'packet', edge: 'lb-4', label: 'probe', at: 400 },
        { do: 'badge', target: 'i1', text: 'CPU 45%', tone: 'ok', sticky: true, at: 1900 }, { do: 'badge', target: 'i2', text: 'CPU 45%', tone: 'ok', sticky: true, at: 1900 },
        { do: 'badge', target: 'i3', text: 'CPU 45%', tone: 'ok', sticky: true, at: 1900 }, { do: 'badge', target: 'i4', text: 'CPU 45%', tone: 'ok', sticky: true, at: 1900 },
      ],
    },
    {
      id: 'cooldown', title: 'Cooldown',
      caption: 'After scaling, the rules wait for a cooldown period before acting again. That gives the new servers time to absorb load and the metrics time to settle, so the set doesn’t keep adding or removing servers.',
      actions: [{ do: 'badge', target: 'mon', text: 'Cooldown 5 min', tone: 'warn' }, { do: 'packet', edge: 'u-lb', label: 'requests', count: 4, at: 300 }],
    },
    {
      id: 'scale-in', title: 'Scaling in, carefully',
      caption: 'In the evening CPU drops below 30% for 10 minutes, so the scale-in rule removes one server at a time. The load balancer drains it first so open requests finish. Scale in slower than you scale out.',
      actions: [
        { do: 'badge', target: 'i4', text: 'Draining', tone: 'warn', sticky: true },
        { do: 'hide', target: ['i4', 'lb-4'], at: 2200 },
        { do: 'badge', target: 'mon', text: 'CPU < 30% → −1', tone: 'ok', at: 300 },
      ],
    },
    {
      id: 'design', title: 'What makes autoscaling work',
      caption: 'Servers must be stateless and identical, so any can be added or removed. Scale on the metric that actually limits you, such as requests per server or queue length, and use scheduled scaling for peaks you can predict.',
      actions: [{ do: 'highlight', target: ['i1', 'i2', 'i3'], colour: 'lime' }],
    },
  ],
  related: { tools: ['cidr-subnet-planner'], articles: ['latency-and-tcp-throughput'], walkthroughs: ['load-balancer-backend-choice', 'kubernetes-service-request'] },
}
