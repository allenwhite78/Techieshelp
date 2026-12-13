/**
 * Linux and self-hosting wave (content plan order 5, G7 pulled forward), guide 1: Ubuntu Server hardening baseline.
 * LOCK-OUT RISK (SSH and firewall changes over SSH), so it goes in as a draft for Chalks.
 * Sources checked 12 Dec 2026 on Ubuntu Server documentation (ubuntu.com/server/docs) and the sshd_config(5) and ufw(8)
 * pages shipped in Ubuntu 24.04's openssh-server 1:9.6p1-3ubuntu13.20 and ufw 0.36.2-6 packages:
 * - OpenSSH server: snippets in /etc/ssh/sshd_config.d/ override the main file; `sudo sshd -t`;
 *   `sudo systemctl restart ssh.service`; `ssh-keygen -t ed25519`; `ssh-copy-id username@target_machine`.
 * - sshd_config(5): PasswordAuthentication and KbdInteractiveAuthentication default yes; PermitRootLogin values;
 *   "for each keyword, the first obtained value will be used", so a 00- snippet wins over cloud-init's 50- snippet
 *   (checked here with `sshd -T`).
 * - User management: `sudo adduser username`, `sudo adduser username groupname`, sudo group gives full root through
 *   sudo, root disabled by default, `sudo passwd -l`.
 * - Firewalls: ufw initially disabled; `sudo ufw allow 22`, `sudo ufw enable`, `sudo ufw status verbose`,
 *   `sudo ufw status numbered`, `sudo ufw disable`, `sudo ufw app list` (the OpenSSH profile comes with openssh-server).
 * - Automatic updates: unattended-upgrades installed by default with security updates on; 50unattended-upgrades and
 *   20auto-upgrades; Automatic-Reboot (default false) and Automatic-Reboot-Time; `sudo unattended-upgrade -v --dry-run`;
 *   logs in /var/log/unattended-upgrades.
 * - Docker: published container ports bypass ufw (Docker install page and packet filtering page).
 * Run here on Ubuntu 24.04.5: sshd -t / sshd -T with the snippet alongside a 50-cloud-init.conf, ufw --dry-run for every
 * ufw line.
 */
import type { GuideSeed } from '.'

const DOCS = 'https://ubuntu.com/server/docs/how-to'
const S = {
  ssh: { title: 'OpenSSH server (Ubuntu Server docs)', url: `${DOCS}/security/openssh-server/` },
  users: { title: 'User management (Ubuntu Server docs)', url: `${DOCS}/security/user-management/` },
  firewall: { title: 'Firewalls (Ubuntu Server docs)', url: `${DOCS}/security/firewalls/` },
  updates: { title: 'Automatic updates (Ubuntu Server docs)', url: `${DOCS}/software/automatic-updates/` },
  sshdConfig: { title: 'sshd_config(5) (OpenSSH manual)', url: 'https://man.openbsd.org/sshd_config' },
  ufwMan: { title: 'ufw(8) manual page (Ubuntu)', url: 'https://manpages.ubuntu.com/manpages/noble/man8/ufw.8.html' },
  dockerFirewall: { title: 'Packet filtering and firewalls (Docker docs)', url: 'https://docs.docker.com/engine/network/packet-filtering-firewalls/' },
}

const SNIPPET = `sudo tee /etc/ssh/sshd_config.d/00-hardening.conf > /dev/null <<'EOF'
PasswordAuthentication no
KbdInteractiveAuthentication no
PermitRootLogin no
EOF
sudo sshd -t && sudo systemctl restart ssh.service`

