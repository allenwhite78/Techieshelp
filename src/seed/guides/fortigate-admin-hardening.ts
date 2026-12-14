/**
 * Firewalls wave (content plan order 6, G4), guide 4: FortiGate initial administrative hardening. Lock-out risk (trusted
 * hosts, admin ports, interface admin access), so a draft for Chalks.
 * Sources checked 13 Dec 2026 (docs.fortinet.com and Fortinet's community knowledge base):
 * - FortiOS 7.6 best practices, hardening: idle timeout under ten minutes; non-standard HTTPS and SSH admin ports; disable
 *   weak encryption; replace the HTTPS certificate with a trusted one; disable HTTP and Telnet; disable HTTP-to-HTTPS
 *   redirection (or set admin-host); PBKDF2 password hashes from 7.6.1 (PB2 prefix after each admin logs in); maintainer
 *   account removed from 7.2.4.
 * - FortiOS 7.6 administration guide, ports: config system global, set admin-sport, admin-ssh-port,
 *   admin-https-redirect; include the port in the URL after a change.
 * - FortiOS 7.6 administration guide, lockout: admin-lockout-threshold and admin-lockout-duration (e.g. 1 and 300).
 * - FortiOS 8.0 administration guide, administrator account options: when trusted hosts are defined for all
 *   administrators, admin access on each interface is limited to them (except ping); MFA with FortiToken.
 * - Hardening your FortiGate (system administrator best practices): trusted hosts per administrator apply to HTTPS, SSH
 *   and SNMP, first match; config system admin, edit, set trusthost1 <ip> <mask>.
 * - Fortinet community, system administrator best practices: don't allow admin access on the internet-facing
 *   interface (Network > Interfaces, Administrative Access off); up to 10 trusted hosts; one admin without trusted hosts
 *   leaves access open from any address; its example uses a five-minute idle timeout (a sample value, not the default).
 * - CLI reference 7.6, config system admin: trusthost1–10 and ip6-trusthost1–10 (default: any address).
 * Not run here (no FortiGate).
 */
import type { GuideSeed } from '.'

const FD = 'https://docs.fortinet.com/document/fortigate'
const S = {
  bp: { title: 'FortiOS 7.6 best practices: hardening', url: `${FD}/7.6.0/best-practices/103945` },
  ports: { title: 'Configuring administrative ports (FortiOS 7.6)', url: `${FD}/7.6.7/administration-guide/616955` },
  lockout: { title: 'Administrator password retries and lockout time (FortiOS 7.6)', url: `${FD}/7.6.7/administration-guide/631730` },
  accountOpts: { title: 'Administrator account options (FortiOS 8.0)', url: `${FD}/8.0.0/administration-guide/14906` },
  hardening: { title: 'System administrator best practices (Hardening your FortiGate)', url: `${FD}/6.4.0/hardening-your-fortigate/582009` },
  cliAdmin: { title: 'config system admin (FortiOS 7.6 CLI reference)', url: `${FD}/7.6.4/cli-reference/390485493/config-system-admin` },
  community: { title: 'System administrator best practices (Fortinet community)', url: 'https://community.fortinet.com/fortigate-3/system-administrator-best-practices-for-fortigate-and-fortiproxy-92241' },
}

const TRUST = `config system admin
    edit "{{adminName}}"
        set trusthost1 {{mgmtNet}} {{mgmtMask}}
    next
    edit "admin"
        set trusthost1 {{mgmtNet}} {{mgmtMask}}
    next
end
show system admin`

const GLOBAL = `config system global
    set admin-sport {{httpsPort}}
    set admin-ssh-port {{sshPort}}
    set admin-https-redirect disable
    set admintimeout 5
    set admin-lockout-threshold 3
    set admin-lockout-duration 300
end`

const WAN = `config system interface
    edit "{{wanPort}}"
        unset allowaccess
    next
end
show system interface {{wanPort}}`

