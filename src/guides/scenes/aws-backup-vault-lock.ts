import type { Scene } from '../../walkthroughs/types'

/** Backup wave: AWS Backup picks up tagged resources daily into a locked vault, and restore testing proves the backups. AWS's icons for the services; the vault and restore test use generic shapes. */
const N = { w: 170, h: 104 }
export const awsBackupVaultLockScene: Scene = {
  slug: 'guide-aws-backup-vault-lock',
  title: 'AWS Backup with a locked vault',
  summary: 'A backup plan runs daily and picks up every resource with the backup tag, using the AWS Backup service role. Recovery points land in a vault protected by Vault Lock, and a restore testing plan restores a sample on a schedule and cleans it up.',
  category: 'cloud-infrastructure',
  notation: 'aws',
  canvas: { w: 1150, h: 500 },
  groups: [{ id: 'region', kind: 'aws:grp-region', label: '{{region}}', x: 20, y: 20, w: 1110, h: 460 }],
  nodes: [
    { id: 'ec2', kind: 'aws:ec2', label: 'EC2 and EBS', sublabel: '{{tagKey}} = {{tagValue}}', x: 60, y: 70, ...N },
    { id: 'rds', kind: 'aws:rds', label: 'RDS', sublabel: '{{tagKey}} = {{tagValue}}', x: 60, y: 300, ...N },
    { id: 'plan', kind: 'aws:backup', label: '{{planName}}', sublabel: 'daily · keep {{retentionDays}} days', x: 380, y: 70, w: 190, h: 104, hidden: true },
    { id: 'role', kind: 'aws:role', label: 'AWSBackupDefaultServiceRole', sublabel: 'service-role/', x: 365, y: 300, w: 220, h: 104, hidden: true },
    { id: 'vault', kind: 'net:database', label: '{{vaultName}}', sublabel: 'recovery points', x: 700, y: 70, w: 190, h: 104, hidden: true },
    { id: 'restore', kind: 'net:server', label: 'Restore test', sublabel: 'restored, checked, deleted', x: 700, y: 300, w: 190, h: 104, hidden: true },
  ],
  edges: [
    { id: 'ec2-plan', from: 'ec2', to: 'plan', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'rds-plan', from: 'rds', to: 'plan', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: [[300, 352], [300, 145]], hidden: true },
    { id: 'plan-vault', from: 'plan', to: 'vault', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'recovery points', hidden: true },
    { id: 'role-plan', from: 'role', to: 'plan', kind: 'net:link', fromSide: 'top', toSide: 'bottom', route: 'straight', hidden: true },
    { id: 'vault-restore', from: 'vault', to: 'restore', kind: 'net:flow', fromSide: 'bottom', toSide: 'top', route: 'straight', text: 'weekly', hidden: true },
  ],
  steps: [
    { id: 'tagged', title: 'Tagged resources', caption: 'Anything tagged {{tagKey}} = {{tagValue}} is in scope, whether it exists today or is created next month.', actions: [{ do: 'badge', target: 'ec2', text: 'tagged', tone: 'ok', sticky: true }, { do: 'badge', target: 'rds', text: 'tagged', tone: 'ok', sticky: true }] },
    { id: 'plan', title: 'A daily plan', caption: 'The backup plan’s rule runs daily and keeps each recovery point for {{retentionDays}} days. AWS Backup uses its service role to snapshot each resource.', actions: [{ do: 'show', target: ['plan', 'role', 'role-plan', 'ec2-plan', 'rds-plan'] }, { do: 'packet', edge: 'ec2-plan', label: 'snapshot', at: 500 }, { do: 'packet', edge: 'rds-plan', label: 'snapshot', at: 900 }] },
    { id: 'vault', title: 'Into a vault', caption: 'Recovery points land in a dedicated vault.', actions: [{ do: 'show', target: ['vault', 'plan-vault'] }, { do: 'packet', edge: 'plan-vault', label: 'recovery point', at: 400 }] },
    { id: 'lock', title: 'Vault Lock', caption: 'Vault Lock refuses early deletion and backup jobs outside the minimum and maximum retention. In compliance mode, after the grace time, nobody can change it.', actions: [{ do: 'badge', target: 'vault', text: 'Vault Lock', tone: 'ok', sticky: true }] },
    { id: 'test', title: 'Restore testing', caption: 'A restore testing plan restores a recovery point on a schedule, optionally validates it, then deletes what it restored.', actions: [{ do: 'show', target: ['restore', 'vault-restore'] }, { do: 'packet', edge: 'vault-restore', label: 'restore', colour: 'lime', at: 400 }, { do: 'badge', target: 'restore', text: 'COMPLETED', tone: 'ok', at: 1600 }] },
  ],
  related: { walkthroughs: ['backup-3-2-1-restore'] },
}
