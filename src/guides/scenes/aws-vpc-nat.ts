import type { Scene } from '../../walkthroughs/types'

/** G3 core: an AWS VPC across two Availability Zones with public and private subnets, a NAT gateway per zone, an S3 gateway endpoint and flow logs. AWS icons. */
const N = { w: 150, h: 104 }
export const awsVpcNatScene: Scene = {
  slug: 'guide-aws-vpc-nat',
  title: 'A two-zone AWS VPC with NAT gateways',
  summary: 'Public subnets in two Availability Zones hold a NAT gateway each and route to the internet gateway. Servers in the private subnets reach the internet through the NAT gateway in their own zone and reach S3 through a free gateway endpoint, while flow logs record the traffic.',
  category: 'cloud-infrastructure',
  notation: 'aws',
  canvas: { w: 1200, h: 790 },
  groups: [
    { id: 'vpc', kind: 'aws:grp-vpc', label: '{{vpcName}}-vpc {{vpcCidr}}', x: 40, y: 150, w: 1120, h: 620 },
    { id: 'pubA', kind: 'aws:grp-public-subnet', label: 'Public {{pubA}} ({{azA}})', x: 70, y: 200, w: 500, h: 170, hidden: true },
    { id: 'pubB', kind: 'aws:grp-public-subnet', label: 'Public {{pubB}} ({{azB}})', x: 630, y: 200, w: 500, h: 170, hidden: true },
    { id: 'privA', kind: 'aws:grp-private-subnet', label: 'Private {{privA}} ({{azA}})', x: 70, y: 400, w: 500, h: 170, hidden: true },
    { id: 'privB', kind: 'aws:grp-private-subnet', label: 'Private {{privB}} ({{azB}})', x: 630, y: 400, w: 500, h: 170, hidden: true },
  ],
  nodes: [
    { id: 'net', kind: 'aws:internet', label: 'Internet', x: 140, y: 20, ...N },
    { id: 'igw', kind: 'aws:internet-gateway', label: 'Internet gateway', x: 525, y: 20, ...N, hidden: true },
    { id: 'flow', kind: 'aws:s3', label: 'Flow logs', sublabel: '{{flowBucket}}', x: 900, y: 20, w: 200, h: 104, hidden: true },
    { id: 'natA', kind: 'aws:nat-gateway', label: 'NAT gateway A', sublabel: 'Elastic IP', x: 245, y: 235, ...N, hidden: true },
    { id: 'natB', kind: 'aws:nat-gateway', label: 'NAT gateway B', sublabel: 'Elastic IP', x: 805, y: 235, ...N, hidden: true },
    { id: 'srvA', kind: 'aws:ec2', label: 'App server', sublabel: 'no public IP', x: 245, y: 435, ...N, hidden: true },
    { id: 'srvB', kind: 'aws:ec2', label: 'App server', sublabel: 'no public IP', x: 805, y: 435, ...N, hidden: true },
    { id: 's3ep', kind: 'aws:vpc-endpoints', label: 'S3 gateway endpoint', sublabel: 'free', x: 500, y: 630, w: 200, h: 104, hidden: true },
  ],
  edges: [
    { id: 'net-igw', from: 'net', to: 'igw', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'igw-natA', from: 'igw', to: 'natA', kind: 'net:flow', fromSide: 'bottom', toSide: 'top', hidden: true },
    { id: 'igw-natB', from: 'igw', to: 'natB', kind: 'net:flow', fromSide: 'bottom', toSide: 'top', hidden: true },
    { id: 'srvA-natA', from: 'srvA', to: 'natA', kind: 'net:flow', fromSide: 'top', toSide: 'bottom', route: 'straight', text: '0.0.0.0/0', hidden: true },
    { id: 'srvB-natB', from: 'srvB', to: 'natB', kind: 'net:flow', fromSide: 'top', toSide: 'bottom', route: 'straight', text: '0.0.0.0/0', hidden: true },
    { id: 'srvA-s3', from: 'srvA', to: 's3ep', kind: 'net:flow', fromSide: 'bottom', toSide: 'left', hidden: true },
    { id: 'srvB-s3', from: 'srvB', to: 's3ep', kind: 'net:flow', fromSide: 'bottom', toSide: 'right', hidden: true },
  ],
  steps: [
    { id: 'vpc', title: 'One VPC, one address plan', caption: 'The VPC holds {{vpcCidr}}, chosen so it never overlaps an office, another VPC or an Azure VNet it might connect to.', actions: [{ do: 'highlight', target: 'vpc' }] },
    { id: 'subnets', title: 'Two zones, public and private', caption: 'Each Availability Zone gets a small public subnet for NAT gateways and load balancers, and a larger private subnet for servers.', actions: [{ do: 'show', target: ['pubA', 'pubB', 'privA', 'privB'] }] },
    { id: 'igw', title: 'What makes a subnet public', caption: 'The public subnets’ route table sends 0.0.0.0/0 to the internet gateway. That route, and nothing else, makes them public.', actions: [{ do: 'show', target: ['igw', 'net-igw'] }, { do: 'packet', edge: 'net-igw', label: '0.0.0.0/0', at: 500 }] },
    { id: 'nat', title: 'A NAT gateway per zone', caption: 'Each public subnet holds a NAT gateway with an Elastic IP. Private servers can start connections out; nothing outside can start one in.', actions: [{ do: 'show', target: ['natA', 'natB', 'igw-natA', 'igw-natB'] }] },
    { id: 'routes', title: 'Same-zone routing', caption: 'Each private subnet routes 0.0.0.0/0 to the NAT gateway in its own zone, so losing one zone doesn’t cut the other off.', actions: [{ do: 'show', target: ['srvA', 'srvB', 'srvA-natA', 'srvB-natB'] }, { do: 'packet', edge: 'srvA-natA', label: 'updates', at: 500 }, { do: 'packet', edge: 'srvB-natB', label: 'updates', at: 500 }] },
    { id: 's3', title: 'S3 without the NAT charge', caption: 'A free S3 gateway endpoint on the private route tables sends S3 traffic straight to S3, skipping the NAT gateway’s per-GB charge.', actions: [{ do: 'show', target: ['s3ep', 'srvA-s3', 'srvB-s3'] }, { do: 'packet', edge: 'srvA-s3', label: 'backup', colour: 'lime', at: 500 }] },
    { id: 'logs', title: 'Recorded and locked down', caption: 'Flow logs record every accepted and rejected connection to S3, and the default security group has no rules, so a forgotten choice fails closed.', actions: [{ do: 'show', target: 'flow' }, { do: 'badge', target: 'flow', text: 'All traffic', tone: 'ok', sticky: true, at: 400 }] },
  ],
  related: {},
}
