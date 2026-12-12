/**
 * G3 core (content plan section 2, wave 3): reach EC2 instances with AWS Systems Manager Session Manager instead of SSH or
 * RDP, with no inbound ports and no key pairs. Sources checked 12 Dec 2026 against the Systems Manager User Guide and the
 * AWS CLI v2 reference (2.43.x):
 * - Instance permissions: Default Host Management Configuration (IMDSv2, SSM Agent 3.2.582.0+, per Region) or an instance
 *   profile with AmazonSSMManagedInstanceCore (console: Roles > Create role > AWS service > EC2).
 * - AMIs with SSM Agent preinstalled: AL2023 and Windows Server 2016–2025 (not always the latest agent).
 * - VPC endpoints for Systems Manager: ssm, ssmmessages, ec2messages; endpoint security group allows 443 from the private
 *   subnet; agent 3.3.40.0+ prefers ssmmessages.
 * - PrivateLink interface endpoints: private DNS needs DNS hostnames and resolution on; one subnet per AZ; billed hourly
 *   and per GB.
 * - AL2023 AMI public parameter /aws/service/ami-amazon-linux-latest/al2023-ami-kernel-default-x86_64 with resolve:ssm.
 * - Session Manager plugin install and verify (1.2.764.0 or later); start-session (needs the plugin); port forwarding
 *   documents AWS-StartPortForwardingSession (agent 2.3.672.0+) and AWS-StartPortForwardingSessionToRemoteHost (3.1.1374.0+).
 * - Restrict access example 3 (ssm:resourceTag condition, session-id tag = ${aws:userid}, SSM-SessionManagerRunShell).
 * - CloudWatch logging preferences (Preferences > Edit > CloudWatch logging > Upload session logs) and the extra instance
 *   permissions for logs. Port forwarding and SSH sessions aren't logged.
 * - Systems Manager pricing: no additional charge for Session Manager on EC2.
 */
import type { GuideSeed } from '.'

const SSM = 'https://docs.aws.amazon.com/systems-manager/latest/userguide'
const CLI = 'https://docs.aws.amazon.com/cli/latest/reference'
const S = {
  perms: { title: 'Configure instance permissions required for Systems Manager', url: `${SSM}/setup-instance-permissions.html` },
  dhmc: { title: 'Default Host Management Configuration', url: `${SSM}/fleet-manager-default-host-management-configuration.html` },
  profiles: { title: 'Use instance profiles (IAM)', url: 'https://docs.aws.amazon.com/IAM/latest/UserGuide/id_roles_use_switch-role-ec2_instance-profiles.html' },
  agentAmis: { title: 'Find AMIs with the SSM Agent preinstalled', url: `${SSM}/ami-preinstalled-agent.html` },
  endpoints: { title: 'Improve the security of EC2 instances by using VPC endpoints for Systems Manager', url: `${SSM}/setup-create-vpc.html` },
  interface: { title: 'Access an AWS service using an interface VPC endpoint', url: 'https://docs.aws.amazon.com/vpc/latest/privatelink/create-interface-endpoint.html' },
  createEndpoint: { title: 'aws ec2 create-vpc-endpoint', url: `${CLI}/ec2/create-vpc-endpoint.html` },
  al2023: { title: 'Launching AL2023 using the SSM parameter and AWS CLI', url: 'https://docs.aws.amazon.com/linux/al2023/ug/ec2.html' },
  runInstances: { title: 'aws ec2 run-instances', url: `${CLI}/ec2/run-instances.html` },
  plugin: { title: 'Install the Session Manager plugin for the AWS CLI', url: `${SSM}/session-manager-working-with-install-plugin.html` },
  pluginVerify: { title: 'Verify the Session Manager plugin installation', url: `${SSM}/install-plugin-verify.html` },
  start: { title: 'Start a session', url: `${SSM}/session-manager-working-with-sessions-start.html` },
  startCli: { title: 'aws ssm start-session', url: `${CLI}/ssm/start-session.html` },
  restrict: { title: 'Additional sample IAM policies for Session Manager', url: `${SSM}/getting-started-restrict-access-examples.html` },
  logging: { title: 'Logging session activity', url: `${SSM}/session-manager-logging.html` },
  cwLogs: { title: 'Logging session data using Amazon CloudWatch Logs (console)', url: `${SSM}/session-manager-logging-cloudwatch-logs.html` },
  logPerms: { title: 'Create an IAM role with permissions for Session Manager and Amazon S3 and CloudWatch Logs', url: `${SSM}/getting-started-create-iam-instance-profile.html` },
  revoke: { title: 'aws ec2 revoke-security-group-ingress', url: `${CLI}/ec2/revoke-security-group-ingress.html` },
  pricing: { title: 'AWS Systems Manager pricing', url: 'https://aws.amazon.com/systems-manager/pricing/' },
}

