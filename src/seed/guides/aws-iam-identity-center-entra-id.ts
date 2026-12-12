/**
 * G3 core (content plan section 2, wave 3): Microsoft Entra ID as the identity source for AWS IAM Identity Center, with
 * SAML sign-in and SCIM provisioning of users and groups. Lock-out risk (it changes how everyone signs in to AWS), so it's
 * a draft for Chalks' review. Sources checked 12 Dec 2026:
 * - AWS: Configure SAML and SCIM with Microsoft Entra ID and IAM Identity Center (gallery app, Change identity source,
 *   ACCEPT, Enable automatic provisioning, SCIM endpoint and token shown once, Created by SCIM, nested groups not provisioned,
 *   guest Name ID, multi-valued attribute errors).
 * - AWS: considerations for changing your identity source (users, groups, memberships and assignments preserved; Name IDs must
 *   match user names; active sessions persist; you can revert, and SCIM-only users then need a password reset).
 * - AWS: automatic provisioning (token valid one year, reminders from 90 days, sync stops on expiry; no adding users in the
 *   console once SCIM is on); rotate an access token (two at a time, generate, test, delete the old one).
 * - Microsoft Learn: AWS IAM Identity Center SSO tutorial and provisioning tutorial (both updated 26 May 2026): Cloud
 *   Application Administrator, Upload metadata file, Federation Metadata XML, Test this application, 40-minute cycle,
 *   notification email and accidental deletion prevention, unsupported multi-valued email and phone attributes.
 * - Microsoft Learn: assign users and groups (group-based assignment needs Entra ID P1 or P2; nested groups aren't supported).
 * - AWS CLI v2 reference: sso-admin create-account-assignment (target type AWS_ACCOUNT, principal type USER or GROUP),
 *   identitystore get-group-id (--alternate-identifier with UniqueAttribute displayName, JSON form).
 * - IAM Identity Center FAQs: no extra charge; CLI credentials valid for 60 minutes.
 */
import type { GuideSeed } from '.'

const IDC = 'https://docs.aws.amazon.com/singlesignon/latest/userguide'
const LEARN = 'https://learn.microsoft.com/en-us/entra/identity'
const CLI = 'https://docs.aws.amazon.com/cli/latest/reference'
const S = {
  awsEntra: { title: 'Configure SAML and SCIM with Microsoft Entra ID and IAM Identity Center', url: `${IDC}/idp-microsoft-entra.html` },
  considerations: { title: 'Considerations for changing your identity source', url: `${IDC}/manage-your-identity-source-considerations.html` },
  provisioning: { title: 'Provisioning users and groups from an external identity provider using SCIM', url: `${IDC}/provision-automatically.html` },
  rotate: { title: 'Rotate an access token', url: `${IDC}/rotate-token.html` },
  msSso: { title: 'Microsoft Entra SSO integration with AWS IAM Identity Center', url: `${LEARN}/saas-apps/aws-single-sign-on-tutorial` },
  msProv: { title: 'Configure AWS IAM Identity Center for automatic user provisioning', url: `${LEARN}/saas-apps/aws-single-sign-on-provisioning-tutorial` },
  msAssign: { title: 'Assign users and groups to an application', url: `${LEARN}/enterprise-apps/assign-user-or-group-access-portal` },
  assignCli: { title: 'aws sso-admin create-account-assignment', url: `${CLI}/sso-admin/create-account-assignment.html` },
  groupId: { title: 'aws identitystore get-group-id', url: `${CLI}/identitystore/get-group-id.html` },
  faqs: { title: 'IAM Identity Center FAQs', url: 'https://aws.amazon.com/iam/identity-center/faqs/' },
  rootConsole: { title: 'Delegate who can assign single sign-on access to users and groups in the management account', url: `${IDC}/howtodelegatessoaccess.html` },
  cliSso: { title: 'Configure IAM Identity Center authentication with the AWS CLI', url: 'https://docs.aws.amazon.com/cli/latest/userguide/cli-configure-sso.html' },
}

