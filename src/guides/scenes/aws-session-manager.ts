import type { Scene } from '../../walkthroughs/types'

/** G3 core: Session Manager to a private EC2 instance. The agent connects out to Systems Manager (through NAT or VPC endpoints); the admin connects in through Systems Manager, never to the instance directly. AWS icons. */
const N = { w: 160, h: 104 }
export const awsSessionManagerScene: Scene = {
  slug: 'guide-aws-session-manager',
  title: 'Session Manager to a private EC2 instance',
  summary: 'An EC2 instance in a private subnet has no public IP, no key pair and no inbound rules. Its SSM Agent connects out to Systems Manager using the instance role, and an administrator opens a shell or a forwarded port through Systems Manager, with sessions logged to CloudWatch Logs.',
  category: 'cloud-infrastructure',
  notation: 'aws',
  canvas: { w: 1200, h: 560 },
  groups: [
    { id: 'vpc', kind: 'aws:grp-vpc', label: 'VPC {{vpcCidr}}', x: 600, y: 30, w: 580, h: 500 },
    { id: 'priv', kind: 'aws:grp-private-subnet', label: 'Private subnet', x: 630, y: 80, w: 520, h: 420 },
  ],
  nodes: [
    { id: 'you', kind: 'aws:users', label: 'You', sublabel: 'AWS CLI + plugin', x: 40, y: 220, ...N },
    { id: 'ssm', kind: 'aws:systems-manager', label: 'Systems Manager', sublabel: 'Session Manager', x: 320, y: 220, ...N, hidden: true },
    { id: 'logs', kind: 'aws:cloudwatch', label: 'Session logs', sublabel: '{{logGroup}}', x: 320, y: 410, ...N, hidden: true },
    { id: 'endpoints', kind: 'aws:vpc-endpoints', label: 'NAT or VPC endpoints', sublabel: 'ssm, ssmmessages, ec2messages', x: 660, y: 220, w: 190, h: 104, hidden: true },
    { id: 'ec2', kind: 'aws:ec2', label: '{{instanceName}}', sublabel: 'no key, no inbound rules', x: 940, y: 220, w: 180, h: 104, hidden: true },
    { id: 'role', kind: 'aws:role', label: '{{roleName}}', sublabel: 'AmazonSSMManagedInstanceCore', x: 940, y: 380, w: 180, h: 104 },
  ],
  edges: [
    { id: 'ec2-ep', from: 'ec2', to: 'endpoints', kind: 'net:flow', fromSide: 'left', toSide: 'right', route: 'straight', text: 'HTTPS out', hidden: true },
    { id: 'ep-ssm', from: 'endpoints', to: 'ssm', kind: 'net:flow', fromSide: 'left', toSide: 'right', route: 'straight', hidden: true },
    { id: 'you-ssm', from: 'you', to: 'ssm', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'start-session', hidden: true },
    { id: 'ssm-logs', from: 'ssm', to: 'logs', kind: 'net:flow', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
  ],
  steps: [
    { id: 'role', title: 'An instance role', caption: 'The instance role carries AmazonSSMManagedInstanceCore, which lets the SSM Agent register the instance with Systems Manager.', actions: [{ do: 'highlight', target: 'role' }] },
    { id: 'path', title: 'A way out to Systems Manager', caption: 'The agent only connects outwards over HTTPS, through a NAT gateway or the three Systems Manager interface endpoints.', actions: [{ do: 'show', target: ['endpoints', 'ssm', 'ep-ssm'] }] },
    { id: 'launch', title: 'No key, no open ports', caption: 'The instance launches with no key pair, IMDSv2 required and a security group with no inbound rules, then appears online as a managed node.', actions: [{ do: 'show', target: ['ec2', 'ec2-ep'] }, { do: 'packet', edge: 'ec2-ep', label: 'register', at: 500 }, { do: 'badge', target: 'ec2', text: 'Online', tone: 'ok', sticky: true, at: 1500 }] },
    { id: 'session', title: 'A session through Systems Manager', caption: 'You start a session with your AWS sign-in. Systems Manager joins it to the agent’s outbound channel; nothing connects to the instance directly.', actions: [{ do: 'show', target: 'you-ssm' }, { do: 'packet', edge: 'you-ssm', label: 'shell', at: 300 }, { do: 'packet', edge: 'ep-ssm', label: 'shell', reverse: true, at: 900 }] },
    { id: 'policy', title: 'Allowed by tag', caption: 'An IAM policy allows ssm:StartSession only on instances tagged SessionAccess = {{accessTag}}, so each team reaches its own servers.', actions: [{ do: 'badge', target: 'you', text: 'tag: {{accessTag}}', tone: 'ok', sticky: true }] },
    { id: 'logs', title: 'Every shell session logged', caption: 'Shell sessions are uploaded to CloudWatch Logs. Port-forwarding sessions are only tunnelled, so they aren’t logged.', actions: [{ do: 'show', target: ['logs', 'ssm-logs'] }, { do: 'packet', edge: 'ssm-logs', label: 'log', colour: 'amber', at: 500 }] },
  ],
  related: {},
}