const ENV = 'export AWS_PROFILE={{profile}} AWS_REGION={{region}}'

const ROLE = `${ENV}
cat > ec2-trust.json <<'EOF'
{ "Version": "2012-10-17",
  "Statement": [ { "Effect": "Allow", "Principal": { "Service": "ec2.amazonaws.com" }, "Action": "sts:AssumeRole" } ] }
EOF
aws iam create-role --role-name {{roleName}} --assume-role-policy-document file://ec2-trust.json
aws iam attach-role-policy --role-name {{roleName}} --policy-arn arn:aws:iam::aws:policy/AmazonSSMManagedInstanceCore
aws iam create-instance-profile --instance-profile-name {{roleName}}
aws iam add-role-to-instance-profile --instance-profile-name {{roleName}} --role-name {{roleName}}`

const ENDPOINTS = `SG_EP=$(aws ec2 create-security-group --group-name ssm-endpoints --vpc-id {{vpcId}} \\
  --description "HTTPS from the VPC to Systems Manager endpoints" --query GroupId --output text)
aws ec2 authorize-security-group-ingress --group-id "$SG_EP" --protocol tcp --port 443 --cidr {{vpcCidr}}
for svc in ssm ssmmessages ec2messages; do
  aws ec2 create-vpc-endpoint --vpc-id {{vpcId}} --vpc-endpoint-type Interface \\
    --service-name com.amazonaws.{{region}}.$svc --subnet-ids {{subnetId}} \\
    --security-group-ids "$SG_EP" --private-dns-enabled
done`

const LAUNCH = `SG_APP=$(aws ec2 create-security-group --group-name {{instanceName}}-sg --vpc-id {{vpcId}} \\
  --description "No inbound rules: Session Manager only" --query GroupId --output text)
INSTANCE=$(aws ec2 run-instances \\
  --image-id resolve:ssm:/aws/service/ami-amazon-linux-latest/al2023-ami-kernel-default-x86_64 \\
  --instance-type {{instanceType}} --subnet-id {{subnetId}} --security-group-ids "$SG_APP" \\
  --iam-instance-profile Name={{roleName}} --metadata-options HttpTokens=required,HttpEndpoint=enabled \\
  --tag-specifications 'ResourceType=instance,Tags=[{Key=Name,Value={{instanceName}}},{Key=SessionAccess,Value={{accessTag}}}]' \\
  --query 'Instances[0].InstanceId' --output text)
aws ec2 wait instance-running --instance-ids "$INSTANCE"
echo "$INSTANCE"`

const POLICY = `cat > ssm-sessions.json <<'EOF'
{ "Version": "2012-10-17",
  "Statement": [
    { "Effect": "Allow", "Action": [ "ssm:StartSession" ],
      "Resource": [ "arn:aws:ec2:{{region}}:{{accountId}}:instance/*" ],
      "Condition": { "StringLike": { "ssm:resourceTag/SessionAccess": [ "{{accessTag}}" ] } } },
    { "Effect": "Allow", "Action": [ "ssm:TerminateSession", "ssm:ResumeSession", "ssmmessages:OpenDataChannel" ],
      "Resource": "arn:aws:ssm:*:*:session/*",
      "Condition": { "StringEquals": { "ssm:resourceTag/aws:ssmmessages:session-id": "\${aws:userid}" } } },
    { "Effect": "Allow", "Action": [ "ssm:StartSession" ],
      "Resource": [ "arn:aws:ssm:{{region}}:{{accountId}}:document/SSM-SessionManagerRunShell" ] }
  ] }
EOF
aws iam create-policy --policy-name SessionManager-{{accessTag}} --policy-document file://ssm-sessions.json`

