/**
 * Backup wave (content plan, after G3 core): the offsite, immutable copy in a 3-2-1 backup, as an S3 bucket with Object
 * Lock that backup software writes to. Vendor-neutral: each backup product documents its own Object Lock requirements,
 * so the guide points readers there rather than guessing. Compliance mode can't be undone, so it is the last, optional
 * step.
 * Sources checked 12 Dec 2026 against the Amazon S3 User Guide and the AWS CLI v2 reference:
 * - Object Lock overview: governance (s3:BypassGovernanceRetention plus the bypass header) vs compliance (nobody,
 *   including root, can overwrite or delete; retention can't be shortened; only closing the account deletes early);
 *   legal hold; bucket default retention; versioning required; s3:object-lock-remaining-retention-days condition key.
 * - Configuring Object Lock: console (versioning Enabled, Advanced settings → Object Lock Enable), create-bucket
 *   --object-lock-enabled-for-bucket, put-object-lock-configuration default retention (page example COMPLIANCE 50 days,
 *   used here as GOVERNANCE), enabling on an existing versioned bucket; can't be disabled, versioning can't be suspended.
 * - Managing Object Lock: lifecycle can't delete a locked version, delete markers are not WORM-protected, HeadObject /
 *   GetObject return mode and retain-until date, bypass behaviour.
 * - Lifecycle examples: NoncurrentVersionExpiration and ExpiredObjectDeleteMarker (XML, converted to the CLI's JSON).
 * - create-bucket: LocationConstraint needed outside us-east-1; Object Lock needs s3:PutBucketObjectLockConfiguration
 *   and s3:PutBucketVersioning.
 */
import type { GuideSeed } from '.'

const S3 = 'https://docs.aws.amazon.com/AmazonS3/latest/userguide'
const CLI = 'https://docs.aws.amazon.com/cli/latest/reference'
const S = {
  overview: { title: 'Locking objects with Object Lock', url: `${S3}/object-lock.html` },
  configure: { title: 'Configuring S3 Object Lock', url: `${S3}/object-lock-configure.html` },
  managing: { title: 'Managing Object Lock', url: `${S3}/object-lock-managing.html` },
  lifecycle: { title: 'Examples of S3 Lifecycle configurations', url: `${S3}/lifecycle-configuration-examples.html` },
  createBucket: { title: 'aws s3api create-bucket', url: `${CLI}/s3api/create-bucket.html` },
  putLock: { title: 'aws s3api put-object-lock-configuration', url: `${CLI}/s3api/put-object-lock-configuration.html` },
  putVersioning: { title: 'aws s3api put-bucket-versioning', url: `${CLI}/s3api/put-bucket-versioning.html` },
  putLifecycle: { title: 'aws s3api put-bucket-lifecycle-configuration', url: `${CLI}/s3api/put-bucket-lifecycle-configuration.html` },
  simulate: { title: 'aws iam simulate-principal-policy', url: `${CLI}/iam/simulate-principal-policy.html` },
  pricing: { title: 'Amazon S3 pricing', url: 'https://aws.amazon.com/s3/pricing/' },
}

const ENV = 'export AWS_PROFILE={{profile}} AWS_REGION={{region}}'

const LIFECYCLE = `cat > lifecycle.json <<'EOF'
{ "Rules": [ {
  "ID": "expire-old-versions",
  "Filter": {},
  "Status": "Enabled",
  "NoncurrentVersionExpiration": { "NoncurrentDays": {{noncurrentDays}} },
  "Expiration": { "ExpiredObjectDeleteMarker": true }
} ] }
EOF
aws s3api put-bucket-lifecycle-configuration --bucket {{bucket}} --lifecycle-configuration file://lifecycle.json`

