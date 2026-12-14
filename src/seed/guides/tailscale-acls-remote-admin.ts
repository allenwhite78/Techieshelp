/**
 * Linux and self-hosting wave (content plan order 5, G7 pulled forward), batch 2, guide 1: Tailscale for remote admin
 * access with grants (the access-policy syntax Tailscale now recommends), tags and Tailscale SSH, then closing public SSH.
 * LOCK-OUT RISK (replacing the allow-all policy and closing port 22 to the internet), so it goes in as a draft for Chalks.
 * Sources checked 13 Dec 2026 on Tailscale’s docs (tailscale.com/kb, which moved to tailscale.com/docs the same day):
 * - Install on Linux: `curl -fsSL https://tailscale.com/install.sh | sh` (or the packages page), `sudo tailscale up`
 *   prints a sign-in URL; `tailscale set --ssh`; `--force-reauth`.
 * - Access control (1018): grants are the recommended syntax for new policies, ACLs keep working; edit on the admin
 *   console's Access controls page; a new tailnet allows all devices to talk; rules are directional, deny by default.
 * - Grants (1324): src / dst / ip, `"ip": ["tcp:443", "udp:53"]` style; grants and legacy ACLs can coexist.
 * - Policy syntax (1337): groups, tagOwners, ssh rules with users; HuJSON with comments and trailing commas; tests.
 * - Tags (1068): define in tagOwners first; `sudo tailscale up --advertise-tags=tag:server --force-reauth`;
 *   tagging removes the user; tagged devices have key expiry disabled by default.
 * - Tailscale SSH (1193): `tailscale set --ssh` once per host; ssh rules with accept or check (re-authenticate; default
 *   12 h checkPeriod); the default policy's ssh rule (own devices, check mode); changing the ssh section replaces it.
 * - Key expiry (1028): 180 days by default; disable for trusted servers. Auth keys (1085): one-off or reusable,
 *   ephemeral, tagged, 1–90 days; reusable keys are dangerous if stolen, keep them in a vault.
 * - ufw(8) (Ubuntu 24.04, ufw 0.36.2-6): `allow in on <interface> to any port <port>`; checked with --dry-run here.
 * Not run here: no tailnet. The policy file below was checked as valid JSON with comments stripped.
 */
import type { GuideSeed } from '.'

const S = {
  install: { title: 'Install Tailscale on Linux', url: 'https://tailscale.com/docs/install/linux' },
  acls: { title: 'Tailscale access control', url: 'https://tailscale.com/docs/features/access-control/acls' },
  grants: { title: 'Grants (Tailscale)', url: 'https://tailscale.com/docs/features/access-control/grants' },
  syntax: { title: 'Tailnet policy file syntax', url: 'https://tailscale.com/docs/reference/syntax/policy-file' },
  tags: { title: 'Tags (Tailscale)', url: 'https://tailscale.com/docs/features/tags' },
  ssh: { title: 'Tailscale SSH', url: 'https://tailscale.com/docs/features/tailscale-ssh' },
  expiry: { title: 'Key expiry (Tailscale)', url: 'https://tailscale.com/docs/features/access-control/key-expiry' },
  authKeys: { title: 'Auth keys (Tailscale)', url: 'https://tailscale.com/docs/features/access-control/auth-keys' },
  ufwMan: { title: 'ufw(8) manual page (Ubuntu)', url: 'https://manpages.ubuntu.com/manpages/noble/man8/ufw.8.html' },
}

const POLICY = `{
  // Who the administrators are (people sign in with your identity provider).
  "groups": {
    "group:admins": ["{{adminEmail}}"],
  },
  // Only admins may tag a device as a server.
  "tagOwners": {
    "tag:server": ["group:admins"],
  },
  "grants": [
    // Admins reach servers on SSH and HTTPS only.
    {
      "src": ["group:admins"],
      "dst": ["tag:server"],
      "ip": ["tcp:22", "tcp:443"],
    },
    // Everyone can reach their own devices.
    {
      "src": ["autogroup:member"],
      "dst": ["autogroup:self"],
      "ip": ["*"],
    },
  ],
  "ssh": [
    // Admins SSH to servers as {{serverUser}}, re-authenticating every 12 hours.
    {
      "action": "check",
      "src": ["group:admins"],
      "dst": ["tag:server"],
      "users": ["{{serverUser}}"],
    },
  ],
}`