const LOGS = `aws logs create-log-group --log-group-name {{logGroup}}
cat > session-logs.json <<'EOF'
{ "Version": "2012-10-17",
  "Statement": [ { "Effect": "Allow",
    "Action": [ "logs:CreateLogStream", "logs:PutLogEvents", "logs:DescribeLogGroups", "logs:DescribeLogStreams" ],
    "Resource": "*" } ] }
EOF
aws iam put-role-policy --role-name {{roleName}} --policy-name SessionManagerLogs --policy-document file://session-logs.json`

export const awsEc2SessionManager: GuideSeed = {
  slug: 'aws-ec2-session-manager',
  title: 'EC2 without SSH: connect with AWS Systems Manager Session Manager',
  summary: 'Reach Linux and Windows EC2 instances in private subnets with Session Manager instead of SSH, RDP or a bastion: an instance role, a network path to Systems Manager (NAT or VPC endpoints), an instance with no key pair and no inbound rules, tag-based access, session logging and port forwarding.',
  outcome: 'By the end you’ll open a shell on a private EC2 instance from the console or the AWS CLI, with no open inbound ports, no SSH keys to manage, access limited by tag and every shell session logged.',
  inShort: 'Give the instance a role with AmazonSSMManagedInstanceCore (or turn on Default Host Management Configuration), make sure it can reach Systems Manager through a NAT gateway or the ssm, ssmmessages and ec2messages VPC endpoints, and launch it with no key pair and a security group with no inbound rules. Install the Session Manager plugin, then run aws ssm start-session --target <instance ID>.',
  keyPoints: [
    { point: 'No inbound ports, no key pairs, no bastion: the SSM Agent connects out to Systems Manager over HTTPS.' },
    { point: 'The instance needs permissions (an instance profile or Default Host Management Configuration) and a route to Systems Manager.' },
    { point: 'AL2023 and Windows Server 2016–2025 AMIs include the SSM Agent.' },
    { point: 'Who can connect is an IAM decision: scope ssm:StartSession by instance tag.' },
    { point: 'Shell sessions can be logged to CloudWatch Logs; port-forwarding sessions can’t.' },
  ],
  guideType: 'deploy',
  category: 'aws',
  vendors: ['aws'],
  product: 'AWS Systems Manager',
  difficulty: 'intermediate',
  timeMinutes: 45,
  costNote: 'Session Manager has no additional charge on EC2. You pay for the instance, CloudWatch Logs ingestion and storage for session logs, and, if you use them instead of a NAT gateway, interface VPC endpoints (an hourly charge per endpoint per zone plus data processing).',
  costGbp: 10,
  freeToTry: true,
  worksWith: 'AWS CLI 2.x with the Session Manager plugin 1.2.764.0 or later, SSM Agent on AL2023 or Windows Server 2016–2025 (December 2026)',
  licences: 'Any AWS account.',
  roles: [{ role: 'An identity that can create IAM roles and policies, EC2 instances, security groups and VPC endpoints (for example AdministratorAccess) for setup' }, { role: 'Day-to-day users: only the session policy from step 6' }],
  prerequisites: [
    { item: 'A VPC with a private subnet, ideally built with the AWS VPC with public and private subnets and NAT gateways guide.' },
    { item: 'AWS CLI v2 signed in through IAM Identity Center. Run every CLI step in the same terminal.' },
    { item: 'Your 12-digit AWS account ID for the access policy.' },
  ],
  blastRadius: 'Creates an IAM role and instance profile, an IAM policy, one EC2 instance and its security group, a CloudWatch log group and, optionally, three interface endpoints. Changing Session Manager preferences affects every session in this Region of the account.',
  productionWarning: 'Before you close port 22 or 3389 on an existing server, check you can open a Session Manager session to it. Keep the old rule until you’ve proved the new path.',
  sceneSlug: 'guide-aws-session-manager',
  variables: [
    { key: 'region', label: 'Region', default: 'eu-west-2', pattern: '^[a-z]{2}(-[a-z]+)+-\\d$' },
    { key: 'profile', label: 'CLI profile name', default: 'admin', pattern: '^[A-Za-z0-9_-]{1,40}$' },
    { key: 'accountId', label: 'AWS account ID', default: '111122223333', pattern: '^\\d{12}$' },
    { key: 'vpcId', label: 'VPC ID', default: 'vpc-0123456789abcdef0', pattern: '^vpc-[0-9a-f]{8,17}$' },
    { key: 'vpcCidr', label: 'VPC CIDR', default: '10.20.0.0/16', pattern: '^(\\d{1,3}\\.){3}\\d{1,3}/(1[6-9]|2[0-8])$' },
    { key: 'subnetId', label: 'Private subnet ID', default: 'subnet-0123456789abcdef0', pattern: '^subnet-[0-9a-f]{8,17}$' },
    { key: 'roleName', label: 'Instance role and profile name', default: 'SSMInstanceProfile', pattern: '^[A-Za-z0-9+=,.@_-]{1,64}$' },
    { key: 'instanceName', label: 'Instance name', default: 'app-01', pattern: '^[A-Za-z0-9-]{1,40}$' },
    { key: 'instanceType', label: 'Instance type', default: 't3.micro', pattern: '^[a-z0-9]+\\.[a-z0-9]+$' },
    { key: 'accessTag', label: 'SessionAccess tag value', default: 'app-team', pattern: '^[A-Za-z0-9_-]{1,64}$', help: 'Instances with this tag value are the ones the session policy allows.' },
    { key: 'logGroup', label: 'CloudWatch log group for sessions', default: '/ssm/sessions', pattern: '^[A-Za-z0-9_./#-]{1,512}$' },
    { key: 'localPort', label: 'Local port for forwarding', default: '8080', pattern: '^\\d{2,5}$' },
    { key: 'remotePort', label: 'Port on the instance', default: '80', pattern: '^\\d{1,5}$' },
  ],
  steps: [
    {
      key: 'instance-role',
      title: 'Create an instance role with AmazonSSMManagedInstanceCore',
      diagramFocus: ['role'],
      why: 'The SSM Agent on the instance uses this role to register with Systems Manager and carry sessions. Without it the instance never appears as a managed node.',
      portal: {
        breadcrumb: [{ item: 'IAM console' }, { item: 'Roles' }, { item: 'Create role' }],
        settings: [
          { setting: 'Trusted entity type', value: 'AWS service' },
          { setting: 'Use case', value: 'EC2' },
          { setting: 'Permissions', value: 'AmazonSSMManagedInstanceCore' },
          { setting: 'Role name', value: '{{roleName}}', note: 'The console creates an instance profile with the same name' },
        ],
      },
      cli: { tool: 'aws', code: ROLE },
      watchOut: 'For many instances, Default Host Management Configuration (Fleet Manager → Account management → Configure Default Host Management Configuration) grants the permissions account-wide, one Region at a time, without instance profiles. It needs IMDSv2 and SSM Agent 3.2.582.0 or later, and can take up to 30 minutes to apply.',
      verify: { shell: 'bash', code: "aws iam list-attached-role-policies --role-name {{roleName}} --query 'AttachedPolicies[].PolicyName'", expected: '["AmazonSSMManagedInstanceCore"]' },
      rollback: 'aws iam remove-role-from-instance-profile, delete-instance-profile, detach-role-policy, then delete-role, all with --role-name / --instance-profile-name {{roleName}}.',
      sources: [S.perms, S.profiles, S.dhmc],
    },
    {
      key: 'network-path',
      title: 'Give the private subnet a way to reach Systems Manager',
      diagramFocus: ['endpoints'],
      why: 'The agent makes outbound HTTPS connections to Systems Manager; nothing connects in. A private subnet with a NAT gateway already has that path. A subnet with no internet route needs the three Systems Manager interface endpoints instead.',
      portal: {
        breadcrumb: [{ item: 'VPC console' }, { item: 'Endpoints' }, { item: 'Create endpoint' }],
        settings: [
          { setting: 'Services', value: 'com.amazonaws.{{region}}.ssm, .ssmmessages and .ec2messages', note: 'One endpoint each' },
          { setting: 'Subnets', value: 'The private subnet (one per Availability Zone)' },
          { setting: 'Security group', value: 'Inbound HTTPS (443) from {{vpcCidr}}' },
          { setting: 'Enable private DNS name', value: 'On', note: 'Needs DNS hostnames and DNS resolution on for the VPC' },
        ],
      },
      cli: { tool: 'aws', code: `# Skip this step if the subnet routes to a NAT gateway\n${ENDPOINTS}` },
      watchOut: 'Interface endpoints are billed hourly per zone plus per GB, so for one VPC with NAT gateways already running they add cost without changing much. They’re the right choice for subnets that must have no internet route. SSM Agent 3.3.40.0 and later use ssmmessages where it’s available instead of ec2messages; AWS still lists all three.',
      verify: { shell: 'bash', code: "aws ec2 describe-vpc-endpoints --filters Name=vpc-id,Values={{vpcId}} \\\n  --query 'VpcEndpoints[].[ServiceName,State]' --output table", expected: 'ssm, ssmmessages and ec2messages, each available (or, with NAT, a 0.0.0.0/0 route to a nat- gateway in the subnet’s route table).' },
      rollback: 'aws ec2 delete-vpc-endpoints --vpc-endpoint-ids <the three vpce- IDs>, then aws ec2 delete-security-group --group-id "$SG_EP".',
      sources: [S.endpoints, S.interface, S.createEndpoint],
    },
    {
      key: 'launch',
      title: 'Launch an instance with no key pair and no inbound rules',
      diagramFocus: ['ec2'],
      why: 'Session Manager replaces SSH, so there’s no key pair to lose and no port to scan. Requiring IMDSv2 also means the instance is ready for Default Host Management Configuration, which doesn’t support IMDSv1.',
      portal: {
        breadcrumb: [{ item: 'EC2 console' }, { item: 'Instances' }, { item: 'Launch instances' }],
        settings: [
          { setting: 'AMI', value: 'Amazon Linux 2023', note: 'Windows Server 2016–2025 AMIs also include the agent' },
          { setting: 'Key pair', value: 'Proceed without a key pair' },
          { setting: 'Network settings', value: 'VPC {{vpcId}}, subnet {{subnetId}}, auto-assign public IP disabled' },
          { setting: 'Security group', value: 'New, with no inbound rules' },
          { setting: 'Advanced details → IAM instance profile', value: '{{roleName}}' },
          { setting: 'Advanced details → Metadata version', value: 'V2 only (token required)' },
          { setting: 'Tags', value: 'Name = {{instanceName}}, SessionAccess = {{accessTag}}' },
        ],
      },
      cli: { tool: 'aws', code: LAUNCH },
      watchOut: 'The agent baked into an AMI may not be the latest version. AWS recommends keeping SSM Agent up to date on managed nodes.',
      verify: { shell: 'bash', code: "aws ssm describe-instance-information --filters Key=InstanceIds,Values=\"$INSTANCE\" \\\n  --query 'InstanceInformationList[0].PingStatus'", expected: '"Online" (allow a few minutes after launch). Fleet Manager lists the instance as a managed node.' },
      rollback: 'aws ec2 terminate-instances --instance-ids "$INSTANCE", then delete the security group once it has terminated.',
      sources: [S.al2023, S.runInstances, S.agentAmis, S.perms],
    },
    {
      key: 'plugin',
      title: 'Install the Session Manager plugin on your computer',
      diagramFocus: ['you'],
      why: 'The AWS CLI hands interactive sessions to this plugin. The console works without it, but the CLI and port forwarding need it.',
      portal: {
        settings: [
          { setting: 'Windows, macOS or Linux', value: 'Follow AWS’s installer page for your operating system' },
          { setting: 'Version', value: '1.2.764.0 or later', note: 'Older versions are being retired' },
        ],
      },
      verify: { shell: 'bash', code: 'session-manager-plugin', expected: 'The Session Manager plugin is installed successfully. Use the AWS CLI to start a session.' },
      rollback: 'Uninstall it the same way you installed it.',
      sources: [S.plugin, S.pluginVerify],
    },
    {
      key: 'start-session',
      title: 'Open a session from the console or the CLI',
      diagramFocus: ['you', 'ssm', 'ec2'],
      why: 'This is the payoff: a shell on a private instance with no public IP, no open port and no key, authenticated by your AWS sign-in.',
      portal: {
        breadcrumb: [{ item: 'EC2 console' }, { item: 'Instances' }, { item: '{{instanceName}}' }, { item: 'Connect' }, { item: 'Session Manager' }, { item: 'Connect' }],
      },
      cli: { tool: 'aws', code: 'aws ssm start-session --target "$INSTANCE"\n# type exit to end the session' },
      verify: { shell: 'bash', code: "aws ssm describe-sessions --state History --query 'Sessions[0].[Target,Status]'", expected: 'Your instance ID with a Terminated status once you’ve typed exit (use --state Active while it’s open).' },
      rollback: 'aws ssm terminate-session --session-id <session ID> ends a session that’s still open.',
      sources: [S.start, S.startCli],
    },
    {
      key: 'restrict-access',
      title: 'Allow sessions only to instances with your tag',
      diagramFocus: ['you', 'ec2'],
      why: 'Session Manager is only as tight as the IAM policy behind it. Scoping ssm:StartSession to a tag means a team can reach its own servers and nothing else, and the session-id condition lets people end or resume only their own sessions.',
      cli: { tool: 'aws', code: POLICY },
      watchOut: 'Attach the policy to the people who need it: for IAM Identity Center users, add it to a permission set as a customer managed policy. AdministratorAccess already allows every session, so this matters for everyone else.',
      verify: { shell: 'bash', code: 'aws iam get-policy --policy-arn arn:aws:iam::{{accountId}}:policy/SessionManager-{{accessTag}} --query Policy.PolicyName', expected: '"SessionManager-{{accessTag}}". A user with only this policy can start a session on {{instanceName}} and gets AccessDenied on instances without SessionAccess = {{accessTag}}.' },
      rollback: 'Detach it from every user, group, role or permission set, then aws iam delete-policy --policy-arn arn:aws:iam::{{accountId}}:policy/SessionManager-{{accessTag}}.',
      sources: [S.restrict],
    },
    {
      key: 'session-logging',
      title: 'Log every shell session to CloudWatch Logs',
      diagramFocus: ['logs'],
      why: 'With no SSH, the session log is the record of what was typed on the server. The instance writes the log itself, so its role needs a few CloudWatch Logs permissions.',
      portal: {
        breadcrumb: [{ item: 'Systems Manager console' }, { item: 'Session Manager' }, { item: 'Preferences' }, { item: 'Edit' }],
        settings: [
          { setting: 'CloudWatch logging', value: 'Enable' },
          { setting: 'Option', value: 'Upload session logs' },
          { setting: 'Allow only encrypted CloudWatch log groups', value: 'Recommended by AWS', note: 'Clear it if encryption isn’t allowed on the log group' },
          { setting: 'CloudWatch logs', value: 'Choose {{logGroup}}' },
        ],
      },
      cli: { tool: 'aws', code: `# Create the log group and give the instance role permission to write to it; then set the preferences in the console\n${LOGS}` },
      watchOut: 'Port-forwarding and SSH-over-Session-Manager sessions aren’t logged: Session Manager only tunnels them. Preferences apply to the whole Region in this account.',
      verify: { shell: 'bash', code: "aws logs describe-log-streams --log-group-name {{logGroup}} --query 'logStreams[].logStreamName'", expected: 'A stream named after your session once you’ve opened and closed a new session.' },
      rollback: 'Clear Enable under CloudWatch logging and save; aws iam delete-role-policy --role-name {{roleName}} --policy-name SessionManagerLogs; delete the log group when you no longer need the logs.',
      sources: [S.cwLogs, S.logPerms, S.logging],
    },
    {
      key: 'port-forwarding',
      title: 'Forward a port for a web console, RDP or a database',
      diagramFocus: ['you', 'ec2'],
      why: 'Port forwarding replaces the bastion host: open a private web page, an RDP session or a database client on localhost, with the traffic carried inside the Session Manager connection.',
      cli: { tool: 'aws', code: "aws ssm start-session --target \"$INSTANCE\" \\\n  --document-name AWS-StartPortForwardingSession \\\n  --parameters '{\"portNumber\":[\"{{remotePort}}\"],\"localPortNumber\":[\"{{localPort}}\"]}'" },
      watchOut: 'For RDP to a Windows instance use portNumber 3389. To reach something the instance can see, such as an RDS database, use AWS-StartPortForwardingSessionToRemoteHost with a host parameter (SSM Agent 3.1.1374.0 or later). On Windows Command Prompt the parameters are written portNumber="{{remotePort}}",localPortNumber="{{localPort}}".',
      verify: { expected: 'While the command runs, http://localhost:{{localPort}} (or an RDP client pointed at localhost:{{localPort}}) reaches port {{remotePort}} on the instance. Press Ctrl+C to close it.' },
      rollback: 'Press Ctrl+C, or end the session with aws ssm terminate-session.',
      sources: [S.start],
    },
    {
      key: 'close-ssh',
      title: 'Close SSH and RDP on servers that now use Session Manager',
      diagramFocus: ['ec2'],
      why: 'Open SSH and RDP ports are constantly scanned and brute-forced. Once Session Manager works for a server, the inbound rule is only risk.',
      portal: {
        breadcrumb: [{ item: 'EC2 console' }, { item: 'Security Groups' }, { item: 'the server’s group' }, { item: 'Inbound rules' }, { item: 'Edit inbound rules' }],
        settings: [{ setting: 'Port 22 and 3389 rules', value: 'Delete' }],
      },
      cli: { tool: 'aws', code: '# Example: an old rule that allowed SSH from an office range\naws ec2 revoke-security-group-ingress --group-id <sg- ID> --protocol tcp --port 22 --cidr 203.0.113.0/24' },
      watchOut: 'Prove a Session Manager session works on each server first. Remove the key pairs you no longer use from EC2 → Key Pairs, and from people’s laptops.',
      verify: { shell: 'bash', code: "aws ec2 describe-security-group-rules --filters Name=group-id,Values=<sg- ID> \\\n  --query 'SecurityGroupRules[?!IsEgress].[FromPort,CidrIpv4]' --output table", expected: 'No rules for ports 22 or 3389.' },
      rollback: 'aws ec2 authorize-security-group-ingress --group-id <sg- ID> --protocol tcp --port 22 --cidr 203.0.113.0/24 puts the rule back.',
      sources: [S.revoke],
    },
  ],
  finalChecks: 'From the CLI, aws ssm start-session --target "$INSTANCE" opens a shell; the instance has no public IP and its security group has no inbound rules. A user with only the SessionManager-{{accessTag}} policy can connect to {{instanceName}} and is refused on untagged instances. A new log stream appears in {{logGroup}} after each shell session.',
  teardown: 'Terminate the instance and delete its security group; delete the three interface endpoints and their security group if you created them; delete the SessionManager-{{accessTag}} policy, the {{roleName}} instance profile and role, and the log group once you no longer need the logs. Turn CloudWatch logging off in Session Manager preferences if nothing else uses it.',
  goodLooksLike: [
    { item: 'Instances in private subnets with no public IP and no inbound rules' },
    { item: 'No key pairs in use; IMDSv2 required' },
    { item: 'Instance permissions from an instance profile or Default Host Management Configuration' },
    { item: 'ssm:StartSession scoped by instance tag for everyone who isn’t an administrator' },
    { item: 'Shell sessions logged to CloudWatch Logs' },
  ],
  related: {
    tools: ['ssh-config-builder', 'iam-blueprint-generator', 'port-lookup', 'firewall-rule-translator'],
    walkthroughs: ['aws-privatelink-endpoints', 'aws-iam-policy-evaluation', 'aws-vpc-packet-path'],
    articles: ['ssh-config-and-keys-guide', 'firewall-rule-syntax-iptables-asa-nsg-aws'],
    cheatSheets: ['aws-cli', 'ssh-config', 'common-ports'],
    guides: ['aws-vpc-public-private-subnets-nat', 'aws-new-account-lockdown'],
  },
  nextSteps: [
    { label: 'Build the VPC with private subnets and NAT', href: '/guides/aws-vpc-public-private-subnets-nat' },
    { label: 'How IAM policy evaluation works (walkthrough)', href: '/walkthroughs/aws-iam-policy-evaluation' },
    { label: 'Interface and gateway endpoints (walkthrough)', href: '/walkthroughs/aws-privatelink-endpoints' },
  ],
  faqs: [
    { question: 'Does Session Manager need port 22 open?', answer: 'No. The SSM Agent on the instance connects out to Systems Manager over HTTPS, so the instance’s security group needs no inbound rules at all.' },
    { question: 'Why doesn’t my instance show up in Session Manager?', answer: 'Usually one of three things: the instance has no permissions (instance profile with AmazonSSMManagedInstanceCore, or Default Host Management Configuration), no route to Systems Manager (NAT gateway or the ssm, ssmmessages and ec2messages endpoints), or no SSM Agent.' },
    { question: 'Is Session Manager free?', answer: 'There’s no additional charge for Session Manager on EC2 instances. You still pay for the instance, any VPC endpoints and the CloudWatch Logs you keep.' },
    { question: 'Can I RDP to a Windows instance through Session Manager?', answer: 'Yes, with port forwarding: start a session with the AWS-StartPortForwardingSession document and portNumber 3389, then point your RDP client at localhost on the local port you chose.' },
    { question: 'Are port-forwarding sessions logged?', answer: 'No. Session Manager logs shell sessions; for port forwarding and SSH it only carries the encrypted tunnel.' },
  ],
  status: 'published',
  reviewIntervalDays: 60,
  reviewNotes: 'Written 12 Dec 2026 by build chat 2 (content plan section 2, G3 core) from the Systems Manager User Guide (instance permissions, Default Host Management Configuration, preinstalled agent AMIs, VPC endpoints, plugin install and verify, starting sessions and port forwarding, restrict-access example 3, CloudWatch logging and its instance permissions, what isn’t logged), the PrivateLink interface endpoint page, the AL2023 EC2 page, Systems Manager pricing and the CLI v2 reference for start-session, create-vpc-endpoint and revoke-security-group-ingress. The IAM, EC2 run-instances, logs and describe-* commands are standard CLI commands not each fetched; the Guides freshness CLI check runs aws <command> help on every one. The console label wording for the launch wizard (Proceed without a key pair, Metadata version V2 only) and the EC2 Connect tab path are from general use of the console, not a fetched page: check them at the 60-day review. The session policy is AWS’s example 3 with the tag key changed to SessionAccess. Not run here: the AWS CLI isn’t installable in this workspace.',
}
