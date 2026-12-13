/**
 * Backup wave (content plan, after G3 core): AWS Backup with a tag-based backup plan, a locked vault and restore testing.
 * Not lock-out risk, but Vault Lock in compliance mode can't be undone after its grace time, so that step is last,
 * optional and fenced with warnings.
 * Sources checked 12 Dec 2026 against the AWS Backup Developer Guide and the AWS CLI v2 reference:
 * - Vault Lock: governance (no ChangeableForDays, removable with sufficient IAM permissions) vs compliance
 *   (ChangeableForDays 3–36,500; immutable after grace time, even to root and AWS); MinRetentionDays/MaxRetentionDays
 *   make out-of-range jobs fail; delete-backup-vault-lock-configuration during grace time; "Always" retention warning;
 *   vault deletable only when empty; contents deleted 90 days after account closure.
 * - create-backup-plan JSON syntax and example (cron(0 5 ? * * *), StartWindowMinutes 480, DeleteAfterDays 35);
 *   CopyActions need DestinationBackupVaultArn; DeleteAfterDays ≥ MoveToColdStorageAfterDays + 90.
 * - create-backup-selection JSON syntax; Condition: ConditionKey is the plain tag key, ConditionType STRINGEQUALS.
 * - IAM service roles: service-role/AWSBackupDefaultServiceRole, created by the console on first resource assignment
 *   or on-demand backup, with AWSBackupServiceRolePolicyForBackup and AWSBackupServiceRolePolicyForRestores.
 * - start-backup-job required options and --lifecycle shorthand.
 * - Restore testing: console path, frequency, resource selection, optional validation, automatic clean-up.
 */
import type { GuideSeed } from '.'

const DG = 'https://docs.aws.amazon.com/aws-backup/latest/devguide'
const CLI = 'https://docs.aws.amazon.com/cli/latest/reference/backup'
const S = {
  vaultLock: { title: 'AWS Backup Vault Lock', url: `${DG}/vault-lock.html` },
  roles: { title: 'IAM service roles (AWS Backup)', url: `${DG}/iam-service-roles.html` },
  assign: { title: 'Assign resources to a backup plan', url: `${DG}/assigning-resources.html` },
  condition: { title: 'Condition (AWS Backup API reference)', url: 'https://docs.aws.amazon.com/aws-backup/latest/APIReference/API_Condition.html' },
  restoreTesting: { title: 'Restore testing', url: `${DG}/restore-testing.html` },
  createVault: { title: 'aws backup create-backup-vault', url: `${CLI}/create-backup-vault.html` },
  createPlan: { title: 'aws backup create-backup-plan', url: `${CLI}/create-backup-plan.html` },
  createSelection: { title: 'aws backup create-backup-selection', url: `${CLI}/create-backup-selection.html` },
  startJob: { title: 'aws backup start-backup-job', url: `${CLI}/start-backup-job.html` },
  putLock: { title: 'aws backup put-backup-vault-lock-configuration', url: `${CLI}/put-backup-vault-lock-configuration.html` },
  deleteLock: { title: 'aws backup delete-backup-vault-lock-configuration', url: `${CLI}/delete-backup-vault-lock-configuration.html` },
  pricing: { title: 'AWS Backup pricing', url: 'https://aws.amazon.com/backup/pricing/' },
}

const ENV = 'export AWS_PROFILE={{profile}} AWS_REGION={{region}}'
const ROLE_ARN = 'arn:aws:iam::{{accountId}}:role/service-role/AWSBackupDefaultServiceRole'

const PLAN = `${ENV}
PLAN_ID=$(aws backup create-backup-plan --backup-plan '{
  "BackupPlanName": "{{planName}}",
  "Rules": [ {
    "RuleName": "DailyBackups",
    "TargetBackupVaultName": "{{vaultName}}",
    "ScheduleExpression": "cron(0 5 ? * * *)",
    "StartWindowMinutes": 480,
    "Lifecycle": { "DeleteAfterDays": {{retentionDays}} }
  } ]
}' --query BackupPlanId --output text)
echo "$PLAN_ID"`

