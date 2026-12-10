import type { Sheet } from '../types'

export const sheet: Sheet = {
  slug: 'ssh-config',
  title: 'SSH and SSH config cheat sheet',
  area: 'linux-devops',
  summary: 'Keys and agents, ~/.ssh/config host entries, jump hosts, port forwarding and tunnels, copying files, and the server settings and permissions that make SSH fail.',
  description: 'SSH on one page: generating and installing keys, ssh-agent, ~/.ssh/config, ProxyJump, local, remote and dynamic tunnels, scp and rsync, and fixing failures.',
  inShort:
    'SSH logs you in with a key pair: the private key stays on your machine and the public key goes in the server’s ~/.ssh/authorized_keys. ssh-agent holds unlocked keys, and ~/.ssh/config gives hosts short names with their user, port, key and jump host. -L, -R and -D forward ports through the connection. Most failures are permissions on ~/.ssh, a changed host key or the wrong key being offered.',
  version: '1.0',
  checked: '2026-12-10',
  pages: 2,
  tools: ['ssh-config-builder', 'password-key-generator', 'sudoers-builder'],
  sheets: ['linux-permissions-chmod', 'bash-one-liners', 'git'],
  articles: ['ssh-config-and-keys-guide', 'sudoers-least-privilege-guide'],
  sources: [
    { title: 'OpenSSH: ssh(1)', url: 'https://man.openbsd.org/ssh' },
    { title: 'OpenSSH: ssh_config(5)', url: 'https://man.openbsd.org/ssh_config' },
    { title: 'OpenSSH: sshd_config(5)', url: 'https://man.openbsd.org/sshd_config' },
    { title: 'OpenSSH: ssh-keygen(1)', url: 'https://man.openbsd.org/ssh-keygen' },
  ],
  faqs: [
    { question: 'Which SSH key type should I use?', answer: 'Ed25519 (ssh-keygen -t ed25519) for new keys: short, fast and widely supported. Use RSA with at least 3072 bits only for old systems that lack Ed25519.' },
    { question: 'How do I connect through a bastion host?', answer: 'ssh -J user@bastion user@target, or add ProxyJump bastion to the target’s Host entry in ~/.ssh/config so a plain ssh target works.' },
    { question: 'Why does SSH say “permissions are too open”?', answer: 'Your private key is readable by others. Run chmod 600 on the key and chmod 700 on ~/.ssh; the server needs the same on its ~/.ssh and authorized_keys.' },
    { question: 'What does “REMOTE HOST IDENTIFICATION HAS CHANGED” mean?', answer: 'The server’s host key differs from the one you saved. It is expected after a rebuild, but could be an interception. Check the new fingerprint, then remove the old entry with ssh-keygen -R host.' },
  ],
  blocks: [
    {
      kind: 'commands',
      title: 'Keys and the agent',
      lang: 'bash',
      items: [
        { cmd: 'ssh-keygen -t ed25519 -C "priya@laptop"', desc: 'New key pair with a passphrase' },
        { cmd: 'ssh-copy-id -i ~/.ssh/id_ed25519.pub priya@web01', desc: 'Install the public key on a server' },
        { cmd: 'eval "$(ssh-agent -s)" && ssh-add', desc: 'Start the agent and add your key' },
        { cmd: 'ssh-add -l', desc: 'Keys the agent holds' },
        { cmd: 'ssh-keygen -lf ~/.ssh/id_ed25519.pub', desc: 'Fingerprint of a key' },
        { cmd: 'ssh-keygen -R web01', desc: 'Forget a server’s old host key' },
      ],
    },
    {
      kind: 'note',
      title: '~/.ssh/config example',
      text: 'Host bastion → HostName bastion.contoso.com, User priya, IdentityFile ~/.ssh/id_ed25519. Host web-* → User deploy, ProxyJump bastion. Host * → ServerAliveInterval 60, AddKeysToAgent yes. The first value found wins, so put specific hosts before Host *.',
    },
    {
      kind: 'kv',
      title: 'Useful config keys',
      items: [
        { k: 'HostName', v: 'Real name or IP behind the alias', mono: true },
        { k: 'User / Port', v: 'Login user and port', mono: true },
        { k: 'IdentityFile', v: 'Which private key to offer', mono: true },
        { k: 'IdentitiesOnly yes', v: 'Offer only that key (avoids “too many authentication failures”)', mono: true },
        { k: 'ProxyJump bastion', v: 'Go through a jump host', mono: true },
        { k: 'ServerAliveInterval 60', v: 'Keep idle sessions open', mono: true },
        { k: 'ForwardAgent no', v: 'Keep the default; forwarding exposes your agent to the server', mono: true },
      ],
    },
    {
      kind: 'commands',
      title: 'Tunnels and jumps',
      lang: 'bash',
      items: [
        { cmd: 'ssh -J priya@bastion priya@db01', desc: 'Jump through a bastion' },
        { cmd: 'ssh -L 5433:db01:5432 bastion', desc: 'Local: localhost:5433 reaches db01:5432' },
        { cmd: 'ssh -R 8080:localhost:3000 web01', desc: 'Remote: web01:8080 reaches your port 3000' },
        { cmd: 'ssh -D 1080 bastion', desc: 'Dynamic: a SOCKS proxy on localhost:1080' },
        { cmd: 'ssh -N -f -L 5433:db01:5432 bastion', desc: 'Tunnel only, in the background' },
      ],
    },
    {
      kind: 'commands',
      title: 'Copying files',
      lang: 'bash',
      items: [
        { cmd: 'scp app.tar.gz web01:/tmp/', desc: 'Copy a file up' },
        { cmd: 'scp -r web01:/var/log/app ./logs', desc: 'Copy a folder down' },
        { cmd: 'rsync -avz --progress ./site/ web01:/srv/www/', desc: 'Sync only changes (trailing / matters)' },
        { cmd: 'sftp web01', desc: 'Interactive file transfer' },
      ],
    },
    {
      kind: 'kv',
      title: 'Server hardening (sshd_config)',
      items: [
        { k: 'PasswordAuthentication no', v: 'Keys only', mono: true },
        { k: 'PermitRootLogin no', v: 'Log in as a user, then sudo', mono: true },
        { k: 'AllowGroups ssh-users', v: 'Only these groups may log in', mono: true },
        { k: 'sshd -t', v: 'Test the config before reloading', mono: true },
      ],
      note: 'Keep a second session open when changing sshd_config so a mistake doesn’t lock you out.',
    },
    {
      kind: 'table',
      title: 'Fixing failures',
      columns: ['Symptom', 'Check'],
      rows: [
        ['Permission denied (publickey)', 'ssh -v to see which keys were offered; key in authorized_keys?'],
        ['Key ignored by the server', '~/.ssh 700, authorized_keys 600, home not group-writable'],
        ['Too many authentication failures', 'IdentitiesOnly yes with the right IdentityFile'],
        ['Host key changed warning', 'Verify the fingerprint, then ssh-keygen -R host'],
        ['Connection timed out', 'Firewall, security group or wrong port'],
      ],
    },
  ],
}
