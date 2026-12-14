/**
 * G3 (Google Cloud), guide 4: a custom-mode VPC with private subnets, Private Google Access, flow logs, Cloud NAT for
 * outbound internet and SSH only through IAP. Written under the label-to-source check (npm run guides:labels).
 * Sources checked 14 Dec 2026:
 * - Create and manage VPC networks: custom mode "better suited for most production use cases"; gcloud compute networks
 *   create NETWORK --subnet-mode=custom; subnets create --network --range --region --enable-private-ip-google-access.
 * - VPC firewall rules: implied deny ingress and implied allow egress; only the default network is pre-populated with
 *   default-allow-internal, default-allow-ssh (TCP 22 from 0.0.0.0/0), default-allow-rdp and default-allow-icmp.
 * - Use IAP for TCP forwarding: allow ingress from 35.235.240.0/20 (all IAP TCP forwarding addresses);
 *   firewall-rules create allow-ssh-ingress-from-iap --rules=tcp:22 --source-ranges=35.235.240.0/20; IAP-secured Tunnel
 *   User (roles/iap.tunnelResourceAccessor); gcloud compute ssh --tunnel-through-iap.
 * - Set up and manage Cloud NAT: a Cloud Router in the same region; routers nats create --router --region
 *   --nat-all-subnet-ip-ranges --auto-allocate-nat-external-ips; VMs without external IPs get internet access through
 *   NAT; logging is off by default.
 * - gcloud CLI 570.0.0 help: compute networks create, networks subnets create (--enable-flow-logs,
 *   --enable-private-ip-google-access), firewall-rules create (--network, --direction, --allow, --source-ranges),
 *   routers create (--network, --region), routers nats create, compute ssh --tunnel-through-iap, networks delete.
 * Not run here (no Google Cloud project); syntax checked with gcloud's own help.
 */
import type { GuideSeed } from '.'

const D = 'https://docs.cloud.google.com'
const S = {
  vpc: { title: 'Create and manage VPC networks', url: `${D}/vpc/docs/create-modify-vpc-networks` },
  firewalls: { title: 'VPC firewall rules', url: `${D}/firewall/docs/firewalls` },
  iap: { title: 'Use IAP for TCP forwarding', url: `${D}/iap/docs/using-tcp-forwarding` },
  nat: { title: 'Set up and manage Cloud NAT', url: `${D}/nat/docs/set-up-manage-network-address-translation` },
  gSubnets: { title: 'gcloud compute networks subnets create (reference)', url: `${D}/sdk/gcloud/reference/compute/networks/subnets/create` },
  gFirewall: { title: 'gcloud compute firewall-rules create (reference)', url: `${D}/sdk/gcloud/reference/compute/firewall-rules/create` },
  gRouters: { title: 'gcloud compute routers create (reference)', url: `${D}/sdk/gcloud/reference/compute/routers/create` },
}

