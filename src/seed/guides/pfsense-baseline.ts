/**
 * Firewalls wave (content plan order 6, G4), guide 1: pfSense baseline after installation. Lock-out risk (GUI and SSH
 * access, anti-lockout rule), so a draft for Chalks.
 * Sources checked 13 Dec 2026 (docs.netgate.com, pfSense latest):
 * - Setup wizard: hostname and domain (.home.arpa if none); DNS may be blank with the default DNS Resolver; default NTP
 *   pool 2.pfsense.pool.ntp.org; WAN type; block RFC 1918 and bogon networks on WAN; LAN IP (avoid 192.168.1.0/24 if
 *   you'll use VPNs); change the admin password (mandatory on Plus 24.03+); "Do not leave the password set to the
 *   default pfsense"; Reload, username stays admin.
 * - Advanced admin: HTTPS is best practice; anti-lockout rule permits GUI and SSH on LAN and overrides user rules; filter
 *   rules must allow GUI access before disabling it; Enable Secure Shell; SSHd Key Only (Public Key Only); sshguard login
 *   protection (threshold 30, blocktime 120 s, detection 1800 s, pass list).
 * - Users: System > User Manager > Add; add to a group via Not Member Of → Member Of; the admin user can't be deleted or
 *   renamed.
 * - Firewall fundamentals: interface rules top to bottom, first match wins; block silently drops (default deny).
 * - Backups: one XML file; back up before and after changes, keep copies off the firewall, test them; backups can hold
 *   sensitive data. Restore: Diagnostics > Backup & Restore, Restore Backup, encrypted option, Restore Configuration,
 *   automatic reboot.
 * - Upgrade guide: System > Update, choose the branch; read the changelog and update notes; needs internet access.
 * Not run here (no pfSense). The Backup area and "Encrypt this configuration file" labels are from the restore page’s
 * matching fields; the backup page itself didn't load from here.
 */
import type { GuideSeed } from '.'

const NG = 'https://docs.netgate.com/pfsense/en/latest'
const S = {
  wizard: { title: 'Setup Wizard (pfSense docs)', url: `${NG}/config/setup-wizard.html` },
  admin: { title: 'Admin Access options (pfSense docs)', url: `${NG}/config/advanced-admin.html` },
  users: { title: 'Manage local users (pfSense docs)', url: `${NG}/usermanager/users.html` },
  rules: { title: 'Firewall rule fundamentals (pfSense docs)', url: `${NG}/firewall/fundamentals.html` },
  backup: { title: 'Backup and recovery (pfSense docs)', url: `${NG}/backup/index.html` },
  restore: { title: 'Restoring from backups (pfSense docs)', url: `${NG}/backup/restore.html` },
  upgrade: { title: 'Upgrade guide (pfSense docs)', url: `${NG}/install/upgrade-guide.html` },
}