const ASSIGN = `export AWS_PROFILE={{profile}} AWS_REGION={{region}}
read -r INSTANCE_ARN IDSTORE <<< "$(aws sso-admin list-instances \\
  --query 'Instances[0].[InstanceArn,IdentityStoreId]' --output text)"
GROUP_ID=$(aws identitystore get-group-id --identity-store-id "$IDSTORE" \\
  --alternate-identifier '{"UniqueAttribute":{"AttributePath":"displayName","AttributeValue":"{{groupName}}"}}' \\
  --query GroupId --output text)
for arn in $(aws sso-admin list-permission-sets --instance-arn "$INSTANCE_ARN" --query 'PermissionSets[]' --output text); do
  name=$(aws sso-admin describe-permission-set --instance-arn "$INSTANCE_ARN" --permission-set-arn "$arn" \\
    --query PermissionSet.Name --output text)
  [ "$name" = "{{permissionSet}}" ] && PS_ARN=$arn
done
aws sso-admin create-account-assignment --instance-arn "$INSTANCE_ARN" \\
  --target-id {{accountId}} --target-type AWS_ACCOUNT \\
  --permission-set-arn "$PS_ARN" --principal-type GROUP --principal-id "$GROUP_ID"`

export const awsIamIdentityCenterEntraId: GuideSeed = {
  slug: 'aws-iam-identity-center-entra-id',
  title: 'AWS IAM Identity Center with Microsoft Entra ID (SAML and SCIM)',
  summary: 'Make Microsoft Entra ID the identity source for AWS IAM Identity Center: SAML single sign-on from the AWS IAM Identity Center gallery app, SCIM provisioning of users and groups, permission sets assigned to Entra groups, and the yearly SCIM token rotation. With the checks that stop you locking yourself out.',
  outcome: 'By the end people sign in to the AWS access portal and the AWS CLI with their Entra accounts and MFA, AWS users and groups are created and removed from Entra automatically, and AWS access follows Entra group membership.',
  inShort: 'In Entra, add the AWS IAM Identity Center gallery app. In IAM Identity Center, choose Settings → Identity source → Change identity source → External identity provider and swap SAML metadata files with the Entra app, then type ACCEPT. Turn on automatic provisioning, paste the SCIM endpoint and token into the Entra app’s provisioning settings, assign Entra groups to the app, and assign those groups permission sets on your AWS accounts.',
  keyPoints: [
    { point: 'Changing the identity source keeps your users, groups and assignments, but only users whose Entra sign-in name matches their Identity Center user name keep working.' },
    { point: 'Keep the AWS root user (with MFA) as your way back: it doesn’t sign in through Identity Center.' },
    { point: 'SCIM creates and removes users and groups from Entra; you can’t add users in the Identity Center console once it’s on.' },
    { point: 'Assign Entra groups, not individuals (needs Entra ID P1 or P2). Nested groups aren’t provisioned.' },
    { point: 'The SCIM access token lasts one year: rotate it before it expires or provisioning stops.' },
  ],
  guideType: 'integrate',
  category: 'sso',
  vendors: ['aws', 'microsoft'],
  product: 'AWS IAM Identity Center',
  difficulty: 'intermediate',
  timeMinutes: 60,
  costNote: 'IAM Identity Center has no extra charge. Assigning groups to the Entra app needs Microsoft Entra ID P1 or P2.',
  costGbp: 0,
  freeToTry: true,
  worksWith: 'AWS IAM Identity Center (organization instance), Microsoft Entra ID P1 or P2, AWS CLI 2.x (December 2026)',
  licences: 'Microsoft Entra ID P1 or P2 for group-based assignment to the app. No AWS licence.',
  roles: [
    { role: 'Microsoft Entra: Cloud Application Administrator (or Application Administrator)' },
    { role: 'AWS: an IAM Identity Center administrator in the management account (or delegated administrator account)' },
  ],
  prerequisites: [
    { item: 'IAM Identity Center enabled as an organization instance (the AWS new-account lockdown guide covers enabling it).' },
    { item: 'A working sign-in to the AWS root user with its MFA device, tested today.' },
    { item: 'An Entra security group for AWS administrators with you as a direct member, and a test user who can try the sign-in.' },
    { item: 'The permission set you’ll give that group (for example AdministratorAccess) already created in Identity Center.' },
  ],
  blastRadius: 'Every person who signs in to AWS through IAM Identity Center: after step 5 they sign in with Entra, and any Identity Center user whose user name doesn’t match an Entra sign-in name can no longer sign in. Accounts, IAM users and roles outside Identity Center, and the root user, aren’t affected.',
  productionWarning: 'If Identity Center already has users, plan the switch for a quiet time, tell people beforehand, and check every existing user name against Entra first. Sessions already open carry on until they reach their maximum duration.',
  lockout: {
    beforeYouStart: 'Sign in as the AWS root user with MFA and sign out again, so you know the way back works. List every existing Identity Center user name and check each one matches the Entra user’s sign-in name (UPN) exactly. Make sure your own Entra account is a direct member of the AWS administrators group. Do the switch at a time when you can stay with it for an hour.',
    undo: 'Change the identity source back: IAM Identity Center → Settings → Identity source → Actions → Change identity source → Identity Center directory. AWS keeps users, groups and assignments. People who had Identity Center passwords can use them again; users created only by SCIM need an administrator to send them a password reset. If no Identity Center administrator can sign in, sign in to the management account as the root user and make the change from there.',
  },
  sceneSlug: 'guide-aws-idc-entra',
  variables: [
    { key: 'region', label: 'Identity Center Region', default: 'eu-west-2', pattern: '^[a-z]{2}(-[a-z]+)+-\\d$' },
    { key: 'profile', label: 'CLI profile name', default: 'admin', pattern: '^[A-Za-z0-9_-]{1,40}$' },
    { key: 'accountId', label: 'AWS account ID to assign', default: '111122223333', pattern: '^\\d{12}$' },
    { key: 'groupName', label: 'Entra group for AWS admins', default: 'AWS-Admins', pattern: '^[A-Za-z0-9 _.-]{1,120}$' },
    { key: 'permissionSet', label: 'Permission set', default: 'AdministratorAccess', pattern: '^[A-Za-z0-9+=,.@_-]{1,32}$' },
    { key: 'testUser', label: 'Test user’s sign-in name', default: 'alex@contoso.example', pattern: '^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$' },
  ],
  steps: [
    {
      key: 'check-names-and-way-back',
      title: 'Check your way back and match user names before you change anything',
      diagramFocus: ['root', 'idc'],
      why: 'AWS keeps your users, groups and assignments when you switch to Entra, but sign-in only works where the SAML Name ID Entra sends matches the Identity Center user name. Anyone who doesn’t match is locked out of the access portal until you fix it.',
      portal: {
        breadcrumb: [{ item: 'IAM Identity Center' }, { item: 'Users' }],
        settings: [
          { setting: 'Each existing user name', value: 'Matches an Entra user’s sign-in name (UPN) exactly', note: 'Fix mismatches before step 5' },
          { setting: 'Root user', value: 'Sign-in with MFA tested today' },
          { setting: 'Entra group {{groupName}}', value: 'You and {{testUser}} as direct members' },
        ],
      },
      cli: { tool: 'aws', code: "export AWS_PROFILE={{profile}} AWS_REGION={{region}}\nIDSTORE=$(aws sso-admin list-instances --query 'Instances[0].IdentityStoreId' --output text)\naws identitystore list-users --identity-store-id \"$IDSTORE\" --query 'Users[].UserName' --output table" },
      watchOut: 'Entra guest accounts send a Name ID like name_domain.com#EXT#@tenant.onmicrosoft.com, which won’t match. AWS’s advice is to send user.mail for guests and user.userprincipalname for members.',
      verify: { expected: 'Every user name in the list has a matching Entra account, and you’ve signed in as root with MFA.' },
      rollback: 'Nothing changed yet.',
      sources: [S.considerations, S.awsEntra, S.rootConsole],
    },
    {
      key: 'entra-gallery-app',
      title: 'Add the AWS IAM Identity Center app in Entra',
      diagramFocus: ['entraApp'],
      why: 'The gallery app comes with AWS’s SAML and SCIM settings built in, so you only exchange metadata files rather than typing URLs.',
      portal: {
        breadcrumb: [{ item: 'Microsoft Entra admin center' }, { item: 'Identity' }, { item: 'Applications' }, { item: 'Enterprise applications' }, { item: 'New application' }],
        settings: [
          { setting: 'Browse Microsoft Entra Gallery', value: 'AWS IAM Identity Center' },
          { setting: 'Action', value: 'Create' },
        ],
      },
      verify: { expected: 'AWS IAM Identity Center is listed under Enterprise applications.' },
      rollback: 'Open the app → Properties → Delete.',
      sources: [S.awsEntra, S.msSso],
    },
    {
      key: 'aws-sp-metadata',
      title: 'Start the identity source change in AWS and download its metadata',
      diagramFocus: ['idc'],
      why: 'Entra needs AWS’s SAML metadata to know where to send sign-ins. Nothing changes for users until you confirm the change in step 5.',
      portal: {
        breadcrumb: [{ item: 'IAM Identity Center' }, { item: 'Settings' }, { item: 'Identity source' }, { item: 'Actions' }, { item: 'Change identity source' }],
        settings: [
          { setting: 'Identity source', value: 'External identity provider', note: 'Then Next' },
          { setting: 'Service provider metadata', value: 'Default IPv4 (or Dual-stack): download the metadata file' },
          { setting: 'AWS access portal sign-in URL', value: 'Copy it for step 4' },
        ],
      },
      watchOut: 'Leave this page open: you’ll upload Entra’s metadata here in step 5.',
      verify: { expected: 'You have AWS’s metadata file and the access portal sign-in URL.' },
      rollback: 'Cancel the wizard; nothing has changed.',
      sources: [S.awsEntra],
    },
    {
      key: 'entra-saml',
      title: 'Set up SAML in the Entra app and download Entra’s metadata',
      diagramFocus: ['entraApp'],
      why: 'Uploading AWS’s metadata fills in the Identifier and Reply URL for you. Entra’s Federation Metadata XML tells AWS which certificate signs the sign-ins.',
      portal: {
        breadcrumb: [{ item: 'Enterprise applications' }, { item: 'AWS IAM Identity Center' }, { item: 'Single sign-on' }, { item: 'SAML' }],
        settings: [
          { setting: 'Basic SAML Configuration', value: 'Upload metadata file: AWS’s file from step 3', note: 'Identifier and Reply URL fill in' },
          { setting: 'Sign on URL (Optional)', value: 'The AWS access portal sign-in URL' },
          { setting: 'Unique User Identifier (Name ID)', value: 'user.userprincipalname for members', note: 'Must match the Identity Center user names' },
          { setting: 'SAML Certificates', value: 'Federation Metadata XML: Download' },
        ],
      },
      verify: { expected: 'The Basic SAML Configuration shows AWS’s Identifier and Reply URL, and you have the Federation Metadata XML file.' },
      rollback: 'Change the single sign-on method back to Disabled, or delete the app.',
      sources: [S.awsEntra, S.msSso],
    },
    {
      key: 'aws-accept',
      title: 'Upload Entra’s metadata in AWS and accept the change',
      diagramFocus: ['idc', 'entraApp'],
      why: 'This is the switch: from now on IAM Identity Center sends everyone to Entra to sign in, and Entra (with its Conditional Access and MFA) decides who gets in.',
      portal: {
        breadcrumb: [{ item: 'IAM Identity Center' }, { item: 'Change identity source' }, { item: 'IdP SAML metadata' }],
        settings: [
          { setting: 'IdP SAML metadata', value: 'Choose file: the Federation Metadata XML', note: 'Then Next' },
          { setting: 'Confirmation', value: 'Type ACCEPT, then Change identity source' },
        ],
      },
      watchOut: 'This is the lock-out moment. Sessions already open carry on until their maximum duration, so test a fresh sign-in (step 10) before anyone’s session runs out. With an external identity provider, MFA comes from Entra: check a Conditional Access policy requires it for this app.',
      verify: { expected: 'Settings → Identity source shows External identity provider. A private browser window opened at the access portal URL redirects to the Entra sign-in page.' },
      rollback: 'Settings → Identity source → Actions → Change identity source → Identity Center directory (see “If you get locked out”).',
      sources: [S.awsEntra, S.considerations],
    },
    {
      key: 'aws-scim',
      title: 'Turn on automatic provisioning in AWS',
      diagramFocus: ['idc'],
      why: 'SAML only signs people in; it can’t create users in AWS. SCIM lets Entra create, update and remove users and groups in Identity Center, so leavers lose AWS access when they leave Entra.',
      portal: {
        breadcrumb: [{ item: 'IAM Identity Center' }, { item: 'Settings' }, { item: 'Identity source' }, { item: 'Automatic provisioning' }, { item: 'Enable' }],
        settings: [
          { setting: 'SCIM endpoint', value: 'Copy', note: 'Shown only once' },
          { setting: 'Access token', value: 'Show token, copy it straight into Entra in step 7', note: 'A secret: don’t paste it into tickets, chat or files' },
        ],
      },
      watchOut: 'This is the only time AWS shows the endpoint and token. Keep the token in your password manager only if you must hold it for a moment; it’s valid for one year. Once SCIM is on, you can’t add or edit users in the Identity Center console.',
      verify: { expected: 'Settings → Identity source shows Provisioning method: SCIM, with one access token listed and its expiry date.' },
      rollback: 'Delete the access token under Settings → Identity source → Actions → Manage provisioning; Entra can no longer provision.',
      sources: [S.awsEntra, S.provisioning],
    },
    {
      key: 'entra-provisioning',
      title: 'Connect Entra provisioning to AWS',
      diagramFocus: ['entraApp', 'idc'],
      why: 'Entra’s provisioning service uses the SCIM endpoint and token to push users and groups to AWS on a schedule, and its safety settings stop a mistake deleting everyone.',
      portal: {
        breadcrumb: [{ item: 'Enterprise applications' }, { item: 'AWS IAM Identity Center' }, { item: 'Provisioning' }],
        settings: [
          { setting: 'Provisioning Mode', value: 'Automatic' },
          { setting: 'Tenant URL', value: 'The SCIM endpoint from step 6' },
          { setting: 'Secret Token', value: 'Paste the access token here at the prompt', note: 'Then Test Connection and Save' },
          { setting: 'Notification email', value: 'A monitored mailbox', note: 'Quarantine and failure emails' },
          { setting: 'Accidental deletions prevention', value: 'On' },
          { setting: 'Scope', value: 'Sync only assigned users and groups' },
        ],
      },
      watchOut: 'AWS doesn’t accept multiple values for email or phone numbers. Users with more than one (for example several phone numbers) fail to provision until the extra values are removed or the mapping is changed.',
      verify: { expected: 'Test Connection succeeds and the settings save.' },
      rollback: 'Set Provisioning Status to Off and save.',
      sources: [S.awsEntra, S.msProv],
    },
    {
      key: 'assign-groups',
      title: 'Assign the Entra group to the app and start provisioning',
      diagramFocus: ['group', 'entraApp'],
      why: 'Only users and groups assigned to the app reach AWS. Assigning groups means joiners and leavers follow group membership with nothing to do in AWS.',
      portal: {
        breadcrumb: [{ item: 'AWS IAM Identity Center app' }, { item: 'Users and groups' }, { item: 'Add user/group' }],
        settings: [
          { setting: 'Groups', value: '{{groupName}}', note: 'Then Assign' },
          { setting: 'Overview', value: 'Start provisioning' },
        ],
      },
      watchOut: 'Group-based assignment needs Entra ID P1 or P2. Only direct members are provisioned: users in a group nested inside {{groupName}} don’t reach AWS. After the first run, changes sync every 40 minutes.',
      verify: { shell: 'bash', code: "aws identitystore list-users --identity-store-id \"$IDSTORE\" --query 'Users[].UserName' --output table", expected: 'Your account and {{testUser}} appear. In the console, Users shows them with Created by: SCIM, and Groups lists {{groupName}}.' },
      rollback: 'Remove the group from Users and groups. With accidental deletions prevention on, large deletions wait for your approval.',
      sources: [S.awsEntra, S.msAssign, S.msProv],
    },
    {
      key: 'permission-set',
      title: 'Give the provisioned group a permission set on your account',
      diagramFocus: ['group', 'account'],
      why: 'Users can now sign in, but they see no accounts until a group has a permission set on an account. Assigning to the group means access comes and goes with Entra membership.',
      portal: {
        breadcrumb: [{ item: 'IAM Identity Center' }, { item: 'Multi-account permissions' }, { item: 'AWS accounts' }, { item: '{{accountId}}' }, { item: 'Assign users or groups' }],
        settings: [
          { setting: 'Groups', value: '{{groupName}}' },
          { setting: 'Permission sets', value: '{{permissionSet}}', note: 'Then Submit' },
        ],
      },
      cli: { tool: 'aws', code: ASSIGN },
      verify: { shell: 'bash', code: "aws sso-admin list-account-assignments --instance-arn \"$INSTANCE_ARN\" --account-id {{accountId}} \\\n  --permission-set-arn \"$PS_ARN\" --query 'AccountAssignments[].[PrincipalType,PrincipalId]' --output table", expected: 'A GROUP row with the group’s ID.' },
      rollback: 'aws sso-admin delete-account-assignment with the same six options, or remove the assignment from the account page.',
      sources: [S.awsEntra, S.assignCli, S.groupId],
    },
    {
      key: 'test-sign-in',
      title: 'Test a fresh sign-in, then move your CLI profile over',
      diagramFocus: ['user', 'account'],
      why: 'A sign-in in a private window proves the whole chain: Entra authentication and MFA, the SAML Name ID matching the provisioned user, and the group’s permission set.',
      portal: {
        breadcrumb: [{ item: 'My Apps (or the AWS access portal URL)' }, { item: 'AWS IAM Identity Center' }],
        settings: [
          { setting: 'Sign in as', value: '{{testUser}}, in a private browser window' },
          { setting: 'Expect', value: 'Account {{accountId}} with {{permissionSet}}' },
        ],
      },
      cli: { tool: 'aws', code: 'aws sso logout --profile {{profile}}\naws sso login --profile {{profile}}\n# The browser now opens the Entra sign-in page\naws sts get-caller-identity --profile {{profile}}' },
      verify: { shell: 'bash', code: 'aws sts get-caller-identity --profile {{profile}}', expected: 'An assumed-role ARN containing AWSReservedSSO_{{permissionSet}}. CLI credentials from Identity Center last 60 minutes and refresh while your sign-in session is valid.' },
      rollback: 'If sign-in fails, check the Entra sign-in logs and the user name match first; if no one can get in, follow “If you get locked out”.',
      sources: [S.msSso, S.cliSso, S.faqs],
    },
    {
      key: 'rotate-token',
      title: 'Put the SCIM token rotation in the diary',
      diagramFocus: ['idc', 'entraApp'],
      why: 'The access token expires after a year and provisioning silently stops: new starters get no AWS access and, worse, leavers keep theirs. AWS reminds you from 90 days out, but a diary entry is safer.',
      portal: {
        breadcrumb: [{ item: 'IAM Identity Center' }, { item: 'Settings' }, { item: 'Identity source' }, { item: 'Actions' }, { item: 'Manage provisioning' }],
        settings: [
          { setting: 'When', value: 'About 11 months from today' },
          { setting: 'Rotate', value: 'Generate token → paste it into the Entra app’s Secret Token → Test Connection → delete the old token' },
          { setting: 'Limit', value: 'Two tokens at a time' },
        ],
      },
      verify: { expected: 'A recurring reminder exists, owned by a team rather than one person, and the token’s expiry date matches it.' },
      rollback: 'If a new token fails its test, keep using the old one until you’ve fixed it, then delete whichever you’re not using.',
      sources: [S.provisioning, S.rotate],
    },
  ],
  finalChecks: 'In a private window, {{testUser}} signs in through Entra with MFA and sees account {{accountId}} with {{permissionSet}}. Removing a test user from {{groupName}} removes their AWS access after the next provisioning cycle (up to 40 minutes). Settings → Identity source shows External identity provider with SCIM provisioning and a token expiry date in your diary. The root user still signs in with its own MFA.',
  teardown: 'To go back to the Identity Center directory: change the identity source back (see “If you get locked out”), delete the SCIM access tokens in Manage provisioning, set Entra provisioning to Off, and delete the Entra app. Users created by SCIM need a password reset sent from Identity Center.',
  related: {
    tools: ['iam-blueprint-generator', 'entra-role-finder', 'conditional-access-planner', 'jml-access-checklist'],
    walkthroughs: ['saml-single-sign-on', 'aws-iam-policy-evaluation', 'aws-cross-account-sts'],
    articles: ['identity-architecture-oidc-saml-zero-trust'],
    cheatSheets: ['aws-cli', 'conditional-access-building-blocks'],
    guides: ['aws-new-account-lockdown', 'entra-saml-sso-enterprise-app'],
  },
  nextSteps: [
    { label: 'How SAML single sign-on works (walkthrough)', href: '/walkthroughs/saml-single-sign-on' },
    { label: 'Plan Conditional Access for the app', href: '/apps/conditional-access-planner' },
    { label: 'AWS new-account lockdown', href: '/guides/aws-new-account-lockdown' },
  ],
  faqs: [
    { question: 'What happens to existing users when I switch IAM Identity Center to Entra ID?', answer: 'AWS keeps users, groups, memberships and assignments. Each user keeps working only if the Name ID Entra sends matches their Identity Center user name, so check names before switching.' },
    { question: 'Do I need SCIM as well as SAML?', answer: 'In practice, yes. SAML only signs people in; it can’t create users in AWS. SCIM lets Entra create, update and remove users and groups in Identity Center automatically.' },
    { question: 'Why aren’t users in my nested group showing up in AWS?', answer: 'Entra’s provisioning service only reads direct members of groups assigned to the app. Assign the inner group, or flatten the membership.' },
    { question: 'How long does the SCIM access token last?', answer: 'One year. AWS starts reminding you 90 days before expiry; if it expires, provisioning stops until you generate a new token and update Entra.' },
    { question: 'Does Entra ID Free work?', answer: 'Assigning groups to the app needs Entra ID P1 or P2, and groups are how this guide manages access. Without it you’d assign each user to the app one by one.' },
  ],
  status: 'draft',
  needsChalksReview: true,
  reviewIntervalDays: 60,
  reviewNotes: 'Draft for Chalks’ review (lock-out risk: changes how everyone signs in through IAM Identity Center), written 12 Dec 2026 by build chat 2 (content plan section 2, G3 core). Steps from AWS’s Configure SAML and SCIM with Microsoft Entra ID page, AWS’s identity source considerations, automatic provisioning and rotate-token pages, and Microsoft Learn’s SSO and provisioning tutorials for the gallery app (both updated 26 May 2026) and the assign users and groups page (P1/P2 for groups; nested groups unsupported). CLI: sso-admin create-account-assignment and identitystore get-group-id from the CLI v2 reference; list-instances, list-permission-sets, describe-permission-set, list-users, list-account-assignments, delete-account-assignment, sso login/logout and sts get-caller-identity are standard and checked by the Guides freshness aws help check. The get-group-id AttributeValue is a JSON document; the reference says shorthand doesn’t support it, so the JSON form is used. Not stated by the sources and so not claimed: whether SCIM adopts existing manually created users with the same user name. The step 1 advice to fix name mismatches first follows from AWS’s statement that assertions must match user names. “Sync only assigned users and groups” is the Scope label in the Entra portal; Microsoft’s page describes the option as assigned users and groups. Not run here.',
}
