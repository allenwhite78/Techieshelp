import type { Scene } from '../types'

/**
 * Blue/green: two full environments, switch 100% of traffic at once, keep the old one for instant rollback.
 * Canary: send a small share of traffic to the new version, compare metrics with the baseline, then ramp up
 * or abort. Both need backward-compatible database changes (expand/contract).
 */
export const blueGreenVsCanary: Scene = {
  slug: 'blue-green-vs-canary',
  title: 'Blue/green vs canary deployment',
  summary: 'Two ways to release a new version without downtime: switch all traffic between two identical environments, or let a small share of users try it first and ramp up.',
  category: 'cloud-infrastructure',
  notation: 'network',
  canvas: { w: 1200, h: 640 },
  nodes: [
    { id: 'users', kind: 'net:user', label: 'Users', x: 40, y: 270, w: 150, h: 104 },
    { id: 'router', kind: 'net:load-balancer', label: 'Traffic router', x: 330, y: 270, w: 190, h: 104 },
    { id: 'blue', kind: 'net:server', label: 'Blue: v1.4', sublabel: 'current version', x: 800, y: 100, w: 220, h: 104 },
    { id: 'green', kind: 'net:server', label: 'Green: v1.5', sublabel: 'new version', x: 800, y: 440, w: 220, h: 104 },
    { id: 'qa', kind: 'net:client', label: 'Smoke tests', x: 340, y: 500, w: 170, h: 104 },
  ],
  edges: [
    { id: 'in', from: 'users', to: 'router', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'to-blue', from: 'router', to: 'blue', kind: 'net:flow', fromSide: 'right', toSide: 'left', offset: [-20, 0], route: [[640, 302], [640, 152]] },
    { id: 'to-green', from: 'router', to: 'green', kind: 'net:flow', fromSide: 'right', toSide: 'left', offset: [20, -10], route: [[640, 342], [640, 482]] },
    { id: 'test', from: 'qa', to: 'green', kind: 'net:flow', fromSide: 'right', toSide: 'left', offset: [0, 20], route: [[700, 552], [700, 512]], hidden: true },
  ],
  steps: [
    {
      id: 'goal', title: 'Release without downtime, and undo fast',
      caption: 'Version 1.4 is live. Version 1.5 is ready. Both techniques here avoid an outage during the release and make it quick to go back if 1.5 misbehaves. They differ in how much traffic is risked at once.',
      actions: [{ do: 'badge', target: 'router', text: 'Blue 100%', tone: 'ok', sticky: true }, { do: 'packet', edge: 'in', count: 3 }, { do: 'packet', edge: 'to-blue', count: 3, at: 1100 }],
    },
    {
      id: 'green-up', title: 'Blue/green: build a second environment',
      caption: 'Green, a full copy of the production environment, is deployed with v1.5 alongside blue. No users reach it yet, so the team runs smoke tests against it directly.',
      actions: [{ do: 'highlight', target: 'green' }, { do: 'draw', edge: 'test', at: 300 }, { do: 'packet', edge: 'test', label: 'smoke tests', at: 600 }, { do: 'badge', target: 'green', text: 'Tests pass', tone: 'ok', at: 1900 }],
    },
    {
      id: 'switch', title: 'Switch everything at once',
      caption: 'The router moves 100% of traffic from blue to green in one step, by changing the load balancer target or DNS. Blue keeps running, idle, with v1.4 still on it.',
      actions: [
        { do: 'badge', target: 'router', text: 'Green 100%', tone: 'ok', sticky: true },
        { do: 'packet', edge: 'in', count: 3, at: 300 }, { do: 'packet', edge: 'to-green', count: 3, colour: 'lime', at: 1400 },
        { do: 'badge', target: 'blue', text: 'Idle (rollback)', tone: 'warn', sticky: true, at: 1400 },
      ],
    },
    {
      id: 'rollback', title: 'Rollback is just switching back',
      caption: 'If errors spike, flip traffic back to blue and everyone is on v1.4 again within seconds. The costs: twice the capacity during a release, and every user meets a bad release at the same moment.',
      actions: [{ do: 'highlight', target: ['blue', 'router'], colour: 'amber' }],
    },
    {
      id: 'canary', title: 'Canary: start with a few users',
      caption: 'A canary release sends a small share, say 5% of requests, to v1.5 and the rest to v1.4. If v1.5 has a bug, only that 5% of users see it.',
      actions: [
        { do: 'badge', target: 'router', text: 'v1.4 95% · v1.5 5%', tone: 'ok', sticky: true }, { do: 'badge', target: 'blue', text: 'Baseline', tone: 'ok', sticky: true },
        { do: 'packet', edge: 'in', count: 4, at: 300 }, { do: 'packet', edge: 'to-blue', count: 4, at: 1400 }, { do: 'packet', edge: 'to-green', label: '5%', colour: 'amber', at: 1600 },
      ],
    },
    {
      id: 'measure', title: 'Compare the canary with the baseline',
      caption: 'Error rate, latency and key business metrics for the canary are compared with v1.4 over the same period. Automated analysis can decide, so nobody has to stare at dashboards.',
      actions: [{ do: 'badge', target: 'green', text: 'Errors 0.1% = baseline', tone: 'ok' }, { do: 'highlight', target: ['blue', 'green'], pulse: true }],
    },
    {
      id: 'ramp', title: 'Ramp up, or abort',
      caption: 'While metrics stay healthy the share steps up, for example 5%, 25%, 50%, 100%. If the canary gets worse at any step, traffic goes back to v1.4 and only a slice of users were ever affected.',
      actions: [
        { do: 'badge', target: 'router', text: 'v1.5 25% → 50% → 100%', tone: 'ok', sticky: true },
        { do: 'packet', edge: 'to-green', count: 2, colour: 'lime' }, { do: 'packet', edge: 'to-green', count: 4, colour: 'lime', at: 1200 },
      ],
    },
    {
      id: 'choose', title: 'Which to use',
      caption: 'Blue/green is simple and switches instantly, but risks everyone at once. Canary limits the blast radius but needs good metrics and a router that can split traffic. Both need database changes that work with old and new versions.',
      actions: [{ do: 'highlight', target: ['router', 'green'], colour: 'lime' }],
    },
  ],
  related: { tools: [], articles: [], walkthroughs: ['load-balancer-backend-choice', 'container-build-deploy', 'cicd-pipeline-stages'] },
}