export const pfsenseBaseline: GuideSeed = {
  slug: 'pfsense-baseline',
  title: 'pfSense firewall baseline',
  summary: 'Take a freshly installed pfSense firewall to a safe baseline. Finish the setup wizard with WAN ingress filtering and an uncommon LAN range, and replace the default password. Use a named admin account, HTTPS for the GUI, key-only SSH or none, and login protection, then take an encrypted backup off the firewall and update it the documented way.',
  outcome: 'By the end the firewall has no default credentials, is managed over HTTPS by named admins from the LAN only, blocks private and bogon addresses arriving on WAN, and has an encrypted configuration backup stored off the box.',
  inShort: 'Run the setup wizard: real or .home.arpa domain, block RFC 1918 and bogon networks on WAN, a LAN range other than 192.168.1.0/24, and a strong admin password (never pfsense). Add a named admin in System → User Manager in the admins group. Set the GUI to HTTPS, enable SSH with Public Key Only or leave it off, and keep login protection on. Keep the anti-lockout rule until your own LAN rules allow GUI access. Download an encrypted backup from Diagnostics → Backup & Restore, and update from System → Update after reading the release notes.',
  keyPoints: [
    { point: 'Netgate is blunt: never leave the password as pfsense. A firewall with default credentials and its GUI or SSH reachable is easily taken over.' },
    { point: 'Block RFC 1918 and bogon networks on WAN: nothing from those ranges should arrive from the internet.' },
    { point: 'The anti-lockout rule keeps GUI and SSH open on LAN. Only disable it once your own LAN rules allow management access.' },
    { point: 'Use HTTPS for the GUI and key-only SSH (or no SSH), and keep login protection on.' },
    { point: 'The whole configuration is one XML file: back it up encrypted, keep it off the firewall, and test a restore.' },
  ],
  guideType: 'baseline',
  category: 'firewalls-vpn',
  vendors: ['netgate'],
  product: 'pfSense',
  difficulty: 'beginner',
  timeMinutes: 45,
  costNote: 'pfSense CE is free; pfSense Plus is licensed by Netgate (included with Netgate appliances)',
  freeToTry: true,
  worksWith: 'pfSense CE 2.8 and pfSense Plus 25.x (docs.netgate.com “latest”, December 2026)',
  licences: 'None for pfSense CE.',
  roles: [{ role: 'The firewall’s admin account (and console access to it)' }],
  prerequisites: [
    { item: 'pfSense installed, with WAN connected to the internet and your management PC on the LAN port.' },
    { item: 'Console access (serial, VGA or the hypervisor console) in case you lock yourself out of the GUI.' },
    { item: 'An SSH public key from your admin PC, if you want SSH.' },
  ],
  blastRadius: 'Changes how the firewall is reached and managed, and its WAN filtering. A wrong LAN address or management rule can cut you off from the GUI; the console still works.',
  productionWarning: 'Do this before the firewall carries production traffic. On a live firewall, change one setting at a time from a LAN machine, with the console open.',
  lockout: {
    beforeYouStart: 'Have the console open (serial, VGA or the hypervisor’s console) before you change the LAN address, GUI protocol, SSH or the anti-lockout rule, and download a backup first. Keep your current browser session open while you test a new one.',
    undo: 'From the console menu, use “Set interface(s) IP address” to fix the LAN address and “Reset webConfigurator password” to get back into the GUI; or restore the backup from Diagnostics → Backup & Restore. Re-enable the anti-lockout rule in System → Advanced → Admin Access.',
  },
  sceneSlug: 'guide-pfsense-baseline',
  variables: [
    { key: 'hostname', label: 'Firewall hostname', default: 'fw01', pattern: '^[a-z0-9-]{1,63}$' },
    { key: 'domain', label: 'Domain', default: 'contoso.example', pattern: '^([a-z0-9-]+\\.)+[a-z]{2,}$', help: 'Use home.arpa if you have no domain.' },
    { key: 'lanIp', label: 'LAN address', default: '10.20.30.1', pattern: '^\\d{1,3}(\\.\\d{1,3}){3}$' },
    { key: 'lanBits', label: 'LAN prefix length', default: '24', pattern: '^\\d{1,2}$' },
    { key: 'adminName', label: 'Your named admin account', default: 'jsmith-admin', pattern: '^[a-z0-9._-]{1,32}$' },
  ],
  steps: [
    {
      key: 'wizard',
      title: 'Finish the setup wizard safely',
      diagramFocus: ['fw', 'wan'],
      why: 'The wizard sets identity, DNS, time, WAN and LAN in one pass. Blocking RFC 1918 and bogon networks on WAN drops traffic from addresses that should never come from the internet. Netgate suggests avoiding 192.168.1.0/24 for LAN if you’ll ever connect VPNs, because it clashes with so many home networks.',
      portal: {
        breadcrumb: [{ item: 'https://192.168.1.1 (first login)' }, { item: 'Setup Wizard' }],
        settings: [
          { setting: 'Hostname / Domain', value: '{{hostname}} / {{domain}}' },
          { setting: 'DNS servers', value: 'Blank (the DNS Resolver handles it) or your preferred resolvers' },
          { setting: 'Time server / Timezone', value: '2.pfsense.pool.ntp.org (default) / Europe/London' },
          { setting: 'WAN: Block RFC1918 Private Networks', value: 'Ticked' },
          { setting: 'WAN: Block bogon networks', value: 'Ticked' },
          { setting: 'LAN IP Address', value: '{{lanIp}}/{{lanBits}}' },
          { setting: 'Admin Password', value: 'A long password from your password manager' },
        ],
      },
      watchOut: 'Changing the LAN address ends your session: renew your PC’s DHCP lease and browse to https://{{lanIp}}. If your WAN itself sits on a private range (for example behind an ISP router), leave Block RFC1918 unticked on that WAN or it will block your own upstream.',
      verify: { expected: 'You can sign in at https://{{lanIp}} with the new password, and the dashboard shows {{hostname}}.{{domain}} with WAN up.' },
      rollback: 'Re-run System → Setup Wizard, or fix the LAN address from the console menu.',
      sources: [S.wizard],
    },
    {
      key: 'admin-user',
      title: 'Use a named admin account',
      diagramFocus: ['fw', 'admin'],
      why: 'A named account per admin shows who changed what in the logs, and means the shared admin password can be locked away. The built-in admin user can’t be deleted or renamed, so keep its password in your password manager as the break-glass login.',
      portal: {
        breadcrumb: [{ item: 'System' }, { item: 'User Manager' }, { item: 'Add' }],
        settings: [
          { setting: 'Username', value: '{{adminName}}' },
          { setting: 'Password', value: 'Its own long password' },
          { setting: 'Group membership', value: 'Move admins from Not Member Of to Member Of' },
          { setting: 'Authorized SSH Keys', value: 'Paste your public key, if you’ll use SSH' },
        ],
      },
      watchOut: 'Sign out and back in as {{adminName}} before you stop using admin, to prove the account works.',
      verify: { expected: '{{adminName}} signs in and can open System → Advanced (proving admin rights).' },
      rollback: 'Delete the user from System → User Manager.',
      sources: [S.users],
    },
    {
      key: 'admin-access',
      title: 'Lock down GUI and SSH access',
      diagramFocus: ['fw', 'admin'],
      why: 'HTTPS keeps credentials encrypted between your browser and the GUI. Key-only SSH removes password guessing; if you don’t need SSH, leave it off. Login protection (sshguard) blocks repeated failed logins to both the GUI and SSH.',
      portal: {
        breadcrumb: [{ item: 'System' }, { item: 'Advanced' }, { item: 'Admin Access' }],
        settings: [
          { setting: 'Protocol', value: 'HTTPS (SSL/TLS)' },
          { setting: 'Anti-lockout', value: 'Leave enabled (unticked “Disable webConfigurator anti-lockout rule”)' },
          { setting: 'Secure Shell Server', value: 'Off, or enabled with SSHd Key Only: Public Key Only' },
          { setting: 'Login Protection', value: 'On, defaults (threshold 30, blocktime 120 s); add monitoring hosts to the pass list' },
        ],
      },
      watchOut: 'Don’t disable the anti-lockout rule until your own LAN rules allow GUI access: Netgate warns that removing it without those rules can block the GUI. Never allow the GUI or SSH from WAN; manage remotely over a VPN instead.',
      verify: { shell: 'bash', code: 'ssh -o PreferredAuthentications=password {{adminName}}@{{lanIp}}', expected: 'Permission denied (publickey) if SSH is key-only (or connection refused if SSH is off), while ssh with your key works.' },
      rollback: 'Switch the setting back on the same page, or re-enable the anti-lockout rule from the console.',
      sources: [S.admin],
    },
    {
      key: 'rules',
      title: 'Check the rules work the way you expect',
      diagramFocus: ['fw', 'wan', 'lan'],
      why: 'pfSense evaluates each interface’s rules top to bottom and the first match wins; anything not passed is blocked by the default deny. Reviewing WAN and LAN now shows exactly what is open before you add services.',
      portal: {
        breadcrumb: [{ item: 'Firewall' }, { item: 'Rules' }],
        settings: [
          { setting: 'WAN', value: 'Only the private and bogon block rules, and nothing that passes to this firewall' },
          { setting: 'LAN', value: 'The anti-lockout rule and the pass rules the install created for LAN' },
        ],
      },
      watchOut: 'Put specific block rules above broad pass rules, because the first match wins. Add egress restrictions on LAN later, one rule at a time, once you know what traffic is normal.',
      verify: { expected: 'From outside, a port scan of the WAN address shows nothing open; from LAN, browsing works.' },
      rollback: 'Delete or disable any rule you added, then Apply Changes.',
      sources: [S.rules],
    },
    {
      key: 'backup',
      title: 'Take an encrypted backup off the firewall',
      diagramFocus: ['backup', 'fw'],
      why: 'The whole configuration is one XML file that can rebuild the firewall. Netgate advises backing up before and after changes, keeping copies off the firewall, and testing them. Encrypt it, because it holds sensitive data such as password hashes and keys.',
      portal: {
        breadcrumb: [{ item: 'Diagnostics' }, { item: 'Backup & Restore' }],
        settings: [
          { setting: 'Backup area', value: 'All' },
          { setting: 'Encrypt this configuration file', value: 'Ticked, with a password stored in your password manager' },
          { setting: 'Download configuration as XML', value: 'Click it, and store the file off the firewall' },
        ],
      },
      watchOut: 'An unencrypted backup is as sensitive as the firewall itself. Test a restore on a spare firewall or VM: restoring applies the configuration and reboots automatically.',
      verify: { expected: 'An encrypted config-{{hostname}}.{{domain}}-….xml file in your backup store.' },
      rollback: 'Nothing to undo.',
      sources: [S.backup, S.restore],
    },
    {
      key: 'update',
      title: 'Keep it updated the documented way',
      diagramFocus: ['fw'],
      why: 'System → Update checks the branch you choose and installs updates. Netgate says to read each release’s changelog and update notes first; a fresh backup makes a bad update recoverable.',
      portal: {
        breadcrumb: [{ item: 'System' }, { item: 'Update' }],
        settings: [
          { setting: 'Branch', value: 'The current stable branch' },
          { setting: 'Before confirming', value: 'Read the release notes and take a new encrypted backup' },
        ],
      },
      watchOut: 'Update in a maintenance window: the firewall reboots and traffic stops while it does. It needs internet access to update.',
      verify: { expected: 'The dashboard shows the new version and no update waiting on the chosen branch.' },
      rollback: 'Reinstall the previous version and restore the backup taken before the update.',
      sources: [S.upgrade, S.backup],
    },
  ],
  finalChecks: 'The password pfsense no longer works. Admins sign in as named accounts over https://{{lanIp}}. Nothing on WAN answers a scan. SSH is off or key-only. An encrypted backup is stored off the firewall and has been test-restored.',
  teardown: 'Not applicable: this is a baseline. To start again, use Diagnostics → Factory Defaults (this erases the configuration).',
  goodLooksLike: [
    { item: 'The default password no longer works, and every admin signs in with their own named account.' },
    { item: 'The web GUI is HTTPS-only, and login protection is on; SSH is off or key-only.' },
    { item: 'Nothing on WAN answers a scan, and WAN ingress filtering (block private and bogon networks) is on.' },
    { item: 'The LAN uses an uncommon private range, so VPN users at home don’t clash with it.' },
    { item: 'An encrypted backup is stored off the firewall, with its password in your password manager, and has been test-restored.' },
    { item: 'You update through System → Update, after taking a backup.' },
  ],
  related: {
    tools: ['firewall-rule-translator', 'cidr-subnet-planner', 'port-lookup', 'password-key-generator'],
    walkthroughs: ['nat-port-forwarding', 'zero-trust-request-path'],
    articles: ['firewall-rule-syntax-iptables-asa-nsg-aws', 'common-tcp-udp-ports-sysadmins', 'password-passphrase-api-key-strength-entropy'],
    cheatSheets: ['common-ports', 'subnetting-cidr'],
    guides: ['opnsense-baseline', 'wireguard-vpn-ubuntu', 'tailscale-acls-remote-admin'],
  },
  nextSteps: [
    { label: 'Firewall rule translator', href: '/apps/firewall-rule-translator' },
    { label: 'WireGuard remote access', href: '/guides/wireguard-vpn-ubuntu' },
  ],
  faqs: [
    { question: 'What is the default pfSense login?', answer: 'admin with the password pfsense. Change it in the setup wizard; on pfSense Plus 24.03 and later changing it is mandatory and the default can’t be reused.' },
    { question: 'Should I block private networks on WAN?', answer: 'Yes, unless your WAN itself gets a private address from an upstream router. Private and bogon addresses should never arrive from the internet.' },
    { question: 'What is the anti-lockout rule?', answer: 'A built-in rule that always allows GUI and SSH access on LAN, overriding your own rules. Leave it on until you’ve written LAN rules that allow management access.' },
    { question: 'How do I get back in if I lock myself out?', answer: 'Use the console: its menu can reset the LAN address and the GUI password, or you can restore a backup.' },
  ],
  status: 'draft',
  needsChalksReview: true,
  reviewIntervalDays: 60,
  reviewNotes: 'Written 13 Dec 2026 by build chat 2 (firewalls wave). Lock-out risk (LAN address, GUI protocol, SSH, anti-lockout), so a draft for Chalks. From Netgate’s pfSense docs: setup wizard, admin access, users, firewall fundamentals, backup and restore, upgrade guide. Not run here (no pfSense). The backup page’s field labels (“Backup area”, “Encrypt this configuration file”, “Download configuration as XML”) and the console menu option names in the undo section are pfSense’s usual labels, matched to the restore page’s fields but not read from the backup page (it didn’t load here); the Europe/London timezone is our default. Check them at the 60-day review.',
}
