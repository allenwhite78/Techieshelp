import type { Scene } from '../types'

/**
 * No. 72 (handoff part 2 §3.3): an AWS VPC packet path. Public vs private subnets (a route to the internet gateway),
 * the internet gateway's one-to-one translation of public IPv4 addresses, stateful security groups (including a
 * security group as a source), stateless network ACLs with ephemeral ports, and a NAT gateway for outbound-only
 * access from a private subnet. Official AWS Architecture Icons; addresses are illustrative RFC 1918.
 */
const N = { w: 150, h: 104 }
export const awsVpcPacketPath: Scene = {
  slug: 'aws-vpc-packet-path',
  title: 'AWS VPC packet path',
  summary: 'Follow packets through an Amazon VPC: what makes a subnet public, how the internet gateway reaches a web server, security groups vs network ACLs, and how a NAT gateway lets private servers out but nothing in.',
  category: 'cloud-infrastructure',
  notation: 'aws',
  canvas: { w: 1200, h: 700 },
  groups: [
    { id: 'vpc', kind: 'aws:grp-vpc', label: 'VPC 10.0.0.0/16', x: 120, y: 150, w: 960, h: 530 },
    { id: 'pub', kind: 'aws:grp-public-subnet', label: 'Public subnet 10.0.1.0/24', x: 150, y: 310, w: 420, h: 340 },
    { id: 'priv', kind: 'aws:grp-private-subnet', label: 'Private subnet 10.0.2.0/24', x: 630, y: 310, w: 420, h: 340 },
  ],
  nodes: [
    { id: 'user', kind: 'aws:users', label: 'Customer', x: 120, y: 10, ...N },
    { id: 'net', kind: 'aws:internet', label: 'Internet', x: 525, y: 10, ...N },
    { id: 'igw', kind: 'aws:internet-gateway', label: 'Internet gateway', x: 525, y: 175, ...N },
    { id: 'web', kind: 'aws:ec2', label: 'Web server', sublabel: '10.0.1.10', x: 195, y: 370, ...N },
    { id: 'nat', kind: 'aws:nat-gateway', label: 'NAT gateway', sublabel: 'Elastic IP', x: 395, y: 370, ...N },
    { id: 'app', kind: 'aws:ec2', label: 'App server', sublabel: '10.0.2.20', x: 690, y: 370, ...N },
    { id: 'nacl', kind: 'aws:nacl', label: 'Network ACL', sublabel: 'private subnet', x: 880, y: 370, ...N },
  ],
  edges: [
    { id: 'u-n', from: 'user', to: 'net', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'n-i', from: 'net', to: 'igw', kind: 'net:flow', fromSide: 'bottom', toSide: 'top', route: 'straight' },
    { id: 'i-w', from: 'igw', to: 'web', kind: 'net:flow', fromSide: 'left', toSide: 'top' },
    { id: 'i-nat', from: 'igw', to: 'nat', kind: 'net:flow', fromSide: 'bottom', toSide: 'top', hidden: true },
    { id: 'w-a', from: 'web', to: 'app', kind: 'net:flow', fromSide: 'bottom', toSide: 'bottom', route: [[270, 610], [765, 610]], text: 'local route', hidden: true },
    { id: 'a-nat', from: 'app', to: 'nat', kind: 'net:flow', fromSide: 'left', toSide: 'right', route: 'straight', hidden: true },
  ],
  steps: [
    {
      id: 'public', title: 'What makes a subnet public',
      caption: 'A VPC is your private network in an AWS Region, split into subnets. A subnet is public only because its route table sends 0.0.0.0/0 to an internet gateway. The private subnet’s route table has no such route.',
      actions: [{ do: 'highlight', target: 'igw', colour: 'lime' }, { do: 'badge', target: 'web', text: '0.0.0.0/0 → igw', tone: 'ok', sticky: true, at: 800 }, { do: 'badge', target: 'app', text: 'No route to igw', tone: 'warn', sticky: true, at: 1400 }],
    },
    {
      id: 'inbound', title: 'In through the internet gateway',
      caption: 'The web server has a public IPv4 address, but the instance itself only knows 10.0.1.10. The internet gateway translates between the two, one to one, as packets enter and leave the VPC.',
      actions: [{ do: 'packet', edge: 'u-n', label: 'HTTPS' }, { do: 'packet', edge: 'n-i', label: 'to public IP', at: 900 }, { do: 'packet', edge: 'i-w', label: '→ 10.0.1.10', colour: 'lime', at: 1800 }],
    },
    {
      id: 'sg', title: 'Security groups are stateful',
      caption: 'The web server’s security group allows TCP 443 from anywhere. Security groups only have allow rules and are stateful: the reply is allowed back out automatically, without an outbound rule for it.',
      actions: [{ do: 'highlight', target: 'web', colour: 'cyan', pulse: true }, { do: 'badge', target: 'web', text: 'SG: allow 443', tone: 'ok', at: 600 }, { do: 'packet', edge: 'i-w', label: 'reply', reverse: true, at: 1200 }],
    },
    {
      id: 'tier', title: 'Web to app over the local route',
      caption: 'Every route table has a local route for the VPC range, so the web server reaches 10.0.2.20 directly. The app’s security group allows port 8080 only from the web server’s security group, not from an address range.',
      actions: [{ do: 'draw', edge: 'w-a' }, { do: 'packet', edge: 'w-a', label: 'TCP 8080', at: 400 }, { do: 'badge', target: 'app', text: 'SG: 8080 from web SG', tone: 'ok', at: 1600 }],
    },
    {
      id: 'nacl', title: 'Network ACLs are stateless',
      caption: 'A network ACL filters at the subnet edge. Rules are checked in number order and the first match wins, and it is stateless: replies need their own rule, usually for ephemeral ports 1024–65535.',
      actions: [{ do: 'highlight', target: 'nacl', colour: 'amber', pulse: true }, { do: 'badge', target: 'nacl', text: 'Allow replies 1024–65535', at: 800 }],
    },
    {
      id: 'nat', title: 'Out through a NAT gateway',
      caption: 'The app server needs updates from the internet. The private route table sends 0.0.0.0/0 to a NAT gateway in the public subnet, which swaps the source for its Elastic IP and sends the packet out through the internet gateway.',
      actions: [{ do: 'draw', edge: 'a-nat' }, { do: 'draw', edge: 'i-nat' }, { do: 'packet', edge: 'a-nat', label: 'updates', at: 400 }, { do: 'packet', edge: 'i-nat', label: 'from Elastic IP', reverse: true, colour: 'violet', at: 1300 }, { do: 'packet', edge: 'n-i', label: 'out', reverse: true, at: 2200 }],
    },
    {
      id: 'no-inbound', title: 'Nothing gets in through NAT',
      caption: 'Replies to the app’s own connections come back through the NAT gateway, but nobody on the internet can start a connection to the app server. That’s what keeps it private.',
      actions: [{ do: 'packet', edge: 'a-nat', label: 'reply', reverse: true, colour: 'lime' }, { do: 'badge', target: 'nat', text: 'Outbound only', tone: 'ok', at: 1000 }],
    },
    {
      id: 'resilience', title: 'Per zone, and per gigabyte',
      caption: 'A NAT gateway lives in one Availability Zone, so production VPCs use one per zone with matching route tables. NAT is charged per hour and per GB; S3 and DynamoDB traffic can use free gateway endpoints instead.',
      actions: [{ do: 'highlight', target: 'nat', colour: 'amber' }],
    },
  ],
  transcript: 'Amazon VPC behaviour as documented by AWS: route tables, internet gateways and public IPv4 translation, security groups (allow-only, stateful, can reference other security groups), network ACLs (numbered rules, first match, stateless, ephemeral ports) and NAT gateways (outbound only, one per Availability Zone). Explained in our own words with official AWS Architecture Icons; addresses are illustrative.',
  related: { tools: ['cidr-subnet-planner', 'firewall-rule-translator'], articles: ['firewall-rule-syntax-iptables-asa-nsg-aws', 'cloud-egress-costs-aws-azure'], walkthroughs: ['cloud-internet-to-private-vm', 'aws-privatelink-endpoints', 'azure-hub-spoke-packet-path'] },
}
