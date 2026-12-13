/**
 * Linux and self-hosting wave (content plan order 5, G7 pulled forward), batch 2, guide 2: Uptime Kuma with Docker
 * Compose behind Caddy.
 * Sources checked 13 Dec 2026:
 * - Uptime Kuma README (github.com/louislam/uptime-kuma): version 2 image `louislam/uptime-kuma:2`, port 3001, data in
 *   /app/data, `-p 127.0.0.1:3001:3001` to limit to localhost, NFS and other network file systems NOT supported; features
 *   (HTTP(s), TCP, keyword, JSON query, WebSocket, ping, DNS, push, Docker container monitors; 90+ notification
 *   services; 20-second intervals; status pages; certificate info; 2FA).
 * - The repository's compose.yaml (image :2, restart unless-stopped, ./data:/app/data, 3001:3001), used with the port
 *   bound to 127.0.0.1.
 * - Wiki, Reverse Proxy: Caddy `reverse_proxy 127.0.0.1:3001`; Uptime Kuma is based on WebSocket; Settings → Reverse
 *   Proxy → HTTP Headers → Trust Proxy: Yes only when it is reachable only through the proxy.
 * - Wiki, How to Update: `docker compose pull` then `docker compose up -d --force-recreate`.
 * - Caddy reverse_proxy docs: supports WebSocket connections; they're closed when the config reloads.
 * Run here: the compose file passes `docker compose config` (Docker 29.10.1, Compose v5.8.1).
 */
import type { GuideSeed } from '.'

const GH = 'https://github.com/louislam/uptime-kuma'
const S = {
  readme: { title: 'Uptime Kuma (GitHub README)', url: GH },
  compose: { title: 'Uptime Kuma compose.yaml', url: `${GH}/blob/master/compose.yaml` },
  proxy: { title: 'Reverse Proxy (Uptime Kuma wiki)', url: `${GH}/wiki/Reverse-Proxy` },
  update: { title: 'How to Update (Uptime Kuma wiki)', url: `${GH}/wiki/%F0%9F%86%99-How-to-Update` },
  caddy: { title: 'reverse_proxy (Caddy docs)', url: 'https://caddyserver.com/docs/caddyfile/directives/reverse_proxy' },
}

const COMPOSE = `mkdir -p ~/uptime-kuma && cd ~/uptime-kuma
cat > compose.yaml <<'EOF'
services:
  uptime-kuma:
    image: louislam/uptime-kuma:2
    restart: unless-stopped
    volumes:
      - ./data:/app/data
    ports:
      - "127.0.0.1:3001:3001"
EOF
docker compose config --quiet && docker compose up -d`

const CADDY = `sudo tee -a /etc/caddy/Caddyfile > /dev/null <<'EOF'

{{statusHost}} {
    reverse_proxy 127.0.0.1:3001
}
EOF
sudo caddy validate --config /etc/caddy/Caddyfile && sudo systemctl reload caddy`

