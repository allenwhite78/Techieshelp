/**
 * G3 core (content plan section 2, wave 3): publish an internal web app with Cloudflare Tunnel, with Cloudflare Access
 * in front, and no inbound ports. Sources checked 12 Dec 2026 against Cloudflare's developer docs and cloudflared's own
 * source (release 2026.12.0, cmd/cloudflared/linux_service.go):
 * - Create a remotely-managed tunnel: Networking → Tunnels → Create a tunnel, name, choose the OS, run the install
 *   command on the server, Healthy status, outbound port 7844 through restrictive firewalls; Routes → Add route →
 *   Published application (Subdomain, Domain, Service URL); a path route doesn't strip the path; multi-level subdomains
 *   need an Advanced Certificate.
 * - Cloudflare Tunnel overview: outbound-only connections, no public IP or inbound listener; firewall can block inbound.
 * - Self-hosted public application in Access: Zero Trust → Access controls → Applications → Create new application →
 *   Self-hosted and private → Add public hostname; deny by default; "without an Access application the published
 *   application is available to anyone on the Internet".
 * - Downloads: Linux packages from pkg.cloudflare.com or GitHub; Windows doesn't update automatically; versions within
 *   one year of the latest release are supported.
 * - cloudflared source: `cloudflared service install [TOKEN]`, `cloudflared service uninstall`, systemd unit
 *   cloudflared.service. Binary not run here (auto mode blocked downloading and running it).
 */
import type { GuideSeed } from '.'

const ONE = 'https://developers.cloudflare.com/cloudflare-one'
const S = {
  overview: { title: 'Cloudflare Tunnel (Cloudflare docs)', url: `${ONE}/networks/connectors/cloudflare-tunnel/` },
  remote: { title: 'Create a remotely-managed tunnel (Cloudflare docs)', url: `${ONE}/networks/connectors/cloudflare-tunnel/get-started/create-remote-tunnel/` },
  access: { title: 'Add a self-hosted public application (Cloudflare docs)', url: `${ONE}/access-controls/applications/http-apps/self-hosted-public-app/` },
  downloads: { title: 'Downloads: cloudflared (Cloudflare docs)', url: `${ONE}/networks/connectors/cloudflare-tunnel/downloads/` },
  service: { title: 'cloudflared source: Linux service commands', url: 'https://github.com/cloudflare/cloudflared/blob/master/cmd/cloudflared/linux_service.go' },
}

