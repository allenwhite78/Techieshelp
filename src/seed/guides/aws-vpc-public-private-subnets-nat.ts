/**
 * G3 core (content plan section 2, wave 3): an AWS VPC with public and private subnets in two Availability Zones and a
 * NAT gateway per zone. Sources checked 12 Dec 2026 against the Amazon VPC User Guide and the AWS CLI v2 reference
 * (2.43.x):
 * - VPC with servers in private subnets and NAT: 2 AZs, 2 public + 2 private subnets, "1 per AZ" NAT gateways, S3 Gateway endpoint.
 * - Create a VPC: "VPC and more" options; CLI sequence create-vpc, create-subnet, create-internet-gateway, attach-internet-gateway,
 *   create-route-table, create-route, associate-route-table, allocate-address --domain vpc, create-nat-gateway.
 * - Subnet sizing: /28 to /16, five reserved addresses per subnet, subnets can't overlap.
 * - NAT gateway basics: one AZ each; if a shared NAT gateway's AZ is down the other AZs lose internet; one per AZ with same-AZ routing.
 * - Regional NAT gateways (Nov 2025): --availability-mode regional, no public subnet needed, up to 60 minutes to expand to a new AZ,
 *   no private NAT, not in constrained AZs. Pricing per AZ per hour.
 * - Amazon VPC pricing: NAT gateway hourly + per GB processed; public IPv4 $0.005/hour in use or idle.
 * - DNS attributes: enableDnsHostnames defaults to false (except default VPC); modify-vpc-attribute takes one attribute per call.
 * - create-vpc-endpoint (Gateway default type, --route-table-ids); create-flow-logs (s3 destination ARN, AWSLogs reserved);
 *   flow-logs S3 permissions (policy attached automatically if you own the bucket, and it overwrites any existing policy).
 * - Security Hub EC2.2 (default security group allows no traffic, high) and EC2.6 (flow logging in all VPCs).
 * - revoke-security-group-ingress supports --security-group-rule-ids.
 * - Delete a VPC: the console deletes subnets, route tables, internet gateways, gateway endpoints and security groups with the
 *   VPC; NAT gateways and interface endpoints must go first.
 */
import type { GuideSeed } from '.'

const VPC = 'https://docs.aws.amazon.com/vpc/latest/userguide'
const CLI = 'https://docs.aws.amazon.com/cli/latest/reference/ec2'
const S = {
  example: { title: 'Example: VPC with servers in private subnets and NAT', url: `${VPC}/vpc-example-private-subnets-nat.html` },
  create: { title: 'Create a VPC', url: `${VPC}/create-vpc.html` },
  sizing: { title: 'Subnet CIDR blocks', url: `${VPC}/subnet-sizing.html` },
  dns: { title: 'DNS attributes for your VPC', url: `${VPC}/AmazonDNS-concepts.html` },
  modifyAttr: { title: 'aws ec2 modify-vpc-attribute', url: `${CLI}/modify-vpc-attribute.html` },
  natBasics: { title: 'NAT gateway basics', url: `${VPC}/nat-gateway-basics.html` },
  natRegional: { title: 'Regional NAT gateways for automatic multi-AZ expansion', url: `${VPC}/nat-gateways-regional.html` },
  createNat: { title: 'aws ec2 create-nat-gateway', url: `${CLI}/create-nat-gateway.html` },
  pricing: { title: 'Amazon VPC pricing', url: 'https://aws.amazon.com/vpc/pricing/' },
  endpoint: { title: 'aws ec2 create-vpc-endpoint', url: `${CLI}/create-vpc-endpoint.html` },
  flowS3: { title: 'Create a flow log that publishes to Amazon S3', url: `${VPC}/flow-logs-s3-create-flow-log.html` },
  flowPerms: { title: 'Amazon S3 bucket permissions for flow logs', url: `${VPC}/flow-logs-s3-permissions.html` },
  createFlow: { title: 'aws ec2 create-flow-logs', url: `${CLI}/create-flow-logs.html` },
  hubEc2: { title: 'Security Hub controls for Amazon EC2 (EC2.2, EC2.6)', url: 'https://docs.aws.amazon.com/securityhub/latest/userguide/ec2-controls.html' },
  defaultSg: { title: 'Default security groups for your VPCs', url: `${VPC}/default-security-group.html` },
  revoke: { title: 'aws ec2 revoke-security-group-ingress', url: `${CLI}/revoke-security-group-ingress.html` },
  deleteVpc: { title: 'Delete your VPC', url: `${VPC}/delete-vpc.html` },
}

