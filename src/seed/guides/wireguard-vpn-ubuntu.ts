/**
 * Linux and self-hosting wave (content plan order 5, G7 pulled forward), guide 3: WireGuard remote access into a home or
 * small-office network, with an Ubuntu Server inside the network as the endpoint (Ubuntu's "WireGuard on an internal
 * system (peer-to-site)" design: no separate VPN subnet; a block of LAN addresses kept out of DHCP; ip_forward and
 * proxy_arp; port forward on the router).
 * Sources checked 12 Dec 2026:
 * - Ubuntu Server docs, WireGuard on an internal system: shrink the DHCP range, port-forward UDP to the endpoint,
 *   `sudo apt install wireguard`, keys with umask 077 / wg genkey / wg pubkey, endpoint Address /32 and a laptop peer
 *   with no Endpoint, /etc/sysctl.d/70-wireguard-routing.conf with net.ipv4.ip_forward = 1 and
 *   net.ipv4.conf.all.proxy_arp = 1, wg-quick up; laptop Address in the LAN /24, Endpoint = home IP or name,
 *   AllowedIPs = the LAN.
 * - Ubuntu Server docs, site-to-site: `PostUp = wg set %i private-key /etc/wireguard/%i.key` keeps the private key out of
 *   the config file. Peer-to-site on router: AllowedIPs is a routing table when sending and an ACL when receiving;
 *   chmod 0600 / chown root for config with secrets; verify with ip a, ip route, wg show.
 * - Ubuntu Server docs, common tasks: `systemctl enable wg-quick@wg0`; `systemctl reload wg-quick@wg0` adds or removes
 *   peers without disrupting tunnels, a restart is needed for Address or PostUp changes.
 * - Ubuntu troubleshooting page: check ip_forward and proxy_arp are 1.
 * - wireguard.com quickstart: PersistentKeepalive 25 works with a wide variety of firewalls; off by default.
 * - ufw(8) (Ubuntu 24.04, ufw 0.36.2-6): `ufw route allow in on <if> out on <if>`; DEFAULT_FORWARD_POLICY="DROP".
 * Run here on Ubuntu 24.04.5 with wireguard-tools v1.0.20210914: wg genkey/pubkey, `wg-quick strip` on both configs,
 * `sysctl -p` on the file, ufw --dry-run for both rules.
 */
import type { GuideSeed } from '.'

const U = 'https://ubuntu.com/server/docs/how-to/wireguard-vpn'
const S = {
  internal: { title: 'WireGuard on an internal system (peer-to-site) (Ubuntu Server docs)', url: `${U}/on-an-internal-system/` },
  onRouter: { title: 'WireGuard VPN peer-to-site, on the router (Ubuntu Server docs)', url: `${U}/peer-to-site-on-router/` },
  siteToSite: { title: 'WireGuard VPN site-to-site (Ubuntu Server docs)', url: `${U}/site-to-site/` },
  tasks: { title: 'Common tasks in WireGuard VPN (Ubuntu Server docs)', url: `${U}/common-tasks/` },
  troubleshooting: { title: 'Troubleshooting WireGuard VPN (Ubuntu Server docs)', url: `${U}/troubleshooting/` },
  quickstart: { title: 'WireGuard quick start', url: 'https://www.wireguard.com/quickstart/' },
  ufwMan: { title: 'ufw(8) manual page (Ubuntu)', url: 'https://manpages.ubuntu.com/manpages/noble/man8/ufw.8.html' },
}

const KEYS = `sudo apt install wireguard
sudo -i
cd /etc/wireguard
umask 077
wg genkey > wg0.key
wg pubkey < wg0.key > wg0.pub
cat wg0.pub
exit`

const SERVER = `sudo tee /etc/wireguard/wg0.conf > /dev/null <<'EOF'
[Interface]
Address = {{endpointIp}}/32
ListenPort = {{listenPort}}
PostUp = wg set %i private-key /etc/wireguard/%i.key

[Peer]
# {{peerName}}
PublicKey = <the laptop's public key>
AllowedIPs = {{peerIp}}/32
EOF
sudo chmod 0600 /etc/wireguard/wg0.conf
sudo chown root: /etc/wireguard/wg0.conf`

