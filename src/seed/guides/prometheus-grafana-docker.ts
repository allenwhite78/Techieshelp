/**
 * Linux and self-hosting wave (content plan order 5, G7 pulled forward), batch 3, guide 1: Prometheus, node_exporter and
 * Grafana with Docker Compose, everything on 127.0.0.1, Grafana published through Caddy.
 * Sources checked 13 Dec 2026:
 * - Prometheus installation (Docker): image prom/prometheus, port 9090, bind-mount prometheus.yml at
 *   /etc/prometheus/prometheus.yml, data in /prometheus (a named volume, or it's lost on restart).
 * - Prometheus Dockerfile: ENTRYPOINT /bin/prometheus, CMD --config.file=/etc/prometheus/prometheus.yml
 *   --storage.tsdb.path=/prometheus (so the compose command repeats both), USER nobody, promtool copied to /bin/promtool.
 * - Prometheus node_exporter guide: port 9100, scrape_interval 15s, job node, query rate(node_cpu_seconds_total{mode="system"}[1m]).
 * - node_exporter README: in Docker it needs host network, host PID, / mounted read-only at /host with rslave and
 *   --path.rootfs=/host; non-root mount points must be bind-mounted too; the timex collector may need SYS_TIME.
 * - Grafana Docker install: use grafana/grafana (grafana/grafana-oss is no longer updated from 12.4.0), port 3000,
 *   grafana-storage:/var/lib/grafana. Configure Docker: settings via GF_<SectionName>_<KeyName>, provisioning at
 *   /etc/grafana/provisioning. Configuration: [server] http_addr (empty = all interfaces), http_port 3000, root_url.
 * - Grafana sign-in: admin / admin, prompt to change the password at first sign-in.
 * - Grafana Prometheus data source provisioning example (apiVersion 1, type prometheus, access proxy, url).
 * - Grafana import dashboards (Dashboards → New → Import dashboard → ID → Load → data source → Import);
 *   Node Exporter Full is dashboard 1860 on grafana.com.
 * Run here: the prometheus.yml passes promtool check config; Prometheus and node_exporter (Ubuntu packages, same flags)
 * ran on 127.0.0.1 with these flags, both targets came up and the query and verify commands returned what's described;
 * the compose file passes docker compose config. Images couldn't be pulled here (Docker Hub isn't reachable).
 */
import type { GuideSeed } from '.'

const S = {
  promInstall: { title: 'Installation, using Docker (Prometheus docs)', url: 'https://prometheus.io/docs/prometheus/latest/installation/' },
  promDockerfile: { title: 'Prometheus Dockerfile', url: 'https://github.com/prometheus/prometheus/blob/main/Dockerfile' },
  nodeGuide: { title: 'Monitoring Linux host metrics with the Node Exporter', url: 'https://prometheus.io/docs/guides/node-exporter/' },
  nodeReadme: { title: 'node_exporter (GitHub README)', url: 'https://github.com/prometheus/node_exporter' },
  grafanaDocker: { title: 'Run Grafana Docker image', url: 'https://grafana.com/docs/grafana/latest/setup-grafana/installation/docker/' },
  grafanaConfigDocker: { title: 'Configure a Grafana Docker image', url: 'https://grafana.com/docs/grafana/latest/setup-grafana/configure-docker/' },
  grafanaConfig: { title: 'Configure Grafana', url: 'https://grafana.com/docs/grafana/latest/setup-grafana/configure-grafana/' },
  grafanaSignIn: { title: 'Sign in to Grafana', url: 'https://grafana.com/docs/grafana/latest/setup-grafana/sign-in-to-grafana/' },
  grafanaPromDs: { title: 'Configure the Prometheus data source', url: 'https://grafana.com/docs/grafana/latest/datasources/prometheus/configure/' },
  grafanaImport: { title: 'Import dashboards', url: 'https://grafana.com/docs/grafana/latest/visualizations/dashboards/build-dashboards/import-dashboards/' },
  dash1860: { title: 'Node Exporter Full (grafana.com dashboard 1860)', url: 'https://grafana.com/grafana/dashboards/1860-node-exporter-full/' },
  caddy: { title: 'reverse_proxy (Caddy docs)', url: 'https://caddyserver.com/docs/caddyfile/directives/reverse_proxy' },
}