const ENV = 'export AWS_PROFILE={{profile}} AWS_REGION={{region}}'
const TAG = (type: string, name: string) => `--tag-specifications 'ResourceType=${type},Tags=[{Key=Name,Value={{vpcName}}-${name}}]'`

export const awsVpcPublicPrivateSubnetsNat: GuideSeed = {
  slug: 'aws-vpc-public-private-subnets-nat',
  title: 'AWS VPC with public and private subnets and NAT gateways',
  summary: 'Build a production-shaped Amazon VPC across two Availability Zones: public subnets for load balancers and NAT gateways, private subnets for servers, a NAT gateway in each zone, a free S3 gateway endpoint, flow logs to S3 and a default security group that allows nothing. Console and AWS CLI.',
  outcome: 'By the end you’ll have a VPC where servers in private subnets can reach the internet and S3 but can’t be reached from it, with traffic logged and the NAT path surviving the loss of one Availability Zone.',
  inShort: 'Create a VPC (for example 10.20.0.0/16) with a public and a private subnet in each of two Availability Zones. Attach an internet gateway and route the public subnets’ 0.0.0.0/0 to it. Put a NAT gateway with an Elastic IP in each public subnet and route each private subnet to the NAT gateway in its own zone. Add the free S3 gateway endpoint, send flow logs to S3, and remove every rule from the default security group.',
  keyPoints: [
    { point: 'A subnet is public only because its route table sends 0.0.0.0/0 to an internet gateway.' },
    { point: 'One NAT gateway per Availability Zone, each private subnet routed to its own zone’s gateway, so one zone failing doesn’t cut the other off.' },
    { point: 'NAT gateways and their Elastic IPs are charged by the hour even when idle; regional NAT gateways are a simpler alternative.' },
    { point: 'The S3 gateway endpoint is free and keeps S3 traffic off the NAT gateway’s per-GB charge.' },
    { point: 'Flow logs to S3 and an empty default security group match Security Hub controls EC2.6 and EC2.2.' },
  ],
  guideType: 'deploy',
  category: 'aws',
  vendors: ['aws'],
  product: 'Amazon VPC',
  difficulty: 'intermediate',
  timeMinutes: 60,
  costNote: 'The VPC, subnets, route tables, internet gateway and S3 gateway endpoint are free. Each NAT gateway is charged for every hour it exists plus per GB processed (US East (Ohio) example: $0.045 an hour and $0.045 per GB), and each Elastic IP is $0.005 an hour. At those example rates two NAT gateways and their addresses come to roughly £55–60 a month before data. Flow logs add small S3 storage.',
  costGbp: 60,
  freeToTry: false,
  worksWith: 'AWS CLI 2.x, Amazon VPC console (December 2026)',
  licences: 'Any AWS account. NAT gateways, Elastic IPs, flow log storage and data transfer are billed by usage.',
  roles: [{ role: 'An identity with Amazon VPC and S3 permissions in the account, such as the AdministratorAccess or NetworkAdministrator permission set' }],
  prerequisites: [
    { item: 'An AWS account you can sign in to through IAM Identity Center (see the AWS new-account lockdown guide).' },
    { item: 'An address range that doesn’t overlap your offices, other VPCs or Azure VNets you’ll ever connect to.' },
    { item: 'AWS CLI v2 for the command-line tabs. Run every CLI step in the same terminal: later steps use IDs saved in shell variables.' },
  ],
  blastRadius: 'Creates new resources only: a VPC and everything in it, two Elastic IPs and an S3 bucket for flow logs. Nothing existing changes.',
  productionWarning: 'NAT gateways start charging the moment they’re available. If you’re only practising, do the teardown at the end the same day.',
  sceneSlug: 'guide-aws-vpc-nat',
  variables: [
    { key: 'region', label: 'Region', default: 'eu-west-2', pattern: '^[a-z]{2}(-[a-z]+)+-\\d$' },
    { key: 'profile', label: 'CLI profile name', default: 'admin', pattern: '^[A-Za-z0-9_-]{1,40}$' },
    { key: 'vpcName', label: 'Name prefix', default: 'prod', pattern: '^[a-z0-9-]{1,32}$', help: 'Used in every Name tag, for example prod-vpc and prod-nat-a.' },
    { key: 'vpcCidr', label: 'VPC CIDR', default: '10.20.0.0/16', pattern: '^(\\d{1,3}\\.){3}\\d{1,3}/(1[6-9]|2[0-8])$' },
    { key: 'azA', label: 'Availability Zone A', default: 'eu-west-2a', pattern: '^[a-z]{2}(-[a-z]+)+-\\d[a-z]$' },
    { key: 'azB', label: 'Availability Zone B', default: 'eu-west-2b', pattern: '^[a-z]{2}(-[a-z]+)+-\\d[a-z]$' },
    { key: 'pubA', label: 'Public subnet A', default: '10.20.0.0/24', pattern: '^(\\d{1,3}\\.){3}\\d{1,3}/(1[6-9]|2[0-8])$' },
    { key: 'pubB', label: 'Public subnet B', default: '10.20.1.0/24', pattern: '^(\\d{1,3}\\.){3}\\d{1,3}/(1[6-9]|2[0-8])$' },
    { key: 'privA', label: 'Private subnet A', default: '10.20.16.0/20', pattern: '^(\\d{1,3}\\.){3}\\d{1,3}/(1[6-9]|2[0-8])$' },
    { key: 'privB', label: 'Private subnet B', default: '10.20.32.0/20', pattern: '^(\\d{1,3}\\.){3}\\d{1,3}/(1[6-9]|2[0-8])$' },
    { key: 'flowBucket', label: 'S3 bucket for flow logs', default: 'vpc-flow-logs-contoso-example', pattern: '^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$', help: 'A new bucket just for flow logs: bucket names are global, so add something unique.' },
  ],
  steps: [
    {
      key: 'plan-addresses',
      title: 'Plan the address range and two Availability Zones',
      diagramFocus: ['vpc'],
      why: 'Address ranges are hard to change once servers use them, and overlapping ranges can’t be routed to each other later. Small public subnets and large private ones fit how the VPC is used: only load balancers and NAT gateways sit in public subnets.',
      portal: {
        settings: [
          { setting: 'VPC', value: '{{vpcCidr}}', note: 'Check it against every network you’ll connect' },
          { setting: 'Public subnets', value: '{{pubA}} in {{azA}}, {{pubB}} in {{azB}}' },
          { setting: 'Private subnets', value: '{{privA}} in {{azA}}, {{privB}} in {{azB}}' },
          { setting: 'Subnet size limits', value: '/28 to /16', note: 'AWS reserves 5 addresses in every subnet' },
        ],
      },
      watchOut: 'Subnets in one VPC can’t overlap. Leave unused space in the VPC range for database or endpoint subnets you’ll add later.',
      verify: { expected: 'Four non-overlapping subnets inside {{vpcCidr}}, none overlapping any network you plan to connect. The CIDR & Subnet Planner and the address overlap checker can do this check.' },
      rollback: 'Nothing created yet.',
      sources: [S.sizing, S.example],
    },
    {
      key: 'create-vpc',
      title: 'Create the VPC with DNS hostnames on',
      diagramFocus: ['vpc'],
      why: 'DNS hostnames let instances get DNS names and are needed for private DNS on interface endpoints, such as the Systems Manager endpoints in the Session Manager guide. A VPC created from the CLI has them off by default.',
      portal: {
        breadcrumb: [{ item: 'VPC console' }, { item: 'Your VPCs' }, { item: 'Create VPC' }, { item: 'VPC and more' }],
        settings: [
          { setting: 'Name tag auto-generation', value: '{{vpcName}}' },
          { setting: 'IPv4 CIDR block', value: '{{vpcCidr}}' },
          { setting: 'Tenancy', value: 'Default' },
          { setting: 'Number of Availability Zones', value: '2', note: 'Customize AZs: {{azA}} and {{azB}}' },
          { setting: 'Number of public subnets / private subnets', value: '2 / 2', note: 'Customize subnet CIDR blocks with the four ranges from step 1' },
          { setting: 'NAT gateways', value: '1 per AZ' },
          { setting: 'VPC endpoints', value: 'S3 Gateway' },
          { setting: 'DNS options', value: 'Enable DNS hostnames and Enable DNS resolution both ticked' },
        ],
      },
      cli: { tool: 'aws', code: `${ENV}\nVPC=$(aws ec2 create-vpc --cidr-block {{vpcCidr}} ${TAG('vpc', 'vpc')} \\\n  --query Vpc.VpcId --output text)\naws ec2 modify-vpc-attribute --vpc-id "$VPC" --enable-dns-hostnames '{"Value":true}'\necho "$VPC"` },
      watchOut: 'In the console, VPC and more builds the subnets, internet gateway, route tables, NAT gateways and S3 endpoint from this one screen: check each in steps 3–7 rather than creating them again, then carry on from step 8. With the CLI, carry on step by step.',
      verify: { shell: 'bash', code: 'aws ec2 describe-vpc-attribute --vpc-id "$VPC" --attribute enableDnsHostnames --query EnableDnsHostnames.Value', expected: 'true' },
      rollback: 'aws ec2 delete-vpc --vpc-id "$VPC" (only once everything inside it has gone; see the teardown).',
      sources: [S.create, S.example, S.dns, S.modifyAttr],
    },
    {
      key: 'subnets',
      title: 'Create a public and a private subnet in each zone',
      diagramFocus: ['pubA', 'pubB', 'privA', 'privB'],
      why: 'Two zones means a failure in one data centre group doesn’t take everything down. Servers go in the private subnets; the public ones hold only things that must face the internet.',
      cli: { tool: 'aws', code: `PUB_A=$(aws ec2 create-subnet --vpc-id "$VPC" --cidr-block {{pubA}} --availability-zone {{azA}} \\\n  ${TAG('subnet', 'public-a')} --query Subnet.SubnetId --output text)\nPUB_B=$(aws ec2 create-subnet --vpc-id "$VPC" --cidr-block {{pubB}} --availability-zone {{azB}} \\\n  ${TAG('subnet', 'public-b')} --query Subnet.SubnetId --output text)\nPRIV_A=$(aws ec2 create-subnet --vpc-id "$VPC" --cidr-block {{privA}} --availability-zone {{azA}} \\\n  ${TAG('subnet', 'private-a')} --query Subnet.SubnetId --output text)\nPRIV_B=$(aws ec2 create-subnet --vpc-id "$VPC" --cidr-block {{privB}} --availability-zone {{azB}} \\\n  ${TAG('subnet', 'private-b')} --query Subnet.SubnetId --output text)` },
      watchOut: 'Don’t turn on auto-assign public IPv4 for the public subnets: every public IPv4 address is charged by the hour, and servers shouldn’t sit in public subnets anyway.',
      verify: { shell: 'bash', code: "aws ec2 describe-subnets --filters Name=vpc-id,Values=\"$VPC\" \\\n  --query 'Subnets[].[CidrBlock,AvailabilityZone]' --output table", expected: 'Four rows: {{pubA}} and {{privA}} in {{azA}}, {{pubB}} and {{privB}} in {{azB}}.' },
      rollback: 'aws ec2 delete-subnet --subnet-id <id> for each subnet.',
      sources: [S.create, S.sizing, S.pricing],
    },
    {
      key: 'internet-gateway',
      title: 'Attach an internet gateway and route the public subnets to it',
      diagramFocus: ['igw', 'pubA', 'pubB'],
      why: 'A subnet is public only because its route table sends 0.0.0.0/0 to an internet gateway. One public route table shared by both public subnets keeps that rule in one place.',
      cli: { tool: 'aws', code: `IGW=$(aws ec2 create-internet-gateway ${TAG('internet-gateway', 'igw')} \\\n  --query InternetGateway.InternetGatewayId --output text)\naws ec2 attach-internet-gateway --vpc-id "$VPC" --internet-gateway-id "$IGW"\nRT_PUB=$(aws ec2 create-route-table --vpc-id "$VPC" ${TAG('route-table', 'public')} \\\n  --query RouteTable.RouteTableId --output text)\naws ec2 create-route --route-table-id "$RT_PUB" --destination-cidr-block 0.0.0.0/0 --gateway-id "$IGW"\naws ec2 associate-route-table --route-table-id "$RT_PUB" --subnet-id "$PUB_A"\naws ec2 associate-route-table --route-table-id "$RT_PUB" --subnet-id "$PUB_B"` },
      verify: { shell: 'bash', code: "aws ec2 describe-route-tables --route-table-ids \"$RT_PUB\" \\\n  --query 'RouteTables[0].Routes[].[DestinationCidrBlock,GatewayId]' --output table", expected: '{{vpcCidr}} → local and 0.0.0.0/0 → your igw- ID.' },
      rollback: 'Disassociate and delete the route table (aws ec2 disassociate-route-table, delete-route-table), then aws ec2 detach-internet-gateway and delete-internet-gateway.',
      sources: [S.create, S.example],
    },
    {
      key: 'nat-gateways',
      title: 'Create a NAT gateway in each public subnet',
      diagramFocus: ['natA', 'natB'],
      why: 'A NAT gateway lets private servers start connections out (updates, APIs) while nothing on the internet can start a connection in. Each gateway lives in one zone, so AWS recommends one per zone for resilience.',
      cli: { tool: 'aws', code: `EIP_A=$(aws ec2 allocate-address --domain vpc --query AllocationId --output text)\nEIP_B=$(aws ec2 allocate-address --domain vpc --query AllocationId --output text)\nNAT_A=$(aws ec2 create-nat-gateway --subnet-id "$PUB_A" --allocation-id "$EIP_A" \\\n  ${TAG('natgateway', 'nat-a')} --query NatGateway.NatGatewayId --output text)\nNAT_B=$(aws ec2 create-nat-gateway --subnet-id "$PUB_B" --allocation-id "$EIP_B" \\\n  ${TAG('natgateway', 'nat-b')} --query NatGateway.NatGatewayId --output text)\naws ec2 wait nat-gateway-available --nat-gateway-ids "$NAT_A" "$NAT_B"` },
      watchOut: 'Each NAT gateway and Elastic IP is charged by the hour from the moment it exists. For a dev VPC, one NAT gateway is cheaper, but if its zone goes down the other zone loses internet access. Alternatively, a regional NAT gateway (aws ec2 create-nat-gateway --vpc-id "$VPC" --availability-mode regional) needs no public subnet or Elastic IP of your own, is billed per zone it runs in, and can take up to 60 minutes to expand into a new zone. It doesn’t do private NAT.',
      verify: { shell: 'bash', code: "aws ec2 describe-nat-gateways --nat-gateway-ids \"$NAT_A\" \"$NAT_B\" \\\n  --query 'NatGateways[].[NatGatewayId,State,SubnetId]' --output table", expected: 'Both gateways available, one in each public subnet.' },
      rollback: 'aws ec2 delete-nat-gateway --nat-gateway-id "$NAT_A" (and B), aws ec2 wait nat-gateway-deleted, then aws ec2 release-address --allocation-id "$EIP_A" (and B). The Elastic IPs keep charging until released.',
      sources: [S.natBasics, S.createNat, S.natRegional, S.pricing],
    },
    {
      key: 'private-routes',
      title: 'Route each private subnet to the NAT gateway in its own zone',
      diagramFocus: ['privA', 'privB', 'natA', 'natB'],
      why: 'Same-zone routing is what makes two NAT gateways worth paying for: if {{azA}} fails, servers in {{azB}} still get out through their own gateway, and no traffic crosses zones on the way.',
      cli: { tool: 'aws', code: `RT_PRIV_A=$(aws ec2 create-route-table --vpc-id "$VPC" ${TAG('route-table', 'private-a')} \\\n  --query RouteTable.RouteTableId --output text)\naws ec2 create-route --route-table-id "$RT_PRIV_A" --destination-cidr-block 0.0.0.0/0 --nat-gateway-id "$NAT_A"\naws ec2 associate-route-table --route-table-id "$RT_PRIV_A" --subnet-id "$PRIV_A"\nRT_PRIV_B=$(aws ec2 create-route-table --vpc-id "$VPC" ${TAG('route-table', 'private-b')} \\\n  --query RouteTable.RouteTableId --output text)\naws ec2 create-route --route-table-id "$RT_PRIV_B" --destination-cidr-block 0.0.0.0/0 --nat-gateway-id "$NAT_B"\naws ec2 associate-route-table --route-table-id "$RT_PRIV_B" --subnet-id "$PRIV_B"` },
      verify: { shell: 'bash', code: "aws ec2 describe-route-tables --filters Name=association.subnet-id,Values=\"$PRIV_A\" \\\n  --query 'RouteTables[0].Routes[].[DestinationCidrBlock,NatGatewayId]' --output table", expected: '0.0.0.0/0 → the NAT gateway in {{azA}} (repeat with $PRIV_B for {{azB}}).' },
      rollback: 'Disassociate and delete the two private route tables; the subnets fall back to the VPC’s main route table, which has no internet route.',
      sources: [S.natBasics, S.create],
    },
    {
      key: 's3-endpoint',
      title: 'Add the free S3 gateway endpoint to the private route tables',
      diagramFocus: ['s3ep'],
      why: 'NAT gateways charge for every GB they process, whatever the destination. A gateway endpoint sends S3 traffic straight to S3 at no charge, which matters for backups and log shipping.',
      cli: { tool: 'aws', code: 'aws ec2 create-vpc-endpoint --vpc-id "$VPC" --service-name com.amazonaws.{{region}}.s3 \\\n  --route-table-ids "$RT_PRIV_A" "$RT_PRIV_B"' },
      verify: { shell: 'bash', code: "aws ec2 describe-vpc-endpoints --filters Name=vpc-id,Values=\"$VPC\" \\\n  --query 'VpcEndpoints[].[ServiceName,VpcEndpointType,State]' --output table", expected: 'com.amazonaws.{{region}}.s3, Gateway, available.' },
      rollback: 'aws ec2 delete-vpc-endpoints --vpc-endpoint-ids <vpce- ID>.',
      sources: [S.example, S.endpoint, S.pricing],
    },
    {
      key: 'flow-logs',
      title: 'Send VPC flow logs to S3',
      diagramFocus: ['flow'],
      why: 'Flow logs record which addresses talked to which, on which ports, and whether it was allowed. They’re what you’ll need when investigating an incident, and Security Hub control EC2.6 expects them on every VPC.',
      portal: {
        breadcrumb: [{ item: 'VPC console' }, { item: 'Your VPCs' }, { item: '{{vpcName}}-vpc' }, { item: 'Actions' }, { item: 'Create flow log' }],
        settings: [
          { setting: 'Filter', value: 'All' },
          { setting: 'Destination', value: 'Send to an Amazon S3 bucket' },
          { setting: 'S3 bucket ARN', value: 'arn:aws:s3:::{{flowBucket}}/', note: 'Create the bucket first; don’t use AWSLogs as a folder name' },
          { setting: 'Log record format', value: 'AWS default format' },
        ],
      },
      cli: { tool: 'aws', code: 'aws s3api create-bucket --bucket {{flowBucket}} --create-bucket-configuration LocationConstraint={{region}}\naws ec2 create-flow-logs --resource-type VPC --resource-ids "$VPC" --traffic-type ALL \\\n  --log-destination-type s3 --log-destination arn:aws:s3:::{{flowBucket}}/' },
      watchOut: 'Use a new bucket just for flow logs: when you own the bucket, AWS attaches the log delivery policy for you and it replaces any existing bucket policy. In us-east-1, leave out --create-bucket-configuration.',
      verify: { shell: 'bash', code: "aws ec2 describe-flow-logs --filter Name=resource-id,Values=\"$VPC\" \\\n  --query 'FlowLogs[].[FlowLogStatus,LogDestination]' --output table", expected: 'ACTIVE with arn:aws:s3:::{{flowBucket}}/. Log files appear under AWSLogs/ in the bucket once traffic has flowed (records are aggregated over up to 10 minutes by default).' },
      rollback: 'aws ec2 delete-flow-logs --flow-log-ids <fl- ID>. Keep the bucket until you no longer need the logs.',
      sources: [S.flowS3, S.createFlow, S.flowPerms, S.hubEc2],
    },
    {
      key: 'default-security-group',
      title: 'Remove every rule from the default security group',
      diagramFocus: ['vpc'],
      why: 'Anything launched without a security group chosen gets the default one, which allows all traffic between its members and all outbound traffic. Emptying it makes a forgotten choice fail closed. Security Hub rates this control (EC2.2) high.',
      portal: {
        breadcrumb: [{ item: 'VPC console' }, { item: 'Security groups' }, { item: 'default (VPC {{vpcName}}-vpc)' }, { item: 'Inbound rules / Outbound rules' }, { item: 'Edit' }],
        settings: [{ setting: 'Rules', value: 'Delete every inbound and every outbound rule', note: 'Use your own security groups for real resources' }],
      },
      cli: { tool: 'aws', code: "SG_DEFAULT=$(aws ec2 describe-security-groups --filters Name=vpc-id,Values=\"$VPC\" Name=group-name,Values=default \\\n  --query 'SecurityGroups[0].GroupId' --output text)\nIN=$(aws ec2 describe-security-group-rules --filters Name=group-id,Values=\"$SG_DEFAULT\" \\\n  --query 'SecurityGroupRules[?!IsEgress].SecurityGroupRuleId' --output text)\nOUT=$(aws ec2 describe-security-group-rules --filters Name=group-id,Values=\"$SG_DEFAULT\" \\\n  --query 'SecurityGroupRules[?IsEgress].SecurityGroupRuleId' --output text)\naws ec2 revoke-security-group-ingress --group-id \"$SG_DEFAULT\" --security-group-rule-ids $IN\naws ec2 revoke-security-group-egress --group-id \"$SG_DEFAULT\" --security-group-rule-ids $OUT" },
      watchOut: 'In a new VPC nothing uses the default group yet. In an existing VPC, move resources onto their own security groups first, as Security Hub’s remediation says.',
      verify: { shell: 'bash', code: "aws ec2 describe-security-group-rules --filters Name=group-id,Values=\"$SG_DEFAULT\" --query 'length(SecurityGroupRules)'", expected: '0' },
      rollback: 'aws ec2 authorize-security-group-ingress --group-id "$SG_DEFAULT" --protocol -1 --source-group "$SG_DEFAULT" and aws ec2 authorize-security-group-egress --group-id "$SG_DEFAULT" --ip-permissions \'IpProtocol=-1,IpRanges=[{CidrIp=0.0.0.0/0}]\' restore the original rules.',
      sources: [S.defaultSg, S.hubEc2, S.revoke],
    },
  ],
  finalChecks: 'The route tables show the public subnets route to the internet gateway and each private subnet routes to the NAT gateway in its own zone, with the S3 endpoint on both private route tables. The flow log shows Active and files arrive in {{flowBucket}}. The default security group has no rules. To prove the NAT path, launch a test instance in a private subnet (the Session Manager guide does this without opening any ports) and run curl -sI https://aws.amazon.com.',
  teardown: 'Delete the two NAT gateways first and wait until they show Deleted, then release both Elastic IPs (they’re charged while allocated). Then select the VPC and choose Actions → Delete VPC: the console deletes its subnets, route tables, internet gateway, S3 gateway endpoint and security groups with it. Instances and interface endpoints must be removed before that. Empty and delete the flow-log bucket when you no longer need the logs.',
  goodLooksLike: [
    { item: 'Two zones, each with one small public and one larger private subnet' },
    { item: 'No servers in public subnets; auto-assign public IPv4 off' },
    { item: 'A NAT gateway per zone, with each private subnet routed to its own zone’s gateway' },
    { item: 'S3 gateway endpoint on the private route tables' },
    { item: 'Flow logs (All) to a dedicated S3 bucket' },
    { item: 'Default security group with no rules' },
  ],
  related: {
    tools: ['cidr-subnet-planner', 'address-overlap-checker', 'egress-cost-estimator', 'firewall-rule-translator'],
    walkthroughs: ['aws-vpc-packet-path', 'aws-privatelink-endpoints', 'aws-transit-gateway-hub'],
    articles: ['subnet-planning-azure-aws-guide', 'overlapping-ip-ranges-vnet-vpc-peering', 'cloud-egress-costs-aws-azure'],
    cheatSheets: ['subnetting-cidr', 'aws-cli'],
    guides: ['aws-new-account-lockdown', 'aws-ec2-session-manager'],
  },
  nextSteps: [
    { label: 'Reach private EC2 instances with Session Manager', href: '/guides/aws-ec2-session-manager' },
    { label: 'Follow a packet through a VPC (walkthrough)', href: '/walkthroughs/aws-vpc-packet-path' },
    { label: 'Plan subnets with the CIDR & Subnet Planner', href: '/apps/cidr-subnet-planner' },
  ],
  faqs: [
    { question: 'What makes an AWS subnet public?', answer: 'Its route table has a route for 0.0.0.0/0 to an internet gateway. A private subnet sends that route to a NAT gateway instead, or has no internet route at all.' },
    { question: 'Do I need a NAT gateway in every Availability Zone?', answer: 'For production, AWS recommends it: a NAT gateway lives in one zone, and if that zone fails, private subnets in other zones that share it lose internet access. A regional NAT gateway is the alternative that spans zones for you.' },
    { question: 'How much does a NAT gateway cost?', answer: 'An hourly charge for as long as it exists plus a charge per GB processed, and its Elastic IP is charged hourly too. AWS’s US East (Ohio) example is $0.045 an hour and $0.045 per GB; check Amazon VPC pricing for your Region.' },
    { question: 'Why add an S3 gateway endpoint?', answer: 'It’s free and routes S3 traffic directly, so backups and logs to S3 don’t pay the NAT gateway’s per-GB charge.' },
    { question: 'How many IP addresses does AWS reserve in a subnet?', answer: 'Five: the network address, the VPC router, the DNS server, one reserved for future use, and the broadcast address.' },
  ],
  status: 'published',
  reviewIntervalDays: 60,
  reviewNotes: 'Written 12 Dec 2026 by build chat 2 (content plan section 2, G3 core) from the Amazon VPC User Guide (private subnets with NAT example, create-vpc, subnet sizing, DNS attributes, NAT gateway basics, regional NAT gateways, flow logs to S3 and their S3 permissions, delete VPC), Security Hub EC2 controls, Amazon VPC pricing, and the AWS CLI v2 reference pages (2.43.x) for modify-vpc-attribute, create-nat-gateway, create-vpc-endpoint, create-flow-logs and revoke-security-group-ingress. create-subnet, create-internet-gateway, attach-internet-gateway, create-route-table, create-route --nat-gateway-id, associate-route-table, allocate-address, wait nat-gateway-available, describe-* and the authorize/revoke egress forms are standard EC2 CLI commands not each fetched; the Guides freshness CLI check runs aws <command> help on every one. The AWS CLI isn’t installable in this workspace (its installer host is blocked), so nothing was run here. The 10-minute figure is the default --max-aggregation-interval (600 seconds) from the create-flow-logs reference, not a delivery guarantee. Default security group rules and automatic use from the VPC guide’s default security group page. Regional NAT gateway pricing is per AZ per hour on the pricing page; the guide gives no figure for it.',
}
