/**
 * Linux and self-hosting wave (content plan order 5, G7 pulled forward), batch 3, guide 3: Terraform remote state in S3
 * with S3-native locking (use_lockfile), a least-privilege IAM policy, and recovery of an earlier state version.
 * Sources checked 13 Dec 2026:
 * - Terraform install (developer.hashicorp.com/terraform/install): HashiCorp apt repository commands; latest 1.17.3.
 * - S3 backend: bucket/key/region example; use_lockfile (default false) enables locking with a lock file at <key>.tflock;
 *   dynamodb_table is deprecated and will be removed; bucket versioning highly recommended for state recovery; encrypt
 *   (server-side encryption of state and lock files) and kms_key_id; IAM: s3:ListBucket on the bucket (s3:prefix
 *   condition), s3:GetObject and s3:PutObject on the key, s3:GetObject, s3:PutObject and s3:DeleteObject on the lock file;
 *   credentials via environment variables, not the backend block (values end up in .terraform and plan files);
 *   workspaces stored at env:/<workspace>/<key>.
 * - Backend configuration: partial configuration with -backend-config=PATH (file holds the backend block's attributes
 *   at top level); a backend block can't refer to variables or locals.
 * - terraform init: -backend-config, -migrate-state (copies existing state to the new backend), -reconfigure.
 * - terraform state push: lineage and serial safety checks, -force disables them and overwrites; only for manual changes.
 * - terraform force-unlock [options] LOCK_ID: doesn't modify infrastructure.
 * - AWS CLI create-bucket: LocationConstraint needed outside us-east-1.
 * Checked here: backend.tf and backend.hcl parse as HCL (python-hcl2) and the IAM policy parses as JSON; the apt
 * codename lookup returns the codename on Ubuntu 24.04. Not run here: Terraform and the AWS CLI (neither can be installed
 * in this workspace); the Guides freshness check runs aws <command> help on every AWS CLI line.
 */
import type { GuideSeed } from '.'

const HC = 'https://developer.hashicorp.com/terraform'
const CLI = 'https://docs.aws.amazon.com/cli/latest/reference'
const S = {
  install: { title: 'Install Terraform', url: `${HC}/install` },
  s3: { title: 'Backend type: s3', url: `${HC}/language/backend/s3` },
  backend: { title: 'Backend block configuration overview', url: `${HC}/language/backend` },
  init: { title: 'terraform init', url: `${HC}/cli/commands/init` },
  push: { title: 'terraform state push', url: `${HC}/cli/commands/state/push` },
  unlock: { title: 'terraform force-unlock', url: `${HC}/cli/commands/force-unlock` },
  createBucket: { title: 'aws s3api create-bucket', url: `${CLI}/s3api/create-bucket.html` },
  putVersioning: { title: 'aws s3api put-bucket-versioning', url: `${CLI}/s3api/put-bucket-versioning.html` },
  putPab: { title: 'aws s3api put-public-access-block', url: `${CLI}/s3api/put-public-access-block.html` },
  createPolicy: { title: 'aws iam create-policy', url: `${CLI}/iam/create-policy.html` },
  attachRole: { title: 'aws iam attach-role-policy', url: `${CLI}/iam/attach-role-policy.html` },
  listVersions: { title: 'aws s3api list-object-versions', url: `${CLI}/s3api/list-object-versions.html` },
}

const ENV = 'export AWS_PROFILE={{profile}} AWS_REGION={{region}}'

const INSTALL = `wget -O - https://apt.releases.hashicorp.com/gpg | sudo gpg --dearmor -o /usr/share/keyrings/hashicorp-archive-keyring.gpg
echo "deb [arch=$(dpkg --print-architecture) signed-by=/usr/share/keyrings/hashicorp-archive-keyring.gpg] https://apt.releases.hashicorp.com $(grep -oP '(?<=UBUNTU_CODENAME=).*' /etc/os-release || lsb_release -cs) main" | sudo tee /etc/apt/sources.list.d/hashicorp.list
sudo apt update && sudo apt install terraform`

