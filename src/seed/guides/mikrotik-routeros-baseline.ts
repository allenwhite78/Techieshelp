/**
 * Firewalls wave (content plan order 6, G4), guide 2: MikroTik RouterOS 7 baseline. Lock-out risk (users, management
 * services, MAC access), so a draft for Chalks.
 * Sources checked 13 Dec 2026 (manual.mikrotik.com, RouterOS 7.26; help.mikrotik.com is frozen and points there):
 * - First time configuration: user admin with the password on the device label (older models: none); most routers ship
 *   a default firewall that blocks common attacks from the internet, don't disable it; /system/backup/save after each
 *   major step.
 * - Securing your router: upgrade first; /user/add name=… group=full; /user/remove [find name=admin];
 *   /user/set [find name=…] address=…; /ip/service/disable telnet,ftp,www,api; /ip/service/set winbox
 *   available-from=…; /tool/mac-server/set allowed-interface-list=none; mac-winbox likewise; /tool/mac-server/ping/set
 *   enabled=no; /ip/neighbor/discovery-settings/set discover-interface-list=none; /tool/bandwidth-server/set enabled=no;
 *   /ip/dns/set allow-remote-requests=no (if DNS cache isn't needed); /ip/ssh/set strong-crypto=yes; don't expose
 *   management to the internet, use a VPN such as WireGuard; a user with an SSH key can't log in to SSH by password.
 * - Upgrade: /system/package/update/check-for-updates then install (downloads and reboots); upgrade the bootloader after
 *   RouterOS on RouterBOARD devices (/system/routerboard upgrade, then reboot).
 * Not run here (no RouterOS). The ssh available-from line uses the same /ip/service set form as the documented winbox
 * line; the print commands are standard RouterOS menu commands.
 */
import type { GuideSeed } from '.'

const MT = 'https://manual.mikrotik.com/docs/getting-started'
const S = {
  first: { title: 'First time configuration (RouterOS manual)', url: `${MT}/first-time-configuration` },
  secure: { title: 'Securing your router (RouterOS manual)', url: `${MT}/securing-your-router` },
  upgrade: { title: 'Upgrade (RouterOS manual)', url: `${MT}/installation-and-upgrade/upgrade/` },
}

const SERVICES = `/ip/service/disable telnet,ftp,www,api
/ip/service/set winbox available-from={{mgmtSubnet}}
/ip/service/set ssh available-from={{mgmtSubnet}}
/ip/service/print`

const EXTRAS = `/tool/mac-server/set allowed-interface-list=none
/tool/mac-server/mac-winbox/set allowed-interface-list=none
/tool/mac-server/ping/set enabled=no
/ip/neighbor/discovery-settings/set discover-interface-list=none
/tool/bandwidth-server/set enabled=no
/ip/ssh/set strong-crypto=yes`

