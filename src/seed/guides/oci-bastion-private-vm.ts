/**
 * G3 (OCI), guide 4: a VCN with a private subnet and OCI Bastion managed SSH sessions to a VM with no public IP.
 * Written under the label-to-source check (npm run guides:labels).
 * Sources checked 14 Dec 2026:
 * - Virtual Networking Wizards: Networking > Overview > Start VCN wizard > Create VCN with Internet Connectivity;
 *   creates internet, NAT and service gateways, a public subnet and a private subnet (instances there can't have
 *   public IPs).
 * - Bastion Overview: managed SSH needs OpenSSH, Oracle Cloud Agent and the Bastion plugin (not enabled by default);
 *   port forwarding sessions don't; Windows isn't supported for managed SSH; bastions don't incur costs.
 * - Managing Plugins with Oracle Cloud Agent: Compute > Instances > instance > Oracle Cloud Agent tab > toggle;
 *   up to 10 minutes to take effect.
 * - Creating a Bastion: Bastions list page > Create bastion; name (alphanumeric); target VCN and subnet; CIDR block
 *   allowlist (up to 20); Maximum session time-to-live 30–180 minutes; CLI oci bastion bastion create --bastion-type
 *   Standard --compartment-id --target-subnet-id.
 * - Connecting to Sessions in Bastion: Allowing Network Access From the Bastion (Private endpoint IP address, Target
 *   subnet, Add Ingress Rules, Source CIDR <ip>/32, IP Protocol TCP, Destination Port Range 22); admin policy
 *   (manage bastion-family, manage virtual-network-family, read instance-family, read instance-agent-plugins,
 *   inspect work-requests).
 * - Bastion IAM Policies: user policy (use bastion, read instances, read vcn, manage bastion-session, read subnets,
 *   read instance-agent-plugins, read vnic-attachments, read vnics), and the per-host/per-username condition.
 * - Creating a Managed SSH Session: Sessions > Create session > Managed SSH session; Username (opc); Compute instance;
 *   Add SSH key; CLI oci bastion session create-managed-ssh --bastion-id.
 * - Connecting to a Managed SSH Session: Actions menu > Copy SSH command; replace <privateKey>.
 * - Problems Connecting to a Session: an IP not in the allowlist gets "Connection ... closed by remote host".
 * Not run here (no OCI tenancy; OCI CLI not installable here); CI checks every oci command against its help.
 */
import type { GuideSeed } from '.'

const D = 'https://docs.oracle.com/en-us/iaas/Content'
const CLI = 'https://docs.oracle.com/en-us/iaas/tools/oci-cli/latest/oci_cli_docs/cmdref'
const S = {
  wizard: { title: 'Virtual Networking Wizards', url: `${D}/Network/Tasks/quickstartnetworking.htm` },
  overview: { title: 'Bastion Overview', url: `${D}/Bastion/Concepts/bastionoverview.htm` },
  plugins: { title: 'Managing Plugins with Oracle Cloud Agent', url: `${D}/Compute/Tasks/manage-plugins.htm` },
  create: { title: 'Creating a Bastion', url: `${D}/Bastion/Tasks/create-bastion.htm` },
  connecting: { title: 'Connecting to Sessions in Bastion', url: `${D}/Bastion/Tasks/connectingtosessions.htm` },
  policies: { title: 'Bastion IAM Policies', url: `${D}/Bastion/Reference/bastionpolicyreference.htm` },
  session: { title: 'Creating a Managed SSH Session', url: `${D}/Bastion/Tasks/create-session-managed-ssh.htm` },
  connect: { title: 'Connecting to a Managed SSH Session', url: `${D}/Bastion/Tasks/connect-managed-ssh.htm` },
  trouble: { title: 'Problems Connecting to a Session', url: `${D}/Bastion/Tasks/troubleshooting_connect_session_failed.htm` },
  launch: { title: 'Creating an Instance', url: `${D}/Compute/Tasks/launchinginstance.htm` },
  cBastion: { title: 'oci bastion bastion create (reference)', url: `${CLI}/bastion/bastion/create.html` },
  cSession: { title: 'oci bastion session create-managed-ssh (reference)', url: `${CLI}/bastion/session/create-managed-ssh.html` },
}

