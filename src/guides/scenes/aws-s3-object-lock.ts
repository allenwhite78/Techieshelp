import type { Scene } from '../../walkthroughs/types'

/** Backup wave: backup software writes its offsite copy to an S3 bucket with Object Lock in a separate backup account; deleting a locked version is refused. AWS icons. */
const N = { w: 170, h: 104 }
export const awsS3ObjectLockScene: Scene = {
  slug: 'guide-aws-s3-object-lock',
  title: 'An immutable offsite copy in S3',
  summary: 'Your backup software keeps its local copy on site and writes an offsite copy to an S3 bucket with Object Lock in a separate AWS account. Every version is locked for the retention period, so a delete from stolen credentials only adds a delete marker and the backups survive.',
  category: 'cloud-infrastructure',
  notation: 'aws',
  canvas: { w: 1150, h: 480 },
  groups: [{ id: 'acct', kind: 'aws:grp-account', label: 'Backup account {{accountId}}', x: 640, y: 30, w: 480, h: 420 }],
  nodes: [
    { id: 'software', kind: 'aws:server', label: 'Backup software', sublabel: 'local copy on site', x: 60, y: 80, ...N },
    { id: 'attacker', kind: 'aws:users', label: 'Stolen credentials', sublabel: 'delete everything', x: 60, y: 300, ...N, hidden: true },
    { id: 'writer', kind: 'aws:permissions', label: '{{backupUser}}', sublabel: 'no bypass permission', x: 380, y: 80, w: 180, h: 104 },
    { id: 'bucket', kind: 'aws:s3', label: '{{bucket}}', sublabel: 'Object Lock · versioning', x: 790, y: 80, w: 190, h: 104 },
  ],
  edges: [
    { id: 'sw-wr', from: 'software', to: 'writer', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'wr-b', from: 'writer', to: 'bucket', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'offsite copy' },
    { id: 'att-b', from: 'attacker', to: 'bucket', kind: 'net:flow', fromSide: 'right', toSide: 'bottom', route: [[885, 352]], hidden: true },
  ],
  steps: [
    { id: 'write', title: 'An offsite copy', caption: 'The backup software writes its offsite copy to the bucket in a separate backup account, using an identity that can’t lift the lock.', actions: [{ do: 'packet', edge: 'sw-wr', label: 'backup', at: 200 }, { do: 'packet', edge: 'wr-b', label: 'backup', at: 900 }] },
    { id: 'lock', title: 'Every version locked', caption: 'The bucket’s default retention locks each new version for {{retentionDays}} days.', actions: [{ do: 'badge', target: 'bucket', text: 'locked {{retentionDays}} days', tone: 'ok', sticky: true }] },
    { id: 'attack', title: 'A delete is refused', caption: 'Deleting a locked version is refused. A delete without a version ID only adds a delete marker, and the locked version can still be restored.', actions: [{ do: 'show', target: ['attacker', 'att-b'] }, { do: 'packet', edge: 'att-b', label: 'delete', colour: 'rose', at: 400 }, { do: 'badge', target: 'attacker', text: 'AccessDenied', tone: 'fail', at: 1700 }] },
  ],
  related: { walkthroughs: ['backup-3-2-1-restore'] },
}
