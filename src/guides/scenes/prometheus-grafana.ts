import type { Scene } from '../../walkthroughs/types'

/** Linux wave batch 3: Prometheus scrapes itself and node_exporter on 127.0.0.1, Grafana reads Prometheus, and only Grafana is published, through Caddy. Network notation. */
export const prometheusGrafanaScene: Scene = {
  slug: 'guide-prometheus-grafana',
  title: 'Prometheus, node_exporter and Grafana on one server',
  summary: 'node_exporter reads the host’s metrics and Prometheus scrapes it every 15 seconds, all on 127.0.0.1. Grafana queries Prometheus and draws the dashboards, and Caddy publishes Grafana alone over HTTPS.',
  category: 'networking',
  notation: 'network',
  canvas: { w: 1150, h: 480 },
  groups: [{ id: 'host', kind: 'trust-boundary', label: '{{serverName}} · everything on 127.0.0.1', x: 300, y: 30, w: 820, h: 420 }],
  nodes: [
    { id: 'admin', kind: 'net:user', label: 'IT team', sublabel: 'https://{{grafanaHost}}', x: 30, y: 180, w: 220, h: 104 },
    { id: 'caddy', kind: 'net:firewall', label: 'Caddy', sublabel: ':443 → 127.0.0.1:3000', x: 340, y: 180, w: 180, h: 104 },
    { id: 'grafana', kind: 'net:server', label: 'Grafana', sublabel: '127.0.0.1:3000', x: 580, y: 180, w: 180, h: 104 },
    { id: 'prometheus', kind: 'net:database', label: 'Prometheus', sublabel: '127.0.0.1:9090 · {{retention}}', x: 860, y: 180, w: 220, h: 104 },
    { id: 'node', kind: 'net:server', label: 'node_exporter', sublabel: '127.0.0.1:9100 · /host read-only', x: 860, y: 340, w: 220, h: 104 },
  ],
  edges: [
    { id: 'admin-caddy', from: 'admin', to: 'caddy', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'HTTPS' },
    { id: 'caddy-grafana', from: 'caddy', to: 'grafana', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'grafana-prom', from: 'grafana', to: 'prometheus', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'PromQL' },
    { id: 'prom-node', from: 'prometheus', to: 'node', kind: 'net:flow', fromSide: 'bottom', toSide: 'top', route: 'straight', text: 'scrape 15s' },
  ],
  steps: [
    { id: 'scrape', title: 'Prometheus scrapes the host', caption: 'Every 15 seconds Prometheus pulls node_exporter’s CPU, memory, disk and network metrics and stores them for {{retention}}.', actions: [{ do: 'packet', edge: 'prom-node', label: 'GET /metrics', at: 300 }, { do: 'badge', target: 'node', text: 'up', tone: 'ok', at: 1300 }] },
    { id: 'query', title: 'Grafana queries Prometheus', caption: 'Grafana’s provisioned data source sends PromQL queries to Prometheus on 127.0.0.1 and draws the results.', actions: [{ do: 'packet', edge: 'grafana-prom', label: 'query', at: 300 }] },
    { id: 'publish', title: 'Only Grafana is published', caption: 'Caddy serves Grafana over HTTPS. Prometheus and node_exporter have no sign-in, so they stay on 127.0.0.1 and are never published.', actions: [{ do: 'packet', edge: 'admin-caddy', label: 'HTTPS', at: 200 }, { do: 'packet', edge: 'caddy-grafana', label: 'proxy', at: 900 }, { do: 'badge', target: 'prometheus', text: 'not published', tone: 'ok', at: 1500 }] },
  ],
  related: { walkthroughs: ['slo-error-budget-burn'] },
}
