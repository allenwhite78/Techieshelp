import type { Scene } from '../types'

/**
 * No. 80 (handoff part 2 §3.3): Amazon Route 53 routing policies. DNS answers rather than proxies; health checks;
 * failover to a static S3 site; latency-based routing between two Regions; weighted records for a canary; combining
 * policies with alias records; the other policies. Official AWS Architecture Icons; names are fictional and the
 * TTL is illustrative.
 */
const N = { w: 160, h: 110 }
export const awsRoute53RoutingPolicies: Scene = {
  slug: 'aws-route53-routing-policies',
  title: 'Route 53 routing policies',
  summary: 'How Amazon Route 53 decides which address to give out: health checks, failover to a backup site, latency-based routing between Regions, weighted records for a canary release, and why DNS TTLs slow every change.',
  category: 'cloud-infrastructure',
  notation: 'aws',
  canvas: { w: 1200, h: 680 },
  groups: [
    { id: 'lon', kind: 'aws:grp-region', label: 'eu-west-2 (London)', x: 760, y: 20, w: 420, h: 190 },
    { id: 'va', kind: 'aws:grp-region', label: 'us-east-1 (N. Virginia)', x: 760, y: 240, w: 420, h: 190 },
    { id: 'dr', kind: 'aws:grp-region', label: 'Backup', x: 760, y: 460, w: 420, h: 200 },
  ],
  nodes: [
    { id: 'user', kind: 'aws:client', label: 'Visitor’s resolver', sublabel: 'caches answers for the TTL', x: 30, y: 260, w: 180, h: 110 },
    { id: 'r53', kind: 'aws:route53', label: 'app.contoso.com', x: 340, y: 260, ...N },
    { id: 'hc', kind: 'aws:route53', label: 'Health checks', x: 340, y: 500, ...N, hidden: true },
    { id: 'alb1', kind: 'aws:alb', label: 'London site', x: 890, y: 60, ...N },
    { id: 'alb2', kind: 'aws:alb', label: 'Virginia site', x: 890, y: 280, ...N, hidden: true },
    { id: 's3', kind: 'aws:s3', label: '“We’ll be back soon” page', x: 890, y: 510, ...N, hidden: true },
  ],
  edges: [
    { id: 'u-r', from: 'user', to: 'r53', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'r-1', from: 'r53', to: 'alb1', kind: 'net:flow', fromSide: 'top', toSide: 'left' },
    { id: 'r-2', from: 'r53', to: 'alb2', kind: 'net:flow', fromSide: 'right', toSide: 'left', hidden: true },
    { id: 'r-s', from: 'r53', to: 's3', kind: 'net:flow', fromSide: 'right', toSide: 'left', offset: [30, 0], hidden: true },
    { id: 'hc-1', from: 'hc', to: 'alb1', kind: 'net:link', fromSide: 'left', toSide: 'bottom', route: [[300, 555], [300, 650], [740, 650], [740, 190], [970, 190]], hidden: true },
  ],
  steps: [
    {
      id: 'dns', title: 'Route 53 answers, it doesn’t forward',
      caption: 'Route 53 is DNS: it answers “which address is app.contoso.com?” and the visitor then connects straight to that address. The answer is cached by resolvers for the record’s TTL, here 60 seconds.',
      actions: [{ do: 'packet', edge: 'u-r', label: 'app.contoso.com?' }, { do: 'packet', edge: 'u-r', label: 'London ALB', reverse: true, colour: 'lime', at: 1100 }],
    },
    {
      id: 'health', title: 'Health checks watch each site',
      caption: 'Route 53 health checkers in several locations request a health page on each endpoint every 30 seconds by default. An endpoint fails when enough checks in a row fail.',
      actions: [{ do: 'show', target: 'hc' }, { do: 'draw', edge: 'hc-1', at: 300 }, { do: 'packet', edge: 'hc-1', label: 'GET /health', at: 600 }, { do: 'badge', target: 'alb1', text: 'Healthy', tone: 'ok', at: 1600 }],
    },
    {
      id: 'failover', title: 'Failover routing',
      caption: 'With failover routing, a primary record points at London and a secondary at a static “back soon” page in S3. Route 53 returns the primary while its health check passes.',
      actions: [{ do: 'show', target: ['dr', 's3'] }, { do: 'draw', edge: 'r-s', at: 300 }, { do: 'packet', edge: 'r-1', label: 'primary', at: 600 }],
    },
    {
      id: 'fail', title: 'London fails',
      caption: 'London’s health check fails, so Route 53 starts answering with the secondary. Visitors move over as their cached answers expire, which is why failover records use short TTLs.',
      actions: [{ do: 'badge', target: 'alb1', text: 'Unhealthy', tone: 'fail' }, { do: 'packet', edge: 'r-s', label: 'secondary', colour: 'amber', at: 800 }, { do: 'badge', target: 's3', text: 'Serving', tone: 'warn', at: 1600 }],
    },
    {
      id: 'latency', title: 'Latency-based routing',
      caption: 'Contoso adds a site in Virginia. With latency records in both Regions, Route 53 answers each visitor with the Region that has had the lowest latency from their network, using AWS’s own measurements.',
      actions: [{ do: 'show', target: ['alb2'] }, { do: 'hide', target: ['dr', 's3', 'r-s'], at: 0 }, { do: 'badge', target: 'alb1', text: 'Healthy', tone: 'ok' }, { do: 'draw', edge: 'r-2', at: 300 }, { do: 'packet', edge: 'r-2', label: 'visitor in New York', at: 700 }, { do: 'packet', edge: 'r-1', label: 'visitor in Paris', at: 700 }],
    },
    {
      id: 'weighted', title: 'Weighted routing for a canary',
      caption: 'Weighted records split answers by ratio. Giving a new version weight 10 and the current one weight 90 sends about 10% of lookups to the new version, which you can raise as confidence grows.',
      actions: [{ do: 'morph', target: 'alb2', to: { label: 'New version (weight 10)' } }, { do: 'morph', target: 'alb1', to: { label: 'Current (weight 90)' } }, { do: 'packet', edge: 'r-1', label: '90%', at: 500 }, { do: 'packet', edge: 'r-2', label: '10%', colour: 'violet', at: 500 }],
    },
    {
      id: 'combine', title: 'Combining policies',
      caption: 'Policies can be layered with alias records, for example latency between Regions with failover inside each. Other policies route by geolocation, geoproximity, the visitor’s IP range, or return several healthy answers.',
      actions: [{ do: 'highlight', target: 'r53', colour: 'cyan', pulse: true }],
    },
  ],
  transcript: 'Amazon Route 53 routing policies and health checks as documented by AWS: failover, latency-based, weighted, geolocation, geoproximity, IP-based and multivalue answer routing, health checks from multiple locations (30-second default interval), alias records, and the effect of TTLs on how quickly clients move. Explained in our own words with official AWS Architecture Icons; Contoso and the TTL are illustrative.',
  related: { tools: ['dns-record-generator', 'ha-dr-planner', 'sla-downtime-calculator'], articles: ['dns-records-explained', 'rpo-rto-disaster-recovery-strategy'], walkthroughs: ['dns-resolution', 'dr-failover-failback', 'aws-cloudfront-s3-oac'] },
}