const FILES = `mkdir -p ~/monitoring/provisioning/datasources && cd ~/monitoring
cat > prometheus.yml <<'EOF'
global:
  scrape_interval: 15s

scrape_configs:
  - job_name: prometheus
    static_configs:
      - targets: ['127.0.0.1:9090']
  - job_name: node
    static_configs:
      - targets: ['127.0.0.1:9100']
EOF
cat > provisioning/datasources/prometheus.yml <<'EOF'
apiVersion: 1
datasources:
  - name: Prometheus
    type: prometheus
    access: proxy
    url: http://127.0.0.1:9090
    isDefault: true
EOF`

const COMPOSE = `cd ~/monitoring
cat > compose.yaml <<'EOF'
services:
  prometheus:
    image: prom/prometheus
    restart: unless-stopped
    network_mode: host
    command:
      - --config.file=/etc/prometheus/prometheus.yml
      - --storage.tsdb.path=/prometheus
      - --storage.tsdb.retention.time={{retention}}
      - --web.listen-address=127.0.0.1:9090
    volumes:
      - ./prometheus.yml:/etc/prometheus/prometheus.yml:ro
      - prometheus-data:/prometheus

  node-exporter:
    image: prom/node-exporter
    restart: unless-stopped
    network_mode: host
    pid: host
    command:
      - --path.rootfs=/host
      - --web.listen-address=127.0.0.1:9100
    volumes:
      - /:/host:ro,rslave

  grafana:
    image: grafana/grafana
    restart: unless-stopped
    network_mode: host
    environment:
      - GF_SERVER_HTTP_ADDR=127.0.0.1
      - GF_SERVER_ROOT_URL=https://{{grafanaHost}}/
    volumes:
      - grafana-storage:/var/lib/grafana
      - ./provisioning/datasources:/etc/grafana/provisioning/datasources:ro

volumes:
  prometheus-data:
  grafana-storage:
EOF
docker compose config --quiet && docker compose up -d`

const CADDY = `sudo tee -a /etc/caddy/Caddyfile > /dev/null <<'EOF'

{{grafanaHost}} {
    reverse_proxy 127.0.0.1:3000
}
EOF
sudo caddy validate --config /etc/caddy/Caddyfile && sudo systemctl reload caddy`