const SELECTION = `aws backup create-backup-selection --backup-plan-id "$PLAN_ID" --backup-selection '{
  "SelectionName": "tagged-{{tagKey}}-{{tagValue}}",
  "IamRoleArn": "${ROLE_ARN}",
  "ListOfTags": [ { "ConditionType": "STRINGEQUALS", "ConditionKey": "{{tagKey}}", "ConditionValue": "{{tagValue}}" } ]
}'`

export const awsBackupPlanVaultLock: GuideSeed = {
  slug: 'aws-backup-plan-vault-lock',
  title: 'AWS Backup: a tag-based backup plan with Vault Lock and restore testing',
  summary: 'Back up EC2, EBS, RDS and other AWS resources on a schedule with AWS Backup, picked up by tag, into a vault protected by Vault Lock, and prove the backups restore with a restore testing plan.',
  outcome: 'By the end every resource with your backup tag is backed up daily into a dedicated vault and kept for the days you chose, the vault refuses early deletion and out-of-range retention, and AWS restores a sample on a schedule to prove it works.',
  inShort: 'Create a backup vault, a backup plan with a daily rule and a retention lifecycle, and a resource assignment that selects resources by tag using AWSBackupDefaultServiceRole. Run one on-demand backup to prove it, add Vault Lock in governance mode with minimum and maximum retention, set up a restore testing plan, and only then consider compliance mode, which can’t be undone after its grace time.',
  keyPoints: [
    { point: 'Select resources by tag, so new servers are protected as soon as they’re tagged.' },
    { point: 'Vault Lock in governance mode stops deletion except by identities with enough IAM permissions; compliance mode stops everyone, including root and AWS.' },
    { point: 'Compliance mode has a grace time of at least 3 days; after that the lock can’t be changed or removed.' },
    { point: 'Min and max retention on the lock make backup jobs outside that range fail.' },
    { point: 'Restore testing restores a sample on a schedule and cleans the restored resources up afterwards.' },
  ],
  guideType: 'deploy',
  category: 'backup',
  vendors: ['aws'],
  product: 'AWS Backup',
  difficulty: 'intermediate',
  timeMinutes: 60,
  costNote: 'Pay-as-you-go: backup storage per GB-month for every recovery point you keep, plus restore and restore-testing charges. See AWS Backup pricing for your Region.',
  freeToTry: false,
  worksWith: 'AWS CLI 2.x and the AWS Backup console (December 2026)',
  licences: 'Any AWS account.',
  roles: [{ role: 'An identity with AWS Backup and IAM permissions (for example AWSBackupFullAccess plus iam:PassRole for the backup role) for setup' }],
  prerequisites: [
    { item: 'The resources you want to protect, tagged {{tagKey}} = {{tagValue}} (or a tag you choose).' },
    { item: 'A retention decision: how many days to keep daily backups, and the shortest and longest retention the vault should accept.' },
    { item: 'AWS CLI v2 signed in with the profile below, if you use the CLI tabs.' },
  ],
  blastRadius: 'Adds backups and a vault; nothing existing changes. The Vault Lock steps restrict who can delete recovery points in {{vaultName}}: in compliance mode, after the grace time, nobody can shorten or remove them, and you pay for them until their retention ends.',
  productionWarning: 'Don’t lock a vault in compliance mode until you’ve run the plan for a while in governance mode and are sure of the retention. Check no recovery point in the vault is set to keep “Always”: after the grace time it would be kept, and billed, for ever.',
  sceneSlug: 'guide-aws-backup-vault-lock',
  variables: [
    { key: 'region', label: 'Region', default: 'eu-west-2', pattern: '^[a-z]{2}(-[a-z]+)+-\\d$' },
    { key: 'profile', label: 'CLI profile name', default: 'admin', pattern: '^[A-Za-z0-9_-]{1,40}$' },
    { key: 'accountId', label: 'AWS account ID', default: '111122223333', pattern: '^\\d{12}$' },
    { key: 'vaultName', label: 'Backup vault name', default: 'prod-backup-vault', pattern: '^[a-zA-Z0-9_-]{2,50}$' },
    { key: 'planName', label: 'Backup plan name', default: 'daily-35-days', pattern: '^[a-zA-Z0-9_.-]{1,50}$' },
    { key: 'tagKey', label: 'Tag key that selects resources', default: 'backup', pattern: '^[A-Za-z0-9_.:/=+@-]{1,128}$' },
    { key: 'tagValue', label: 'Tag value that selects resources', default: 'daily', pattern: '^[A-Za-z0-9_.:/=+@ -]{1,256}$' },
    { key: 'retentionDays', label: 'Days to keep each daily backup', default: '35', pattern: '^\\d{1,5}$' },
    { key: 'testResourceArn', label: 'One resource to test with (ARN)', default: 'arn:aws:ec2:eu-west-2:111122223333:volume/vol-0123456789abcdef0', pattern: '^arn:aws:[a-z0-9-]+:[a-z0-9-]*:\\d{12}:.+$', help: 'An EBS volume, EC2 instance or RDS database that has the tag.' },
  ],
  steps: [
    {
      key: 'create-vault',
      title: 'Create a backup vault',
      diagramFocus: ['vault'],
      why: 'A vault is where recovery points are stored and where Vault Lock and access policies apply. A dedicated vault keeps your locked backups separate from anything else using the Default vault.',
      portal: {
        breadcrumb: [{ item: 'AWS Backup console' }, { item: 'Backup vaults' }, { item: 'Create backup vault' }],
        settings: [
          { setting: 'Backup vault name', value: '{{vaultName}}' },
          { setting: 'Encryption key', value: 'Default AWS Backup key, or your own KMS key' },
        ],
      },
      cli: { tool: 'aws', code: `${ENV}\naws backup create-backup-vault --backup-vault-name {{vaultName}}` },
      verify: { shell: 'bash', code: 'aws backup describe-backup-vault --backup-vault-name {{vaultName}} --query "[BackupVaultName,Locked,NumberOfRecoveryPoints]"', expected: '["{{vaultName}}", false, 0]' },
      rollback: 'aws backup delete-backup-vault --backup-vault-name {{vaultName}} (only while it’s empty).',
      sources: [S.createVault, S.vaultLock],
    },
    {
      key: 'create-plan',
      title: 'Create a backup plan with a daily rule',
      diagramFocus: ['plan'],
      why: 'The plan says when to back up and how long to keep each recovery point. This rule runs daily at 05:00 UTC, may start any time in the following 8 hours, and deletes each recovery point after {{retentionDays}} days.',
      portal: {
        breadcrumb: [{ item: 'AWS Backup console' }, { item: 'Backup plans' }, { item: 'Create backup plan' }, { item: 'Build a new plan' }],
        settings: [
          { setting: 'Backup plan name', value: '{{planName}}' },
          { setting: 'Backup rule: frequency', value: 'Daily' },
          { setting: 'Backup vault', value: '{{vaultName}}' },
          { setting: 'Retention period', value: '{{retentionDays}} days' },
        ],
      },
      cli: { tool: 'aws', code: PLAN },
      watchOut: 'The schedule is a cron expression in UTC unless you set ScheduleExpressionTimezone. If you also move backups to cold storage, DeleteAfterDays must be at least 90 days more than MoveToColdStorageAfterDays.',
      verify: { shell: 'bash', code: 'aws backup get-backup-plan --backup-plan-id "$PLAN_ID" --query "BackupPlan.Rules[0].[RuleName,ScheduleExpression,TargetBackupVaultName,Lifecycle.DeleteAfterDays]"', expected: '["DailyBackups", "cron(0 5 ? * * *)", "{{vaultName}}", {{retentionDays}}]' },
      rollback: 'aws backup delete-backup-plan --backup-plan-id "$PLAN_ID" (delete its resource assignments first). Existing recovery points stay in the vault until their retention ends.',
      sources: [S.createPlan],
    },
    {
      key: 'assign-by-tag',
      title: 'Assign resources by tag',
      diagramFocus: ['ec2', 'rds', 'role'],
      why: 'Selecting by tag means anything tagged {{tagKey}} = {{tagValue}}, now or later, is backed up without editing the plan. AWS Backup uses the role to read and snapshot the resources.',
      portal: {
        breadcrumb: [{ item: 'AWS Backup console' }, { item: 'Backup plans' }, { item: '{{planName}}' }, { item: 'Assign resources' }],
        settings: [
          { setting: 'Resource assignment name', value: 'tagged-{{tagKey}}-{{tagValue}}' },
          { setting: 'IAM role', value: 'Default role', note: 'Creates service-role/AWSBackupDefaultServiceRole the first time' },
          { setting: 'Resource selection', value: 'Include all resource types, refined with the tag {{tagKey}} = {{tagValue}}' },
        ],
      },
      cli: { tool: 'aws', code: SELECTION },
      watchOut: 'The console creates AWSBackupDefaultServiceRole the first time you assign resources or run an on-demand backup with the default role. If you only use the CLI, create that role yourself first, with the AWSBackupServiceRolePolicyForBackup and AWSBackupServiceRolePolicyForRestores managed policies. ConditionKey is the plain tag key, not aws:ResourceTag/….',
      verify: { shell: 'bash', code: 'aws backup list-backup-selections --backup-plan-id "$PLAN_ID" --query "BackupSelectionsList[].[SelectionName,IamRoleArn]"', expected: 'One selection, tagged-{{tagKey}}-{{tagValue}}, using …:role/service-role/AWSBackupDefaultServiceRole.' },
      rollback: 'aws backup delete-backup-selection --backup-plan-id "$PLAN_ID" --selection-id <SelectionId from list-backup-selections>.',
      sources: [S.createSelection, S.condition, S.roles, S.assign],
    },
    {
      key: 'on-demand',
      title: 'Prove it with one on-demand backup',
      diagramFocus: ['vault', 'ec2'],
      why: 'Waiting for the first scheduled run hides problems for a day. An on-demand backup of one tagged resource proves the role, the vault and the resource type all work now.',
      cli: { tool: 'aws', code: `aws backup start-backup-job --backup-vault-name {{vaultName}} \\\n  --resource-arn {{testResourceArn}} \\\n  --iam-role-arn ${ROLE_ARN} \\\n  --lifecycle DeleteAfterDays=7` },
      watchOut: 'If the job fails with an access error, the role doesn’t exist yet or lacks the managed policies: see the previous step.',
      verify: { shell: 'bash', code: 'aws backup list-backup-jobs --by-backup-vault-name {{vaultName}} --query "BackupJobs[].[ResourceArn,State]" --output table', expected: 'The test resource with State COMPLETED (it moves through CREATED and RUNNING first).' },
      rollback: 'Leave the recovery point to expire after 7 days, or delete it with aws backup delete-recovery-point while the vault isn’t locked.',
      sources: [S.startJob, S.roles],
    },
    {
      key: 'lock-governance',
      title: 'Add Vault Lock in governance mode',
      diagramFocus: ['vault'],
      why: 'Governance mode stops recovery points being deleted early, and stops backup jobs with retention outside your range, except by identities you deliberately give enough IAM permissions. It’s the safe way to try the lock.',
      portal: {
        breadcrumb: [{ item: 'AWS Backup console' }, { item: 'Backup vaults' }, { item: '{{vaultName}}' }, { item: 'Vault lock' }, { item: 'Create vault lock' }],
        settings: [
          { setting: 'Vault lock mode', value: 'Governance mode' },
          { setting: 'Minimum retention period', value: '7 days' },
          { setting: 'Maximum retention period', value: '{{retentionDays}} days or more' },
        ],
      },
      cli: { tool: 'aws', code: 'aws backup put-backup-vault-lock-configuration \\\n  --backup-vault-name {{vaultName}} \\\n  --min-retention-days 7 \\\n  --max-retention-days 365' },
      watchOut: 'Backup and copy jobs into the vault with retention shorter than the minimum or longer than the maximum will fail, so make sure {{retentionDays}} sits inside the range. Existing recovery points aren’t affected by either setting.',
      verify: { shell: 'bash', code: 'aws backup describe-backup-vault --backup-vault-name {{vaultName}} --query "[Locked,MinRetentionDays,MaxRetentionDays,LockDate]"', expected: 'true, 7, 365 and no LockDate (governance mode has none).' },
      rollback: 'aws backup delete-backup-vault-lock-configuration --backup-vault-name {{vaultName}}, by an identity with sufficient IAM permissions.',
      sources: [S.vaultLock, S.putLock, S.deleteLock],
    },
    {
      key: 'restore-testing',
      title: 'Schedule restore testing',
      diagramFocus: ['restore'],
      why: 'A backup you’ve never restored is a guess. Restore testing restores a recovery point of the resources you choose on a schedule, then deletes what it restored.',
      portal: {
        breadcrumb: [{ item: 'AWS Backup console' }, { item: 'Restore testing' }, { item: 'Create restore testing plan' }],
        settings: [
          { setting: 'Name', value: 'weekly_restore_test', note: 'Letters, numbers and underscores; can’t be changed later' },
          { setting: 'Test frequency', value: 'Your choice, for example weekly', note: 'A cron ScheduleExpression from the CLI' },
          { setting: 'Recovery points', value: 'Latest, or random within the window' },
          { setting: 'Assign resources → protected resources', value: 'The resource types you back up, filtered by {{tagKey}} = {{tagValue}}' },
          { setting: 'Retention period', value: 'Delete as soon as possible, or retain 1–168 hours if you want to validate' },
        ],
      },
      watchOut: 'Restore testing is charged per restore. Validation of the restored resource can only be run programmatically, not from the console. Restored S3 buckets are cleaned up by lifecycle rules, which can take several days.',
      verify: { shell: 'bash', code: 'aws backup list-restore-jobs --query "RestoreJobs[].[ResourceType,Status,CreationDate]" --output table', expected: 'After the first scheduled run, a restore job per selected resource type with Status COMPLETED.' },
      rollback: 'Delete the restore testing plan in the console (Restore testing → the plan → Delete).',
      sources: [S.restoreTesting],
    },
    {
      key: 'lock-compliance',
      title: 'Optional: move the lock to compliance mode',
      diagramFocus: ['vault'],
      why: 'Compliance mode is for vaults that must never be deleted or altered until retention ends: after the grace time nobody, including the root user and AWS, can delete recovery points early or change the lock. This is what protects backups from a compromised administrator account.',
      cli: { tool: 'aws', code: 'aws backup put-backup-vault-lock-configuration \\\n  --backup-vault-name {{vaultName}} \\\n  --changeable-for-days 3 \\\n  --min-retention-days 7 \\\n  --max-retention-days 365' },
      watchOut: 'Including --changeable-for-days creates a compliance-mode lock with a grace time of that many days (at least 3). Once it expires, the vault and its lock can’t be changed or deleted by anyone, recovery points can’t be deleted until their lifecycle completes, and you pay for them until then. Check no recovery point is set to keep Always.',
      verify: { shell: 'bash', code: 'aws backup describe-backup-vault --backup-vault-name {{vaultName}} --query "[Locked,LockDate,MinRetentionDays,MaxRetentionDays]"', expected: 'Locked true and a LockDate 3 days ahead: the end of the grace time.' },
      rollback: 'Only during the grace time: aws backup delete-backup-vault-lock-configuration --backup-vault-name {{vaultName}}. After the LockDate there is no rollback.',
      sources: [S.vaultLock, S.putLock, S.deleteLock],
    },
  ],
  finalChecks: 'aws backup list-backup-jobs --by-backup-vault-name {{vaultName}} shows a COMPLETED job for each tagged resource after the first daily run. describe-backup-vault shows Locked true with your minimum and maximum retention. The restore testing plan’s first jobs show COMPLETED.',
  teardown: 'Delete the restore testing plan, the resource assignment and the backup plan. In governance mode, delete the vault lock, delete the recovery points, then delete the empty vault. A compliance-mode vault past its grace time can’t be deleted until every recovery point has expired.',
  goodLooksLike: [
    { item: 'Resources selected by tag, not by hand-picked ARNs' },
    { item: 'A dedicated vault with Vault Lock and sensible minimum and maximum retention' },
    { item: 'At least one on-demand backup and one scheduled restore test completed' },
    { item: 'Compliance mode only after the retention is proven, with no “Always” recovery points' },
  ],
  related: {
    tools: ['backup-retention-calculator', 'data-retention-planner', 'storage-lifecycle-savings'],
    walkthroughs: ['backup-3-2-1-restore'],
    articles: ['backup-storage-retention-gfs-3-2-1'],
    cheatSheets: ['aws-cli'],
    guides: ['aws-s3-object-lock-immutable-backups', 'azure-backup-vms', 'aws-new-account-lockdown'],
  },
  nextSteps: [
    { label: 'Backup retention calculator', href: '/apps/backup-retention-calculator' },
    { label: 'Keep an offsite copy in S3 with Object Lock', href: '/guides/aws-s3-object-lock-immutable-backups' },
    { label: 'How 3-2-1 backups and restores work (walkthrough)', href: '/walkthroughs/backup-3-2-1-restore' },
  ],
  faqs: [
    { question: 'What’s the difference between governance and compliance Vault Lock?', answer: 'Governance mode can be removed by identities with sufficient IAM permissions. Compliance mode has a grace time of at least 3 days; after it, the vault and its lock can’t be changed or deleted by anyone, including the root user and AWS.' },
    { question: 'Can I delete a vault that has Vault Lock?', answer: 'Only when it’s empty. In compliance mode after the grace time, recovery points can’t be deleted until their retention ends, so the vault can’t be emptied before then.' },
    { question: 'Why did my backup job fail after I added Vault Lock?', answer: 'Its retention was shorter than the lock’s minimum or longer than its maximum. Jobs outside that range fail.' },
    { question: 'Which role does AWS Backup use?', answer: 'By default service-role/AWSBackupDefaultServiceRole, which the console creates the first time you assign resources or run an on-demand backup. From the CLI you create it yourself.' },
    { question: 'What happens to locked backups if I close the account?', answer: 'AWS deletes the contents of your backup vaults if the account isn’t reopened within 90 days, even with Vault Lock in place.' },
  ],
  status: 'published',
  reviewIntervalDays: 60,
  reviewNotes: 'Written 12 Dec 2026 by build chat 2 (backup wave) from the AWS Backup Developer Guide (vault-lock, iam-service-roles, assigning-resources, API_Condition, restore-testing) and the CLI v2 reference for create-backup-plan (its example plan, with the vault name and retention as variables), create-backup-selection and start-backup-job. create-backup-vault, describe-backup-vault, get-backup-plan, list-backup-selections, list-backup-jobs, list-restore-jobs and the delete-* commands are standard CLI commands not each fetched; the Guides freshness CLI check runs aws <command> help on every one. The restore-testing console field labels are summarised from the page, not copied: check them at the 60-day review. Not run here: the AWS CLI isn’t installable in this workspace.',
}