export const awsS3ObjectLockImmutableBackups: GuideSeed = {
  slug: 'aws-s3-object-lock-immutable-backups',
  title: 'Immutable offsite backups in Amazon S3 with Object Lock',
  summary: 'Create the offsite, immutable copy of a 3-2-1 backup: an S3 bucket with Object Lock in a separate AWS account, a default retention period, a backup identity that can’t bypass the lock, and a test that proves deletions are refused.',
  outcome: 'By the end your backup software writes its offsite copy to a locked bucket, every version is locked for the days you chose, the backup identity can’t delete or shorten that, and old versions expire on their own once their lock ends.',
  inShort: 'In a separate AWS account, create a bucket with Object Lock enabled, keep versioning on, set a default retention in governance mode, give the backup software an identity without s3:BypassGovernanceRetention, prove a locked version can’t be deleted, add a lifecycle rule for old versions, and move to compliance mode only when you’re sure of the retention.',
  keyPoints: [
    { point: 'Object Lock only works with versioning, and once on it can’t be turned off.' },
    { point: 'Governance mode can be bypassed by identities with s3:BypassGovernanceRetention; compliance mode can’t be bypassed by anyone, including root.' },
    { point: 'A delete only adds a delete marker; the locked version stays and can be restored.' },
    { point: 'Lifecycle rules can’t delete a locked version, so they’re safe for tidying up after the lock ends.' },
    { point: 'Check your backup product’s Object Lock requirements before choosing a default retention.' },
  ],
  guideType: 'deploy',
  category: 'backup',
  vendors: ['aws'],
  product: 'Amazon S3',
  difficulty: 'intermediate',
  timeMinutes: 45,
  costNote: 'Pay-as-you-go S3 storage and requests for every version you keep, including locked versions until their retention ends. See Amazon S3 pricing for your Region and storage class.',
  freeToTry: false,
  worksWith: 'AWS CLI 2.x and the Amazon S3 console (December 2026); any backup software that supports S3 Object Lock',
  licences: 'Any AWS account. A separate account for backups is strongly recommended.',
  roles: [{ role: 'An identity with S3 and IAM permissions in the backup account (for example AdministratorAccess) for setup' }],
  prerequisites: [
    { item: 'A separate AWS account for backups, which day-to-day administrators of your production systems can’t sign in to.' },
    { item: 'Your backup product’s documentation on S3 Object Lock: whether it sets retention itself, which mode it expects, and whether it supports bucket default retention and lifecycle rules.' },
    { item: 'A retention decision: how many days each backup must be impossible to delete.' },
    { item: 'AWS CLI v2 signed in to the backup account with the profile below.' },
  ],
  blastRadius: 'Creates a new bucket; nothing existing changes. Object Lock can’t be turned off once enabled. In compliance mode, nobody can delete a locked version or shorten its retention before it ends, and you pay to store it until then.',
  productionWarning: 'Start in governance mode with a short retention and test restores. Only move to compliance mode once your backup software, its retention and your restore process are proven.',
  sceneSlug: 'guide-aws-s3-object-lock',
  variables: [
    { key: 'region', label: 'Bucket Region', default: 'eu-west-2', pattern: '^[a-z]{2}(-[a-z]+)+-\\d$' },
    { key: 'profile', label: 'CLI profile for the backup account', default: 'backup-admin', pattern: '^[A-Za-z0-9_-]{1,40}$' },
    { key: 'accountId', label: 'Backup account ID', default: '111122223333', pattern: '^\\d{12}$' },
    { key: 'bucket', label: 'Bucket name', default: 'contoso-example-offsite-backups', pattern: '^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$', help: 'Globally unique.' },
    { key: 'retentionDays', label: 'Days each version is locked', default: '30', pattern: '^\\d{1,5}$' },
    { key: 'noncurrentDays', label: 'Days before old versions expire', default: '45', pattern: '^\\d{1,5}$', help: 'Longer than the lock, so expiry never races it.' },
    { key: 'backupUser', label: 'IAM user or role your backup software uses', default: 'backup-writer', pattern: '^[A-Za-z0-9+=,.@_-]{1,64}$' },
  ],
  steps: [
    {
      key: 'create-bucket',
      title: 'Create the bucket with Object Lock enabled',
      diagramFocus: ['bucket'],
      why: 'Object Lock makes each object version write-once-read-many for its retention period. It needs versioning, and the bucket lives in the separate backup account so stolen production credentials can’t reach it.',
      portal: {
        breadcrumb: [{ item: 'Amazon S3 console' }, { item: 'Buckets' }, { item: 'General purpose buckets' }, { item: 'Create bucket' }],
        settings: [
          { setting: 'Bucket name', value: '{{bucket}}' },
          { setting: 'Bucket Versioning', value: 'Enable' },
          { setting: 'Advanced settings → Object Lock', value: 'Enable', note: 'Acknowledge that it permanently allows objects to be locked' },
        ],
      },
      cli: { tool: 'aws', code: `${ENV}\naws s3api create-bucket --bucket {{bucket}} --object-lock-enabled-for-bucket \\\n  --create-bucket-configuration LocationConstraint={{region}}\naws s3api put-bucket-versioning --bucket {{bucket}} --versioning-configuration Status=Enabled` },
      watchOut: 'In us-east-1, leave out --create-bucket-configuration. Object Lock can’t be disabled and versioning can’t be suspended afterwards. Creating a bucket with Object Lock needs both s3:PutBucketObjectLockConfiguration and s3:PutBucketVersioning.',
      verify: { shell: 'bash', code: 'aws s3api get-bucket-versioning --bucket {{bucket}}\naws s3api get-object-lock-configuration --bucket {{bucket}}', expected: 'Status "Enabled", and ObjectLockEnabled "Enabled" with no Rule yet.' },
      rollback: 'aws s3 rb s3://{{bucket}} while it’s still empty. Once objects are locked, the bucket can’t be emptied until their retention ends.',
      sources: [S.configure, S.createBucket, S.putVersioning, S.overview],
    },
    {
      key: 'default-retention',
      title: 'Set a default retention in governance mode',
      diagramFocus: ['bucket'],
      why: 'A default retention locks every new version for {{retentionDays}} days, even if the software writing it doesn’t ask. Governance mode lets a few named identities fix mistakes while you prove the setup.',
      portal: {
        breadcrumb: [{ item: 'Amazon S3 console' }, { item: '{{bucket}}' }, { item: 'Properties' }, { item: 'Object Lock' }, { item: 'Edit' }],
        settings: [
          { setting: 'Default retention', value: 'Enable' },
          { setting: 'Default retention mode', value: 'Governance' },
          { setting: 'Default retention period', value: '{{retentionDays}} days' },
        ],
      },
      cli: { tool: 'aws', code: `aws s3api put-object-lock-configuration --bucket {{bucket}} \\\n  --object-lock-configuration '{ "ObjectLockEnabled": "Enabled", "Rule": { "DefaultRetention": { "Mode": "GOVERNANCE", "Days": {{retentionDays}} }}}'` },
      watchOut: 'If your backup product sets retention on each object itself, follow its documentation on whether to set a bucket default: settings on an individual version override the default.',
      verify: { shell: 'bash', code: 'aws s3api get-object-lock-configuration --bucket {{bucket}}', expected: 'Rule.DefaultRetention with Mode GOVERNANCE and Days {{retentionDays}}.' },
      rollback: 'In the console, Properties → Object Lock → Edit → Default retention: Disable. Versions already written keep their retention.',
      sources: [S.configure, S.putLock, S.overview],
    },
    {
      key: 'backup-identity',
      title: 'Give the backup software an identity that can’t bypass the lock',
      diagramFocus: ['writer'],
      why: 'Governance mode only protects you from identities without s3:BypassGovernanceRetention. The identity your backup software uses should be able to write and read backups, and nothing that lifts or changes the lock.',
      portal: {
        breadcrumb: [{ item: 'IAM console' }, { item: 'Users or Roles' }, { item: '{{backupUser}}' }, { item: 'Permissions' }],
        settings: [
          { setting: 'Policy', value: 'The S3 permissions your backup product documents, scoped to {{bucket}}' },
          { setting: 'Must not include', value: 's3:BypassGovernanceRetention, s3:PutBucketObjectLockConfiguration, s3:*' },
        ],
      },
      cli: { tool: 'aws', code: 'aws iam simulate-principal-policy \\\n  --policy-source-arn arn:aws:iam::{{accountId}}:user/{{backupUser}} \\\n  --action-names s3:BypassGovernanceRetention s3:PutBucketObjectLockConfiguration \\\n  --resource-arns arn:aws:s3:::{{bucket}} "arn:aws:s3:::{{bucket}}/*" \\\n  --query "EvaluationResults[].[EvalActionName,EvalDecision]" --output table' },
      watchOut: 'If your software uses access keys, never paste them into scripts or tickets: enter them at the backup software’s prompt and store them in your password manager. Use role/{{backupUser}} in the ARN if it’s a role.',
      verify: { expected: 'Both actions show implicitDeny or explicitDeny for {{backupUser}}.' },
      rollback: 'Detach the policy from {{backupUser}}.',
      sources: [S.overview, S.managing, S.simulate],
    },
    {
      key: 'prove-lock',
      title: 'Prove a locked version can’t be deleted',
      diagramFocus: ['bucket', 'attacker'],
      why: 'This is the property you’re paying for. A delete without a version ID only adds a delete marker; deleting the version itself must be refused.',
      cli: { tool: 'aws', code: 'echo "lock test" > lock-test.txt\nVERSION=$(aws s3api put-object --bucket {{bucket}} --key lock-test.txt --body lock-test.txt --query VersionId --output text)\naws s3api head-object --bucket {{bucket}} --key lock-test.txt --version-id "$VERSION" \\\n  --query "[ObjectLockMode,ObjectLockRetainUntilDate]"\naws s3api delete-object --bucket {{bucket}} --key lock-test.txt --version-id "$VERSION"' },
      watchOut: 'Run the test as {{backupUser}} (or any identity without the bypass permission). An administrator with s3:BypassGovernanceRetention who adds --bypass-governance-retention can delete it, which is how governance mode is meant to work.',
      verify: { expected: 'head-object shows GOVERNANCE and a retain-until date {{retentionDays}} days ahead; delete-object fails with AccessDenied.' },
      rollback: 'Nothing to undo: the test object expires with the lifecycle rule in the next step once its lock ends.',
      sources: [S.managing, S.overview],
    },
    {
      key: 'lifecycle',
      title: 'Expire old versions after the lock ends',
      diagramFocus: ['bucket'],
      why: 'Every overwrite and delete leaves a noncurrent version you keep paying for. A lifecycle rule removes them after {{noncurrentDays}} days and tidies up delete markers; it can’t delete a version that’s still locked.',
      cli: { tool: 'aws', code: LIFECYCLE },
      watchOut: 'If your backup product’s documentation says not to use lifecycle rules on its bucket, skip this step. Keep {{noncurrentDays}} longer than {{retentionDays}}.',
      verify: { shell: 'bash', code: 'aws s3api get-bucket-lifecycle-configuration --bucket {{bucket}}', expected: 'The expire-old-versions rule, Enabled, with NoncurrentDays {{noncurrentDays}} and ExpiredObjectDeleteMarker true.' },
      rollback: 'aws s3api delete-bucket-lifecycle --bucket {{bucket}}.',
      sources: [S.lifecycle, S.managing, S.putLifecycle],
    },
    {
      key: 'compliance',
      title: 'Optional: switch the default to compliance mode',
      diagramFocus: ['bucket', 'attacker'],
      why: 'In compliance mode no user, including the root user of the backup account, can delete a locked version or shorten its retention. That protects backups even if the backup account itself is compromised.',
      cli: { tool: 'aws', code: `aws s3api put-object-lock-configuration --bucket {{bucket}} \\\n  --object-lock-configuration '{ "ObjectLockEnabled": "Enabled", "Rule": { "DefaultRetention": { "Mode": "COMPLIANCE", "Days": {{retentionDays}} }}}'` },
      watchOut: 'Every new version written after this is locked in compliance mode: its mode can’t be changed and its retention can’t be shortened, and the only way to delete it early is to delete the AWS account. Test with a short retention first.',
      verify: { shell: 'bash', code: 'aws s3api get-object-lock-configuration --bucket {{bucket}}', expected: 'Rule.DefaultRetention with Mode COMPLIANCE and Days {{retentionDays}}.' },
      rollback: 'Put the GOVERNANCE default back for new versions. Versions already written in compliance mode stay locked until their retain-until date.',
      sources: [S.overview, S.configure, S.putLock],
    },
  ],
  finalChecks: 'get-object-lock-configuration shows Object Lock enabled with your default retention. A test version written by {{backupUser}} can’t be deleted by {{backupUser}}. Your backup software’s own job to {{bucket}} completes, and a test restore from it works. simulate-principal-policy shows {{backupUser}} can’t bypass governance retention.',
  teardown: 'While versions are in governance mode, an administrator with s3:BypassGovernanceRetention can delete them with --bypass-governance-retention, then delete the bucket. Versions in compliance mode can’t be deleted until their retain-until date.',
  goodLooksLike: [
    { item: 'The bucket in a separate backup account, with Object Lock and versioning on' },
    { item: 'A default retention that matches your backup policy (or your product’s own per-object retention)' },
    { item: 'The backup identity unable to bypass governance retention or change the lock configuration' },
    { item: 'A lifecycle rule tidying noncurrent versions after the lock ends' },
    { item: 'Regular test restores from the bucket' },
  ],
  related: {
    tools: ['backup-retention-calculator', 'storage-lifecycle-savings', 'data-retention-planner'],
    walkthroughs: ['backup-3-2-1-restore'],
    articles: ['backup-storage-retention-gfs-3-2-1'],
    cheatSheets: ['aws-cli'],
    guides: ['aws-backup-plan-vault-lock', 'proxmox-backup-server', 'aws-new-account-lockdown'],
  },
  nextSteps: [
    { label: 'Backup retention calculator', href: '/apps/backup-retention-calculator' },
    { label: 'Back up AWS resources with a locked vault', href: '/guides/aws-backup-plan-vault-lock' },
    { label: 'How 3-2-1 backups and restores work (walkthrough)', href: '/walkthroughs/backup-3-2-1-restore' },
  ],
  faqs: [
    { question: 'Can I turn on Object Lock for an existing bucket?', answer: 'Yes, if the bucket is versioned: Properties → Object Lock → Edit → Enable. Once enabled it can’t be turned off, and versioning can’t be suspended.' },
    { question: 'What’s the difference between governance and compliance mode?', answer: 'In governance mode, identities with s3:BypassGovernanceRetention can delete a version or shorten its retention by explicitly asking to bypass. In compliance mode nobody can, including the root user, until the retention ends.' },
    { question: 'If I delete a locked object, is it gone?', answer: 'No. A delete without a version ID adds a delete marker, and S3 behaves as if the object were deleted, but the locked version is still there and can be restored. Delete markers themselves aren’t protected.' },
    { question: 'Will a lifecycle rule delete locked backups?', answer: 'No. Lifecycle rules keep working, including adding delete markers, but a locked version can’t be deleted by a lifecycle expiration.' },
    { question: 'What is a legal hold?', answer: 'The same protection as a retention period but with no end date. It stays until someone with s3:PutObjectLegalHold removes it, independently of any retention period.' },
  ],
  status: 'published',
  reviewIntervalDays: 90,
  reviewNotes: 'Written 12 Dec 2026 by build chat 2 (backup wave) from the S3 User Guide (object-lock, object-lock-configure, object-lock-managing, lifecycle-configuration-examples) and the CLI v2 reference for create-bucket. The default-retention command is the page’s example with GOVERNANCE and a variable number of days; the lifecycle JSON is the page’s XML rule converted to the CLI’s JSON shape (no NewerNoncurrentVersions, whole bucket). put-bucket-versioning, put-object, head-object, delete-object, get-* and simulate-principal-policy are standard CLI commands not each fetched; the Guides freshness CLI check runs aws <command> help on every one. Product-specific Object Lock requirements (for example Veeam) are deliberately left to each product’s documentation. Not run here: the AWS CLI isn’t installable in this workspace.',
}