const ROUTING = `sudo tee /etc/sysctl.d/70-wireguard-routing.conf > /dev/null <<'EOF'
net.ipv4.ip_forward = 1
net.ipv4.conf.all.proxy_arp = 1
EOF
sudo sysctl -p /etc/sysctl.d/70-wireguard-routing.conf`

const LAPTOP = `# On the laptop (Linux): install wireguard, then make its own key pair
sudo -i
cd /etc/wireguard && umask 077
wg genkey > home0.key && wg pubkey < home0.key > home0.pub
cat home0.pub
cat > /etc/wireguard/home0.conf <<'EOF'
[Interface]
Address = {{peerIp}}/24
PostUp = wg set %i private-key /etc/wireguard/%i.key

[Peer]
PublicKey = <the endpoint's wg0.pub>
Endpoint = {{publicName}}:{{listenPort}}
AllowedIPs = {{lanCidr}}
PersistentKeepalive = 25
EOF
exit
sudo wg-quick up home0`

export const wireguardVpnUbuntu: GuideSeed = {
  slug: 'wireguard-vpn-ubuntu',
  title: 'WireGuard remote access to your network with Ubuntu Server',
  summary: 'Give remote laptops access to a home or small-office network with WireGuard, using an Ubuntu Server inside the network as the endpoint: a port forward on the router, keys kept out of config files, forwarding and proxy ARP, and peers added without dropping tunnels.',
  outcome: 'By the end a remote laptop connects with WireGuard and reaches devices on your network as if it were plugged in, through an Ubuntu Server endpoint that starts the tunnel at boot.',
  inShort: 'Keep a block of LAN addresses out of DHCP and forward one UDP port on the router to an Ubuntu Server. Install wireguard there, generate keys, and write wg0.conf with the endpoint’s address and one peer per laptop (the private key is loaded by PostUp, not stored in the file). Turn on ip_forward and proxy_arp, allow the port (and forwarding) in ufw, bring wg0 up at boot, then give each laptop an address from the reserved block with the LAN as AllowedIPs.',
  keyPoints: [
    { point: 'No separate VPN subnet: laptops get spare LAN addresses, and proxy ARP answers for them.' },
    { point: 'Keep the reserved addresses out of the router’s DHCP range so nothing else takes them.' },
    { point: 'AllowedIPs is both a routing table and an access list: one /32 per laptop on the endpoint.' },
    { point: 'If ufw is on, allow the WireGuard port and the forwarding from wg0, or tunnels come up and carry nothing.' },
    { point: 'systemctl reload wg-quick@wg0 adds or removes peers without dropping the others.' },
  ],
  guideType: 'deploy',
  category: 'linux',
  vendors: ['wireguard', 'canonical'],
  product: 'WireGuard',
  difficulty: 'intermediate',
  timeMinutes: 45,
  costNote: 'Free (WireGuard is built into the Linux kernel; the tools are open source)',
  costGbp: 0,
  freeToTry: true,
  worksWith: 'Ubuntu Server 22.04 LTS and later, wireguard-tools 1.0 (December 2026); WireGuard apps for Windows, macOS, iOS and Android on the laptop side',
  licences: 'None.',
  roles: [{ role: 'Admin access to the router (DHCP range and port forwarding) and sudo on the Ubuntu Server' }],
  prerequisites: [
    { item: 'An Ubuntu Server on the LAN with a fixed address ({{endpointIp}}), hardened (see the Ubuntu Server hardening guide).' },
    { item: 'A public IP address or DNS name for your internet connection ({{publicName}}). Some ISPs use carrier-grade NAT, which stops port forwarding working: check first.' },
    { item: 'A block of free LAN addresses you can take out of DHCP for VPN users.' },
  ],
  blastRadius: 'Opens one UDP port from the internet to {{endpointIp}}, and lets every connected laptop reach the whole of {{lanCidr}}. A lost laptop is a way in until you remove its peer.',
  productionWarning: 'Remove a laptop’s peer as soon as it’s lost or its user leaves. Don’t reuse a peer’s address until its old peer is removed.',
  sceneSlug: 'guide-wireguard-vpn',
  variables: [
    { key: 'lanCidr', label: 'Your LAN', default: '192.0.2.0/24', pattern: '^\\d{1,3}(\\.\\d{1,3}){3}/\\d{1,2}$' },
    { key: 'endpointIp', label: 'Ubuntu endpoint’s LAN address', default: '192.0.2.10', pattern: '^\\d{1,3}(\\.\\d{1,3}){3}$' },
    { key: 'vpnRange', label: 'Addresses kept out of DHCP for VPN users', default: '192.0.2.10–192.0.2.49', pattern: '^[0-9.–-]{7,40}$' },
    { key: 'peerIp', label: 'First laptop’s address', default: '192.0.2.11', pattern: '^\\d{1,3}(\\.\\d{1,3}){3}$' },
    { key: 'peerName', label: 'First laptop’s name', default: 'alex-laptop', pattern: '^[A-Za-z0-9_-]{1,40}$' },
    { key: 'listenPort', label: 'WireGuard UDP port', default: '51820', pattern: '^\\d{1,5}$' },
    { key: 'publicName', label: 'Your public IP or DNS name', default: 'vpn.contoso.example', pattern: '^[A-Za-z0-9.:-]{1,253}$' },
    { key: 'lanInterface', label: 'Endpoint’s LAN interface', default: 'eth0', pattern: '^[A-Za-z0-9._-]{1,15}$', help: 'From ip -br a, for example eth0 or ens18.' },
  ],
  steps: [
    {
      key: 'router',
      title: 'Reserve VPN addresses and forward the port on the router',
      diagramFocus: ['router'],
      why: 'Laptops will use LAN addresses, so the router mustn’t hand the same ones out by DHCP. The port forward is the only way in from the internet.',
      portal: {
        breadcrumb: [{ item: 'Your router’s admin page' }],
        settings: [
          { setting: 'DHCP range', value: 'Excludes {{vpnRange}}' },
          { setting: 'Port forward', value: 'UDP {{listenPort}} → {{endpointIp}}:{{listenPort}}' },
          { setting: 'Firewall', value: 'Allows UDP {{listenPort}} inbound to {{endpointIp}}' },
        ],
      },
      watchOut: 'Router menus differ; look for DHCP server, LAN settings, and port forwarding or virtual servers. Make sure {{endpointIp}} is fixed, either set on the server or reserved in DHCP.',
      verify: { expected: 'The router shows a DHCP range that doesn’t include {{vpnRange}}, and a UDP {{listenPort}} forward to {{endpointIp}}.' },
      rollback: 'Delete the port forward and put the DHCP range back.',
      sources: [S.internal],
    },
    {
      key: 'install-keys',
      title: 'Install WireGuard and generate the endpoint’s keys',
      diagramFocus: ['endpoint'],
      why: 'Each peer has its own key pair. umask 077 makes the key files readable by root only.',
      cli: { tool: 'other', code: KEYS },
      watchOut: 'The private key never leaves the endpoint: don’t paste it into chat, tickets or this page. Only wg0.pub is shared, with each laptop.',
      verify: { shell: 'bash', code: 'sudo ls -l /etc/wireguard/', expected: 'wg0.key and wg0.pub, both -rw------- owned by root.' },
      rollback: 'sudo rm /etc/wireguard/wg0.key /etc/wireguard/wg0.pub (and sudo apt remove wireguard).',
      sources: [S.internal, S.quickstart],
    },
    {
      key: 'server-config',
      title: 'Write wg0.conf with one peer per laptop',
      diagramFocus: ['endpoint', 'laptop'],
      why: 'The endpoint takes its own LAN address as a /32 on wg0. Each laptop peer gets one address from the reserved block: AllowedIPs routes that address to the peer and only accepts packets from it. PostUp loads the private key from its file, so the config holds no secret.',
      cli: { tool: 'other', code: SERVER },
      watchOut: 'The laptop’s public key comes from step 6; leave the placeholder until then, or come back and fill it in. There’s no Endpoint line for laptops: they connect from wherever they are.',
      verify: { shell: 'bash', code: 'sudo wg-quick strip wg0', expected: 'The config printed back with no errors.' },
      rollback: 'sudo rm /etc/wireguard/wg0.conf',
      sources: [S.internal, S.siteToSite, S.onRouter],
    },
    {
      key: 'routing',
      title: 'Turn on forwarding and proxy ARP',
      diagramFocus: ['endpoint', 'lan'],
      why: 'ip_forward lets the endpoint route between wg0 and the LAN. proxy_arp makes it answer ARP for the laptops’ addresses, so other LAN devices send their replies to the endpoint without any route changes.',
      cli: { tool: 'other', code: ROUTING },
      verify: { shell: 'bash', code: 'cat /proc/sys/net/ipv4/ip_forward /proc/sys/net/ipv4/conf/all/proxy_arp', expected: '1 and 1.' },
      rollback: 'sudo rm /etc/sysctl.d/70-wireguard-routing.conf && sudo sysctl -w net.ipv4.ip_forward=0 net.ipv4.conf.all.proxy_arp=0',
      sources: [S.internal, S.troubleshooting],
    },
    {
      key: 'firewall',
      title: 'Allow WireGuard through ufw (if it’s on)',
      diagramFocus: ['endpoint'],
      why: 'ufw drops forwarded traffic by default (DEFAULT_FORWARD_POLICY="DROP"). Without a route rule, laptops connect but can’t reach anything past the endpoint.',
      cli: { tool: 'other', code: 'sudo ufw allow {{listenPort}}/udp\nsudo ufw route allow in on wg0 out on {{lanInterface}}' },
      watchOut: 'Skip this step if ufw is inactive (sudo ufw status). To limit laptops to particular devices, use route rules with a destination instead, for example sudo ufw route allow in on wg0 out on {{lanInterface}} to 192.0.2.20.',
      verify: { shell: 'bash', code: 'sudo ufw status verbose', expected: '{{listenPort}}/udp ALLOW IN Anywhere, and Anywhere on {{lanInterface}} ALLOW FWD Anywhere on wg0.' },
      rollback: 'sudo ufw status numbered, then sudo ufw delete <number> for each rule.',
      sources: [S.ufwMan],
    },
    {
      key: 'laptop',
      title: 'Set up the laptop',
      diagramFocus: ['laptop', 'internet'],
      why: 'The laptop sends traffic for {{lanCidr}} through the tunnel to {{publicName}}. PersistentKeepalive 25 keeps the tunnel open through NAT and firewalls on networks like hotel or mobile Wi-Fi.',
      cli: { tool: 'other', code: LAPTOP },
      watchOut: 'On Windows, macOS, iOS and Android, use the WireGuard app with the same settings: Address {{peerIp}}/24, the endpoint’s public key, Endpoint {{publicName}}:{{listenPort}}, AllowedIPs {{lanCidr}}. The app makes the laptop’s key pair; copy only its public key to the endpoint’s wg0.conf. Don’t use this from inside the same LAN: the addresses overlap.',
      verify: { shell: 'bash', code: 'sudo wg show home0', expected: 'After step 7, a latest handshake a few seconds ago and transfer counters going up.' },
      rollback: 'sudo wg-quick down home0, then delete /etc/wireguard/home0.* (or delete the tunnel in the app).',
      sources: [S.internal, S.siteToSite, S.quickstart],
    },
    {
      key: 'bring-up',
      title: 'Bring wg0 up now and at every boot',
      diagramFocus: ['endpoint'],
      why: 'The systemd unit runs wg-quick for wg0 at boot, so the VPN survives a reboot.',
      cli: { tool: 'other', code: 'sudo systemctl enable --now wg-quick@wg0' },
      verify: { shell: 'bash', code: 'ip a show dev wg0\nsudo wg show', expected: 'wg0 with inet {{endpointIp}}/32, and the laptop peer’s public key listed (check it matches the laptop’s home0.pub). Once the laptop connects: a recent handshake.' },
      rollback: 'sudo systemctl disable --now wg-quick@wg0',
      sources: [S.tasks, S.onRouter],
    },
    {
      key: 'peers',
      title: 'Add and remove laptops',
      diagramFocus: ['endpoint', 'laptop'],
      why: 'Every laptop is its own peer, so you can remove one without touching the others.',
      cli: { tool: 'other', code: '# Add or delete a [Peer] block in /etc/wireguard/wg0.conf, then:\nsudo systemctl reload wg-quick@wg0' },
      watchOut: 'reload adds and removes peers without disrupting existing tunnels, but doesn’t re-run PostUp or change Address: restart (sudo systemctl restart wg-quick@wg0) for those.',
      verify: { shell: 'bash', code: 'sudo wg show wg0 peers', expected: 'One public key per laptop that should have access, and no others.' },
      rollback: 'Put the removed [Peer] block back and reload.',
      sources: [S.tasks],
    },
  ],
  finalChecks: 'From the laptop on a network outside yours (a phone hotspot), sudo wg show home0 shows a recent handshake, and ping or browse to a device on {{lanCidr}} other than the endpoint works. On the endpoint, sudo wg show lists exactly the expected peers. After sudo reboot, wg0 comes back up on its own.',
  teardown: 'sudo systemctl disable --now wg-quick@wg0; delete /etc/wireguard/wg0.* and /etc/sysctl.d/70-wireguard-routing.conf; remove the ufw rules; delete the router’s port forward and put the DHCP range back.',
  related: {
    tools: ['vpn-tunnel-builder', 'cidr-subnet-planner', 'port-lookup'],
    walkthroughs: ['nat-port-forwarding', 'vpn-vs-ztna'],
    articles: ['mtu-mss-clamping-vpn-tunnels', 'site-to-site-ipsec-vpn-settings'],
    cheatSheets: ['common-ports'],
    guides: ['ubuntu-server-hardening', 'cloudflare-tunnel-publish-app'],
  },
  nextSteps: [
    { label: 'Harden the Ubuntu endpoint', href: '/guides/ubuntu-server-hardening' },
    { label: 'How NAT port forwarding works (walkthrough)', href: '/walkthroughs/nat-port-forwarding' },
    { label: 'VPN vs zero trust access (walkthrough)', href: '/walkthroughs/vpn-vs-ztna' },
  ],
  faqs: [
    { question: 'Do I need a separate subnet for WireGuard clients?', answer: 'Not with this design. Laptops use spare addresses from your LAN, and the endpoint answers ARP for them (proxy ARP), so nothing else on the network needs a route.' },
    { question: 'Why does the tunnel connect but I can’t reach anything?', answer: 'Usually forwarding: check /proc/sys/net/ipv4/ip_forward and proxy_arp are 1, and that ufw has a route allow rule from wg0 to your LAN interface. Also check the laptop’s AllowedIPs includes the LAN.' },
    { question: 'What does AllowedIPs do?', answer: 'Two jobs: when sending, it’s a routing table (which destinations go to that peer); when receiving, it’s an access list (which source addresses are accepted from that peer).' },
    { question: 'Which port should WireGuard use?', answer: 'Any free UDP port; 51820 is the common choice. Use the same number in the router’s port forward, ListenPort and the laptop’s Endpoint.' },
  ],
  status: 'published',
  reviewIntervalDays: 90,
  reviewNotes: 'Written 12 Dec 2026 by build chat 2 (Linux wave, batch 1). Design and commands follow Ubuntu Server docs’ “WireGuard on an internal system (peer-to-site)” (the full page text wasn’t retrievable here; the steps, sysctl file and config fields were confirmed from the page summary and Ubuntu’s indexed text), with the PostUp private-key pattern from Ubuntu’s site-to-site page, systemd enable and reload from Common tasks, PersistentKeepalive from wireguard.com, and ufw route rules from ufw(8) in Ubuntu 24.04. Port 51820 used instead of Ubuntu’s example 51000 (any UDP port works; it’s a variable). Run here on Ubuntu 24.04.5: key generation, wg-quick strip on both configs, sysctl -p on the file, ufw --dry-run for both rules; no second machine for an end-to-end tunnel. Router menus aren’t sourced (they differ by model), and the guide says so.',
}