export const ubuntuServerHardening: GuideSeed = {
  slug: 'ubuntu-server-hardening',
  title: 'Ubuntu Server hardening: SSH keys, ufw and automatic updates',
  summary: 'Harden a new Ubuntu Server: a named admin account with sudo, SSH keys only with root and passwords switched off, the ufw firewall allowing only SSH, and automatic security updates with a planned reboot time.',
  outcome: 'By the end the server only accepts SSH keys for a named admin account, refuses root and password logins, blocks every other inbound port, and installs security updates on its own.',
  inShort: 'Keep a console session as your way back in. Create an admin user in the sudo group and copy your ed25519 key to it. Then drop a 00-hardening.conf snippet into /etc/ssh/sshd_config.d/ turning off passwords and root login, test it from a second terminal, allow OpenSSH in ufw and enable it, and confirm unattended-upgrades is running, with automatic reboots at a time you choose.',
  keyPoints: [
    { point: 'Keep the current SSH session and a console open until a new session with your key works.' },
    { point: 'Snippets in /etc/ssh/sshd_config.d/ override the main file, and the first value read wins, so a 00- file beats cloud-init’s 50- file.' },
    { point: 'Allow OpenSSH in ufw before you enable it; ufw starts disabled.' },
    { point: 'Ports published by Docker bypass ufw: bind them to 127.0.0.1 or put a reverse proxy in front.' },
    { point: 'unattended-upgrades installs security updates by default; automatic reboots are off until you turn them on.' },
  ],
  guideType: 'baseline',
  category: 'linux',
  vendors: ['canonical'],
  product: 'Ubuntu Server',
  difficulty: 'beginner',
  timeMinutes: 45,
  costNote: 'Free (built into Ubuntu Server)',
  costGbp: 0,
  freeToTry: true,
  worksWith: 'Ubuntu Server 24.04 LTS and later (OpenSSH 9.6+, ufw 0.36) (December 2026)',
  licences: 'None. Ubuntu Pro is optional and not needed for this guide.',
  roles: [{ role: 'An account with sudo on the server, plus console access (cloud provider console, hypervisor console or a keyboard and screen)' }],
  prerequisites: [
    { item: 'A fresh Ubuntu Server 24.04 LTS (or later) install you can reach over SSH.' },
    { item: 'A console you can sign in to without SSH: your cloud provider’s serial or web console, the hypervisor console, or a keyboard and screen.' },
    { item: 'An SSH client on your computer (OpenSSH is built into Windows 10 and 11, macOS and Linux).' },
  ],
  blastRadius: 'Changes how everyone signs in to {{serverName}}. A mistake in the SSH snippet or the firewall can stop all SSH access until you fix it from the console.',
  productionWarning: 'Make the SSH and firewall changes while you still have a working session and console access. Don’t close your existing session until a brand new SSH session with your key has worked.',
  lockout: {
    beforeYouStart: 'Sign in to the server’s console (not SSH) once and check you can get a shell, so you know the way back works. Keep your current SSH session open for the whole guide. Do the SSH and ufw steps in order, and test each one from a second terminal before you carry on.',
    undo: 'From the console: delete /etc/ssh/sshd_config.d/00-hardening.conf and run sudo systemctl restart ssh.service to put password sign-in back; run sudo ufw disable to switch the firewall off. Then work out what went wrong before trying again.',
  },
  sceneSlug: 'guide-ubuntu-hardening',
  variables: [
    { key: 'serverName', label: 'Server name', default: 'web01', pattern: '^[a-z0-9-]{1,63}$' },
    { key: 'serverIp', label: 'Server address or DNS name', default: '203.0.113.10', pattern: '^[A-Za-z0-9.:-]{1,253}$' },
    { key: 'adminUser', label: 'Your admin user name', default: 'alex', pattern: '^[a-z_][a-z0-9_-]{0,31}$' },
    { key: 'rebootTime', label: 'Automatic reboot time (24-hour)', default: '03:30', pattern: '^([01]\\d|2[0-3]):[0-5]\\d$' },
  ],
  steps: [
    {
      key: 'admin-user',
      title: 'Create a named admin account in the sudo group',
      diagramFocus: ['server'],
      why: 'Root is disabled by default on Ubuntu. Each administrator gets their own account in the sudo group, so actions are traceable to a person and accounts can be removed when people leave.',
      cli: { tool: 'other', code: 'sudo adduser {{adminUser}}\nsudo adduser {{adminUser}} sudo' },
      watchOut: 'adduser asks for a password: set one even though SSH will only accept keys, because sudo asks for it. Enter it at the prompt; don’t put it in scripts.',
      verify: { shell: 'bash', code: 'groups {{adminUser}}', expected: '{{adminUser}} : {{adminUser}} sudo (and possibly users).' },
      rollback: 'sudo deluser {{adminUser}} (or sudo passwd -l {{adminUser}} to lock it).',
      sources: [S.users],
    },
    {
      key: 'ssh-key',
      title: 'Copy your SSH key to the admin account',
      diagramFocus: ['you', 'server'],
      why: 'Keys can’t be guessed the way passwords can. Ubuntu’s documentation recommends ed25519 keys.',
      cli: { tool: 'other', code: '# On your own computer\nssh-keygen -t ed25519\nssh-copy-id {{adminUser}}@{{serverIp}}' },
      watchOut: 'Protect the key with a passphrase when ssh-keygen asks. If you already have an ed25519 key, skip ssh-keygen and just copy it.',
      verify: { shell: 'bash', code: 'ssh {{adminUser}}@{{serverIp}} "sudo -v && echo sudo-ok"', expected: 'You sign in without the account password (only your key passphrase, if any), and sudo-ok after you enter the account password for sudo.' },
      rollback: 'Remove the key’s line from /home/{{adminUser}}/.ssh/authorized_keys.',
      sources: [S.ssh],
    },
    {
      key: 'ssh-snippet',
      title: 'Turn off password and root sign-in for SSH',
      diagramFocus: ['sshd', 'attacker'],
      why: 'With passwords off, guessing attacks against SSH can’t succeed. The snippet goes in /etc/ssh/sshd_config.d/, which overrides the main file and survives package upgrades.',
      cli: { tool: 'other', code: SNIPPET },
      watchOut: 'sshd uses the first value it reads for each setting, and reads the snippets in name order. Cloud images often ship 50-cloud-init.conf with PasswordAuthentication yes, which is why this file is called 00-hardening.conf. Keep your current session open and test from a new terminal before you close it.',
      verify: { shell: 'bash', code: "sudo sshd -T | grep -Ei '^(passwordauthentication|kbdinteractiveauthentication|permitrootlogin|pubkeyauthentication) '\n# From a NEW terminal on your computer:\nssh {{adminUser}}@{{serverIp}}\nssh -o PubkeyAuthentication=no {{adminUser}}@{{serverIp}}", expected: 'passwordauthentication no, kbdinteractiveauthentication no, permitrootlogin no and pubkeyauthentication yes. The first ssh signs in with your key; the second is refused with “Permission denied (publickey)”.' },
      rollback: 'sudo rm /etc/ssh/sshd_config.d/00-hardening.conf && sudo systemctl restart ssh.service (from your open session or the console).',
      sources: [S.ssh, S.sshdConfig],
    },
    {
      key: 'ufw',
      title: 'Allow SSH in ufw, then enable it',
      diagramFocus: ['firewall'],
      why: 'ufw is installed but initially disabled. Enabling it with SSH allowed blocks every other inbound port, so a service you install later isn’t exposed until you open it on purpose.',
      cli: { tool: 'other', code: 'sudo ufw app list\nsudo ufw allow OpenSSH\nsudo ufw enable' },
      watchOut: 'Allow OpenSSH before ufw enable, or you cut off your own session. If SSH listens on another port, allow that port instead (sudo ufw allow 2222/tcp). Ports published by Docker containers bypass ufw rules altogether: publish them on 127.0.0.1 or behind a reverse proxy.',
      verify: { shell: 'bash', code: 'sudo ufw status verbose', expected: 'Status: active, Default: deny (incoming), allow (outgoing), and OpenSSH ALLOW IN Anywhere (and on v6).' },
      rollback: 'sudo ufw disable (from your open session or the console). Delete a single rule with sudo ufw status numbered, then sudo ufw delete <number>.',
      sources: [S.firewall, S.ufwMan, S.dockerFirewall],
    },
    {
      key: 'auto-updates',
      title: 'Check automatic security updates and set a reboot time',
      diagramFocus: ['updates'],
      why: 'unattended-upgrades is installed and installs security updates by default, but it never reboots on its own unless you allow it, so kernel fixes wait until someone remembers.',
      portal: {
        breadcrumb: [{ item: '/etc/apt/apt.conf.d/50unattended-upgrades' }],
        settings: [
          { setting: 'Unattended-Upgrade::Automatic-Reboot', value: '"true";', note: 'Uncomment the line; default false' },
          { setting: 'Unattended-Upgrade::Automatic-Reboot-Time', value: '"{{rebootTime}}";', note: 'Default "now"' },
        ],
      },
      cli: { tool: 'other', code: 'sudo unattended-upgrade -v --dry-run\nsudo nano /etc/apt/apt.conf.d/50unattended-upgrades' },
      watchOut: 'Only allow automatic reboots if the services on {{serverName}} come back on their own after a restart. If not, leave reboots off and plan them yourself.',
      verify: { shell: 'bash', code: 'apt-config dump | grep -E "Automatic-Reboot"\nls /var/log/unattended-upgrades/', expected: 'Unattended-Upgrade::Automatic-Reboot "true"; and Automatic-Reboot-Time "{{rebootTime}}";, and unattended-upgrades log files.' },
      rollback: 'Comment the two lines out again.',
      sources: [S.updates],
    },
  ],
  finalChecks: 'From a new terminal, ssh {{adminUser}}@{{serverIp}} works with your key and ssh root@{{serverIp}} is refused. sudo ufw status verbose shows active with only OpenSSH allowed in. sudo ss -tulpn shows nothing unexpected listening. sudo unattended-upgrade -v --dry-run runs without errors.',
  goodLooksLike: [
    { item: 'One named account per administrator, in the sudo group; root sign-in refused' },
    { item: 'SSH accepts keys only (passwords and keyboard-interactive off)' },
    { item: 'ufw active, default deny incoming, only the ports you need open' },
    { item: 'Security updates installed automatically, with reboots planned' },
    { item: 'A console way in that you’ve tested' },
  ],
  related: {
    tools: ['ssh-config-builder', 'port-lookup', 'firewall-rule-translator'],
    walkthroughs: ['cloud-internet-to-private-vm', 'nat-port-forwarding'],
    articles: ['ssh-config-and-keys-guide', 'firewall-rule-syntax-iptables-asa-nsg-aws'],
    cheatSheets: ['ssh-config', 'common-ports'],
    guides: ['docker-compose-ubuntu', 'wireguard-vpn-ubuntu', 'caddy-reverse-proxy-automatic-https'],
  },
  nextSteps: [
    { label: 'Install Docker Engine and Compose', href: '/guides/docker-compose-ubuntu' },
    { label: 'Remote access with WireGuard', href: '/guides/wireguard-vpn-ubuntu' },
    { label: 'SSH config builder', href: '/apps/ssh-config-builder' },
  ],
  faqs: [
    { question: 'Why does my server still accept passwords after I set PasswordAuthentication no?', answer: 'sshd uses the first value it reads, and reads the files in /etc/ssh/sshd_config.d/ in name order. A cloud image’s 50-cloud-init.conf can set it to yes before the main file. Put your settings in a file that sorts first, such as 00-hardening.conf, and check with sudo sshd -T.' },
    { question: 'Is ufw on by default in Ubuntu Server?', answer: 'No. ufw is initially disabled. Allow SSH first, then run sudo ufw enable.' },
    { question: 'Does ufw protect my Docker containers?', answer: 'No. Ports published by Docker bypass ufw rules. Publish them on 127.0.0.1 and put a reverse proxy in front, or don’t publish them at all.' },
    { question: 'Are security updates automatic on Ubuntu Server?', answer: 'Yes: unattended-upgrades is installed by default and security updates are enabled. Automatic reboots are off unless you set Unattended-Upgrade::Automatic-Reboot to true.' },
  ],
  status: 'draft',
  needsChalksReview: true,
  reviewIntervalDays: 90,
  reviewNotes: 'Written 12 Dec 2026 by build chat 2 (Linux wave, batch 1). Lock-out risk (SSH and firewall over SSH), so a draft for Chalks. Sources: Ubuntu Server docs (OpenSSH server, user management, firewalls, automatic updates; documentation.ubuntu.com now redirects to ubuntu.com/server/docs), sshd_config(5) and ufw(8) from Ubuntu 24.04’s openssh-server 1:9.6p1-3ubuntu13.20 and ufw 0.36.2-6, and Docker’s firewall pages. Run here on Ubuntu 24.04.5: sshd -t and sshd -T with the snippet next to a 50-cloud-init.conf setting PasswordAuthentication yes (the 00- snippet wins), and ufw --dry-run for every ufw command. ssh-copy-id and the reboot settings weren’t run (no second machine or reboot here). The user-management page shows `adduser username groupname` rather than usermod, so the guide uses that.',
}