const POLICY = `cat > tf-state-policy.json <<'EOF'
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": "s3:ListBucket",
      "Resource": "arn:aws:s3:::{{bucket}}",
      "Condition": { "StringEquals": { "s3:prefix": "{{stateKey}}" } }
    },
    {
      "Effect": "Allow",
      "Action": ["s3:GetObject", "s3:PutObject"],
      "Resource": "arn:aws:s3:::{{bucket}}/{{stateKey}}"
    },
    {
      "Effect": "Allow",
      "Action": ["s3:GetObject", "s3:PutObject", "s3:DeleteObject"],
      "Resource": "arn:aws:s3:::{{bucket}}/{{stateKey}}.tflock"
    }
  ]
}
EOF
aws iam create-policy --policy-name {{policyName}} --policy-document file://tf-state-policy.json
aws iam attach-role-policy --role-name {{tfRole}} --policy-arn arn:aws:iam::{{accountId}}:policy/{{policyName}}`

const BACKEND = `cat > backend.tf <<'EOF'
terraform {
  backend "s3" {}
}
EOF
cat > backend.hcl <<'EOF'
bucket       = "{{bucket}}"
key          = "{{stateKey}}"
region       = "{{region}}"
use_lockfile = true
encrypt      = true
EOF
cat >> .gitignore <<'EOF'
.terraform/
*.tfstate
*.tfstate.*
*.tfplan
EOF`

const RECOVER = `aws s3api list-object-versions --bucket {{bucket}} --prefix {{stateKey}} \\
  --query "Versions[?Key=='{{stateKey}}'].[VersionId,LastModified,IsLatest]" --output table
aws s3api get-object --bucket {{bucket}} --key {{stateKey}} --version-id VERSION_ID_FROM_THE_TABLE previous.tfstate`

