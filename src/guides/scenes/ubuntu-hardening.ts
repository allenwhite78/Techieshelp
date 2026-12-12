import type { Scene } from '../../walkthroughs/types'

/** Linux wave: a hardened Ubuntu Server. SSH keys only for a named admin, ufw allowing only SSH, password guessing refused, updates installed automatically. Network notation. */
export const ubuntuHardeningScene: Scene = {
  slug: 'guide-ubuntu-hardening',
  title: 'A hardened Ubuntu Server',
  summary: 'An administrator signs in over SSH with a key to a named account in the sudo group. The ufw firewall only lets SSH in, sshd refuses passwords and root, and unattended-upgrades installs security updates on its own.',
  category: 'networking',
  notation: 'network',
  canvas: { w: 1150, h: 480 },
  groups: [{ id: 'host', kind: 'trust-boundary', label: '{{serverName}}', x: 520, y: 30, w: 610, h: 420 }],
  nodes: [
    { id: 'you', kind: 'net:user', label: '{{adminUser}}', sublabel: 'ed25519 key', x: 40, y: 80, w: 190, h: 104 },
    { id: 'attacker', kind: 'net:client', label: 'Password guessing', sublabel: 'root / admin / …', x: 40, y: 300, w: 190, h: 104, hidden: true },
    { id: 'firewall', kind: 'net:firewall', label: 'ufw', sublabel: 'deny in · allow OpenSSH', x: 560, y: 190, w: 170, h: 104 },
    { id: 'sshd', kind: 'net:server', label: 'sshd', sublabel: 'keys only · no root', x: 860, y: 80, w: 220, h: 104 },
    { id: 'updates', kind: 'net:server', label: 'unattended-upgrades', sublabel: 'security updates · reboot {{rebootTime}}', x: 860, y: 300, w: 220, h: 104, hidden: true },
    { id: 'server', kind: 'net:user', label: 'sudo group', sublabel: 'one account per admin', x: 560, y: 330, w: 170, h: 104, hidden: true },
  ],
  edges: [
    { id: 'you-fw', from: 'you', to: 'firewall', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: [[400, 132], [400, 242]], text: 'SSH' },
    { id: 'fw-sshd', from: 'firewall', to: 'sshd', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: [[795, 242], [795, 132]] },
    { id: 'att-fw', from: 'attacker', to: 'firewall', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: [[400, 352], [400, 262]], hidden: true },
  ],
  steps: [
    { id: 'account', title: 'A named admin', caption: 'Each administrator has their own account in the sudo group; root stays disabled.', actions: [{ do: 'show', target: 'server' }] },
    { id: 'key', title: 'Keys, not passwords', caption: 'You sign in with an ed25519 key. ufw lets SSH in; sshd accepts the key.', actions: [{ do: 'packet', edge: 'you-fw', label: 'key', at: 200 }, { do: 'packet', edge: 'fw-sshd', label: 'key', at: 1100 }, { do: 'badge', target: 'sshd', text: 'signed in', tone: 'ok', at: 2000 }] },
    { id: 'guess', title: 'Guessing gets nowhere', caption: 'Password and root sign-in are switched off, so guessing attacks are refused, and every other port is closed.', actions: [{ do: 'show', target: ['attacker', 'att-fw'] }, { do: 'packet', edge: 'att-fw', label: 'password', colour: 'rose', at: 400 }, { do: 'badge', target: 'attacker', text: 'Permission denied', tone: 'fail', at: 1600 }] },
    { id: 'updates', title: 'Patched on its own', caption: 'unattended-upgrades installs security updates and reboots at the time you chose.', actions: [{ do: 'show', target: 'updates' }, { do: 'badge', target: 'updates', text: 'up to date', tone: 'ok', sticky: true, at: 500 }] },
  ],
  related: { walkthroughs: ['cloud-internet-to-private-vm'] },
}
