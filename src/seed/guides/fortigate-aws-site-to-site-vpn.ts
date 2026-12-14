/**
 * Firewalls wave (content plan order 6, G4), guide 5: FortiGate to AWS Site-to-Site VPN with IKEv2, both tunnels and
 * BGP, with the tunnel algorithms pinned to strong values on both ends.
 * Sources checked 13 Dec 2026:
 * - AWS Site-to-Site VPN user guide, getting started: customer gateway (BGP ASN, public IP), virtual private gateway
 *   (ASN different from the customer gateway's) attached to the VPC, route propagation, security groups, VPN connection
 *   (dynamic routing needs BGP), download the configuration (vendor, platform, IKE version; an example only, minimum
 *   AES128/SHA1/DH2).
 * - AWS CLI reference: create-customer-gateway (--type ipsec.1, --ip-address, --bgp-asn; --public-ip deprecated);
 *   create-vpn-connection TunnelOptions (Phase1/2 encryption AES128|AES256|GCM, integrity SHA1|SHA2-256|384|512, DH groups
 *   incl. 14 and 19–21, IKEVersions ikev1|ikev2, TunnelInsideCidr a /30 from 169.254.0.0/16 excluding 169.254.0–5.0/30
 *   and 169.254.169.252/30, PSK rules); get-vpn-connection-device-sample-configuration.
 * - AWS tunnel options page: AWS endpoints evaluate proposals from the lowest configured value, so restrict the list with
 *   tunnel options.
 * - FortiOS 7.6 administration guide, IKEv2 IPsec site-to-site VPN to an AWS VPN gateway: configure both tunnels; phase1
 *   (interface, dpd, local-gw, dhgrp, proposal, keylife 28800, remote-gw, psksecret, dpd-retryinterval 10), phase2
 *   (proposal, dhgrp, pfs, keylifeseconds 3600), tunnel interface (ip /32, remote-ip, tcp-mss 1379, mtu 1427), BGP
 *   (as 65000, neighbour remote-as 64512), firewall policies both ways; changing the local ASN means recreating the VPN.
 * - Fortinet AWS administration guide: two tunnels per AWS VPN, the second for redundancy; check VPN > IPsec Tunnels.
 * Not run here (no AWS CLI or FortiGate); the Guides freshness check runs aws <command> help on every AWS CLI line.
 */
import type { GuideSeed } from '.'

const CLI = 'https://docs.aws.amazon.com/cli/latest/reference/ec2'
const S = {
  setup: { title: 'Get started with AWS Site-to-Site VPN', url: 'https://docs.aws.amazon.com/vpn/latest/s2svpn/SetUpVPNConnections.html' },
  tunnels: { title: 'Configure tunnel options for AWS Site-to-Site VPN', url: 'https://docs.aws.amazon.com/vpn/latest/s2svpn/tunnel-configure.html' },
  cgw: { title: 'aws ec2 create-customer-gateway', url: `${CLI}/create-customer-gateway.html` },
  vpn: { title: 'aws ec2 create-vpn-connection', url: `${CLI}/create-vpn-connection.html` },
  sample: { title: 'aws ec2 get-vpn-connection-device-sample-configuration', url: `${CLI}/get-vpn-connection-device-sample-configuration.html` },
  fgtAws: { title: 'IKEv2 IPsec site-to-site VPN to an AWS VPN gateway (FortiOS 7.6)', url: 'https://docs.fortinet.com/document/fortigate/7.6.6/administration-guide/31670' },
  fgtCloud: { title: 'Connecting a local FortiGate to an AWS VPC VPN (Fortinet AWS guide)', url: 'https://docs.fortinet.com/document/fortigate-public-cloud/7.6.0/aws-administration-guide/506140/connecting-a-local-fortigate-to-an-aws-vpc-vpn' },
}

const ENV = 'export AWS_PROFILE={{profile}} AWS_REGION={{region}}'