export const terraformS3RemoteState: GuideSeed = {
  slug: 'terraform-s3-remote-state',
  title: 'Terraform remote state in Amazon S3 with native locking',
  summary: 'Install Terraform from HashiCorp’s apt repository, then create a versioned, private S3 bucket for state. Give the identity that runs Terraform a least-privilege policy for its state key and lock file, and point the S3 backend at the bucket with use_lockfile, not the deprecated DynamoDB table. Move existing local state across, and know how to get an earlier version back.',
  outcome: 'By the end your Terraform state lives in an S3 bucket, encrypted, versioned and locked while a run is in progress, so two people or pipelines can’t write it at once and a bad write can be rolled back from an earlier version.',
  inShort: 'Install Terraform from apt.releases.hashicorp.com. Create the bucket with versioning on and Block Public Access, then attach a policy allowing ListBucket on the state key, Get and Put on the key, and Get, Put and Delete on key.tflock. Add an empty backend "s3" block and a backend.hcl with bucket, key, region, use_lockfile = true and encrypt = true. Run terraform init -backend-config=backend.hcl (with -migrate-state if you had local state), and keep credentials in environment variables, never in the backend settings.',
  keyPoints: [
    { point: 'use_lockfile = true locks state with a .tflock object next to it in S3. DynamoDB locking is deprecated and will be removed.' },
    { point: 'Turn on bucket versioning: HashiCorp highly recommends it so you can recover state after an accidental delete or a bad write.' },
    { point: 'State holds resource attributes, which can include secrets: keep the bucket private and encrypted and the policy tight.' },
    { point: 'Backend blocks can’t use variables. Partial configuration in a backend.hcl file lets one codebase point at different buckets per environment.' },
    { point: 'Never put access keys in the backend settings: Terraform copies those values into .terraform and plan files. Use AWS_PROFILE or your pipeline’s role.' },
  ],
  guideType: 'deploy',
  category: 'aws',
  vendors: ['hashicorp', 'aws'],
  product: 'Terraform',
  difficulty: 'intermediate',
  timeMinutes: 35,
  costNote: 'Terraform CLI is free to use. S3 charges for storage and requests, which for state files is pennies a month',
  costGbp: 1,
  freeToTry: true,
  worksWith: 'Terraform 1.17 (CLI), AWS CLI v2, Ubuntu 22.04, 24.04 and 26.04 LTS (December 2026)',
  licences: 'None.',
  roles: [{ role: 'An AWS identity that can create S3 buckets and IAM policies in {{accountId}}, used once for set-up' }, { role: 'The role Terraform runs as ({{tfRole}}), which gets the state policy' }],
  prerequisites: [
    { item: 'AWS CLI v2 signed in with a profile ({{profile}}), for example through IAM Identity Center.' },
    { item: 'An IAM role ({{tfRole}}) that your pipeline or admins assume to run Terraform.' },
    { item: 'A Terraform project folder in Git.' },
  ],
  blastRadius: 'Creates one S3 bucket and one IAM policy, and attaches the policy to {{tfRole}}. Changing a project’s backend affects only that project; terraform init with -migrate-state copies state and leaves the local file in place.',
  productionWarning: 'Don’t run terraform init -migrate-state while someone else is running Terraform against the same project. Agree a quiet window, migrate once, then everyone runs terraform init again.',
  sceneSlug: 'guide-terraform-s3-state',
  variables: [
    { key: 'region', label: 'Bucket Region', default: 'eu-west-2', pattern: '^[a-z]{2}(-[a-z]+)+-\\d$' },
    { key: 'profile', label: 'CLI profile used for set-up', default: 'platform-admin', pattern: '^[A-Za-z0-9_-]{1,40}$' },
    { key: 'accountId', label: 'AWS account ID', default: '111122223333', pattern: '^\\d{12}$' },
    { key: 'bucket', label: 'State bucket name', default: 'contoso-example-tfstate', pattern: '^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$', help: 'Globally unique.' },
    { key: 'stateKey', label: 'State key (path in the bucket)', default: 'platform/terraform.tfstate', pattern: '^[A-Za-z0-9._/-]{1,200}\\.tfstate$' },
    { key: 'tfRole', label: 'Role that runs Terraform', default: 'terraform-deployer', pattern: '^[A-Za-z0-9+=,.@_-]{1,64}$' },
    { key: 'policyName', label: 'Name for the state policy', default: 'terraform-state-platform', pattern: '^[A-Za-z0-9+=,.@_-]{1,128}$' },
  ],
  steps: [
    {
      key: 'install',
      title: 'Install Terraform from HashiCorp’s apt repository',
      diagramFocus: ['runner'],
      why: 'HashiCorp’s own repository gives signed packages and new versions through apt upgrade. The second command picks up your Ubuntu codename and CPU architecture automatically.',
      cli: { tool: 'other', code: INSTALL },
      watchOut: 'Run this on the machine that runs Terraform: an admin workstation or your pipeline’s runner image. In pipelines, pin the version you tested with rather than always taking the latest.',
      verify: { shell: 'bash', code: 'terraform version', expected: 'Terraform v1.17.x (or later) on linux_amd64 or linux_arm64.' },
      rollback: 'sudo apt remove terraform, and delete /etc/apt/sources.list.d/hashicorp.list and the keyring file.',
      sources: [S.install],
    },
    {
      key: 'bucket',
      title: 'Create a private, versioned bucket for state',
      diagramFocus: ['bucket'],
      why: 'Versioning keeps every earlier state file, which HashiCorp highly recommends so you can recover from accidental deletion or a bad write. Block Public Access makes sure no policy or ACL can ever expose it.',
      cli: { tool: 'aws', code: `${ENV}\naws s3api create-bucket --bucket {{bucket}} --create-bucket-configuration LocationConstraint={{region}}\naws s3api put-bucket-versioning --bucket {{bucket}} --versioning-configuration Status=Enabled\naws s3api put-public-access-block --bucket {{bucket}} \\\n  --public-access-block-configuration BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true` },
      watchOut: 'In us-east-1, leave out --create-bucket-configuration: it’s only needed in other Regions. Use one bucket per environment or account boundary, so a development role can’t read production state.',
      verify: { shell: 'bash', code: 'aws s3api get-bucket-versioning --bucket {{bucket}}\naws s3api get-public-access-block --bucket {{bucket}}', expected: 'Status "Enabled", and all four public access settings true.' },
      rollback: 'aws s3api delete-bucket --bucket {{bucket}} (only while it’s empty).',
      sources: [S.s3, S.createBucket, S.putVersioning, S.putPab],
    },
    {
      key: 'policy',
      title: 'Give the Terraform role access to its state and lock file only',
      diagramFocus: ['iam', 'bucket'],
      why: 'This is HashiCorp’s permission list for the S3 backend: list the bucket for this key only, read and write the state file, and read, write and delete the lock file. Terraform never deletes the state file itself, so it doesn’t get that permission.',
      cli: { tool: 'aws', code: POLICY },
      watchOut: 'This policy covers state only. The role also needs permissions for the resources Terraform manages, granted separately. If you use workspaces, their state lives under env:/<workspace>/{{stateKey}}, which this policy deliberately doesn’t cover; add those paths if you need them.',
      verify: { shell: 'bash', code: 'aws iam list-attached-role-policies --role-name {{tfRole}}', expected: '{{policyName}} listed among the attached policies.' },
      rollback: 'aws iam detach-role-policy --role-name {{tfRole}} --policy-arn arn:aws:iam::{{accountId}}:policy/{{policyName}}, then aws iam delete-policy with the same ARN.',
      sources: [S.s3, S.createPolicy, S.attachRole],
    },
    {
      key: 'backend',
      title: 'Add the backend block and a backend config file',
      diagramFocus: ['runner'],
      why: 'A backend block can’t use variables, so the block stays empty and the settings go in backend.hcl: partial configuration. use_lockfile turns on S3-native locking and encrypt turns on server-side encryption of the state and lock files. The .gitignore lines keep local state, the .terraform folder and plan files, which can hold sensitive values, out of Git.',
      cli: { tool: 'other', code: BACKEND },
      watchOut: 'backend.hcl holds no secrets here, so it can be committed; keep one per environment (backend-prod.hcl, backend-dev.hcl). Don’t add access_key or secret_key to it: supply credentials through AWS_PROFILE or the pipeline’s role.',
      verify: { shell: 'bash', code: 'cat backend.hcl\ngit check-ignore -v terraform.tfstate .terraform/', expected: 'The five settings, and both paths matched by .gitignore.' },
      rollback: 'Delete backend.tf and backend.hcl, and remove the lines from .gitignore.',
      sources: [S.backend, S.s3],
    },
    {
      key: 'init',
      title: 'Initialise the backend and move existing state',
      diagramFocus: ['runner', 'bucket'],
      why: 'terraform init reads backend.hcl and connects to the bucket. If the project already has a local terraform.tfstate, -migrate-state copies it to S3 so Terraform keeps tracking the resources it already manages.',
      cli: { tool: 'other', code: 'export AWS_PROFILE={{profile}}\nterraform init -backend-config=backend.hcl -migrate-state' },
      watchOut: 'Answer yes only when the plan shown is to copy state into the new backend. Keep the old local terraform.tfstate somewhere safe (outside Git) until a plan against S3 shows no changes, then delete it.',
      verify: { shell: 'bash', code: 'terraform plan\naws s3 ls s3://{{bucket}}/{{stateKey}}', expected: 'The plan shows no unexpected changes, and the state object is in the bucket.' },
      rollback: 'Remove the backend block and run terraform init -migrate-state again to copy state back to a local file.',
      sources: [S.init, S.s3],
    },
    {
      key: 'recover',
      title: 'Know how to recover an earlier state version',
      diagramFocus: ['bucket', 'runner'],
      why: 'Versioning means a bad write isn’t final. List the versions of the state object, download the one from before the problem, and review it. terraform state push refuses to overwrite newer state or state with a different lineage unless you add -force.',
      cli: { tool: 'aws', code: RECOVER },
      watchOut: 'Pushing old state is a last resort: HashiCorp recommends state push only when you must change remote state by hand, and -force overwrites it without the safety checks. If a run crashed and left a lock behind, terraform force-unlock LOCK_ID (the ID is in the lock error) releases it without touching infrastructure; make sure nobody is still running first.',
      verify: { expected: 'The table lists several versions with one marked True, and previous.tfstate downloads and opens as JSON.' },
      rollback: 'Delete previous.tfstate when you’re done; it can contain secrets.',
      sources: [S.listVersions, S.push, S.unlock, S.s3],
    },
  ],
  finalChecks: 'terraform plan runs against the S3 backend with no unexpected changes. The bucket has versioning on and Block Public Access on. A second plan started while one is running stops with a lock error. No .tfstate files are tracked in Git.',
  teardown: 'Move each project back to local state (terraform init -migrate-state without the backend), detach and delete the policy, then empty the bucket (every version) and delete it.',
  related: {
    tools: ['iac-snippet-generator', 'cicd-pipeline-generator', 'gitignore-generator', 'iam-blueprint-generator'],
    walkthroughs: ['iac-plan-apply-drift', 'aws-iam-policy-evaluation', 'secrets-management-rotation'],
    articles: ['terraform-vs-bicep-secure-defaults', 'secure-cicd-pipelines-github-actions-azure-devops', 'finding-secrets-in-code-and-logs'],
    cheatSheets: ['terraform', 'aws-cli'],
    guides: ['aws-new-account-lockdown', 'github-actions-pull-only-deploy', 'aws-s3-cloudfront-static-site-oac'],
  },
  nextSteps: [
    { label: 'Terraform vs Bicep: secure defaults', href: '/articles/terraform-vs-bicep-secure-defaults' },
    { label: 'IaC snippet generator', href: '/apps/iac-snippet-generator' },
    { label: 'Terraform cheat sheet', href: '/cheat-sheets/terraform' },
  ],
  faqs: [
    { question: 'Do I still need a DynamoDB table for Terraform state locking?', answer: 'No. Set use_lockfile = true and the S3 backend locks with a .tflock object next to the state. HashiCorp has deprecated DynamoDB locking and says it will be removed.' },
    { question: 'Should state be encrypted?', answer: 'Yes. State can contain passwords and keys from resource attributes. encrypt = true turns on server-side encryption of the state and lock files, and kms_key_id lets you use your own KMS key.' },
    { question: 'Can I use variables in the backend block?', answer: 'No. A backend block can’t refer to variables, locals or data sources. Use partial configuration: a backend.hcl file passed with terraform init -backend-config.' },
    { question: 'What happens if two people run terraform apply at once?', answer: 'With locking on, the second run can’t take the lock and stops with a lock error instead of both writing state at once.' },
  ],
  status: 'published',
  reviewIntervalDays: 90,
  reviewNotes: 'Written 13 Dec 2026 by build chat 2 (Linux wave, batch 3) from HashiCorp’s install page, the S3 backend and backend configuration pages, and the init, state push and force-unlock command pages, plus the AWS CLI reference. The IAM policy is HashiCorp’s three statements with the bucket and key as variables. Checked here: backend.tf and backend.hcl parse as HCL and the policy as JSON, and the codename lookup in the apt line works on Ubuntu 24.04. Not run here: Terraform and the AWS CLI (neither installs in this workspace); the Guides freshness check runs aws <command> help on every AWS CLI line.',
}