export const mikrotikRouterosBaseline: GuideSeed = {
  slug: 'mikrotik-routeros-baseline',
  title: 'MikroTik RouterOS baseline: secure a new router',
  summary: 'Take a MikroTik router running RouterOS 7 from out-of-the-box to a safe baseline. Back up first and update RouterOS and the bootloader, then replace the admin account with your own limited to your management network. Turn off management services you don’t use, along with MAC access, neighbour discovery and the bandwidth server, and keep the default firewall.',
  outcome: 'By the end the router runs the current RouterOS, has no admin account, accepts WinBox and SSH only from your management network, exposes no MAC-layer or discovery services, and still has MikroTik’s default firewall protecting it from the internet.',
  inShort: 'Save a backup, run /system/package/update/check-for-updates and install, then upgrade the RouterBOARD bootloader and reboot. Add your own user in group full, restrict it to your management network and remove admin. Disable telnet, ftp, www and api; limit winbox and ssh to the management network; turn off MAC server, MAC WinBox, MAC ping, neighbour discovery and the bandwidth server; set SSH strong-crypto. Keep the default firewall and save a new backup.',
  keyPoints: [
    { point: 'Don’t expose management (WinBox, SSH, WebFig) to the internet: use a VPN such as WireGuard to manage the router remotely.' },
    { point: 'Keep MikroTik’s default firewall: it blocks connection attempts from the internet, and MikroTik advises against removing its rules.' },
    { point: 'Create your own full-rights account before removing admin: RouterOS keeps at least one enabled full user.' },
    { point: 'Turn off MAC-Telnet, MAC-WinBox and MAC ping on production networks: they allow management without an IP address.' },
    { point: 'After a RouterOS update on RouterBOARD hardware, upgrade the bootloader too.' },
  ],
  guideType: 'baseline',
  category: 'firewalls-vpn',
  vendors: ['mikrotik'],
  product: 'RouterOS',
  difficulty: 'intermediate',
  timeMinutes: 40,
  costNote: 'No extra cost: RouterOS updates are free for the licence level that came with the device',
  costGbp: 0,
  freeToTry: false,
  worksWith: 'RouterOS 7.x (manual version 7.26) on RouterBOARD and CCR hardware, WinBox 4 (December 2026)',
  licences: 'None.',
  roles: [{ role: 'The router’s admin account, and a wired connection from your management PC' }],
  prerequisites: [
    { item: 'A router with RouterOS 7 and its default configuration, reachable from your PC by WinBox or SSH.' },
    { item: 'The admin password from the device label (older models have none).' },
    { item: 'Your management network ({{mgmtSubnet}}), including the address you’re connecting from now.' },
  ],
  blastRadius: 'Changes users, management services and discovery on {{routerName}}. A wrong address restriction or a removed account can lock you out of the router; traffic through it is unaffected.',
  productionWarning: 'Make sure the address you’re connecting from is inside {{mgmtSubnet}} before you restrict users and services, and keep this session open while you test a new one.',
  lockout: {
    beforeYouStart: 'Save a backup first and keep your current WinBox or SSH session open until a new session as your new user works. Know where the reset button is and how your model resets to defaults, and keep a serial console cable if the model has one.',
    undo: 'From the session that’s still open: /ip/service/set winbox available-from="" (and ssh), /user/set [find name={{adminName}}] address="", or re-enable the MAC WinBox server. If you’re locked out completely, reset the router to defaults with the reset button and restore the backup with /system/backup/load.',
  },
  sceneSlug: 'guide-mikrotik-baseline',
  variables: [
    { key: 'routerName', label: 'Router name', default: 'rtr01', pattern: '^[A-Za-z0-9-]{1,63}$' },
    { key: 'adminName', label: 'Your admin user name', default: 'netadmin', pattern: '^[a-z0-9._-]{1,32}$' },
    { key: 'mgmtSubnet', label: 'Management network', default: '192.168.88.0/24', pattern: '^[0-9.]+/\\d{1,2}$', help: 'Must include the address you’re connecting from.' },
  ],
  steps: [
    {
      key: 'backup',
      title: 'Save a backup before you start',
      diagramFocus: ['router'],
      why: 'MikroTik’s first-time configuration says to save a backup after each major step. A backup taken now is your way back if a later step goes wrong.',
      cli: { tool: 'other', code: '/system/backup/save name=before-baseline\n/file/print where name~"before-baseline"' },
      watchOut: 'Copy the .backup file off the router (WinBox Files, drag it to your PC): a backup that only lives on the router won’t help if the router fails. It contains the configuration including users, so store it securely.',
      verify: { expected: 'before-baseline.backup listed in /file/print, and a copy on your PC.' },
      rollback: 'Nothing to undo.',
      sources: [S.first],
    },
    {
      key: 'update',
      title: 'Update RouterOS and the bootloader',
      diagramFocus: ['router', 'internet'],
      why: 'MikroTik’s hardening starts with an update, because older releases have had vulnerabilities since fixed. check-for-updates shows the installed and latest versions; install downloads the packages and reboots. On RouterBOARD devices, MikroTik strongly recommends upgrading the bootloader afterwards.',
      cli: { tool: 'other', code: '/system/package/update/check-for-updates\n/system/package/update/install\n# after the reboot, on RouterBOARD hardware:\n/system/routerboard/upgrade\n/system/reboot' },
      watchOut: 'The router reboots twice, so do it in a maintenance window. Read the changelog shown by check-for-updates first; the stable channel is the usual choice.',
      verify: { shell: 'text', code: '/system/package/update/check-for-updates\n/system/routerboard/print', expected: 'The installed version equals the latest in the channel, and current-firmware equals upgrade-firmware.' },
      rollback: 'Downgrade from System → Packages to the previous version, or reset and restore the backup.',
      sources: [S.upgrade, S.secure],
    },
    {
      key: 'users',
      title: 'Replace admin with your own account',
      diagramFocus: ['admin', 'router'],
      why: 'A custom name protects the router if someone gets direct access to it, and limiting the account to {{mgmtSubnet}} means the credentials are useless from anywhere else. RouterOS keeps at least one enabled full user, so create yours first.',
      portal: {
        breadcrumb: [{ item: 'WinBox' }, { item: 'System' }, { item: 'Users' }, { item: '+' }],
        settings: [
          { setting: 'Name', value: '{{adminName}}' },
          { setting: 'Group', value: 'full' },
          { setting: 'Allowed Address', value: '{{mgmtSubnet}}' },
          { setting: 'Password', value: 'At least 12 characters, from your password manager' },
        ],
      },
      cli: { tool: 'other', code: '# after signing in again as {{adminName}} in a new session:\n/user/remove [find name=admin]\n/user/print' },
      watchOut: 'Set the password in WinBox rather than with password= on the command line, so it doesn’t sit in the command history. Sign in as {{adminName}} in a second session before removing admin. Adding an SSH key to the user disables SSH password login for that user.',
      verify: { expected: 'Only {{adminName}} listed in /user/print, with group full and address {{mgmtSubnet}}.' },
      rollback: 'Add a user back from the open session; if you lost all access, reset and restore the backup.',
      sources: [S.secure],
    },
    {
      key: 'services',
      title: 'Turn off unused management services',
      diagramFocus: ['router', 'admin'],
      why: 'Telnet, FTP and plain-HTTP WebFig send credentials unencrypted, and the API is rarely needed. WinBox and SSH stay on but only answer {{mgmtSubnet}}. MikroTik’s guidance is never to expose management to the internet.',
      cli: { tool: 'other', code: SERVICES },
      watchOut: 'If you use WebFig, enable www-ssl with a certificate instead of www, with the same available-from. If you need remote management, set up WireGuard on the router and add its tunnel range to available-from.',
      verify: { expected: 'telnet, ftp, www and api shown as disabled (X); winbox and ssh enabled with available-from {{mgmtSubnet}}.' },
      rollback: '/ip/service/enable www (or the service you need), or /ip/service/set winbox available-from="".',
      sources: [S.secure],
    },
    {
      key: 'extras',
      title: 'Close MAC access, discovery and the bandwidth server',
      diagramFocus: ['router'],
      why: 'MAC-Telnet, MAC-WinBox and MAC ping allow management without an IP address and should be off on production networks. Neighbour discovery advertises the router’s identity and version. The bandwidth test server isn’t needed in production. strong-crypto makes SSH use stronger algorithms.',
      cli: { tool: 'other', code: EXTRAS },
      watchOut: 'MAC WinBox is the usual way back in when IP settings go wrong, so only turn it off once IP access works from {{mgmtSubnet}}. If the router doesn’t serve DNS to your LAN, also run /ip/dns/set allow-remote-requests=no; leave it on if clients use the router as their DNS server.',
      verify: { expected: 'WinBox’s Neighbors tab no longer finds the router from another PC, and /tool/bandwidth-server/print shows enabled: no.' },
      rollback: 'Set allowed-interface-list back to all (or LAN) on the MAC server menus, or re-enable the setting you need.',
      sources: [S.secure],
    },
    {
      key: 'firewall',
      title: 'Keep the default firewall and save a new backup',
      diagramFocus: ['router', 'internet'],
      why: 'Most MikroTik routers ship with a default firewall that blocks common attacks from the internet; MikroTik advises not to disable its rules. A second backup captures the hardened state.',
      cli: { tool: 'other', code: '/ip/firewall/filter/print\n/system/backup/save name=after-baseline' },
      watchOut: 'Add your own rules alongside the defaults rather than replacing them. Copy after-baseline.backup off the router too.',
      verify: { expected: 'The default input and forward rules present (drop from WAN that isn’t established or related), and after-baseline.backup saved off the router.' },
      rollback: '/system/backup/load name=before-baseline (restores the original configuration and reboots).',
      sources: [S.first, S.secure],
    },
  ],
  finalChecks: 'admin no longer exists. WinBox and SSH work from {{mgmtSubnet}} and nowhere else; telnet, FTP, HTTP and the API are off. The router isn’t visible in WinBox’s Neighbors list, RouterOS and the bootloader are current, and before/after backups are stored off the router.',
  teardown: 'Not applicable: this is a baseline. To start again, reset the configuration (System → Reset Configuration), which removes everything.',
  goodLooksLike: [
    { item: 'The default admin account no longer exists; your own account is limited to your management network.' },
    { item: 'WinBox and SSH answer only from the management network; telnet, FTP, HTTP and the API are off.' },
    { item: 'MAC access, neighbour discovery and the bandwidth server are off, so the router doesn’t show up in WinBox’s Neighbors list.' },
    { item: 'RouterOS and the bootloader are current.' },
    { item: 'The default firewall is still in place.' },
    { item: 'Backups from before and after the changes are stored off the router.' },
  ],
  related: {
    tools: ['firewall-rule-translator', 'cidr-subnet-planner', 'password-key-generator', 'port-lookup'],
    walkthroughs: ['nat-port-forwarding', 'zero-trust-request-path'],
    articles: ['firewall-rule-syntax-iptables-asa-nsg-aws', 'common-tcp-udp-ports-sysadmins'],
    cheatSheets: ['common-ports', 'subnetting-cidr'],
    guides: ['pfsense-baseline', 'opnsense-baseline', 'wireguard-vpn-ubuntu'],
  },
  nextSteps: [
    { label: 'Firewall rule syntax compared', href: '/articles/firewall-rule-syntax-iptables-asa-nsg-aws' },
    { label: 'Subnet calculator', href: '/apps/cidr-subnet-planner' },
  ],
  faqs: [
    { question: 'What is the default MikroTik login?', answer: 'User admin with the password printed on the device label; older models have no password. Replace the account with your own and remove admin.' },
    { question: 'Should I disable the default firewall?', answer: 'No. It blocks connection attempts from the internet; add your own rules alongside it.' },
    { question: 'How should I manage the router remotely?', answer: 'Over a VPN such as WireGuard, never by opening WinBox, SSH or WebFig to the internet.' },
    { question: 'Do I need to upgrade the bootloader?', answer: 'On RouterBOARD devices, yes: MikroTik strongly recommends it after each RouterOS upgrade, followed by a reboot.' },
  ],
  status: 'draft',
  needsChalksReview: true,
  reviewIntervalDays: 60,
  reviewNotes: 'Written 13 Dec 2026 by build chat 2 (firewalls wave). Lock-out risk (users, service restrictions, MAC access), so a draft for Chalks. From MikroTik’s new manual (manual.mikrotik.com, 7.26): first time configuration, securing your router, upgrade The WinBox System → Users path is WinBox’s standard menu; the manual documents the same user with /user/add (the old knowledge base page that showed the WinBox steps now redirects to the new manual). Not run here (no RouterOS). The ssh available-from line follows the documented winbox form; /file/print, /user/print, /system/routerboard/print, /ip/firewall/filter/print and /system/backup/load are standard RouterOS menu commands not each re-fetched. Check them at the 60-day review.',
}