export const uptimeKumaDocker: GuideSeed = {
  slug: 'uptime-kuma-docker',
  title: 'Uptime Kuma: self-hosted uptime monitoring with Docker and Caddy',
  summary: 'Run Uptime Kuma version 2 with Docker Compose on 127.0.0.1, publish it over HTTPS through Caddy, then add your first HTTP, keyword, TCP and DNS monitors, notifications and a status page.',
  outcome: 'By the end Uptime Kuma checks your sites and services every minute, alerts you by email or chat when something goes down or a certificate is close to expiring, and serves a status page over HTTPS.',
  inShort: 'Create a compose.yaml with the louislam/uptime-kuma:2 image, its data in a local folder (not NFS) and port 3001 published on 127.0.0.1 only. Put Caddy in front with reverse_proxy 127.0.0.1:3001 for HTTPS, create the admin account, turn on Trust Proxy and 2FA, then add monitors, a notification channel and a status page. Update with docker compose pull and up -d --force-recreate.',
  keyPoints: [
    { point: 'Keep the data folder on local storage: NFS and other network file systems aren’t supported.' },
    { point: 'Publish port 3001 on 127.0.0.1 and reach it through a reverse proxy, so the login page isn’t exposed over plain HTTP.' },
    { point: 'Uptime Kuma runs over WebSocket; Caddy’s reverse_proxy supports that without extra headers.' },
    { point: 'Turn on Trust Proxy only when Uptime Kuma is reachable only through the proxy.' },
    { point: 'Monitor from outside the thing you’re monitoring: a monitor on the same server can’t tell you the server is down.' },
  ],
  guideType: 'deploy',
  category: 'linux',
  vendors: ['uptime-kuma'],
  product: 'Uptime Kuma',
  difficulty: 'beginner',
  timeMinutes: 30,
  costNote: 'Free (open source, MIT licence); you pay only for the server it runs on',
  costGbp: 0,
  freeToTry: true,
  worksWith: 'Uptime Kuma 2.x on Docker Engine 29 and Compose v5, Ubuntu Server 24.04 LTS, Caddy 2 (December 2026)',
  licences: 'None.',
  roles: [{ role: 'sudo on the server, and DNS for the status page’s host name' }],
  prerequisites: [
    { item: 'Docker Engine and Compose installed (see the Docker guide), ideally on a server separate from what you monitor.' },
    { item: 'Caddy installed in front of it (see the Caddy guide), and a DNS name such as {{statusHost}} pointing at the server.' },
    { item: 'A notification channel to use: SMTP details, or a Teams, Slack, Discord or Telegram webhook.' },
  ],
  blastRadius: 'Adds one container and one Caddy site on {{serverName}}. Monitors only send requests to the targets you add.',
  productionWarning: 'Run Uptime Kuma somewhere other than the systems it watches, or a single outage takes the alerting down with it.',
  sceneSlug: 'guide-uptime-kuma',
  variables: [
    { key: 'serverName', label: 'Server name', default: 'mon01', pattern: '^[a-z0-9-]{1,63}$' },
    { key: 'statusHost', label: 'Host name for Uptime Kuma', default: 'status.contoso.example', pattern: '^([a-z0-9-]+\\.)+[a-z]{2,}$' },
    { key: 'siteUrl', label: 'First site to monitor', default: 'https://www.contoso.example', pattern: '^https?://[^\\s]+$' },
  ],
  steps: [
    {
      key: 'compose',
      title: 'Run Uptime Kuma with Docker Compose',
      diagramFocus: ['kuma'],
      why: 'This is the project’s own compose file, with port 3001 bound to 127.0.0.1 so only the reverse proxy on the same server can reach it. Data (settings, monitors, history) lives in ./data next to the file.',
      cli: { tool: 'other', code: COMPOSE },
      watchOut: 'Keep ./data on local disk: network file systems such as NFS aren’t supported. Back up the folder with the rest of the server.',
      verify: { shell: 'bash', code: 'docker compose ps\ncurl -sI http://127.0.0.1:3001 | head -1\nsudo ss -tlnp | grep 3001', expected: 'The uptime-kuma service Up, an HTTP response, and 3001 listening on 127.0.0.1 only.' },
      rollback: 'docker compose down (add -v and delete ./data to remove everything).',
      sources: [S.readme, S.compose],
    },
    {
      key: 'caddy',
      title: 'Publish it over HTTPS with Caddy',
      diagramFocus: ['caddy', 'internet'],
      why: 'Caddy gets a certificate for {{statusHost}} and proxies to 127.0.0.1:3001. Uptime Kuma’s interface runs over WebSocket, which Caddy’s reverse_proxy supports.',
      cli: { tool: 'other', code: CADDY },
      watchOut: 'Reloading Caddy closes open WebSocket connections, so open dashboards reconnect after a Caddy reload. Make sure ports 80 and 443 are open to the internet for the certificate.',
      verify: { shell: 'bash', code: 'curl -sI https://{{statusHost}} | head -3', expected: 'HTTP/2 200 (or a redirect to the setup page) over a valid certificate.' },
      rollback: 'Delete the {{statusHost}} block from the Caddyfile and reload Caddy.',
      sources: [S.proxy, S.caddy],
    },
    {
      key: 'admin',
      title: 'Create the admin account and lock it down',
      diagramFocus: ['kuma'],
      why: 'The first visit sets up the admin account. Trust Proxy makes logs show real client addresses, which is safe only because Uptime Kuma is reachable through Caddy alone; 2FA protects the account that can change every monitor and alert.',
      portal: {
        breadcrumb: [{ item: 'https://{{statusHost}}' }, { item: 'Settings' }],
        settings: [
          { setting: 'First visit', value: 'Create the admin user with a password from your password manager' },
          { setting: 'Reverse Proxy → HTTP Headers → Trust Proxy', value: 'Yes' },
          { setting: 'Security → Two Factor Authentication', value: 'Set up' },
        ],
      },
      verify: { expected: 'You can sign in with the password and a 2FA code, and Settings shows Trust Proxy: Yes.' },
      rollback: 'Set Trust Proxy back to No.',
      sources: [S.proxy, S.readme],
    },
    {
      key: 'monitors',
      title: 'Add monitors and a notification',
      diagramFocus: ['kuma', 'targets'],
      why: 'Uptime Kuma checks HTTP(s), keywords in a page, TCP ports, DNS records, ping and more, and alerts through 90+ notification services. A keyword monitor catches a site that answers 200 but shows an error page.',
      portal: {
        breadcrumb: [{ item: 'Uptime Kuma' }, { item: 'Add New Monitor' }],
        settings: [
          { setting: 'HTTP(s) - Keyword', value: '{{siteUrl}}, a word that only appears when the page works' },
          { setting: 'Certificate expiry notification', value: 'On (in the HTTP monitor’s advanced settings)' },
          { setting: 'TCP Port', value: 'Your mail server on 25 or a database on its port' },
          { setting: 'DNS', value: 'Your domain’s MX or A record, to catch DNS changes' },
          { setting: 'Notifications → Setup Notification', value: 'Email (SMTP), Teams, Slack or similar; tick “Default enabled”' },
        ],
      },
      watchOut: 'Enter SMTP passwords and webhook URLs only in Uptime Kuma’s own form, never in tickets or scripts. A 60-second interval is plenty for most sites; shorter intervals mean more requests to your own services.',
      verify: { expected: 'Each monitor shows green, and the notification’s Test button delivers a message.' },
      rollback: 'Pause or delete the monitor.',
      sources: [S.readme],
    },
    {
      key: 'status-page',
      title: 'Publish a status page',
      diagramFocus: ['internet'],
      why: 'A status page tells users what’s up or down without them raising a ticket, and can be mapped to its own domain.',
      portal: {
        breadcrumb: [{ item: 'Uptime Kuma' }, { item: 'Status Pages' }, { item: 'New Status Page' }],
        settings: [
          { setting: 'Name and slug', value: 'Service status, status' },
          { setting: 'Monitors', value: 'Add the user-facing ones only' },
        ],
      },
      verify: { shell: 'bash', code: 'curl -s -o /dev/null -w "%{http_code}\\n" https://{{statusHost}}/status/status', expected: '200' },
      rollback: 'Delete the status page.',
      sources: [S.readme],
    },
    {
      key: 'update',
      title: 'Update Uptime Kuma',
      diagramFocus: ['kuma'],
      why: 'The project’s update steps pull the latest version 2 image and recreate the container, keeping ./data.',
      cli: { tool: 'other', code: 'cd ~/uptime-kuma\ndocker compose pull\ndocker compose up -d --force-recreate' },
      watchOut: 'Copy ./data somewhere safe first: the update steps don’t say to, but a copy makes a bad update easy to undo.',
      verify: { shell: 'bash', code: 'docker compose ps', expected: 'The service Up, and the monitors green after a minute.' },
      rollback: 'Stop the container, put the copied ./data back, and start it again (pin the previous image tag if the new version is the problem).',
      sources: [S.update],
    },
  ],
  finalChecks: 'https://{{statusHost}} loads over HTTPS and asks for a password and a 2FA code. Port 3001 isn’t reachable from another machine. Stopping a test service turns its monitor red and sends a notification within a couple of intervals.',
  teardown: 'docker compose down, delete ~/uptime-kuma, remove the Caddy site block and reload Caddy, and delete the DNS record.',
  related: {
    tools: ['domain-health-check', 'port-lookup', 'slo-error-budget'],
    walkthroughs: ['slo-error-budget-burn', 'container-build-deploy'],
    articles: ['synthetic-monitoring-guide', 'golden-signals-monitoring', 'sla-uptime-downtime-composite-sla'],
    cheatSheets: ['docker'],
    guides: ['docker-compose-ubuntu', 'caddy-reverse-proxy-automatic-https', 'ubuntu-server-hardening'],
  },
  nextSteps: [
    { label: 'Synthetic monitoring guide', href: '/articles/synthetic-monitoring-guide' },
    { label: 'SLO and error budget calculator', href: '/apps/slo-error-budget' },
    { label: 'Caddy reverse proxy with automatic HTTPS', href: '/guides/caddy-reverse-proxy-automatic-https' },
  ],
  faqs: [
    { question: 'Can I store Uptime Kuma’s data on NFS?', answer: 'No. The project says network file systems such as NFS aren’t supported. Use a local folder or Docker volume.' },
    { question: 'Why does Uptime Kuma need WebSocket through the proxy?', answer: 'Its interface is built on WebSocket. Caddy’s reverse_proxy supports WebSocket connections; other proxies need the Upgrade and Connection headers passed through.' },
    { question: 'How often can Uptime Kuma check?', answer: 'As often as every 20 seconds. Most sites are fine with 60 seconds.' },
    { question: 'Should Uptime Kuma run on the same server as my apps?', answer: 'Preferably not: if that server goes down, so does your alerting. Use a small separate server or a different provider.' },
  ],
  status: 'published',
  reviewIntervalDays: 90,
  reviewNotes: 'Written 13 Dec 2026 by build chat 2 (Linux wave, batch 2) from Uptime Kuma’s README, compose.yaml and wiki (Reverse Proxy, How to Update) and Caddy’s reverse_proxy docs. The compose file is the project’s own with the port bound to 127.0.0.1 (as the README suggests for docker run); it passes docker compose config here. The settings labels for the first-run admin account, 2FA, certificate-expiry notification and status pages are from the README’s feature list and the wiki, not a click-through of a running copy; check them at the 90-day review.',
}