export const prometheusGrafanaDocker: GuideSeed = {
  slug: 'prometheus-grafana-docker',
  title: 'Prometheus, node_exporter and Grafana with Docker Compose',
  summary: 'Run Prometheus, node_exporter and Grafana with Docker Compose, all listening on 127.0.0.1, with the Prometheus data source provisioned. You sign in to Grafana through an SSH tunnel to change the default password, then publish it over HTTPS with Caddy and import a host dashboard.',
  outcome: 'By the end Prometheus scrapes the server’s CPU, memory, disk and network metrics every 15 seconds and keeps them for the retention you set. Grafana shows them on a dashboard over HTTPS, and none of the three services is reachable except through Caddy.',
  inShort: 'Write prometheus.yml with jobs for Prometheus and node_exporter, and a Grafana data source file pointing at http://127.0.0.1:9090. Run all three containers on the host network with each one bound to 127.0.0.1, and node_exporter given host PID and the root file system read-only at /host. Change Grafana’s admin password through an SSH tunnel before putting Caddy in front of it, then import the Node Exporter Full dashboard (ID 1860).',
  keyPoints: [
    { point: 'Bind Prometheus (9090), node_exporter (9100) and Grafana (3000) to 127.0.0.1: none of them needs to be on the internet, and Prometheus and node_exporter have no sign-in of their own.' },
    { point: 'node_exporter monitors the host, so in Docker it needs the host network and PID namespace and the root file system mounted read-only with --path.rootfs, or it reports on the container instead.' },
    { point: 'Keep Prometheus data in a named volume: without persistent storage /prometheus is wiped when the container is recreated.' },
    { point: 'Grafana starts with admin / admin. Change it through an SSH tunnel before you publish Grafana.' },
    { point: 'Use the grafana/grafana image. grafana/grafana-oss isn’t updated from 12.4.0.' },
  ],
  guideType: 'deploy',
  category: 'monitoring',
  vendors: ['prometheus', 'grafana'],
  product: 'Prometheus and Grafana',
  difficulty: 'intermediate',
  timeMinutes: 45,
  costNote: 'Free (Prometheus and node_exporter are open source under the Apache License 2.0; the grafana/grafana image is free)',
  costGbp: 0,
  freeToTry: true,
  worksWith: 'Prometheus 3.x, node_exporter 1.x and Grafana 12 or later on Docker Engine 29 and Compose v5, Ubuntu Server 24.04 LTS, Caddy 2 (December 2026)',
  licences: 'None.',
  roles: [{ role: 'sudo on the server, SSH access from your workstation, and DNS for the Grafana host name' }],
  prerequisites: [
    { item: 'Docker Engine and Compose installed (see the Docker guide).' },
    { item: 'Caddy installed on the same server (see the Caddy guide), and a DNS name such as {{grafanaHost}} pointing at it.' },
    { item: 'Ports 9090, 9100 and 3000 free on the server.' },
  ],
  blastRadius: 'Adds three containers and one Caddy site on {{serverName}}. node_exporter reads the host’s /proc, /sys and file systems read-only; it changes nothing.',
  productionWarning: 'Prometheus and node_exporter have no authentication in this setup. Keep them on 127.0.0.1 and reach them through SSH or Grafana; never publish ports 9090 or 9100.',
  sceneSlug: 'guide-prometheus-grafana',
  variables: [
    { key: 'serverName', label: 'Server name', default: 'mon01', pattern: '^[a-z0-9-]{1,63}$' },
    { key: 'adminUser', label: 'Your SSH user on the server', default: 'itadmin', pattern: '^[a-z_][a-z0-9_-]{0,31}$' },
    { key: 'grafanaHost', label: 'Host name for Grafana', default: 'grafana.contoso.example', pattern: '^([a-z0-9-]+\\.)+[a-z]{2,}$' },
    { key: 'retention', label: 'How long Prometheus keeps data', default: '30d', pattern: '^\\d{1,4}[dwy]$', help: 'Prometheus’s default is 15d.' },
  ],
  steps: [
    {
      key: 'files',
      title: 'Write the Prometheus config and the Grafana data source',
      diagramFocus: ['prometheus', 'grafana'],
      why: 'prometheus.yml tells Prometheus what to scrape: itself on 9090 and node_exporter on 9100, every 15 seconds, as in the Prometheus node_exporter guide. The data source file makes Grafana add Prometheus on its first start, so nobody has to click it in.',
      cli: { tool: 'other', code: FILES },
      watchOut: 'YAML is indentation-sensitive: paste the heredocs as they are. Use 127.0.0.1 rather than localhost, so the address can’t resolve to IPv6 when the services only listen on IPv4.',
      verify: { shell: 'bash', code: 'docker run --rm -v "$PWD/prometheus.yml:/etc/prometheus/prometheus.yml:ro" \\\n  --entrypoint promtool prom/prometheus check config /etc/prometheus/prometheus.yml', expected: 'SUCCESS: … is valid prometheus config file syntax' },
      rollback: 'rm -r ~/monitoring',
      sources: [S.nodeGuide, S.promDockerfile, S.grafanaPromDs, S.grafanaConfigDocker],
    },
    {
      key: 'compose',
      title: 'Run the three containers on 127.0.0.1',
      diagramFocus: ['prometheus', 'node', 'grafana'],
      why: 'All three use the host network so they can reach each other on 127.0.0.1, and each is told to listen only there. node_exporter gets host PID and the root file system read-only at /host with --path.rootfs, as its README describes for containers. Prometheus’s command repeats the image’s default config and storage flags and adds the retention and listen address.',
      cli: { tool: 'other', code: COMPOSE },
      watchOut: 'With network_mode: host there are no published ports, so each service binds to 127.0.0.1 itself; check the ss output before going further. If you have other file systems to monitor (a separate /var or /data mount), bind-mount them under /host too.',
      verify: { shell: 'bash', code: 'docker compose ps\ncurl -s http://127.0.0.1:9090/-/ready\nsudo ss -tlnp | grep -E ":(9090|9100|3000) "', expected: 'Three services Up, “Prometheus Server is Ready.”, and 9090, 9100 and 3000 listening on 127.0.0.1 only.' },
      rollback: 'docker compose down (add -v to delete the stored metrics and Grafana’s database too).',
      sources: [S.promInstall, S.promDockerfile, S.nodeReadme, S.grafanaDocker, S.grafanaConfig],
    },
    {
      key: 'targets',
      title: 'Check Prometheus is scraping both targets',
      diagramFocus: ['prometheus', 'node'],
      why: 'Every target has a health of up or down. The up query returns 1 for each target that answered its last scrape, and the CPU query from the Prometheus guide proves node_exporter’s metrics are arriving.',
      cli: { tool: 'other', code: 'curl -s http://127.0.0.1:9090/api/v1/targets | grep -o \'"health":"[a-z]*"\'\ncurl -s http://127.0.0.1:9090/api/v1/query --data-urlencode \'query=rate(node_cpu_seconds_total{mode="system"}[1m])\'' },
      watchOut: 'Wait 30 seconds or so after starting: a rate over one minute needs at least two scrapes before it returns anything.',
      verify: { shell: 'bash', code: 'curl -s "http://127.0.0.1:9090/api/v1/query?query=up"', expected: '"status":"success" with a value of "1" for both job "prometheus" and job "node".' },
      rollback: 'Nothing to undo.',
      sources: [S.nodeGuide],
    },
    {
      key: 'grafana-password',
      title: 'Change Grafana’s admin password through an SSH tunnel',
      diagramFocus: ['grafana', 'admin'],
      why: 'Grafana’s first sign-in is admin / admin and it then asks for a new password. Doing that through an SSH tunnel means the default password is never reachable from the internet.',
      cli: { tool: 'other', code: 'ssh -L 3000:127.0.0.1:3000 {{adminUser}}@{{serverName}}\n# leave this open, then browse to http://localhost:3000 on your workstation' },
      portal: {
        breadcrumb: [{ item: 'http://localhost:3000' }, { item: 'Sign in' }],
        settings: [
          { setting: 'Username and password', value: 'admin / admin' },
          { setting: 'New password', value: 'A long password from your password manager' },
          { setting: 'Connections → Data sources', value: 'Prometheus is already there (provisioned)' },
        ],
      },
      watchOut: 'If something else on your workstation uses port 3000, pick another local port: ssh -L 13000:127.0.0.1:3000 … and browse to http://localhost:13000.',
      verify: { expected: 'You sign in with the new password, and Explore runs up against the Prometheus data source with two series at 1.' },
      rollback: 'Close the SSH session.',
      sources: [S.grafanaSignIn, S.grafanaPromDs],
    },
    {
      key: 'caddy',
      title: 'Publish Grafana over HTTPS with Caddy',
      diagramFocus: ['caddy', 'admin'],
      why: 'Caddy gets a certificate for {{grafanaHost}} and proxies to Grafana on 127.0.0.1:3000. GF_SERVER_ROOT_URL already tells Grafana its public address, so links and redirects use it.',
      cli: { tool: 'other', code: CADDY },
      watchOut: 'Publish Grafana only, never Prometheus or node_exporter. If Grafana only needs to be reachable by the IT team, keep using the SSH tunnel, or put it behind your VPN instead (see the WireGuard and Tailscale guides).',
      verify: { shell: 'bash', code: 'curl -sI https://{{grafanaHost}}/login | head -1', expected: 'HTTP/2 200 over a valid certificate.' },
      rollback: 'Delete the {{grafanaHost}} block from the Caddyfile and reload Caddy.',
      sources: [S.caddy, S.grafanaConfig],
    },
    {
      key: 'dashboard',
      title: 'Import a host dashboard',
      diagramFocus: ['grafana'],
      why: 'Node Exporter Full (grafana.com dashboard 1860) draws node_exporter’s metrics as ready-made panels for CPU, memory, disk, file systems and network, so you don’t have to build them.',
      portal: {
        breadcrumb: [{ item: 'Grafana' }, { item: 'Dashboards' }, { item: 'New' }, { item: 'Import dashboard' }],
        settings: [
          { setting: 'Grafana.com dashboard URL or ID', value: '1860, then Load' },
          { setting: 'Data source', value: 'Prometheus' },
          { setting: 'Import', value: 'Click it' },
        ],
      },
      watchOut: 'Imported dashboards are community content: check what a dashboard queries before importing one from an unknown publisher, just as you would a script.',
      verify: { expected: 'The dashboard shows {{serverName}}’s CPU, memory and disk panels filling with data.' },
      rollback: 'Delete the dashboard (Dashboard settings → Delete).',
      sources: [S.grafanaImport, S.dash1860],
    },
    {
      key: 'update',
      title: 'Update the stack',
      diagramFocus: ['prometheus', 'node', 'grafana'],
      why: 'Pulling the images and recreating the containers updates all three; metrics and Grafana’s settings stay in their named volumes.',
      cli: { tool: 'other', code: 'cd ~/monitoring\ndocker compose pull\ndocker compose up -d' },
      watchOut: 'Read the release notes before a major version (Prometheus 2 to 3, a new Grafana major). Pin image tags such as prom/prometheus:v3.x.y if you want updates only when you choose.',
      verify: { shell: 'bash', code: 'docker compose ps\ncurl -s "http://127.0.0.1:9090/api/v1/query?query=up"', expected: 'Three services Up and both targets at 1.' },
      rollback: 'Set the previous image tag in compose.yaml and run docker compose up -d.',
      sources: [S.promInstall, S.grafanaDocker],
    },
  ],
  finalChecks: 'https://{{grafanaHost}} asks for a password and admin / admin no longer works. From another machine, ports 9090, 9100 and 3000 don’t answer. The dashboard shows live data, and the up query returns 1 for both targets.',
  teardown: 'docker compose down -v, delete ~/monitoring, remove the Caddy site block and reload Caddy, and delete the DNS record.',
  related: {
    tools: ['alert-rule-builder', 'golden-signals-dashboard', 'docker-compose-builder', 'slo-error-budget'],
    walkthroughs: ['slo-error-budget-burn', 'alert-on-call-postmortem'],
    articles: ['golden-signals-monitoring', 'observability-costs-compared', 'synthetic-monitoring-guide'],
    cheatSheets: ['docker', 'common-ports'],
    guides: ['docker-compose-ubuntu', 'caddy-reverse-proxy-automatic-https', 'uptime-kuma-docker'],
  },
  nextSteps: [
    { label: 'Golden signals monitoring', href: '/articles/golden-signals-monitoring' },
    { label: 'Alert rule builder', href: '/apps/alert-rule-builder' },
    { label: 'Uptime Kuma for outside-in checks', href: '/guides/uptime-kuma-docker' },
  ],
  faqs: [
    { question: 'Why does node_exporter need host networking and host PID in Docker?', answer: 'It’s built to monitor the host. Without the host’s network and process namespaces, and the root file system mounted with --path.rootfs, it reports on its own container instead.' },
    { question: 'Should I use grafana/grafana-oss or grafana/grafana?', answer: 'grafana/grafana. Grafana says the grafana-oss repository isn’t updated from release 12.4.0, and the default edition is free and includes all the open-source features.' },
    { question: 'How long does Prometheus keep metrics?', answer: '15 days by default. This guide sets it with --storage.tsdb.retention.time (30 days by default here); longer retention needs more disk.' },
    { question: 'Can I monitor other servers with this?', answer: 'Yes: run node_exporter on each, reachable only from the Prometheus server (over a VPN or a firewall rule for that one address), and add each as a target in the node job.' },
  ],
  status: 'published',
  reviewIntervalDays: 90,
  reviewNotes: 'Written 13 Dec 2026 by build chat 2 (Linux wave, batch 3) from the Prometheus installation and node_exporter guides, the Prometheus Dockerfile, the node_exporter README and Grafana’s Docker, configuration, sign-in, Prometheus data source and import docs. Run here: promtool check config on the prometheus.yml; Prometheus and node_exporter (Ubuntu packages) with the same flags on 127.0.0.1, where both targets came up and the targets, up and rate queries returned what the guide says; docker compose config on the compose file. Not run here: the containers themselves (Docker Hub isn’t reachable from this workspace) and Grafana. The data source file is the Grafana example with the URL changed to 127.0.0.1 and isDefault added; the Grafana menu labels are from the import docs, not a click-through. Check them at the 90-day review.',
}