export const cloudflareTunnelPublishApp: GuideSeed = {
  slug: 'cloudflare-tunnel-publish-app',
  title: 'Publish an internal web app with Cloudflare Tunnel and Access',
  summary: 'Publish a web app from your own server without opening a single inbound port: create a Cloudflare Tunnel, run cloudflared as a service on the server, put Cloudflare Access in front first so only your people can reach it, add the public hostname, then close the old port forwards.',
  outcome: 'By the end https://app.your-domain reaches the internal app through an outbound-only tunnel, everyone signs in through Cloudflare Access first, and the firewall allows no inbound traffic to the server.',
  inShort: 'In the Cloudflare dashboard, create a tunnel under Networking → Tunnels and run the install command it shows on your server; cloudflared runs as a service and connects outbound to Cloudflare. Create a self-hosted Access application for the hostname with an Allow policy for your users before you publish anything. Then add a published application route from the hostname to the local service URL, test, and remove any inbound port forwards.',
  keyPoints: [
    { point: 'cloudflared makes outbound-only connections: no public IP, no inbound port forward.' },
    { point: 'Without an Access application, a published hostname is open to anyone on the internet: create Access first.' },
    { point: 'The install command contains the tunnel token, which is a secret: paste it once on the server, never in scripts or tickets.' },
    { point: 'Restrictive firewalls need outbound port 7844 to Cloudflare.' },
    { point: 'Keep cloudflared updated: Cloudflare supports versions within a year of the latest, and Windows doesn’t update itself.' },
  ],
  guideType: 'deploy',
  category: 'cloudflare',
  vendors: ['cloudflare'],
  product: 'Cloudflare Tunnel',
  difficulty: 'intermediate',
  timeMinutes: 45,
  costNote: 'Cloudflare Tunnel itself has no charge; Cloudflare Access is part of Cloudflare Zero Trust, which has a free tier for small teams. Check Cloudflare’s Zero Trust plans for your user count.',
  costGbp: 0,
  freeToTry: true,
  worksWith: 'cloudflared 2026.12.0, Cloudflare dashboard (December 2026)',
  licences: 'A Cloudflare account with the domain active on Cloudflare; Cloudflare Zero Trust for Access.',
  roles: [{ role: 'Cloudflare account with Zero Trust and DNS permissions' }, { role: 'Administrator (sudo) on the server running the app' }],
  prerequisites: [
    { item: 'The domain active on Cloudflare (see Move your domain’s DNS to Cloudflare).' },
    { item: 'A server that can reach the app (for example http://localhost:8080) and make outbound connections to Cloudflare, including port 7844 if your firewall restricts outbound traffic.' },
    { item: 'An identity provider set up in Cloudflare Zero Trust (Microsoft Entra ID, Google, or Cloudflare’s one-time PIN).' },
  ],
  blastRadius: 'One hostname and the app behind it. Creating the tunnel changes nothing until you add a route; the Access policy decides who can reach it.',
  productionWarning: 'Create the Access application before the published route. If you add the route first, the app is public from that moment.',
  sceneSlug: 'guide-cloudflare-tunnel',
  variables: [
    { key: 'tunnelName', label: 'Tunnel name', default: 'office-apps-01', pattern: '^[A-Za-z0-9_-]{1,64}$' },
    { key: 'subdomain', label: 'Subdomain', default: 'wiki', pattern: '^[a-z0-9-]{1,63}$' },
    { key: 'domain', label: 'Domain on Cloudflare', default: 'contoso.example', pattern: '^([a-z0-9-]+\\.)+[a-z]{2,}$' },
    { key: 'serviceUrl', label: 'Local service URL', default: 'http://localhost:8080', pattern: '^https?://[^\\s]+$' },
    { key: 'group', label: 'Who may sign in', default: 'everyone with a contoso.example address', pattern: '^.{1,120}$' },
  ],
  steps: [
    {
      key: 'create-tunnel',
      title: 'Create a tunnel in the dashboard',
      diagramFocus: ['cloudflare'],
      why: 'A remotely-managed tunnel keeps its routes in the dashboard, so you change what’s published without touching the server.',
      portal: {
        breadcrumb: [{ item: 'Cloudflare dashboard' }, { item: 'Networking' }, { item: 'Tunnels' }, { item: 'Create a tunnel' }],
        settings: [
          { setting: 'Name', value: '{{tunnelName}}', note: 'Name it after what it connects' },
          { setting: 'Action', value: 'Create Tunnel' },
        ],
      },
      verify: { expected: 'The tunnel appears with install instructions for each operating system.' },
      rollback: 'Delete the tunnel from Networking → Tunnels.',
      sources: [S.remote],
    },
    {
      key: 'install-connector',
      title: 'Install cloudflared on the server as a service',
      diagramFocus: ['server', 'connector'],
      why: 'cloudflared on your server opens outbound connections to Cloudflare. Running it as a service keeps the tunnel up across reboots.',
      portal: {
        breadcrumb: [{ item: 'Your tunnel' }, { item: 'Choose your environment' }, { item: 'Copy the install command' }],
        settings: [
          { setting: 'Operating system', value: 'The server’s OS and architecture' },
          { setting: 'Install command', value: 'Run it once on the server, then select Continue', note: 'It contains the tunnel token: a secret' },
        ],
      },
      cli: { tool: 'other', code: '# Paste the command the dashboard shows. It installs cloudflared and ends with\n#   cloudflared service install <your tunnel token>\n# The token is a secret: don’t save it in scripts, tickets, chat or shell history files.\nsudo systemctl status cloudflared --no-pager\ncloudflared --version' },
      watchOut: 'Anyone with the token can run a connector for this tunnel. If it leaks, refresh the token from the tunnel’s settings and reinstall. On Windows, cloudflared doesn’t update itself: plan manual updates.',
      verify: { shell: 'bash', code: 'sudo systemctl status cloudflared --no-pager', expected: 'active (running); in the dashboard the tunnel shows Healthy.' },
      rollback: 'sudo cloudflared service uninstall, then remove the package.',
      sources: [S.remote, S.service, S.downloads],
    },
    {
      key: 'access-first',
      title: 'Create the Access application before publishing',
      diagramFocus: ['access'],
      why: 'Cloudflare is explicit: without an Access application, a published application is available to anyone on the internet. Access applications deny by default, so creating it first means the hostname is never open.',
      portal: {
        breadcrumb: [{ item: 'Zero Trust' }, { item: 'Access controls' }, { item: 'Applications' }, { item: 'Create new application' }, { item: 'Self-hosted and private' }],
        settings: [
          { setting: 'Add public hostname', value: '{{subdomain}}.{{domain}}' },
          { setting: 'Access policy', value: 'Allow: {{group}}', note: 'Everyone else is denied' },
          { setting: 'Identity providers', value: 'Your organisation’s (for example Microsoft Entra ID)' },
          { setting: 'Session Duration', value: 'A working day or less for admin tools' },
        ],
      },
      verify: { expected: 'The application is listed with your Allow policy and identity provider.' },
      rollback: 'Delete the application only after removing the published route, or the app becomes public.',
      sources: [S.access],
    },
    {
      key: 'publish-route',
      title: 'Publish the hostname to the local service',
      diagramFocus: ['cloudflare', 'app'],
      why: 'The route maps the public hostname to the app’s address as the server sees it. Cloudflare creates the DNS record and certificate for you.',
      portal: {
        breadcrumb: [{ item: 'Networking' }, { item: 'Tunnels' }, { item: '{{tunnelName}}' }, { item: 'Routes' }, { item: 'Add route' }, { item: 'Published application' }],
        settings: [
          { setting: 'Subdomain', value: '{{subdomain}}' },
          { setting: 'Domain', value: '{{domain}}' },
          { setting: 'Service URL', value: '{{serviceUrl}}' },
        ],
      },
      watchOut: 'A path in the route isn’t stripped: the app receives the full path. Multi-level subdomains (a.b.{{domain}}) need an Advanced Certificate. If the app already serves HTTPS, read Cloudflare’s HTTPS-origin guidance before choosing the service URL.',
      verify: { expected: 'In a private window, https://{{subdomain}}.{{domain}} shows the Cloudflare Access sign-in, then the app after you sign in. Someone outside {{group}} is refused.' },
      rollback: 'Delete the route from the tunnel’s Routes tab; the hostname stops working straight away.',
      sources: [S.remote],
    },
    {
      key: 'close-inbound',
      title: 'Remove the old port forwards and block inbound traffic',
      diagramFocus: ['server'],
      why: 'With the tunnel working, inbound rules are only risk. Cloudflare’s model needs no inbound listener, so the server’s firewall can block all inbound traffic from the internet.',
      portal: {
        settings: [
          { setting: 'Router or firewall', value: 'Delete the port forward or NAT rule that published the app' },
          { setting: 'Server firewall', value: 'Allow outbound to Cloudflare (port 7844 where restricted); no inbound from the internet' },
        ],
      },
      verify: { expected: 'From outside your network, the old public IP and port no longer answer, and https://{{subdomain}}.{{domain}} still works through Access.' },
      rollback: 'Re-add the port forward if you need the old path back while you troubleshoot.',
      sources: [S.overview, S.remote],
    },
    {
      key: 'keep-updated',
      title: 'Keep cloudflared updated and run a second connector',
      diagramFocus: ['connector'],
      why: 'Cloudflare supports cloudflared versions within one year of the latest release, and older ones can break. A second connector in the same tunnel on another server keeps the app reachable when one server is down.',
      cli: { tool: 'other', code: 'cloudflared --version\n# Debian/Ubuntu from Cloudflare’s package repository:\nsudo apt-get update && sudo apt-get install --only-upgrade cloudflared\nsudo systemctl restart cloudflared' },
      watchOut: 'Windows installs don’t update automatically. For a second connector, run the same tunnel’s install command on another server that can reach the app.',
      verify: { shell: 'bash', code: 'cloudflared --version', expected: 'A release from the last 12 months; the tunnel lists one connector per server and stays Healthy.' },
      rollback: 'Install the previous package version if an update misbehaves.',
      sources: [S.downloads, S.overview],
    },
  ],
  finalChecks: 'The tunnel shows Healthy; https://{{subdomain}}.{{domain}} asks for Access sign-in and then loads the app; a user outside the policy is denied; the old port forward is gone and the server accepts no inbound connections from the internet; cloudflared is less than a year old.',
  teardown: 'Delete the published route first, then the Access application. On the server, sudo cloudflared service uninstall and remove the package. Delete the tunnel in Networking → Tunnels.',
  goodLooksLike: [
    { item: 'No inbound port forwards to the app' },
    { item: 'Access application with an Allow policy for named users or groups' },
    { item: 'cloudflared running as a service, updated within the year' },
    { item: 'A second connector for anything people rely on' },
  ],
  related: {
    tools: ['port-lookup', 'dns-lookup', 'firewall-rule-translator'],
    walkthroughs: ['zero-trust-request-path'],
    articles: ['identity-architecture-oidc-saml-zero-trust'],
    guides: ['cloudflare-move-dns', 'aws-ec2-session-manager'],
  },
  nextSteps: [
    { label: 'How a zero-trust request is checked (walkthrough)', href: '/walkthroughs/zero-trust-request-path' },
    { label: 'Move your domain’s DNS to Cloudflare', href: '/guides/cloudflare-move-dns' },
  ],
  faqs: [
    { question: 'Does Cloudflare Tunnel need open ports?', answer: 'No. cloudflared makes outbound-only connections to Cloudflare, so the server needs no public IP or inbound port. Restrictive firewalls need outbound port 7844 allowed.' },
    { question: 'Is a published tunnel app private?', answer: 'Not by itself. Cloudflare says a published application without an Access application in front is available to anyone on the internet. Add Access with an Allow policy first.' },
    { question: 'Is the tunnel token a secret?', answer: 'Yes. Anyone with it can run a connector for your tunnel. Paste the install command once on the server and don’t keep it in scripts or tickets.' },
    { question: 'How do I keep cloudflared up to date?', answer: 'Update the package regularly: Cloudflare supports versions within one year of the latest release, and Windows installs don’t update automatically.' },
  ],
  status: 'published',
  reviewIntervalDays: 60,
  reviewNotes: 'Written 12 Dec 2026 by build chat 2 (content plan section 2, G3 core) from Cloudflare’s Tunnel overview, remotely-managed tunnel, self-hosted public application and downloads pages, and cloudflared’s source at release 2026.12.0 (service install [TOKEN], service uninstall, cloudflared.service). The binary wasn’t run here: auto mode blocked downloading and executing it, so command names come from the source code. Token refresh from the tunnel settings, “Session Duration” advice, the apt upgrade line and the second-connector advice are from general Cloudflare and Debian practice, not a fetched page: check them at review. The Zero Trust free tier wording is deliberately vague; check Cloudflare’s plans page at review.',
}
