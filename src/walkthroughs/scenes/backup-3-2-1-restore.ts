import type { Scene } from '../types'

/**
 * 3-2-1 backup rule (three copies, two media, one offsite) extended to 3-2-1-1-0 (one immutable or air-gapped
 * copy, zero errors in restore tests). Immutable cloud copies use object lock / WORM retention. RPO is how much
 * data you can lose; RTO is how long a restore can take.
 */
export const backup321Restore: Scene = {
  slug: 'backup-3-2-1-restore',
  title: 'Backup 3-2-1 and a restore',
  summary: 'How the 3-2-1 rule protects data, why one copy must be immutable, and what a restore after ransomware actually involves.',
  category: 'cloud-infrastructure',
  notation: 'network',
  canvas: { w: 1200, h: 660 },
  groups: [
    { id: 'site', kind: 'zone', label: 'Head office', x: 20, y: 20, w: 640, h: 620 },
    { id: 'offsite', kind: 'zone', label: 'Offsite: cloud', x: 760, y: 140, w: 420, h: 300 },
  ],
  nodes: [
    { id: 'fs', kind: 'net:server', label: 'File server FS01', sublabel: 'copy 1: live data', x: 60, y: 238, w: 190, h: 104 },
    { id: 'bk', kind: 'net:server', label: 'Backup server', x: 420, y: 238, w: 190, h: 104 },
    { id: 'repo', kind: 'net:database', label: 'Local repository', sublabel: 'copy 2: disk', x: 420, y: 480, w: 190, h: 104 },
    { id: 'cloud', kind: 'net:cloud', label: 'Object storage', sublabel: 'copy 3: immutable', x: 870, y: 238, w: 200, h: 104 },
    { id: 'attacker', kind: 'net:user', label: 'Attacker', x: 60, y: 480, w: 190, h: 104, hidden: true },
  ],
  edges: [
    { id: 'snap', from: 'fs', to: 'bk', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'snapshot' },
    { id: 'store', from: 'bk', to: 'repo', kind: 'net:flow', fromSide: 'bottom', toSide: 'top', route: 'straight' },
    { id: 'copy', from: 'bk', to: 'cloud', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'copy job' },
    { id: 'att-fs', from: 'attacker', to: 'fs', kind: 'net:flow', fromSide: 'top', toSide: 'bottom', route: 'straight', hidden: true },
    { id: 'att-repo', from: 'attacker', to: 'repo', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
  ],
  steps: [
    {
      id: 'rule', title: 'The 3-2-1 rule',
      caption: 'Keep three copies of important data, on two different kinds of storage, with one copy offsite. Then no single failure, whether a disk, a building or a mistake, can take every copy at once.',
      actions: [{ do: 'highlight', target: ['fs', 'repo', 'cloud'] }],
    },
    {
      id: 'nightly', title: 'The nightly backup',
      caption: 'Each night the backup server takes an application-consistent snapshot of FS01 and stores the changes in the local repository. Retention keeps daily, weekly and monthly restore points.',
      actions: [{ do: 'packet', edge: 'snap', label: 'changed blocks' }, { do: 'packet', edge: 'store', label: 'restore point', at: 1200 }, { do: 'badge', target: 'repo', text: '30 daily, 12 monthly', tone: 'ok', at: 2400 }],
    },
    {
      id: 'offsite', title: 'An offsite copy that can’t be changed',
      caption: 'A copy job sends each restore point to cloud object storage with object lock. Until its retention date nobody can delete or overwrite it, not even an administrator. That is the extra 1 in 3-2-1-1-0.',
      actions: [{ do: 'packet', edge: 'copy', label: 'restore point', colour: 'violet', locked: true }, { do: 'badge', target: 'cloud', text: 'Locked 30 days', tone: 'ok', sticky: true, at: 1300 }],
    },
    {
      id: 'attack', title: 'Ransomware hits',
      caption: 'An attacker with stolen admin credentials encrypts FS01, then goes after the backups. Deleting the local restore points is often the first move, so the victim has no choice but to pay.',
      actions: [
        { do: 'show', target: 'attacker' }, { do: 'draw', edge: 'att-fs', at: 300 }, { do: 'packet', edge: 'att-fs', label: 'encrypt', colour: 'rose', locked: true, at: 600 },
        { do: 'badge', target: 'fs', text: 'Encrypted', tone: 'fail', sticky: true, at: 1800 },
        { do: 'draw', edge: 'att-repo', at: 1900 }, { do: 'packet', edge: 'att-repo', label: 'delete', colour: 'rose', at: 2200 },
        { do: 'badge', target: 'repo', text: 'Deleted', tone: 'fail', sticky: true, at: 3400 },
      ],
    },
    {
      id: 'immutable', title: 'The immutable copy survives',
      caption: 'The attacker tries the cloud copy too, but object lock refuses every delete. Separate credentials with MFA for the backup system make this attack harder in the first place.',
      actions: [{ do: 'packet', edge: 'copy', label: 'delete?', colour: 'rose' }, { do: 'badge', target: 'cloud', text: 'Delete refused', tone: 'ok', sticky: true, at: 1300 }],
    },
    {
      id: 'restore', title: 'Restore to a clean server',
      caption: 'After the attacker is shut out, FS01 is rebuilt clean and the last restore point from before the attack is pulled back from the cloud and scanned before users return.',
      actions: [
        { do: 'hide', target: ['attacker', 'att-fs', 'att-repo'] },
        { do: 'packet', edge: 'copy', label: 'restore point', colour: 'lime', reverse: true, at: 400 },
        { do: 'packet', edge: 'snap', label: 'restore', colour: 'lime', reverse: true, at: 1500 },
        { do: 'badge', target: 'fs', text: 'Restored', tone: 'ok', sticky: true, at: 2700 },
      ],
    },
    {
      id: 'rpo-rto', title: 'RPO and RTO',
      caption: 'With nightly backups, up to a day of changes can be lost: that is the recovery point objective. The hours to pull data back and rebuild are the recovery time objective. Agree both with the business before an incident.',
      actions: [{ do: 'badge', target: 'fs', text: 'RPO 24 h', tone: 'warn' }, { do: 'badge', target: 'cloud', text: 'RTO: hours', tone: 'warn' }],
    },
    {
      id: 'test', title: 'Zero errors: test restores',
      caption: 'A backup nobody has restored is a hope, not a plan. Restore test files and whole servers on a schedule and check the results. That is the final 0 in 3-2-1-1-0.',
      actions: [{ do: 'highlight', target: ['bk', 'repo', 'cloud'], colour: 'lime' }],
    },
  ],
  related: { tools: ['backup-retention-calculator', 'robocopy-rsync-builder'], articles: ['backup-storage-retention-gfs-3-2-1', 'incident-response-first-hour-m365-phishing-ransomware'], walkthroughs: ['ransomware-kill-chain', 'dr-failover-failback'] },
}