export const ociBastionPrivateVm: GuideSeed = {
  slug: 'oci-bastion-private-vm',
  title: 'OCI Bastion: SSH to a private VM with no public IP address',
  summary: 'Reach Oracle Cloud Infrastructure servers that have no public IP address, without running a jump host. Build a VCN with a private subnet, enable the Bastion plugin on the VM, allow only the bastion’s address on port 22, create a bastion that accepts connections from your IP, and connect through short-lived managed SSH sessions.',
  outcome: 'By the end a VM in a private subnet has no public IP and no internet-facing SSH, and admins reach it through time-limited Bastion sessions from allowed addresses, with access granted by IAM policy.',
  inShort: 'Run the VCN wizard (Create VCN with Internet Connectivity) to get a private subnet with NAT and service gateways. Create the VM in the private subnet and turn on the Bastion plugin in its Oracle Cloud Agent tab. Create a bastion on the private subnet with your IP in the CIDR block allowlist, add an ingress rule from the bastion’s private endpoint IP to port 22, then create a managed SSH session and use its Copy SSH command.',
  keyPoints: [
    { point: 'OCI Bastion has service limits but no cost, and replaces a jump host you’d have to patch.' },
    { point: 'Managed SSH sessions need OpenSSH, Oracle Cloud Agent and the Bastion plugin, which isn’t enabled by default.' },
    { point: 'Sessions last between 30 and 180 minutes, and a bastion accepts connections only from its CIDR block allowlist.' },
    { point: 'The target subnet needs one ingress rule: TCP 22 from the bastion’s private endpoint IP.' },
    { point: 'Policies can limit a group to one host and one OS username.' },
  ],
  guideType: 'deploy',
  category: 'oci',
  vendors: ['oracle'],
  product: 'OCI Bastion',
  difficulty: 'intermediate',
  timeMinutes: 45,
  costNote: 'Bastion has no charge; the VM can be Always Free',
  freeToTry: true,
  worksWith: 'Oracle Linux platform images with Oracle Cloud Agent, OCI CLI 3 (December 2026)',
  licences: 'None beyond an OCI account.',
  roles: [{ role: 'A group allowed to manage bastion-family and virtual-network-family, and read instance-family and instance-agent-plugins' }],
  prerequisites: [
    { item: 'A compartment ({{compartment}}, OCID {{compartmentOcid}}) and the group that will use the bastion ({{bastionGroup}}).' },
    { item: 'An SSH key pair; you upload only the .pub file (the OCI Always Free VM guide shows how to make one).' },
    { item: 'Your public IP address ({{myIp}}).' },
  ],
  blastRadius: 'A new VCN, VM, bastion and policy in one compartment. Nothing existing changes.',
  productionWarning: 'If you move an existing server behind a bastion, test a session before removing its public IP or internet-facing SSH rule.',
  sceneSlug: 'guide-oci-bastion',
  variables: [
    { key: 'compartment', label: 'Compartment name', default: 'contoso-prod', pattern: '^[A-Za-z0-9._:-]{1,100}$' },
    { key: 'compartmentOcid', label: 'Compartment OCID', default: 'ocid1.compartment.oc1..exampleuniqueid', pattern: '^ocid1\\.compartment\\.' },
    { key: 'vcnName', label: 'VCN name', default: 'contoso-prod-vcn', pattern: '^[A-Za-z0-9._-]{1,100}$' },
    { key: 'bastionName', label: 'Bastion name (letters and numbers)', default: 'contosoprodbastion', pattern: '^[A-Za-z0-9]{1,100}$' },
    { key: 'myIp', label: 'Your public IP address', default: '203.0.113.10', pattern: '^\\d{1,3}(\\.\\d{1,3}){3}$' },
    { key: 'bastionGroup', label: 'Bastion users group', default: 'contoso-server-admins', pattern: '^[A-Za-z0-9._/-]+$' },
  ],
  steps: [
    {
      key: 'vcn',
      title: 'Create the VCN with a private subnet',
      diagramFocus: ['vcn', 'private'],
      why: 'The wizard creates the VCN, a public and a private subnet, and internet, NAT and service gateways. Instances in the private subnet can’t have public IP addresses, and the gateways give them outbound access and a route to Oracle services, which Bastion sessions need.',
      portal: {
        breadcrumb: [{ item: 'Networking' }, { item: 'Overview' }, { item: 'Start VCN wizard' }],
        settings: [
          { setting: 'Wizard', value: 'Create VCN with Internet Connectivity' },
          { setting: 'Name / Compartment', value: '{{vcnName}} / {{compartment}}' },
        ],
      },
      verify: { expected: 'The VCN has a public and a private subnet, and an internet gateway, NAT gateway and service gateway.' },
      rollback: 'Delete the VCN with its Delete All option once nothing is in it.',
      sources: [S.wizard, S.overview],
    },
    {
      key: 'vm',
      title: 'Create the VM in the private subnet and enable the Bastion plugin',
      diagramFocus: ['vm', 'private'],
      why: 'Managed SSH sessions are brokered by Oracle Cloud Agent’s Bastion plugin on the VM. It’s off by default, and a change takes up to 10 minutes to apply.',
      portal: {
        breadcrumb: [{ item: 'Compute' }, { item: 'Instances' }, { item: 'Create instance' }],
        settings: [
          { setting: 'Primary VNIC', value: 'Select existing virtual cloud network: {{vcnName}}, its private subnet' },
          { setting: 'Add SSH keys', value: 'Upload public key files (.pub)' },
          { setting: 'After creation: Oracle Cloud Agent tab', value: 'Bastion: Enabled' },
        ],
      },
      watchOut: 'Managed SSH needs a Linux VM with OpenSSH; for Windows, Oracle points to port forwarding sessions instead.',
      verify: { expected: 'The VM is Running with only a private IP address, and the Oracle Cloud Agent tab shows the Bastion plugin enabled.' },
      rollback: 'Toggle the plugin off, or terminate the VM.',
      sources: [S.launch, S.plugins, S.overview],
    },
    {
      key: 'bastion',
      title: 'Create the bastion with your IP in the allowlist',
      diagramFocus: ['bastion'],
      why: 'The bastion sits on the target subnet and only accepts SSH from the CIDR blocks you list. Keeping the maximum session time short limits how long a forgotten session stays usable.',
      portal: {
        breadcrumb: [{ item: 'Bastions list page' }, { item: 'Create bastion' }],
        settings: [
          { setting: 'Name', value: '{{bastionName}}' },
          { setting: 'Target VCN / Target subnet', value: '{{vcnName}} / its private subnet' },
          { setting: 'CIDR block allowlist', value: '{{myIp}}/32' },
          { setting: 'Maximum session time-to-live', value: '60 minutes (30–180 allowed)' },
        ],
      },
      cli: { tool: 'oci', code: 'oci bastion bastion create --bastion-type Standard \\\n  --compartment-id {{compartmentOcid}} \\\n  --target-subnet-id ocid1.subnet.oc1..PRIVATE_SUBNET \\\n  --name {{bastionName}} \\\n  --client-cidr-list \'["{{myIp}}/32"]\' \\\n  --max-session-ttl 3600' },
      watchOut: 'If your IP changes, connections are closed by the remote host; add the new address to the allowlist.',
      verify: { expected: 'The bastion is Active and its details show a Private endpoint IP address.' },
      rollback: 'Delete the bastion.',
      sources: [S.create, S.trouble, S.cBastion],
    },
    {
      key: 'ingress',
      title: 'Allow only the bastion on port 22',
      diagramFocus: ['private', 'bastion'],
      why: 'The VM’s subnet has to accept SSH from the bastion. Oracle’s steps use the bastion’s private endpoint IP as a /32, so nothing else in the VCN gains SSH.',
      portal: {
        breadcrumb: [{ item: '{{bastionName}}' }, { item: 'Target subnet' }, { item: 'Security list' }, { item: 'Add Ingress Rules' }],
        settings: [
          { setting: 'Source CIDR', value: 'The bastion’s Private endpoint IP address, as /32' },
          { setting: 'IP Protocol', value: 'TCP' },
          { setting: 'Destination Port Range', value: '22' },
        ],
      },
      verify: { expected: 'The private subnet’s security list has an ingress rule for TCP 22 from the bastion’s IP.' },
      rollback: 'Remove the ingress rule.',
      sources: [S.connecting],
    },
    {
      key: 'policy',
      title: 'Give admins session access, and nothing more',
      diagramFocus: ['admins'],
      why: 'People who only connect need to use the bastion and manage their own sessions, and read enough about instances and networks to pick a target. Oracle’s policy reference gives the exact set; a condition can narrow sessions to one host and one OS user.',
      portal: {
        breadcrumb: [{ item: 'Identity & Security' }, { item: 'Identity' }, { item: 'Policies' }],
        settings: [{ setting: 'Create Policy', value: 'In the tenancy, Show manual editor, the statements below' }],
      },
      cli: { tool: 'other', code: 'Allow group {{bastionGroup}} to use bastion in compartment {{compartment}}\nAllow group {{bastionGroup}} to manage bastion-session in compartment {{compartment}}\nAllow group {{bastionGroup}} to read instances in compartment {{compartment}}\nAllow group {{bastionGroup}} to read vcn in compartment {{compartment}}\nAllow group {{bastionGroup}} to read subnets in compartment {{compartment}}\nAllow group {{bastionGroup}} to read instance-agent-plugins in compartment {{compartment}}\nAllow group {{bastionGroup}} to read vnic-attachments in compartment {{compartment}}\nAllow group {{bastionGroup}} to read vnics in compartment {{compartment}}' },
      watchOut: 'This assumes the VCN, VM and bastion are all in {{compartment}}, as Oracle’s example does.',
      verify: { expected: 'A member of {{bastionGroup}} can create a session but can’t delete the bastion.' },
      rollback: 'Delete the policy.',
      sources: [S.policies],
    },
    {
      key: 'session',
      title: 'Create a managed SSH session and connect',
      diagramFocus: ['admins', 'bastion', 'vm'],
      why: 'Each session carries your public key to the bastion and the VM for a limited time. The Console gives you the full SSH command; you only fill in your private key path.',
      portal: {
        breadcrumb: [{ item: '{{bastionName}}' }, { item: 'Sessions' }, { item: 'Create session' }],
        settings: [
          { setting: 'Session type', value: 'Managed SSH session' },
          { setting: 'Username', value: 'opc' },
          { setting: 'Compute instance', value: 'The private VM' },
          { setting: 'Add SSH key', value: 'Your .pub file' },
          { setting: 'Then', value: 'The session’s Actions menu > Copy SSH command' },
        ],
      },
      cli: { tool: 'oci', code: 'oci bastion session create-managed-ssh \\\n  --bastion-id ocid1.bastion.oc1..PASTE_HERE \\\n  --target-resource-id ocid1.instance.oc1..PASTE_HERE \\\n  --target-os-username opc \\\n  --ssh-public-key-file ~/.ssh/oci_a1.pub' },
      watchOut: 'In the copied command, replace <privateKey> with the path to your private key; it appears twice.',
      verify: { shell: 'bash', code: '# the copied command, with your key path:\nssh -i ~/.ssh/oci_a1 -o ProxyCommand="ssh -i ~/.ssh/oci_a1 -W %h:%p -p 22 ocid1.bastionsession.oc1..SESSION@host.bastion.REGION.oci.oraclecloud.com" -p 22 opc@10.0.1.10', expected: 'A shell on the VM as opc.' },
      rollback: 'Delete the session, or let it expire.',
      sources: [S.session, S.connect, S.cSession],
    },
  ],
  finalChecks: 'The VM has no public IP, its subnet allows SSH only from the bastion, the bastion allows only {{myIp}}, sessions expire within the TTL, and a {{bastionGroup}} member can connect.',
  teardown: 'Delete the bastion, terminate the VM, then delete the VCN with its Delete All option and remove the policy.',
  related: {
    tools: ['ssh-config-builder', 'cidr-subnet-planner'],
    walkthroughs: ['oci-vcn-packet-path', 'cloud-internet-to-private-vm'],
    articles: ['ssh-config-and-keys-guide', 'subnet-planning-azure-aws-guide'],
    cheatSheets: [],
    guides: ['oci-always-free-vm', 'aws-ec2-session-manager', 'gcp-vpc-private-subnets-nat'],
  },
  nextSteps: [
    { label: 'How a packet moves through an OCI VCN', href: '/walkthroughs/oci-vcn-packet-path' },
    { label: 'OCI Always Free VM', href: '/guides/oci-always-free-vm' },
  ],
  faqs: [
    { question: 'Does OCI Bastion cost anything?', answer: 'No. Oracle says bastions have service limits but don’t incur costs.' },
    { question: 'How long does a Bastion session last?', answer: 'Between 30 and 180 minutes; you set the maximum on the bastion and can lower it per session.' },
    { question: 'Why can’t I create a managed SSH session?', answer: 'The VM needs Oracle Cloud Agent with the Bastion plugin enabled, which it isn’t by default. Enabling it can take up to 10 minutes to apply.' },
    { question: 'Can I use Bastion for Windows or a database?', answer: 'Not with managed SSH. Oracle’s port forwarding sessions cover RDP and database ports and don’t need the plugin.' },
  ],
  status: 'published',
  reviewIntervalDays: 90,
  reviewNotes: 'Written 14 Dec 2026 by build chat 2 (G3, OCI) under the label-to-source check. Not run (no OCI tenancy; OCI CLI not installable in C2’s workspace). The ssh command in step 6 follows the shape of the one the Console copies (Oracle’s connection pages and blog); readers should use the copied one. The bastion and session CLI flags beyond the documented required ones (--name, --client-cidr-list, --max-session-ttl, --target-resource-id, --target-os-username, --ssh-public-key-file) are checked by CI’s oci help run.',
}