export const gcpVpcPrivateSubnetsNat: GuideSeed = {
  slug: 'gcp-vpc-private-subnets-nat',
  title: 'Google Cloud VPC with private subnets, Cloud NAT and SSH through IAP',
  summary: 'Build a Google Cloud network you’d be happy to run production in: a custom-mode VPC instead of the default one, a private subnet with Private Google Access and flow logs, Cloud NAT so servers reach the internet without public IPs, and SSH allowed only through Identity-Aware Proxy.',
  outcome: 'By the end VMs in the subnet have no external IP addresses, reach the internet and Google APIs privately, and accept SSH only from IAP for people with IAP-secured Tunnel User.',
  inShort: 'Create a custom-mode VPC and a subnet with --enable-private-ip-google-access and --enable-flow-logs. Add one firewall rule allowing TCP 22 from IAP’s range 35.235.240.0/20, and nothing open to 0.0.0.0/0. Create a Cloud Router and a Cloud NAT gateway for the region. Give admins IAP-secured Tunnel User and connect with gcloud compute ssh --tunnel-through-iap.',
  keyPoints: [
    { point: 'Google says custom-mode VPCs are better suited to most production use; the default network opens SSH, RDP and ICMP to the whole internet.' },
    { point: 'New networks deny all incoming traffic until a firewall rule allows it.' },
    { point: 'IAP’s TCP forwarding comes from 35.235.240.0/20, so SSH needs no public IP and no rule open to 0.0.0.0/0.' },
    { point: 'Cloud NAT gives VMs without external IPs outbound internet access; its logging is off by default.' },
    { point: 'Private Google Access lets VMs without external IPs reach Google APIs.' },
  ],
  guideType: 'deploy',
  category: 'google-cloud',
  vendors: ['google'],
  product: 'Google Cloud VPC, Cloud NAT and IAP',
  difficulty: 'intermediate',
  timeMinutes: 40,
  costNote: 'The VPC and firewall rules are free; Cloud NAT, flow logs and data processing are charged',
  freeToTry: true,
  worksWith: 'Google Cloud VPC, gcloud CLI 570 (December 2026)',
  licences: 'A Google Cloud project with billing enabled.',
  roles: [{ role: 'Compute Network Admin and Compute Security Admin on the project (or Owner while you set it up)' }],
  prerequisites: [
    { item: 'A project ({{project}}) with the Compute Engine API enabled and billing linked.' },
    { item: 'An address range for the subnet ({{subnetRange}}) that doesn’t overlap any network you’ll connect.' },
    { item: 'The gcloud CLI signed in, with {{project}} as the default project.' },
  ],
  blastRadius: 'Creates a new VPC network in one project; nothing existing changes.',
  productionWarning: 'Don’t delete the default network until nothing uses it. Plan the subnet range first: changing it later means rebuilding.',
  sceneSlug: 'guide-gcp-vpc',
  variables: [
    { key: 'project', label: 'Project ID', default: 'contoso-prod-app', pattern: '^[a-z][a-z0-9-]{4,28}[a-z0-9]$' },
    { key: 'network', label: 'Network name', default: 'prod-vpc', pattern: '^[a-z][a-z0-9-]{0,61}[a-z0-9]$' },
    { key: 'region', label: 'Region', default: 'europe-west2', pattern: '^[a-z]+-[a-z]+\\d$' },
    { key: 'subnetRange', label: 'Subnet range', default: '10.10.0.0/20', pattern: '^(\\d{1,3}\\.){3}\\d{1,3}/(1[6-9]|2[0-9])$' },
  ],
  steps: [
    {
      key: 'network',
      title: 'Create a custom-mode VPC',
      diagramFocus: ['vpc'],
      why: 'Custom mode creates no subnets of its own, so you choose every range. Google says that suits most production use better than auto mode, and a new network starts with no permissive rules, unlike the default network.',
      cli: { tool: 'gcloud', code: 'gcloud compute networks create {{network}} --subnet-mode=custom' },
      watchOut: 'The default network allows SSH, RDP and ICMP from 0.0.0.0/0. Don’t build in it; remove it once nothing uses it.',
      verify: { shell: 'bash', code: 'gcloud compute networks describe {{network}} --format="value(subnetMode)"', expected: 'CUSTOM' },
      rollback: 'gcloud compute networks delete {{network}} (after its subnets, firewall rules and router are deleted).',
      sources: [S.vpc, S.firewalls],
    },
    {
      key: 'subnet',
      title: 'Add a private subnet with Private Google Access and flow logs',
      diagramFocus: ['subnet'],
      why: 'Private Google Access lets VMs with no external IP reach Google APIs such as Cloud Storage. Flow logs record connections for troubleshooting and security reviews.',
      cli: { tool: 'gcloud', code: 'gcloud compute networks subnets create {{network}}-{{region}} \\\n  --network={{network}} --region={{region}} --range={{subnetRange}} \\\n  --enable-private-ip-google-access --enable-flow-logs' },
      verify: { shell: 'bash', code: 'gcloud compute networks subnets describe {{network}}-{{region}} --region={{region}} \\\n  --format="value(ipCidrRange,privateIpGoogleAccess)"', expected: '{{subnetRange}} and True.' },
      rollback: 'gcloud compute networks subnets delete {{network}}-{{region}} --region={{region}}',
      sources: [S.vpc, S.gSubnets],
    },
    {
      key: 'iap-ssh',
      title: 'Allow SSH only from IAP',
      diagramFocus: ['iap', 'subnet'],
      why: 'New networks deny all ingress. One rule allowing TCP 22 from IAP’s TCP forwarding range lets admins in through Identity-Aware Proxy, which checks their Google identity, while the VMs stay without public IPs.',
      cli: { tool: 'gcloud', code: 'gcloud compute firewall-rules create {{network}}-allow-ssh-from-iap \\\n  --network={{network}} --direction=INGRESS --allow=tcp:22 \\\n  --source-ranges=35.235.240.0/20\ngcloud projects add-iam-policy-binding {{project}} \\\n  --member=group:ADMIN_GROUP@contoso.example --role=roles/iap.tunnelResourceAccessor' },
      watchOut: 'Don’t add any rule with source 0.0.0.0/0 for SSH or RDP. If you need RDP, allow TCP 3389 from 35.235.240.0/20 the same way.',
      verify: { shell: 'bash', code: 'gcloud compute ssh VM_NAME --zone=ZONE --tunnel-through-iap', expected: 'A shell on a VM with no external IP, for a member of the admin group.' },
      rollback: 'gcloud compute firewall-rules delete {{network}}-allow-ssh-from-iap',
      sources: [S.iap, S.firewalls, S.gFirewall],
    },
    {
      key: 'nat',
      title: 'Give the subnet outbound internet through Cloud NAT',
      diagramFocus: ['nat', 'subnet'],
      why: 'VMs without external IPs still need updates and package downloads. Cloud NAT, attached to a Cloud Router in the same region, gives them outbound internet access without accepting inbound connections.',
      cli: { tool: 'gcloud', code: 'gcloud compute routers create {{network}}-router --network={{network}} --region={{region}}\ngcloud compute routers nats create {{network}}-nat \\\n  --router={{network}}-router --region={{region}} \\\n  --nat-all-subnet-ip-ranges --auto-allocate-nat-external-ips' },
      watchOut: 'NAT logging is off by default; turn it on in the gateway’s settings if you need a record of outbound connections.',
      verify: { shell: 'bash', code: "gcloud compute ssh VM_NAME --zone=ZONE --tunnel-through-iap --command='curl -sI https://www.google.com | head -1'", expected: 'An HTTP status line from a VM with no external IP.' },
      rollback: 'gcloud compute routers nats delete {{network}}-nat --router={{network}}-router --region={{region}}, then delete the router.',
      sources: [S.nat, S.gRouters],
    },
  ],
  goodLooksLike: [
    { item: 'Workloads run in a custom-mode VPC, not the default network.' },
    { item: 'VMs have no external IP addresses.' },
    { item: 'The only SSH or RDP rules allow 35.235.240.0/20, and admins connect through IAP.' },
    { item: 'Outbound internet goes through Cloud NAT; Google APIs through Private Google Access.' },
    { item: 'Flow logs are on for the subnet.' },
  ],
  finalChecks: 'A VM with no external IP accepts SSH through IAP, reaches the internet through Cloud NAT, and no firewall rule allows 0.0.0.0/0 inbound.',
  teardown: 'Delete VMs in the subnet, then the NAT gateway, router, firewall rule and subnet, then the network.',
  related: {
    tools: ['cidr-subnet-planner', 'egress-cost-estimator'],
    walkthroughs: ['cloud-internet-to-private-vm', 'cloud-private-connectivity'],
    articles: ['subnet-planning-azure-aws-guide', 'overlapping-ip-ranges-vnet-vpc-peering'],
    cheatSheets: [],
    guides: ['aws-vpc-public-private-subnets-nat', 'gcp-iam-least-privilege', 'gcp-organization-folders-projects'],
  },
  nextSteps: [
    { label: 'How traffic reaches a private cloud VM', href: '/walkthroughs/cloud-internet-to-private-vm' },
    { label: 'CIDR and subnet planner', href: '/apps/cidr-subnet-planner' },
  ],
  faqs: [
    { question: 'Why not use the default network?', answer: 'Its pre-populated rules allow SSH, RDP and ICMP from 0.0.0.0/0, and Google says custom-mode networks suit most production use better.' },
    { question: 'Which IP range does IAP use?', answer: '35.235.240.0/20 for TCP forwarding; allow SSH or RDP from that range only.' },
    { question: 'Do VMs need public IPs to reach the internet?', answer: 'No. Cloud NAT gives VMs without external IPs outbound access, and Private Google Access covers Google APIs.' },
    { question: 'Is Cloud NAT logging on by default?', answer: 'No. Logging is off by default; turn it on if you need a record of outbound connections.' },
  ],
  status: 'published',
  reviewIntervalDays: 90,
  reviewNotes: 'Written 14 Dec 2026 by build chat 2 (G3, Google Cloud) under the label-to-source check. Commands checked against gcloud CLI 570.0.0 help, not run (no project here). The curl test in step 4 and the admin group placeholder are ours.',
}
