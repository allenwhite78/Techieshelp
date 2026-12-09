import type { Scene } from '../types'

/**
 * No. 97 (handoff part 2 §3.5): Google Cloud Shared VPC. A host project owns the VPC network, subnets, routes and
 * firewall rules; service projects are attached; service project admins get the Compute Network User role on
 * specific subnets; VMs from different projects share one network; one host per service project. ArchiMate (no
 * vendor icons); names are fictional and addresses illustrative RFC 1918.
 */
export const gcpSharedVpc: Scene = {
  slug: 'gcp-shared-vpc',
  title: 'Google Cloud Shared VPC',
  summary: 'How Google Cloud’s Shared VPC lets many projects use one centrally managed network: a host project with the subnets and firewall rules, attached service projects, subnet-level permissions, and VMs that talk privately.',
  category: 'cloud-infrastructure',
  notation: 'archimate',
  canvas: { w: 1200, h: 640 },
  groups: [
    { id: 'host', kind: 'archimate:grouping', label: 'Host project: net-host', x: 330, y: 20, w: 540, h: 600 },
    { id: 'svc1', kind: 'archimate:grouping', label: 'Service project: shop-prod', x: 20, y: 60, w: 280, h: 240, hidden: true },
    { id: 'svc2', kind: 'archimate:grouping', label: 'Service project: data-prod', x: 900, y: 60, w: 280, h: 240, hidden: true },
  ],
  nodes: [
    { id: 'vpc', kind: 'archimate:communication-network', label: 'VPC network: shared-vpc', x: 470, y: 70, w: 260, h: 80 },
    { id: 's-web', kind: 'archimate:communication-network', label: 'Subnet web', sublabel: '10.10.1.0/24, europe-west2', x: 360, y: 230, w: 220, h: 80 },
    { id: 's-data', kind: 'archimate:communication-network', label: 'Subnet data', sublabel: '10.10.2.0/24, europe-west2', x: 620, y: 230, w: 220, h: 80 },
    { id: 'fw', kind: 'archimate:system-software', label: 'Firewall rules and routes', x: 470, y: 400, w: 260, h: 80 },
    { id: 'netadm', kind: 'archimate:business-role', label: 'Network admins', x: 490, y: 520, w: 220, h: 70, hidden: true },
    { id: 'vm1', kind: 'archimate:device', label: 'VM: web-1', sublabel: '10.10.1.5', x: 60, y: 130, w: 200, h: 80, hidden: true },
    { id: 'vm2', kind: 'archimate:device', label: 'VM: etl-1', sublabel: '10.10.2.8', x: 940, y: 130, w: 200, h: 80, hidden: true },
    { id: 'team1', kind: 'archimate:business-role', label: 'Shop team', sublabel: 'Network User on subnet web', x: 40, y: 420, w: 240, h: 80, hidden: true },
  ],
  edges: [
    { id: 'v-w', from: 'vpc', to: 's-web', kind: 'archimate:composition', fromSide: 'bottom', toSide: 'top' },
    { id: 'v-d', from: 'vpc', to: 's-data', kind: 'archimate:composition', fromSide: 'bottom', toSide: 'top' },
    { id: 'fw-v', from: 'fw', to: 'vpc', kind: 'archimate:association', fromSide: 'right', toSide: 'right', route: [[860, 440], [860, 110]] },
    { id: 'adm-fw', from: 'netadm', to: 'fw', kind: 'archimate:assignment', fromSide: 'top', toSide: 'bottom', route: 'straight', hidden: true },
    { id: 'vm1-s', from: 'vm1', to: 's-web', kind: 'archimate:association', fromSide: 'right', toSide: 'left', text: 'uses', hidden: true },
    { id: 'vm2-s', from: 'vm2', to: 's-data', kind: 'archimate:association', fromSide: 'left', toSide: 'right', text: 'uses', hidden: true },
    { id: 't1-s', from: 'team1', to: 's-web', kind: 'archimate:assignment', fromSide: 'right', toSide: 'bottom', hidden: true },
    { id: 'vm1-vm2', from: 'vm1', to: 'vm2', kind: 'archimate:flow', fromSide: 'top', toSide: 'top', route: [[160, 8], [1040, 8]], text: 'internal IPs', hidden: true },
  ],
  steps: [
    {
      id: 'host', title: 'One network, owned by a host project',
      caption: 'In Shared VPC, one host project owns the VPC network: its subnets, routes and firewall rules. Contoso’s network team manages it in one place instead of every project building its own network.',
      actions: [{ do: 'highlight', target: ['vpc', 's-web', 's-data'], colour: 'violet' }],
    },
    {
      id: 'attach', title: 'Attach service projects',
      caption: 'Application projects are attached to the host as service projects. A service project can be attached to only one host, and a project can’t be both a host and a service project.',
      actions: [{ do: 'show', target: ['svc1', 'svc2'] }],
    },
    {
      id: 'grant', title: 'Permission per subnet',
      caption: 'The shop team gets the Compute Network User role on the web subnet only. They can place VMs and load balancers there, but can’t change the network, its routes or its firewall rules.',
      actions: [{ do: 'show', target: ['team1', 't1-s'] }, { do: 'packet', edge: 't1-s', label: 'Network User', at: 400 }],
    },
    {
      id: 'vms', title: 'VMs from different projects, one network',
      caption: 'The web VM is billed to shop-prod but its network interface is in the host project’s web subnet. The ETL VM in data-prod uses the data subnet the same way.',
      actions: [{ do: 'show', target: ['vm1', 'vm2', 'vm1-s', 'vm2-s'] }],
    },
    {
      id: 'talk', title: 'They talk on internal addresses',
      caption: 'Because both VMs are on the same VPC network, the web VM reaches the ETL VM on its internal IP, with no peering or VPN between projects, if a firewall rule allows it.',
      actions: [{ do: 'draw', edge: 'vm1-vm2' }, { do: 'packet', edge: 'vm1-vm2', label: '10.10.1.5 → 10.10.2.8', at: 400 }],
    },
    {
      id: 'firewall', title: 'Rules stay with the network team',
      caption: 'Firewall rules live in the host project, so the network team controls them. Rules can target service accounts or tags, such as allowing the web VMs’ service account to reach the ETL VMs on one port.',
      actions: [{ do: 'show', target: ['netadm', 'adm-fw'] }, { do: 'highlight', target: 'fw', colour: 'cyan', pulse: true, at: 400 }, { do: 'badge', target: 'fw', text: 'Allow web SA → etl:5432', tone: 'ok', at: 900 }],
    },
    {
      id: 'when', title: 'Shared VPC or peering?',
      caption: 'Shared VPC suits one organisation that wants central network control. VPC Network Peering joins networks that stay separately administered, such as with another company, but isn’t transitive.',
      actions: [{ do: 'highlight', target: 'host', colour: 'amber' }],
    },
  ],
  transcript: 'Google Cloud Shared VPC as documented by Google Cloud: host and service projects, one host per service project, the Compute Network User role granted at project or subnet level, VMs in service projects using host subnets, centrally managed routes and firewall rules (with service account and tag targets), and the comparison with VPC Network Peering. Drawn in ArchiMate rather than vendor icons; names are fictional.',
  related: { tools: ['cidr-subnet-planner', 'firewall-rule-translator', 'address-overlap-checker'], articles: ['firewall-rule-syntax-iptables-asa-nsg-aws'], walkthroughs: ['cloud-internet-to-private-vm', 'azure-hub-spoke-packet-path', 'aws-transit-gateway-hub'] },
}