export const tailscaleAclsRemoteAdmin: GuideSeed = {
  slug: 'tailscale-acls-remote-admin',
  title: 'Tailscale for remote server admin: grants, tags and Tailscale SSH',
  summary: 'Reach your servers over Tailscale instead of the open internet: tag them, replace the allow-all policy with grants that let only admins reach SSH and HTTPS, turn on Tailscale SSH with re-authentication, then close public SSH.',
  outcome: 'By the end your servers are tagged in your tailnet, only your admin group can reach them (and only on the ports you choose), SSH goes through Tailscale with your identity provider, and port 22 is closed to the internet.',
  inShort: 'Install Tailscale on each server and sign it in. In the policy file, define an admins group and a tag:server owned by it, replace the default allow-all with grants (admins → tag:server on tcp:22 and tcp:443, everyone → their own devices) and an ssh rule in check mode. Tag the servers, turn on Tailscale SSH, prove it works from a second session, then allow SSH only on the tailscale0 interface in ufw.',
  keyPoints: [
    { point: 'A new tailnet lets every device reach every other; access is only restricted once you replace the default policy.' },
    { point: 'Grants are Tailscale’s recommended policy syntax: src, dst and ip (protocol and port).' },
    { point: 'Define a tag in tagOwners before you tag a device; tagging removes the user and turns off key expiry by default.' },
    { point: 'Tailscale SSH in check mode makes admins sign in again with your identity provider, every 12 hours by default.' },
    { point: 'Keep a console way in until SSH over Tailscale is proven, then close port 22 to the internet.' },
  ],
  guideType: 'deploy',
  category: 'linux',
  vendors: ['tailscale'],
  product: 'Tailscale',
  difficulty: 'intermediate',
  timeMinutes: 45,
  costNote: 'Free on the Personal plan for small use; tags, grants and Tailscale SSH are on every plan. See Tailscale pricing for teams.',
  freeToTry: true,
  worksWith: 'Tailscale on Ubuntu Server 22.04 LTS and later, and the Tailscale admin console (December 2026)',
  licences: 'A Tailscale account (Personal, Starter, Premium or Enterprise).',
  roles: [{ role: 'Tailscale Admin or Owner (to edit the policy file)' }, { role: 'sudo on each server, plus console access (cloud provider console, hypervisor console or a keyboard and screen)' }],
  prerequisites: [
    { item: 'A Tailscale account signed in with your organisation’s identity provider, and Tailscale on your own laptop.' },
    { item: 'Servers running Ubuntu Server (hardened, see the Ubuntu Server hardening guide), with the account {{serverUser}} on each.' },
    { item: 'A console way into each server that doesn’t depend on SSH or Tailscale.' },
  ],
  blastRadius: 'Replacing the default policy changes who can reach what across the whole tailnet: devices that aren’t covered by a grant stop being able to connect. Closing port 22 on {{serverName}} ends SSH from the internet.',
  productionWarning: 'Make the policy change and the firewall change separately, and test each from a second session before you close the first. Tell other tailnet users before you replace the allow-all policy.',
  lockout: {
    beforeYouStart: 'Sign in to each server’s console (not SSH) once to check the way back works. Keep a normal SSH session open while you change the policy and the firewall. Copy the current policy file somewhere safe before you edit it.',
    undo: 'Policy: paste the saved policy back on the Access controls page (or restore the default allow-all from Tailscale’s policy syntax examples). Firewall: from the console, run sudo ufw allow OpenSSH. Tailscale SSH: sudo tailscale set --ssh=false.',
  },
  sceneSlug: 'guide-tailscale-admin',
  variables: [
    { key: 'adminEmail', label: 'An admin’s sign-in email', default: 'alex@contoso.example', pattern: '^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$' },
    { key: 'serverName', label: 'Server name', default: 'web01', pattern: '^[a-z0-9-]{1,63}$' },
    { key: 'serverUser', label: 'Account to SSH in as', default: 'alex', pattern: '^[a-z_][a-z0-9_-]{0,31}$' },
  ],
  steps: [
    {
      key: 'install',
      title: 'Install Tailscale on the server and sign it in',
      diagramFocus: ['server'],
      why: 'Each server joins your tailnet with its own key, and gets a stable private address that only other tailnet devices can reach.',
      cli: { tool: 'other', code: 'curl -fsSL https://tailscale.com/install.sh | sh\nsudo tailscale up' },
      watchOut: 'tailscale up prints a sign-in URL; open it on your laptop and approve the server. If you’d rather not pipe a script into the shell, Tailscale’s packages page has the manual apt steps.',
      verify: { shell: 'bash', code: 'tailscale status\ntailscale ip -4', expected: 'The server listed with a 100.x.y.z address, and your laptop listed as a peer.' },
      rollback: 'sudo tailscale logout, then remove the device on the admin console’s Machines page (and sudo apt remove tailscale).',
      sources: [S.install],
    },
    {
      key: 'policy',
      title: 'Replace the allow-all policy with grants',
      diagramFocus: ['policy', 'admin', 'member'],
      why: 'A new tailnet lets every device reach every other. Grants are directional and deny everything else, so admins can reach servers on SSH and HTTPS, people can reach their own devices, and nothing else gets through.',
      portal: {
        breadcrumb: [{ item: 'Tailscale admin console' }, { item: 'Access controls' }],
        settings: [
          { setting: 'Before you edit', value: 'Copy the current policy file somewhere safe' },
          { setting: 'Policy file', value: 'Replace with the policy below (keep any extra sections you rely on)' },
        ],
      },
      cli: { tool: 'other', code: POLICY },
      watchOut: 'The policy file is HuJSON, so comments and trailing commas are fine. Remove the default allow-all rule, or every device can still reach every other. Replacing the ssh section replaces the default “own devices” rule too. Add tests (see Tailscale’s policy syntax page) so a future edit can’t silently open access.',
      verify: { expected: 'The admin console saves the policy without errors. From a device signed in as someone outside group:admins, the server’s 100.x address doesn’t answer on port 22.' },
      rollback: 'Paste the saved policy back on the Access controls page.',
      sources: [S.acls, S.grants, S.syntax],
    },
    {
      key: 'tag',
      title: 'Tag the server',
      diagramFocus: ['server'],
      why: 'Grants target tag:server, so access follows the role of the machine rather than whoever set it up. Tagging removes the user from the device, so it no longer depends on one person’s account.',
      cli: { tool: 'other', code: 'sudo tailscale up --advertise-tags=tag:server --force-reauth' },
      watchOut: 'The tag must exist in tagOwners first (previous step), and you must be in group:admins to apply it. Tagged devices have key expiry disabled by default, so treat a tagged server’s Tailscale key like any server credential and remove the device when the server is retired.',
      verify: { shell: 'bash', code: 'tailscale status --self', expected: 'The server shown with tag:server instead of a user, after you approve the re-authentication URL.' },
      rollback: 'Remove the tag on the admin console’s Machines page (… → Edit ACL tags), or re-authenticate without --advertise-tags.',
      sources: [S.tags, S.expiry],
    },
    {
      key: 'ssh',
      title: 'Turn on Tailscale SSH',
      diagramFocus: ['server', 'admin'],
      why: 'Tailscale SSH authenticates with your tailnet identity instead of server-side keys, and check mode makes admins sign in again with your identity provider before a session starts.',
      cli: { tool: 'other', code: 'sudo tailscale set --ssh\n# From your laptop (signed in as an admin):\nssh {{serverUser}}@{{serverName}}' },
      watchOut: 'Tailscale SSH only uses accounts that already exist on the server. In check mode you’re asked to re-authenticate in the browser; after that you aren’t asked again until the check period (12 hours by default) ends.',
      verify: { expected: 'The ssh command opens a browser check, then a shell as {{serverUser}} on {{serverName}}, without your SSH key.' },
      rollback: 'sudo tailscale set --ssh=false (normal SSH on port 22 keeps working until the next step).',
      sources: [S.ssh],
    },
    {
      key: 'close-public-ssh',
      title: 'Allow SSH only over Tailscale',
      diagramFocus: ['firewall', 'internet'],
      why: 'Once admin access works over the tailnet, port 22 doesn’t need to face the internet at all. This removes the server from every internet-wide SSH scan.',
      cli: { tool: 'other', code: 'sudo ufw allow in on tailscale0 to any port 22 proto tcp\nsudo ufw delete allow OpenSSH\nsudo ufw status verbose' },
      watchOut: 'Do this from a session over Tailscale, keep it open, and test a new Tailscale session before closing it. Tailscale SSH doesn’t need the ufw rule; the rule keeps normal OpenSSH reachable over the tailnet as a fallback. If your cloud provider has its own firewall, close 22 there too.',
      verify: { shell: 'bash', code: 'sudo ufw status verbose\n# From outside the tailnet (phone hotspot, Tailscale disconnected):\nnc -vz -w 5 <server public IP> 22', expected: 'ufw shows 22/tcp on tailscale0 ALLOW IN Anywhere and no OpenSSH rule; the nc test from outside times out.' },
      rollback: 'From the console or a Tailscale session: sudo ufw allow OpenSSH.',
      sources: [S.ufwMan],
    },
    {
      key: 'auth-keys',
      title: 'For automated servers, use tagged auth keys',
      diagramFocus: ['policy'],
      why: 'Servers built by scripts or Terraform can join without a browser using an auth key. A tagged, one-off key joins the server with tag:server straight away.',
      portal: {
        breadcrumb: [{ item: 'Tailscale admin console' }, { item: 'Settings' }, { item: 'Keys' }, { item: 'Generate auth key' }],
        settings: [
          { setting: 'Reusable', value: 'Off (one-off) unless you really need it' },
          { setting: 'Expiration', value: 'As short as practical (1–90 days)' },
          { setting: 'Tags', value: 'tag:server' },
        ],
      },
      cli: { tool: 'other', code: '# The key is a secret: pass it from your secrets manager, never paste it into scripts or tickets\nsudo tailscale up --auth-key="$TS_AUTHKEY"' },
      watchOut: 'Reusable keys are dangerous if stolen: keep them in a key vault or secrets manager, and prefer one-off keys.',
      verify: { expected: 'The new server appears on the Machines page tagged tag:server, with no user.' },
      rollback: 'Revoke the key on the Keys page; remove any device it added.',
      sources: [S.authKeys],
    },
  ],
  finalChecks: 'From your admin laptop, ssh {{serverUser}}@{{serverName}} works through Tailscale SSH after a browser check. From a device signed in as a non-admin, the server doesn’t answer. From the internet, port 22 on the server’s public address is closed. The admin console shows the server tagged tag:server.',
  teardown: 'To remove it, first re-open public SSH from the console or a Tailscale session (sudo ufw allow OpenSSH) and test it, then turn off Tailscale SSH (sudo tailscale set --ssh=false), run sudo tailscale logout, remove the device on the admin console’s Machines page and uninstall with sudo apt remove tailscale. Restore your saved policy if other devices still use the tailnet. Cost: free on the Personal plan for small use; see Tailscale pricing for teams.',
  related: {
    tools: ['vpn-tunnel-builder', 'port-lookup', 'cidr-subnet-planner'],
    walkthroughs: ['vpn-vs-ztna', 'zero-trust-request-path'],
    articles: ['identity-architecture-oidc-saml-zero-trust', 'ssh-config-and-keys-guide'],
    cheatSheets: ['common-ports'],
    guides: ['ubuntu-server-hardening', 'wireguard-vpn-ubuntu', 'cloudflare-tunnel-publish-app'],
  },
  nextSteps: [
    { label: 'Harden the Ubuntu servers first', href: '/guides/ubuntu-server-hardening' },
    { label: 'VPN vs zero trust access (walkthrough)', href: '/walkthroughs/vpn-vs-ztna' },
    { label: 'WireGuard without a coordination service', href: '/guides/wireguard-vpn-ubuntu' },
  ],
  faqs: [
    { question: 'Should I use grants or ACLs in Tailscale?', answer: 'Grants. Tailscale recommends them for all new policy files; ACLs keep working but won’t get new features, and the two can coexist in one file.' },
    { question: 'Why can every device in my tailnet reach every other?', answer: 'A new tailnet’s default policy allows all devices to connect. Access is restricted only once you replace that rule with grants.' },
    { question: 'Do tagged servers need re-authenticating every 180 days?', answer: 'No. Tagged devices have key expiry disabled by default. Remove them from the tailnet when the server is retired.' },
    { question: 'What does Tailscale SSH check mode do?', answer: 'It asks the user to sign in again with your identity provider before the session starts, then doesn’t ask again for the check period (12 hours by default).' },
    { question: 'Is Tailscale or WireGuard better for remote admin?', answer: 'Tailscale uses WireGuard underneath and adds identity, central policy and SSH without managing keys by hand. Plain WireGuard has no outside service but you manage every key and rule yourself.' },
  ],
  status: 'draft',
  needsChalksReview: true,
  reviewIntervalDays: 60,
  reviewNotes: 'Written 13 Dec 2026 by build chat 2 (Linux wave, batch 2). Lock-out risk (policy replacement and closing public SSH), so a draft for Chalks. From Tailscale’s docs (moved from /kb to /docs on 13 Dec 2026; links updated): install on Linux, access control, grants, policy syntax, tags, Tailscale SSH, key expiry, auth keys; ufw(8) for the interface rule (ufw --dry-run here). The policy combines the KB’s documented forms (groups, tagOwners, grants with "tcp:443"-style ip, an ssh check rule) and was checked as valid JSON once comments are stripped; it wasn’t saved to a live tailnet. The KB gives no tests example for grants with tags, so the guide points to the tests section instead of guessing one. The Tailscale-vs-WireGuard FAQ is general, not quoted.',
}
