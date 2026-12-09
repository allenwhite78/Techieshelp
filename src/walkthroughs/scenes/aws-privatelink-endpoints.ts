import type { Scene } from '../types'

/**
 * No. 77 (handoff part 2 §3.3): AWS PrivateLink and VPC endpoints. Gateway endpoints (S3 and DynamoDB only, a
 * route-table entry, no charge), endpoint policies, interface endpoints (network interfaces powered by PrivateLink,
 * private DNS, security groups) and endpoint services behind a Network Load Balancer for your own or a partner's
 * service. Official AWS Architecture Icons; addresses are illustrative RFC 1918 and the partner is fictional.
 */
const N = { w: 150, h: 104 }
export const awsPrivatelinkEndpoints: Scene = {
  slug: 'aws-privatelink-endpoints',
  title: 'AWS PrivateLink and VPC endpoints',
  summary: 'How servers in a private subnet reach AWS services and partner APIs without the internet: gateway endpoints for S3, interface endpoints with private DNS, endpoint policies, and PrivateLink endpoint services.',
  category: 'cloud-infrastructure',
  notation: 'aws',
  canvas: { w: 1200, h: 700 },
  groups: [
    { id: 'vpc', kind: 'aws:grp-vpc', label: 'Your VPC 10.0.0.0/16', x: 20, y: 30, w: 640, h: 650 },
    { id: 'priv', kind: 'aws:grp-private-subnet', label: 'Private subnet 10.0.2.0/24 (no internet route)', x: 50, y: 80, w: 580, h: 570 },
    { id: 'partner', kind: 'aws:grp-account', label: 'Fabrikam’s account', x: 760, y: 450, w: 420, h: 230, hidden: true },
  ],
  nodes: [
    { id: 'app', kind: 'aws:ec2', label: 'App server', sublabel: '10.0.2.20', x: 90, y: 300, ...N },
    { id: 'gw', kind: 'aws:vpc-endpoints', label: 'Gateway endpoint: S3', x: 420, y: 120, ...N, hidden: true },
    { id: 'if', kind: 'aws:privatelink', label: 'Interface endpoint: Secrets Manager', sublabel: '10.0.2.15', x: 410, y: 300, w: 170, h: 120, hidden: true },
    { id: 'if2', kind: 'aws:privatelink', label: 'Interface endpoint: partner API', sublabel: '10.0.2.16', x: 410, y: 505, w: 170, h: 120, hidden: true },
    { id: 's3', kind: 'aws:s3', label: 'contoso-reports', x: 900, y: 120, ...N },
    { id: 'sm', kind: 'aws:secrets-manager', label: 'Secrets Manager', x: 900, y: 300, ...N },
    { id: 'nlb', kind: 'aws:elb', label: 'Network Load Balancer', x: 800, y: 515, ...N, hidden: true },
    { id: 'papi', kind: 'aws:ec2', label: 'Partner API', x: 990, y: 515, ...N, hidden: true },
  ],
  edges: [
    { id: 'a-gw', from: 'app', to: 'gw', kind: 'net:flow', fromSide: 'top', toSide: 'left', hidden: true },
    { id: 'gw-s3', from: 'gw', to: 's3', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'a-if', from: 'app', to: 'if', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'if-sm', from: 'if', to: 'sm', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'PrivateLink', hidden: true },
    { id: 'a-if2', from: 'app', to: 'if2', kind: 'net:flow', fromSide: 'bottom', toSide: 'left', hidden: true },
    { id: 'if2-n', from: 'if2', to: 'nlb', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'PrivateLink', hidden: true },
    { id: 'n-p', from: 'nlb', to: 'papi', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
  ],
  steps: [
    {
      id: 'problem', title: 'Private, but AWS APIs are public',
      caption: 'The app server has no route to the internet, yet it needs S3 and Secrets Manager, whose API endpoints are public. A NAT gateway would work but costs per GB and opens a path out. VPC endpoints keep the traffic on AWS’s network.',
      actions: [{ do: 'highlight', target: 'app', colour: 'amber' }],
    },
    {
      id: 'gateway', title: 'Gateway endpoints for S3 and DynamoDB',
      caption: 'A gateway endpoint adds a route to the subnet’s route table: S3’s address ranges (a prefix list) go to the endpoint. Only S3 and DynamoDB have gateway endpoints, and they cost nothing.',
      actions: [{ do: 'show', target: 'gw' }, { do: 'draw', edge: 'a-gw', at: 300 }, { do: 'draw', edge: 'gw-s3', at: 600 }, { do: 'packet', edge: 'a-gw', label: 'PUT report', at: 800 }, { do: 'packet', edge: 'gw-s3', at: 1500 }],
    },
    {
      id: 'policy', title: 'Endpoint policies limit what’s reachable',
      caption: 'An endpoint policy can allow only Contoso’s own buckets, so even a compromised server can’t copy data to someone else’s bucket through this endpoint.',
      actions: [{ do: 'badge', target: 'gw', text: 'Only contoso-* buckets', tone: 'ok' }],
    },
    {
      id: 'interface', title: 'Interface endpoints are network interfaces',
      caption: 'Most services use interface endpoints: a network interface with a private IP in your subnet, powered by AWS PrivateLink. A security group on it controls which servers can use it.',
      actions: [{ do: 'show', target: 'if' }, { do: 'draw', edge: 'a-if', at: 300 }, { do: 'draw', edge: 'if-sm', at: 600 }, { do: 'badge', target: 'if', text: 'SG: 443 from app', tone: 'ok', at: 1000 }],
    },
    {
      id: 'dns', title: 'Private DNS keeps code unchanged',
      caption: 'With private DNS on, the service’s normal name, secretsmanager.eu-west-2.amazonaws.com, resolves inside the VPC to 10.0.2.15. The SDK calls the usual name and the request goes through the endpoint.',
      actions: [{ do: 'packet', edge: 'a-if', label: 'GetSecretValue' }, { do: 'packet', edge: 'if-sm', label: 'private', colour: 'lime', at: 900 }, { do: 'packet', edge: 'a-if', label: 'secret', reverse: true, colour: 'lime', at: 1800 }],
    },
    {
      id: 'service', title: 'A partner’s service over PrivateLink',
      caption: 'Fabrikam publishes its API as an endpoint service behind a Network Load Balancer. Contoso creates an interface endpoint to it and Fabrikam accepts. No peering, and overlapping address ranges don’t matter.',
      actions: [{ do: 'show', target: ['partner', 'nlb', 'papi', 'if2'] }, { do: 'draw', edge: 'a-if2', at: 300 }, { do: 'draw', edge: 'if2-n', at: 500 }, { do: 'draw', edge: 'n-p', at: 700 }, { do: 'packet', edge: 'a-if2', label: 'request', at: 900 }, { do: 'packet', edge: 'if2-n', at: 1500 }, { do: 'packet', edge: 'n-p', at: 2000 }],
    },
    {
      id: 'one-way', title: 'One way only',
      caption: 'PrivateLink connections are started by the consumer. Fabrikam can answer Contoso’s requests but can’t open connections into Contoso’s VPC. Interface endpoints are charged per hour in each Availability Zone and per GB.',
      actions: [{ do: 'packet', edge: 'if2-n', label: 'no way in', reverse: true, colour: 'rose' }, { do: 'badge', target: 'if2', text: 'Consumer starts', tone: 'ok', at: 1000 }],
    },
  ],
  transcript: 'Amazon VPC endpoints and AWS PrivateLink as documented by AWS: gateway endpoints (Amazon S3 and DynamoDB, prefix-list routes, no charge), endpoint policies, interface endpoints (elastic network interfaces with private IPs, security groups, private DNS), and endpoint services behind a Network Load Balancer with connection acceptance, where only the consumer can start connections. Explained in our own words with official AWS Architecture Icons; Contoso and Fabrikam are fictional.',
  related: { tools: ['egress-cost-estimator', 'cidr-subnet-planner'], articles: ['cloud-egress-costs-aws-azure', 'dns-records-explained'], walkthroughs: ['aws-vpc-packet-path', 'private-endpoint-dns', 'cloud-private-connectivity'] },
}
