import { comparisonScene, type PaneDef } from '../comparison'
import type { Action } from '../types'

/**
 * X2 (handoff part 2 §3.1): a request from the internet to a VM with no public IP, in four clouds. ArchiMate with
 * real product names: the internet is a Communication Network, entry points and load balancers are Nodes, firewall
 * rules are Constraints. Checked against AWS VPC/ELB, Azure Application Gateway/NSG, Google Cloud load balancing
 * and VPC firewall, and OCI networking documentation (see the transcript). Names are fictional.
 */
const B = { w: 170, h: 56 }
type P = { entry: string; lb: string; rule: string; rule2?: string; vm: string; nat: string }
const pane = (o: P): PaneDef => ({
  nodes: [
    { id: 'internet', kind: 'archimate:communication-network', label: 'Internet', x: 10, y: 20, ...B },
    { id: 'entry', kind: 'archimate:node', label: o.entry, x: 215, y: 20, ...B, hidden: true },
    { id: 'lb', kind: 'archimate:node', label: o.lb, x: 420, y: 20, ...B, hidden: true },
    { id: 'rule', kind: 'archimate:constraint', label: o.rule, x: 215, y: 135, ...B, hidden: true },
    ...(o.rule2 ? [{ id: 'rule2', kind: 'archimate:constraint' as const, label: o.rule2, x: 215, y: 250, ...B, hidden: true, diff: true }] : []),
    { id: 'vm', kind: 'archimate:node', label: o.vm, x: 420, y: 250, ...B },
    { id: 'nat', kind: 'archimate:node', label: o.nat, x: 10, y: 250, ...B, hidden: true },
  ],
  edges: [
    { id: 'e-in', from: 'internet', to: 'entry', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'e-lb', from: 'entry', to: 'lb', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'e-vm', from: 'lb', to: 'vm', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
    { id: 'e-rule', from: 'rule', to: 'vm', kind: 'archimate:association', fromSide: 'right', toSide: 'top', offset: [0, -45], hidden: true },
    ...(o.rule2 ? [{ id: 'e-rule2', from: 'rule2', to: 'vm', kind: 'archimate:association' as const, fromSide: 'right' as const, toSide: 'left' as const, route: 'straight' as const, hidden: true }] : []),
    { id: 'e-nat', from: 'vm', to: 'nat', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'bottom', route: [[505, 336], [95, 336]], hidden: true },
    { id: 'e-out', from: 'nat', to: 'internet', kind: 'archimate:flow', fromSide: 'top', toSide: 'bottom', route: 'straight', hidden: true },
  ],
})

const goal: Action[] = [{ do: 'highlight', target: 'vm' }, { do: 'badge', target: 'vm', text: 'No public IP', tone: 'warn', at: 300 }]
const entry: Action[] = [{ do: 'show', target: 'entry' }, { do: 'draw', edge: 'e-in', at: 300 }, { do: 'packet', edge: 'e-in', label: 'HTTPS', at: 900 }]
const lb: Action[] = [{ do: 'show', target: 'lb' }, { do: 'draw', edge: 'e-lb', at: 300 }, { do: 'packet', edge: 'e-lb', label: 'HTTPS', at: 800 }, { do: 'draw', edge: 'e-vm', at: 1700 }, { do: 'packet', edge: 'e-vm', label: 'to backend', at: 2100 }]
const filter = (two: boolean): Action[] => [
  { do: 'show', target: two ? ['rule', 'rule2'] : 'rule' },
  { do: 'draw', edge: 'e-rule', at: 300 },
  ...(two ? [{ do: 'draw' as const, edge: 'e-rule2', at: 300 }] : []),
  { do: 'highlight', target: two ? ['rule', 'rule2'] : 'rule', colour: 'amber', at: 800 },
  { do: 'badge', target: 'rule', text: 'Allow 443 from the LB', tone: 'ok', at: 1100 },
]
const reply: Action[] = [
  { do: 'packet', edge: 'e-vm', label: 'reply', colour: 'lime', reverse: true },
  { do: 'packet', edge: 'e-lb', label: 'reply', colour: 'lime', reverse: true, at: 1000 },
  { do: 'packet', edge: 'e-in', label: 'reply', colour: 'lime', reverse: true, at: 2000 },
]
const outbound: Action[] = [{ do: 'show', target: 'nat' }, { do: 'draw', edge: 'e-nat', at: 300 }, { do: 'draw', edge: 'e-out', at: 300 }, { do: 'packet', edge: 'e-nat', label: 'updates', colour: 'violet', at: 900 }, { do: 'packet', edge: 'e-out', label: 'NAT', colour: 'violet', at: 2000 }]
const four = <T,>(a: T, b: T = a, c: T = a, d: T = a) => ({ aws: a, azure: b, gcp: c, oci: d })

export const cloudInternetToPrivateVm = comparisonScene({
  slug: 'cloud-internet-to-private-vm',
  title: 'From the internet to a private VM: AWS, Azure, Google Cloud and OCI compared',
  summary: 'How a web request reaches a virtual machine with no public IP address in each of the four big clouds: the way in, the load balancer, the firewall rules, the reply, and outbound traffic through NAT.',
  category: 'cloud-infrastructure',
  panes: {
    aws: pane({ entry: 'Internet gateway', lb: 'Application Load Balancer', rule: 'Security group', rule2: 'Network ACL', vm: 'EC2 instance', nat: 'NAT gateway' }),
    azure: pane({ entry: 'Public IP address', lb: 'Application Gateway', rule: 'Network security group', vm: 'Virtual machine', nat: 'Azure NAT Gateway' }),
    gcp: pane({ entry: 'Forwarding rule (global IP)', lb: 'External Application Load Balancer', rule: 'VPC firewall rule', vm: 'Compute Engine VM', nat: 'Cloud NAT' }),
    oci: pane({ entry: 'Internet gateway', lb: 'Load balancer (public)', rule: 'Network security group', rule2: 'Security list', vm: 'Compute instance', nat: 'NAT gateway' }),
  },
  steps: [
    {
      id: 'goal', title: 'A VM nobody can reach directly',
      caption: 'Someone on the internet opens https://shop.example.com. The web server is a VM in a private subnet with no public IP address, which is good practice. So how does the request get to it, and how does the reply get back?',
      lines: { aws: 'EC2 instance in a private subnet: no route to the internet gateway.', azure: 'VM with no public IP; only private addresses in the virtual network.', gcp: 'VM with no external IP address.', oci: 'Instance in a private subnet: it can’t have a public IP.' },
      actions: four(goal),
    },
    {
      id: 'entry', title: 'The way in',
      caption: 'Each cloud needs a public address and a way from the internet into the network. AWS and OCI make you attach an internet gateway; Azure and Google Cloud route public traffic in for you once a resource has a public IP.',
      lines: { aws: 'An internet gateway on the VPC; public subnets route 0.0.0.0/0 to it.', azure: 'No gateway to create: a public IP on the front end is reachable straight away.', gcp: 'A global anycast IP on a forwarding rule; Google’s edge takes the connection.', oci: 'An internet gateway on the VCN; the public subnet’s route table points to it.' },
      actions: four(entry),
    },
    {
      id: 'lb', title: 'The load balancer picks a backend',
      caption: 'A load balancer receives the request, usually ends the TLS session, and sends it on to a healthy backend over the private network. That is why the VM never needs a public address of its own.',
      lines: { aws: 'An ALB across at least two Availability Zones forwards to a target group.', azure: 'Application Gateway, in its own dedicated subnet, forwards to a backend pool.', gcp: 'The proxy forwards to a backend service, such as a managed instance group.', oci: 'A public load balancer in a public subnet forwards to a backend set.' },
      actions: four(lb),
    },
    {
      id: 'filter', title: 'Firewall rules at the VM',
      caption: 'Before the packet reaches the VM, the cloud’s firewall rules must allow it. Allow only what the load balancer sends, not the whole internet. AWS and OCI also have rules on the subnet itself: turn on Differences to see them.',
      lines: { aws: 'The instance’s security group allows 443 from the ALB’s security group. Network ACLs also apply at the subnet.', azure: 'An NSG on the subnet or NIC allows 443 from the Application Gateway subnet.', gcp: 'A firewall rule allows the load balancer ranges 35.191.0.0/16 and 130.211.0.0/22.', oci: 'Security lists (subnet) and NSGs (VNIC) both apply; any rule in either can allow it.' },
      actions: { aws: filter(true), azure: filter(false), gcp: filter(false), oci: filter(true) },
    },
    {
      id: 'reply', title: 'The reply goes back the same way',
      caption: 'The reply goes back through the load balancer, not straight to the user. Most of these firewalls are stateful: they remember the connection, so you don’t need a rule for the reply. Stateless rules are the exception.',
      lines: { aws: 'Security groups are stateful. Network ACLs aren’t, so they must allow the reply ports too.', azure: 'NSGs are stateful: the reply is allowed automatically.', gcp: 'VPC firewall rules are stateful: the reply is allowed automatically.', oci: 'Rules are stateful by default; stateless rules need a rule for the reply.' },
      actions: four(reply),
    },
    {
      id: 'outbound', title: 'Going out: NAT',
      caption: 'The VM still needs to reach the internet for updates, without anyone being able to connect in. A NAT service gives private VMs outbound access through a shared public address.',
      lines: { aws: 'A NAT gateway in a public subnet; the private route table sends 0.0.0.0/0 to it.', azure: 'Azure NAT Gateway attached to the VM’s subnet.', gcp: 'Cloud NAT, configured on a Cloud Router.', oci: 'A NAT gateway on the VCN; the private subnet’s route table points to it.' },
      actions: four(outbound),
    },
  ],
  transcript: 'Checked against Amazon VPC (internet gateways, security groups, network ACLs, NAT gateways) and Elastic Load Balancing; Azure Application Gateway, network security groups and NAT Gateway; Google Cloud external Application Load Balancer, VPC firewall rules and Cloud NAT; and OCI internet gateways, security lists, network security groups, load balancers and NAT gateways documentation, December 2026.',
  related: { walkthroughs: ['cloud-resource-hierarchy', 'azure-hub-spoke-packet-path', 'load-balancer-backend-choice', 'nat-port-forwarding'] },
})