const AWS_GATEWAYS = `${ENV}
CGW=$(aws ec2 create-customer-gateway --type ipsec.1 --ip-address {{fgtPublicIp}} --bgp-asn {{fgtAsn}} \\
  --tag-specifications 'ResourceType=customer-gateway,Tags=[{Key=Name,Value={{siteName}}-fortigate}]' \\
  --query CustomerGateway.CustomerGatewayId --output text)
VGW=$(aws ec2 create-vpn-gateway --type ipsec.1 \\
  --tag-specifications 'ResourceType=vpn-gateway,Tags=[{Key=Name,Value={{siteName}}-vgw}]' \\
  --query VpnGateway.VpnGatewayId --output text)
aws ec2 attach-vpn-gateway --vpn-gateway-id "$VGW" --vpc-id {{vpcId}}
echo "$CGW $VGW"`

const TUNNEL_OPTS = `cat > tunnel-options.json <<'EOF'
{ "TunnelOptions": [
  { "TunnelInsideCidr": "169.254.21.0/30",
    "IKEVersions": [{"Value": "ikev2"}],
    "Phase1EncryptionAlgorithms": [{"Value": "AES256"}], "Phase2EncryptionAlgorithms": [{"Value": "AES256"}],
    "Phase1IntegrityAlgorithms": [{"Value": "SHA2-256"}], "Phase2IntegrityAlgorithms": [{"Value": "SHA2-256"}],
    "Phase1DHGroupNumbers": [{"Value": 14}], "Phase2DHGroupNumbers": [{"Value": 14}] },
  { "TunnelInsideCidr": "169.254.22.0/30",
    "IKEVersions": [{"Value": "ikev2"}],
    "Phase1EncryptionAlgorithms": [{"Value": "AES256"}], "Phase2EncryptionAlgorithms": [{"Value": "AES256"}],
    "Phase1IntegrityAlgorithms": [{"Value": "SHA2-256"}], "Phase2IntegrityAlgorithms": [{"Value": "SHA2-256"}],
    "Phase1DHGroupNumbers": [{"Value": 14}], "Phase2DHGroupNumbers": [{"Value": 14}] }
] }
EOF
VPN=$(aws ec2 create-vpn-connection --type ipsec.1 --customer-gateway-id "$CGW" --vpn-gateway-id "$VGW" \\
  --options file://tunnel-options.json --query VpnConnection.VpnConnectionId --output text)
aws ec2 enable-vgw-route-propagation --route-table-id {{routeTableId}} --gateway-id "$VGW"
echo "$VPN"`

const FGT_TUNNEL = (n: 1 | 2, aws: string, fgt: string) => `config vpn ipsec phase1-interface
    edit "aws-t${n}"
        set interface "{{wanPort}}"
        set ike-version 2
        set local-gw {{fgtPublicIp}}
        set remote-gw <tunnel ${n} outside IP from the file>
        set proposal aes256-sha256
        set dhgrp 14
        set keylife 28800
        set dpd on-idle
        set dpd-retryinterval 10
        set psksecret <tunnel ${n} pre-shared key from the file>
    next
end
config vpn ipsec phase2-interface
    edit "aws-t${n}"
        set phase1name "aws-t${n}"
        set proposal aes256-sha256
        set pfs enable
        set dhgrp 14
        set keylifeseconds 3600
    next
end
config system interface
    edit "aws-t${n}"
        set ip ${fgt} 255.255.255.255
        set remote-ip ${aws}
        set tcp-mss 1379
        set mtu-override enable
        set mtu 1427
    next
end`

const BGP = `config router bgp
    set as {{fgtAsn}}
    config neighbor
        edit "169.254.21.1"
            set remote-as {{awsAsn}}
        next
        edit "169.254.22.1"
            set remote-as {{awsAsn}}
        next
    end
    config network
        edit 1
            set prefix {{lanNet}} {{lanMask}}
        next
    end
end`

const POLICIES = `config firewall address
    edit "aws-vpc"
        set subnet {{vpcNet}} {{vpcMask}}
    next
    edit "office-lan"
        set subnet {{lanNet}} {{lanMask}}
    next
end
config system zone
    edit "aws-vpn"
        set interface "aws-t1" "aws-t2"
    next
end
config firewall policy
    edit 0
        set name "lan-to-aws"
        set srcintf "{{lanPort}}"
        set dstintf "aws-vpn"
        set srcaddr "office-lan"
        set dstaddr "aws-vpc"
        set action accept
        set schedule "always"
        set service "ALL"
        set logtraffic all
    next
    edit 0
        set name "aws-to-lan"
        set srcintf "aws-vpn"
        set dstintf "{{lanPort}}"
        set srcaddr "aws-vpc"
        set dstaddr "office-lan"
        set action accept
        set schedule "always"
        set service "ALL"
        set logtraffic all
    next
end`