export const fortigateAdminHardening: GuideSeed = {
  slug: 'fortigate-admin-hardening',
  title: 'FortiGate initial setup: harden administrative access',
  summary: 'Lock down how a new FortiGate is managed. Use a named super-admin with MFA, and trusted hosts on every administrator account, including the built-in admin. Take admin access off the internet-facing interface, move HTTPS and SSH to non-standard ports, and set short idle timeouts and login lockout. Follow Fortinet’s hardening list for certificates, insecure protocols and password hashes.',
  outcome: 'By the end the FortiGate can only be managed from your management network, by named administrators with MFA, over HTTPS and SSH on non-standard ports, with nothing management-related answering on its internet interface.',
  inShort: 'Create a named super_admin with MFA in System → Administrators. Set trusthost1 to your management subnet on every administrator account, including admin: one account without trusted hosts leaves access open from anywhere. Unset allowaccess on the WAN interface. In config system global set admin-sport and admin-ssh-port to non-standard ports, disable admin-https-redirect, set admintimeout 5 and a lockout threshold and duration. Then replace the HTTPS certificate and check every admin’s password hash shows PB2 on FortiOS 7.6.1 or later.',
  keyPoints: [
    { point: 'Trusted hosts only protect you if every administrator account has them: one account without trusted hosts leaves management open from any address.' },
    { point: 'Don’t allow administrative access on the internet-facing interface; manage remotely over a VPN.' },
    { point: 'Use non-standard HTTPS and SSH admin ports, disable HTTP and Telnet, and disable the HTTP-to-HTTPS redirect.' },
    { point: 'Set a short idle timeout (Fortinet suggests under ten minutes) and lock accounts after a few failed logins.' },
    { point: 'From FortiOS 7.6.1, admin passwords move to PBKDF2 hashes only when each admin logs in or has the password reset.' },
  ],
  guideType: 'baseline',
  category: 'firewalls-vpn',
  vendors: ['fortinet'],
  product: 'FortiGate',
  difficulty: 'intermediate',
  timeMinutes: 40,
  costNote: 'No extra cost; FortiToken Mobile MFA includes two free trial tokens per registered FortiGate',
  freeToTry: false,
  worksWith: 'FortiOS 7.6 and 8.0 on FortiGate appliances and FortiGate-VM (December 2026)',
  licences: 'None beyond the FortiGate; extra FortiTokens if you need more than the included ones.',
  roles: [{ role: 'super_admin on the FortiGate, and console access to it' }],
  prerequisites: [
    { item: 'A FortiGate on a current FortiOS 7.6 or 8.0 patch release, reachable from a PC on the management network ({{mgmtNet}}).' },
    { item: 'Console (serial or hypervisor) access in case trusted hosts or port changes cut you off.' },
    { item: 'An authenticator app for FortiToken Mobile, or another MFA method your FortiGate supports.' },
  ],
  blastRadius: 'Changes how administrators reach {{hostname}}: which addresses, ports and interfaces are accepted. Traffic through the firewall isn’t affected.',
  productionWarning: 'Keep a CLI session open (or the console) while you apply trusted hosts and port changes, and test a new login before closing it.',
  lockout: {
    beforeYouStart: 'Back up the configuration first, keep an existing admin session or the console open, and confirm your PC’s address is inside {{mgmtNet}} {{mgmtMask}}.',
    undo: 'From the console or the open session: set trusthost1 0.0.0.0 0.0.0.0 on the affected admin, set admin-sport 443 and admin-ssh-port 22 in config system global, and set allowaccess https ssh on an internal interface. Restore the backup if needed.',
  },
  sceneSlug: 'guide-fortigate-hardening',
  variables: [
    { key: 'hostname', label: 'FortiGate hostname', default: 'fgt01', pattern: '^[A-Za-z0-9-]{1,35}$' },
    { key: 'adminName', label: 'Your named administrator', default: 'jsmith-admin', pattern: '^[A-Za-z0-9._-]{1,64}$' },
    { key: 'mgmtNet', label: 'Management network address', default: '10.10.99.0', pattern: '^\\d{1,3}(\\.\\d{1,3}){3}$' },
    { key: 'mgmtMask', label: 'Management network mask', default: '255.255.255.0', pattern: '^\\d{1,3}(\\.\\d{1,3}){3}$' },
    { key: 'wanPort', label: 'Internet-facing interface', default: 'wan1', pattern: '^[A-Za-z0-9._-]{1,15}$' },
    { key: 'httpsPort', label: 'New HTTPS admin port', default: '8443', pattern: '^\\d{2,5}$' },
    { key: 'sshPort', label: 'New SSH admin port', default: '2222', pattern: '^\\d{2,5}$' },
  ],
  steps: [
    {
      key: 'named-admin',
      title: 'Create a named administrator with MFA',
      diagramFocus: ['admin', 'fgt'],
      why: 'A named account per person shows who changed what, and MFA stops a stolen password being enough. Keep the built-in admin account for emergencies, with its own long password and trusted hosts.',
      portal: {
        breadcrumb: [{ item: 'FortiGate' }, { item: 'System' }, { item: 'Administrators' }, { item: 'Create New' }, { item: 'Administrator' }],
        settings: [
          { setting: 'User Name', value: '{{adminName}}' },
          { setting: 'Type', value: 'Local User, with a long password from your password manager' },
          { setting: 'Administrator Profile', value: 'super_admin' },
          { setting: 'Two-factor Authentication', value: 'On, FortiToken (or email/SMS if that’s all you have)' },
        ],
      },
      watchOut: 'Sign in as {{adminName}} with MFA in a new browser session before going further.',
      verify: { expected: '{{adminName}} signs in with a token code and sees System → Administrators.' },
      rollback: 'Delete the administrator.',
      sources: [S.accountOpts, S.hardening],
    },
    {
      key: 'trusted-hosts',
      title: 'Set trusted hosts on every administrator',
      diagramFocus: ['admin', 'fgt'],
      why: 'Trusted hosts limit where an administrator can log in from, for HTTPS, SSH and SNMP. Fortinet notes that the protection only fully applies when every administrator has them: a single account left at the default accepts logins from any address.',
      cli: { tool: 'other', code: TRUST },
      watchOut: 'Add the same trusted host to every other administrator account too, including API and backup accounts. Up to 10 trusted hosts per local administrator; for SSO administrators, follow Fortinet’s separate trusted-hosts guidance.',
      verify: { expected: 'show system admin lists trusthost1 {{mgmtNet}} {{mgmtMask}} for every administrator, and a login from outside {{mgmtNet}} is refused.' },
      rollback: 'edit the admin and set trusthost1 0.0.0.0 0.0.0.0 (from the console if you’re locked out).',
      sources: [S.hardening, S.accountOpts, S.cliAdmin, S.community],
    },
    {
      key: 'wan',
      title: 'Turn off admin access on the internet interface',
      diagramFocus: ['fgt', 'internet'],
      why: 'Fortinet’s advice is not to allow administrative access on the internet-facing interface at all. Clearing allowaccess on {{wanPort}} stops HTTPS, SSH, HTTP, Telnet and ping answering there; manage remotely over a VPN instead.',
      cli: { tool: 'other', code: WAN },
      watchOut: 'Make sure you’re connected through an internal interface, not {{wanPort}}, before running this. If you rely on ping to the WAN for monitoring, set allowaccess ping instead of unsetting it.',
      verify: { expected: 'No set allowaccess line under {{wanPort}}, and from the internet the WAN address doesn’t answer on 443, 22, {{httpsPort}} or {{sshPort}}.' },
      rollback: 'edit "{{wanPort}}" and set allowaccess with the protocols you removed.',
      sources: [S.community, S.hardening],
    },
    {
      key: 'global',
      title: 'Move admin ports and set timeouts and lockout',
      diagramFocus: ['fgt'],
      why: 'Fortinet’s 7.6 hardening list recommends non-standard HTTPS and SSH admin ports, disabling the HTTP-to-HTTPS redirect, and an idle timeout under ten minutes. The lockout settings lock an account after three failed logins for five minutes.',
      cli: { tool: 'other', code: GLOBAL },
      watchOut: 'After the port change you reach the GUI at https://<address>:{{httpsPort}} and SSH on port {{sshPort}}; make sure they don’t clash with other services such as SSL VPN. A threshold of 1 is stricter but locks you out after one typo.',
      verify: { shell: 'text', code: 'show system global | grep -E "admin-sport|admin-ssh-port|admin-https-redirect|admintimeout|admin-lockout"', expected: 'The ports, redirect disabled, a 5-minute timeout and the lockout values you set.' },
      rollback: 'set admin-sport 443, admin-ssh-port 22 and the previous timeout and lockout values in config system global.',
      sources: [S.bp, S.ports, S.lockout],
    },
    {
      key: 'finish',
      title: 'Finish Fortinet’s hardening list',
      diagramFocus: ['fgt'],
      why: 'The rest of Fortinet’s 7.6 list: replace the self-signed HTTPS certificate with a trusted one for the FortiGate’s name, keep HTTP and Telnet disabled everywhere, and on FortiOS 7.6.1 or later make sure every admin password has moved to a PBKDF2 hash.',
      portal: {
        breadcrumb: [{ item: 'FortiGate' }, { item: 'System' }, { item: 'Settings' }],
        settings: [
          { setting: 'HTTPS server certificate', value: 'A trusted certificate for the FortiGate’s FQDN' },
          { setting: 'Admin password hashes (7.6.1+)', value: 'Each admin logs in once, or a super_admin resets it; hashes then start PB2, not SH2' },
        ],
      },
      watchOut: 'Watch Fortinet’s PSIRT advisories and keep FortiOS on a current patch release: most FortiGate compromises use known, already-fixed flaws.',
      verify: { expected: 'The browser trusts the GUI certificate, no interface allows HTTP or Telnet, and every administrator’s password hash starts PB2.' },
      rollback: 'Switch the HTTPS server certificate back to the factory one.',
      sources: [S.bp],
    },
  ],
  finalChecks: 'From the internet, the FortiGate answers nothing management-related. From inside {{mgmtNet}}, admins reach https://<address>:{{httpsPort}} and SSH on {{sshPort}} with MFA. Every admin account shows a trusted host, idle sessions end after 5 minutes, and repeated failed logins lock the account.',
  teardown: 'Not applicable: this is a baseline.',
  goodLooksLike: [
    { item: 'Every administrator is a named account with MFA, and every account, including the built-in admin, has trusted hosts set.' },
    { item: 'Nothing management-related answers on the internet-facing interface.' },
    { item: 'HTTPS and SSH admin access use non-standard ports from inside the management network only.' },
    { item: 'Idle admin sessions time out after 5 minutes, and repeated failed logins lock the account.' },
    { item: 'The remaining items on Fortinet’s hardening list (certificates, insecure protocols, password hashing) are done.' },
  ],
  related: {
    tools: ['firewall-rule-translator', 'password-key-generator', 'port-lookup', 'cidr-subnet-planner'],
    walkthroughs: ['zero-trust-request-path', 'nat-port-forwarding'],
    articles: ['firewall-rule-syntax-iptables-asa-nsg-aws', 'site-to-site-ipsec-vpn-settings'],
    cheatSheets: ['common-ports'],
    guides: ['fortigate-azure-site-to-site-vpn', 'pfsense-baseline', 'mikrotik-routeros-baseline'],
  },
  nextSteps: [
    { label: 'FortiGate to Azure site-to-site VPN', href: '/guides/fortigate-azure-site-to-site-vpn' },
    { label: 'Site-to-site IPsec VPN settings', href: '/articles/site-to-site-ipsec-vpn-settings' },
  ],
  faqs: [
    { question: 'Why must every administrator have trusted hosts?', answer: 'If any one administrator account has no trusted hosts, the FortiGate still accepts management connections from any address on the enabled services. Set them on all accounts.' },
    { question: 'Should I disable the HTTP-to-HTTPS redirect?', answer: 'Fortinet’s 7.6 hardening list says to disable it, or if you must keep it, set admin-host so the redirect goes to the right name.' },
    { question: 'What idle timeout should I use?', answer: 'Fortinet suggests under ten minutes; five is a common choice.' },
    { question: 'How do I manage the FortiGate remotely if the WAN has no admin access?', answer: 'Connect over a VPN to an internal interface or the management network, and allow admin access only there.' },
  ],
  status: 'draft',
  needsChalksReview: true,
  reviewIntervalDays: 60,
  reviewNotes: 'Written 13 Dec 2026 by build chat 2 (firewalls wave). Lock-out risk (trusted hosts, ports, interface access), so a draft for Chalks. From Fortinet’s FortiOS 7.6 best-practices hardening page, the 7.6 administration guide (ports, lockout), the 8.0 administrator account options, the CLI reference for config system admin, the Hardening your FortiGate guide and Fortinet’s community best-practices article. Not run here (no FortiGate). unset allowaccess and the show/grep check are standard FortiOS CLI not each re-fetched; the GUI labels in the first and last steps are FortiOS’s usual ones. Check at the 60-day review.',
}