export const fortigateAwsSiteToSiteVpn: GuideSeed = {
  slug: 'fortigate-aws-site-to-site-vpn',
  title: 'FortiGate to AWS site-to-site VPN with BGP',
  summary: 'Connect an office FortiGate to an AWS VPC with AWS Site-to-Site VPN. Use both tunnels with IKEv2 and AES256, SHA2-256 and DH group 14 pinned on both ends, and BGP to exchange routes and fail over between tunnels. Firewall policies allow only the office LAN and the VPC to talk to each other.',
  outcome: 'By the end the office LAN and the VPC reach each other privately over two IPsec tunnels, BGP moves traffic to the second tunnel if the first drops, and only the two networks you named can use the VPN.',
  inShort: 'Create a customer gateway for the FortiGate’s public IP and ASN and a virtual private gateway attached to the VPC. Create the VPN connection with tunnel options that allow only IKEv2, AES256, SHA2-256 and DH group 14, then enable route propagation. Download the FortiGate configuration for the tunnel addresses and pre-shared keys. On the FortiGate, build both tunnels (phase 1, phase 2, tunnel interface) and BGP neighbours to the AWS inside addresses, advertising the LAN. Allow LAN ↔ VPC only, through a zone containing both tunnels.',
  keyPoints: [
    { point: 'Every AWS VPN connection has two tunnels: configure both on the FortiGate, or you lose the VPN whenever AWS maintains one.' },
    { point: 'AWS accepts its weakest allowed proposal by default (AES128, SHA1, DH group 2 in its example): restrict the tunnel options so only strong algorithms are accepted.' },
    { point: 'Use BGP (dynamic routing) so routes are exchanged automatically and traffic fails over between tunnels.' },
    { point: 'The downloaded configuration contains the pre-shared keys: treat it as a secret and delete it once the FortiGate is configured.' },
    { point: 'The FortiGate’s ASN must differ from the AWS side’s, and changing it later means recreating the VPN connection.' },
  ],
  guideType: 'integrate',
  category: 'firewalls-vpn',
  vendors: ['fortinet', 'aws'],
  product: 'FortiGate and AWS Site-to-Site VPN',
  difficulty: 'advanced',
  timeMinutes: 60,
  costNote: 'AWS charges per VPN connection-hour plus data transfer out; check the AWS Site-to-Site VPN pricing page for your Region',
  freeToTry: false,
  worksWith: 'FortiOS 7.6 and 8.0, AWS Site-to-Site VPN with a virtual private gateway, AWS CLI v2 (December 2026)',
  licences: 'None beyond the FortiGate.',
  roles: [{ role: 'AWS: permission to create VPN gateways and connections and edit route tables in {{accountId}}' }, { role: 'FortiGate: super_admin' }],
  prerequisites: [
    { item: 'A FortiGate with a static public IP ({{fgtPublicIp}}) on {{wanPort}}, ideally hardened first (see the FortiGate admin hardening guide).' },
    { item: 'A VPC ({{vpcId}}, {{vpcNet}}/{{vpcMask}}) whose CIDR doesn’t overlap the office LAN, and its private route table ID.' },
    { item: 'AWS CLI v2 signed in as {{profile}}.' },
  ],
  blastRadius: 'Creates a customer gateway, virtual private gateway and VPN connection in AWS and propagates office routes into one route table. On the FortiGate it adds two tunnels, a zone, BGP neighbours and two policies. Existing traffic isn’t affected.',
  productionWarning: 'Make sure the office LAN and VPC ranges don’t overlap anything else already routed on either side. Add security group rules in AWS for only the office traffic you need.',
  sceneSlug: 'guide-fortigate-aws-vpn',
  variables: [
    { key: 'region', label: 'AWS Region', default: 'eu-west-2', pattern: '^[a-z]{2}(-[a-z]+)+-\\d$' },
    { key: 'profile', label: 'AWS CLI profile', default: 'network-admin', pattern: '^[A-Za-z0-9_-]{1,40}$' },
    { key: 'accountId', label: 'AWS account ID', default: '111122223333', pattern: '^\\d{12}$' },
    { key: 'siteName', label: 'Site name', default: 'london-office', pattern: '^[a-z0-9-]{1,40}$' },
    { key: 'vpcId', label: 'VPC ID', default: 'vpc-0123456789abcdef0', pattern: '^vpc-[0-9a-f]{8,17}$' },
    { key: 'routeTableId', label: 'Private route table ID', default: 'rtb-0123456789abcdef0', pattern: '^rtb-[0-9a-f]{8,17}$' },
    { key: 'vpcNet', label: 'VPC network address', default: '10.50.0.0', pattern: '^\\d{1,3}(\\.\\d{1,3}){3}$' },
    { key: 'vpcMask', label: 'VPC network mask', default: '255.255.0.0', pattern: '^\\d{1,3}(\\.\\d{1,3}){3}$' },
    { key: 'lanNet', label: 'Office LAN address', default: '10.10.0.0', pattern: '^\\d{1,3}(\\.\\d{1,3}){3}$' },
    { key: 'lanMask', label: 'Office LAN mask', default: '255.255.255.0', pattern: '^\\d{1,3}(\\.\\d{1,3}){3}$' },
    { key: 'fgtPublicIp', label: 'FortiGate public IP', default: '203.0.113.10', pattern: '^\\d{1,3}(\\.\\d{1,3}){3}$' },
    { key: 'fgtAsn', label: 'FortiGate BGP ASN', default: '65010', pattern: '^\\d{1,10}$' },
    { key: 'awsAsn', label: 'AWS-side ASN', default: '64512', pattern: '^\\d{1,10}$', help: 'Amazon’s default unless you set a custom one.' },
    { key: 'wanPort', label: 'FortiGate WAN interface', default: 'wan1', pattern: '^[A-Za-z0-9._-]{1,15}$' },
    { key: 'lanPort', label: 'FortiGate LAN interface', default: 'internal', pattern: '^[A-Za-z0-9._-]{1,15}$' },
  ],
  steps: [
    {
      key: 'gateways',
      title: 'Create the customer and virtual private gateways',
      diagramFocus: ['cgw', 'vgw'],
      why: 'The customer gateway tells AWS your FortiGate’s public IP and BGP ASN; the virtual private gateway is the VPN endpoint on the VPC side and must be attached to it. Its ASN (Amazon’s default 64512 here) must differ from the FortiGate’s.',
      cli: { tool: 'aws', code: AWS_GATEWAYS },
      watchOut: 'If the FortiGate is behind a NAT device with NAT-T, use the NAT device’s public IP. Keep the CGW and VGW IDs for the next step.',
      verify: { shell: 'bash', code: 'aws ec2 describe-vpn-gateways --vpn-gateway-ids "$VGW" --query "VpnGateways[0].[State,VpcAttachments[0].State,AmazonSideAsn]"', expected: '"available", "attached" and the AWS-side ASN ({{awsAsn}}).' },
      rollback: 'aws ec2 detach-vpn-gateway, then delete-vpn-gateway and delete-customer-gateway with the IDs.',
      sources: [S.setup, S.cgw],
    },
    {
      key: 'connection',
      title: 'Create the VPN connection with strong tunnel options',
      diagramFocus: ['vgw', 'tunnels'],
      why: 'AWS endpoints accept the lowest proposal they’re configured for, so listing only IKEv2, AES256, SHA2-256 and DH group 14 for both phases forces both tunnels onto those. The /30 inside ranges are fixed here so the FortiGate commands below match. Route propagation puts the office routes learned over BGP into the VPC route table automatically.',
      cli: { tool: 'aws', code: TUNNEL_OPTS },
      watchOut: 'The inside ranges must be /30s from 169.254.0.0/16 and can’t be 169.254.0.0–169.254.5.0/30 or 169.254.169.252/30. Leave the pre-shared keys to AWS to generate.',
      verify: { shell: 'bash', code: 'aws ec2 describe-vpn-connections --vpn-connection-ids "$VPN" \\\n  --query "VpnConnections[0].[State,Options.TunnelOptions[].[OutsideIpAddress,TunnelInsideCidr]]"', expected: '"available" (after a few minutes) and two outside IPs with 169.254.21.0/30 and 169.254.22.0/30.' },
      rollback: 'aws ec2 delete-vpn-connection --vpn-connection-id "$VPN" and disable-vgw-route-propagation.',
      sources: [S.vpn, S.tunnels, S.setup],
    },
    {
      key: 'download',
      title: 'Download the FortiGate configuration for the keys',
      diagramFocus: ['tunnels'],
      why: 'The configuration file holds each tunnel’s outside IP and pre-shared key. AWS calls it an example: use it for those values, not for its algorithms, which default to AWS’s minimum.',
      portal: {
        breadcrumb: [{ item: 'AWS console' }, { item: 'VPC' }, { item: 'Site-to-Site VPN connections' }, { item: 'your connection' }, { item: 'Download configuration' }],
        settings: [
          { setting: 'Vendor / Platform', value: 'Fortinet / FortiGate' },
          { setting: 'IKE version', value: 'ikev2' },
        ],
      },
      watchOut: 'The file contains both pre-shared keys: open it only on your admin PC, paste the keys straight into the FortiGate CLI in the next step, then delete the file.',
      verify: { expected: 'For each tunnel, the file lists an outside IP matching the describe-vpn-connections output and a pre-shared key.' },
      rollback: 'Delete the downloaded file.',
      sources: [S.setup, S.sample],
    },
    {
      key: 'tunnels',
      title: 'Build both tunnels on the FortiGate',
      diagramFocus: ['fgt', 'tunnels'],
      why: 'Fortinet’s AWS example configures both tunnels, each with phase 1, phase 2 and a tunnel interface carrying the /32 inside address, an MTU of 1427 and an MSS of 1379. The proposals here match the AWS tunnel options exactly. AWS takes the first usable address of each /30 and your side the second.',
      cli: { tool: 'other', code: `${FGT_TUNNEL(1, '169.254.21.1', '169.254.21.2')}\n${FGT_TUNNEL(2, '169.254.22.1', '169.254.22.2')}` },
      watchOut: 'Paste each pre-shared key at the psksecret line from the file, not into a script or ticket. Check the inside addresses against the downloaded file: if they differ, the file is right.',
      verify: { shell: 'text', code: 'diagnose vpn tunnel list name aws-t1\ndiagnose vpn tunnel list name aws-t2', expected: 'Both tunnels listed with status up (VPN > IPsec Tunnels shows two green tunnels).' },
      rollback: 'delete the aws-t1 and aws-t2 entries under phase2-interface, then phase1-interface.',
      sources: [S.fgtAws, S.fgtCloud],
    },
    {
      key: 'bgp-policies',
      title: 'Add BGP and the LAN ↔ VPC policies',
      diagramFocus: ['fgt', 'lan', 'vpc'],
      why: 'BGP neighbours on the AWS inside addresses exchange routes over both tunnels, so traffic moves to the second tunnel if the first fails; the network statement advertises the office LAN to AWS. Grouping both tunnels in one zone lets two policies cover both, and the address objects limit the VPN to the LAN and the VPC rather than Fortinet’s example of all to all.',
      cli: { tool: 'other', code: `${BGP}\n${POLICIES}` },
      watchOut: 'Add security group rules on the AWS instances for the office traffic you actually need (for example RDP or HTTPS from {{lanNet}}); AWS doesn’t allow it by default. Tighten service ALL to the services you use once it works.',
      verify: { shell: 'text', code: 'get router info bgp summary\nget router info routing-table bgp', expected: 'Two neighbours (169.254.21.1 and 169.254.22.1) Established, and {{vpcNet}} learned via BGP.' },
      rollback: 'Delete the two policies, the zone, the address objects and the BGP neighbours and network.',
      sources: [S.fgtAws, S.setup],
    },
    {
      key: 'test',
      title: 'Check both tunnels and the routes on AWS',
      diagramFocus: ['vgw', 'vpc'],
      why: 'AWS reports each tunnel’s status and how many routes it has learned. Both tunnels UP with the office route propagated into the VPC route table proves failover will work.',
      cli: { tool: 'aws', code: 'aws ec2 describe-vpn-connections --vpn-connection-ids "$VPN" \\\n  --query "VpnConnections[0].VgwTelemetry[].[OutsideIpAddress,Status,AcceptedRouteCount]" --output table\naws ec2 describe-route-tables --route-table-ids {{routeTableId}} \\\n  --query "RouteTables[0].Routes[?GatewayId==\'$VGW\']"' },
      watchOut: 'Test failover once: bring aws-t1 down on the FortiGate (diagnose vpn tunnel down aws-t1) and check traffic keeps flowing over aws-t2.',
      verify: { expected: 'Both tunnels UP with at least one accepted route, the route table has {{lanNet}} via the virtual private gateway (propagated), and a ping from the LAN to an instance in the VPC answers.' },
      rollback: 'Nothing to undo.',
      sources: [S.setup],
    },
  ],
  finalChecks: 'Both tunnels are UP in AWS and on the FortiGate, BGP has two established neighbours, the VPC route table has the office LAN via the virtual private gateway, traffic survives taking one tunnel down, and only LAN ↔ VPC traffic passes the VPN policies.',
  teardown: 'On the FortiGate, delete the policies, zone, BGP neighbours and the tunnels. In AWS, delete the VPN connection, disable route propagation, detach and delete the virtual private gateway, and delete the customer gateway.',
  related: {
    tools: ['vpn-tunnel-builder', 'mtu-mss-calculator', 'cidr-subnet-planner', 'firewall-rule-translator'],
    walkthroughs: ['bgp-route-propagation', 'aws-vpc-packet-path', 'cloud-private-connectivity'],
    articles: ['site-to-site-ipsec-vpn-settings', 'mtu-mss-clamping-vpn-tunnels'],
    cheatSheets: ['aws-cli', 'subnetting-cidr'],
    guides: ['fortigate-azure-site-to-site-vpn', 'aws-vpc-public-private-subnets-nat', 'fortigate-admin-hardening'],
  },
  nextSteps: [
    { label: 'FortiGate to Azure site-to-site VPN', href: '/guides/fortigate-azure-site-to-site-vpn' },
    { label: 'Site-to-site IPsec VPN settings', href: '/articles/site-to-site-ipsec-vpn-settings' },
    { label: 'VPN tunnel builder', href: '/apps/vpn-tunnel-builder' },
  ],
  faqs: [
    { question: 'Why does AWS give me two tunnels?', answer: 'For redundancy: each VPN connection has two tunnels to different AWS endpoints. Configure both on the FortiGate so one can carry traffic while AWS maintains the other.' },
    { question: 'Why pin the algorithms in the tunnel options?', answer: 'AWS endpoints accept the lowest proposal they’re configured to allow, and the downloaded example uses AES128, SHA1 and DH group 2. Restricting the tunnel options means only the strong set you chose is accepted.' },
    { question: 'Static routes or BGP?', answer: 'BGP if the FortiGate supports it, as here: routes are exchanged automatically and traffic fails over between tunnels. Static routing needs routes on both sides and doesn’t fail over as cleanly.' },
    { question: 'Can I change the FortiGate’s ASN later?', answer: 'Not in place: Fortinet notes the VPN connection has to be recreated with AWS if the ASN changes.' },
  ],
  status: 'published',
  reviewIntervalDays: 90,
  reviewNotes: 'Written 13 Dec 2026 by build chat 2 (firewalls wave). From AWS’s Site-to-Site VPN getting-started and tunnel options pages, the CLI reference for create-customer-gateway, create-vpn-connection and the sample configuration, and Fortinet’s FortiOS 7.6 IKEv2-to-AWS example and AWS administration guide. Departures from Fortinet’s example: AES256/SHA2-256/DH14 pinned on both ends instead of AWS’s minimum, IKEv2 set explicitly, both tunnels in a zone, and LAN/VPC address objects instead of all-to-all policies. Not run here (no AWS CLI or FortiGate); the freshness check runs aws <command> help on the AWS lines. The AWS-takes-the-first-address convention and the describe-* query field names are from AWS’s wider docs; check them against the downloaded file and at the 90-day review.',
}
