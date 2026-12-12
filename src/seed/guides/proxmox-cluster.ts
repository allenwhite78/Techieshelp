/**
 * VMware exit wave, guide V2 (content plan section 2): build a Proxmox VE cluster.
 * Sources checked 12 Dec 2026 (Proxmox VE 9.3; docs 9.3.1):
 * - Cluster Manager (pvecm) chapter:
 *   - three nodes for reliable quorum; corosync wants under 5 ms latency; a dedicated NIC for cluster traffic is recommended
 *     (up to 8 links); UDP 5405–5412 and TCP 22 between nodes; synchronised time; same Proxmox VE version;
 *   - set the final hostname and IP before creating the cluster (they can't be changed later), and the cluster name too;
 *   - pvecm create CLUSTERNAME; pvecm add IP --link0 LOCAL-IP; pvecm status; pvecm nodes;
 *   - GUI: Datacenter > Cluster > Create Cluster / Join Information / Join Cluster;
 *   - a joining node can't hold guests (back them up with vzdump and restore under new IDs) and inherits the cluster's storage
 *     config; joining overwrites /etc/pve;
 *   - each node has one vote, and without a majority the cluster goes read-only;
 *   - QDevice for even node counts: corosync-qnetd on an external server (TCP 5403), corosync-qdevice on the nodes,
 *     pvecm qdevice setup <IP>; not recommended for odd counts;
 *   - removing a node: empty it, power it off for good, pvecm delnode from another node; reinstall before rejoining;
 *   - online migration only between CPUs from the same vendor.
 * - pvecm(1) man page (the CLI's own help), Proxmox VE 9.3.1.
 * Not run here: there's no Proxmox VE host in this environment.
 */
import type { GuideSeed } from '.'

const DOCS = 'https://pve.proxmox.com/pve-docs'
const S = {
  pvecm: { title: 'Cluster Manager (Proxmox VE documentation)', url: `${DOCS}/chapter-pvecm.html` },
  man: { title: 'pvecm(1)', url: `${DOCS}/pvecm.1.html` },
  qm: { title: 'qm(1): QEMU/KVM Virtual Machine Manager', url: `${DOCS}/qm.1.html` },
}

export const proxmoxCluster: GuideSeed = {
  slug: 'proxmox-cluster',
  title: 'Build a Proxmox VE cluster',
  summary: 'Join three Proxmox VE hosts into one cluster you manage from any node: plan the cluster network and names (they can’t change later), create the cluster, join the other nodes while they’re still empty, check quorum, add a QDevice if you only have two nodes, test a live migration, and know how to remove a node safely.',
  outcome: 'By the end three (or two plus a QDevice) Proxmox VE nodes form one quorate cluster on a dedicated cluster network, and a VM live-migrates between them.',
  inShort: 'A Proxmox VE cluster needs nodes on the same version, synchronised time and a low-latency network (Proxmox recommends under 5 ms, ideally on a dedicated NIC). Set final hostnames and IPs first. Run pvecm create on the first node, then pvecm add on each new node while it has no VMs. Check pvecm status shows the cluster as quorate. With only two nodes, add a QDevice for a third vote.',
  keyPoints: [
    { point: 'Hostnames, IP addresses and the cluster name can’t be changed after the cluster is created.' },
    { point: 'Use three nodes, or two plus a QDevice, so the cluster keeps quorum when one node fails.' },
    { point: 'Put corosync on its own network: it needs under 5 ms of latency.' },
    { point: 'A node must have no VMs or containers when it joins.' },
    { point: 'Proxmox only supports live migration between CPUs from the same vendor: it might work otherwise, but that’s never guaranteed.' },
  ],
  guideType: 'deploy',
  category: 'virtualisation',
  vendors: ['proxmox'],
  product: 'Proxmox VE',
  difficulty: 'intermediate',
  timeMinutes: 60,
  costNote: 'Free to run (Proxmox VE is open source); optional subscriptions per CPU socket for the enterprise repository and support',
  costGbp: 0,
  freeToTry: true,
  worksWith: 'Proxmox VE 9.3 on every node (December 2026)',
  licences: 'None (AGPLv3).',
  roles: [{ role: 'root on every Proxmox VE node' }],
  prerequisites: [
    { item: 'Three Proxmox VE hosts on the same version, with their final hostnames and IP addresses set.' },
    { item: 'A dedicated network (NIC and switch ports) for cluster traffic, with under 5 ms latency between nodes.' },
    { item: 'Time synchronisation (NTP) working on every node.' },
    { item: 'Any VMs on the second and third nodes backed up and removed before they join.' },
  ],
  blastRadius: 'The cluster configuration of every node you join. Joining overwrites the node’s /etc/pve configuration, and it takes on the cluster’s storage settings.',
  productionWarning: 'Build the cluster before you put workloads on the second and third nodes. Taking a node back out of a cluster means powering it off for good and reinstalling it.',
  sceneSlug: 'guide-proxmox-cluster',
  variables: [
    { key: 'clusterName', label: 'Cluster name', default: 'pve-cluster01', pattern: '^[A-Za-z0-9-]{1,63}$', help: 'Can’t be changed later.' },
    { key: 'node1Ip', label: 'First node, cluster network IP', default: '192.0.2.11', pattern: '^[0-9.]{7,15}$' },
    { key: 'node2Ip', label: 'Joining node, cluster network IP', default: '192.0.2.12', pattern: '^[0-9.]{7,15}$' },
    { key: 'testVmid', label: 'Test VM ID', default: '120', pattern: '^[1-9][0-9]{2,8}$' },
    { key: 'targetNode', label: 'Target node name', default: 'pve02', pattern: '^[A-Za-z0-9-]{1,63}$' },
    { key: 'qdeviceIp', label: 'QDevice server IP (two-node clusters)', default: '192.0.2.20', pattern: '^[0-9.]{7,15}$' },
  ],
  steps: [
    {
      key: 'plan',
      title: 'Plan names, addresses and the cluster network',
      diagramFocus: ['node1', 'node2', 'node3'],
      why: 'Hostnames, IP addresses and the cluster name are fixed once the cluster exists, and corosync stops working well on a busy or slow network.',
      portal: {
        settings: [
          { setting: 'Nodes', value: 'Three (two only with a QDevice), all on the same Proxmox VE version' },
          { setting: 'Cluster network', value: 'A dedicated NIC per node; optionally a second link for redundancy' },
          { setting: 'Latency', value: 'Under 5 ms between nodes' },
          { setting: 'Firewall', value: 'UDP 5405–5412 and TCP 22 open between all nodes' },
          { setting: 'Time', value: 'NTP working on every node' },
        ],
      },
      verify: { expected: 'Every node has its final hostname and IP, pings the others on the cluster network, and shows the same Proxmox VE version.' },
      rollback: 'Nothing to undo: this is a plan.',
      sources: [S.pvecm],
    },
    {
      key: 'create',
      title: 'Create the cluster on the first node',
      diagramFocus: ['node1'],
      why: 'The first node defines the cluster; the others join it.',
      cli: { tool: 'other', code: 'pvecm create {{clusterName}} --link0 {{node1Ip}}' },
      portal: {
        breadcrumb: [{ item: 'Datacenter' }, { item: 'Cluster' }, { item: 'Create Cluster' }],
        settings: [
          { setting: 'Cluster Name', value: '{{clusterName}}' },
          { setting: 'Cluster Network', value: 'Link 0: {{node1Ip}} (the dedicated network)' },
        ],
      },
      verify: { shell: 'bash', code: 'pvecm status', expected: 'Shows {{clusterName}} with one node and Quorate: Yes.' },
      rollback: 'A one-node cluster can be left as it is; Proxmox documents reinstalling as the clean way back to a standalone node.',
      sources: [S.pvecm, S.man],
    },
    {
      key: 'join',
      title: 'Join the other nodes while they’re empty',
      diagramFocus: ['node2', 'node3'],
      why: 'A joining node takes the cluster’s configuration. Guests on it could clash with existing VM IDs, so Proxmox doesn’t allow them.',
      cli: { tool: 'other', code: 'pvecm add {{node1Ip}} --link0 {{node2Ip}}' },
      portal: {
        breadcrumb: [{ item: 'First node: Datacenter' }, { item: 'Cluster' }, { item: 'Join Information' }, { item: 'Copy Information' }],
        settings: [
          { setting: 'On the joining node', value: 'Datacenter > Cluster > Join Cluster, paste the join information' },
          { setting: 'Password', value: 'The first node’s root password, typed in' },
          { setting: 'Link 0', value: 'This node’s address on the cluster network' },
        ],
      },
      watchOut: 'Joining overwrites the node’s /etc/pve configuration and replaces its storage settings with the cluster’s. If a node already has VMs, back them up with vzdump and restore them under new IDs after it joins.',
      verify: { shell: 'bash', code: 'pvecm nodes', expected: 'Lists every node, and the web interface on any node shows them all under Datacenter.' },
      rollback: 'To take a node back out: move its guests off, power it off for good, run pvecm delnode NODE on a remaining node, then reinstall it before reusing it.',
      sources: [S.pvecm, S.man],
    },
    {
      key: 'quorum',
      title: 'Check quorum',
      diagramFocus: ['node1', 'node2', 'node3'],
      why: 'Each node has one vote and the cluster needs a majority. Without it, the cluster configuration becomes read-only.',
      verify: { shell: 'bash', code: 'pvecm status', expected: 'Expected votes 3, Total votes 3, Quorate: Yes. With one node off, a three-node cluster stays quorate.' },
      rollback: 'Nothing to undo: this only reads.',
      sources: [S.pvecm],
    },
    {
      key: 'qdevice',
      title: 'Two nodes only: add a QDevice',
      diagramFocus: ['qdevice'],
      why: 'With two nodes, losing either one loses quorum. A QDevice on a small external server provides the tie-breaking third vote.',
      cli: { tool: 'other', code: 'pvecm qdevice setup {{qdeviceIp}}' },
      portal: {
        settings: [
          { setting: 'External server', value: 'Install corosync-qnetd; TCP 5403 reachable from the nodes' },
          { setting: 'Every cluster node', value: 'Install corosync-qdevice' },
          { setting: 'Odd number of nodes', value: 'Don’t add a QDevice: Proxmox advises against it' },
        ],
      },
      watchOut: 'Remove the QDevice (pvecm qdevice remove) before adding or removing nodes, then set it up again.',
      verify: { shell: 'bash', code: 'pvecm status', expected: 'Shows the QDevice with a vote, Total votes 3 and Quorate: Yes.' },
      rollback: 'pvecm qdevice remove',
      sources: [S.pvecm, S.man],
    },
    {
      key: 'migrate',
      title: 'Test a live migration',
      diagramFocus: ['node1', 'node2'],
      why: 'Proves the cluster works end to end before you rely on it for maintenance.',
      cli: { tool: 'other', code: 'qm migrate {{testVmid}} {{targetNode}} --online 1' },
      portal: {
        breadcrumb: [{ item: 'A test VM' }, { item: 'Migrate' }],
        settings: [
          { setting: 'Target node', value: 'Another node' },
          { setting: 'Mode', value: 'Online (live)' },
        ],
      },
      watchOut: 'Proxmox only supports live migration between CPUs from the same vendor: it might work otherwise, but that’s never guaranteed. If the VM’s disks are on local storage rather than shared storage, add --with-local-disks 1 so they’re copied too.',
      verify: { expected: 'The test VM keeps running (a continuous ping drops at most a packet or two) and now shows under the target node.' },
      rollback: 'Migrate it back.',
      sources: [S.pvecm, S.qm],
    },
  ],
  finalChecks: 'Pull the power on one node during a quiet period (or shut it down) and check pvecm status on the others still says Quorate: Yes.',
  teardown: 'For a lab: remove nodes one at a time with pvecm delnode after powering each off for good, then reinstall them.',
  related: {
    tools: ['vm-rightsizing-calculator', 'raid-calculator'],
    walkthroughs: ['dr-failover-failback'],
    articles: ['vmware-exit-cost-comparison-hyper-v-proxmox'],
    guides: ['vmware-to-proxmox-migration', 'proxmox-backup-server'],
  },
  nextSteps: [
    { label: 'Migrate VMs from VMware ESXi to Proxmox VE', href: '/guides/vmware-to-proxmox-migration' },
    { label: 'Back up the cluster with Proxmox Backup Server', href: '/guides/proxmox-backup-server' },
  ],
  faqs: [
    { question: 'How many nodes does a Proxmox cluster need?', answer: 'Three for reliable quorum. A two-node cluster works if you add a QDevice on an external server as the third vote.' },
    { question: 'Can I rename a Proxmox cluster node after joining?', answer: 'No. Proxmox says to set the final hostname and IP address before creating the cluster, because they can’t be changed afterwards. The cluster name can’t be changed either.' },
    { question: 'Can a node with VMs join a cluster?', answer: 'No. Back its guests up with vzdump, remove them, join the node, then restore the guests under new VM IDs.' },
    { question: 'What happens when a Proxmox cluster loses quorum?', answer: 'The cluster switches to read-only mode: guest and cluster configuration can’t be changed until a majority of votes is back.' },
    { question: 'What network does corosync need?', answer: 'Low latency (Proxmox recommends under 5 ms), ideally a dedicated NIC, with UDP 5405–5412 open between nodes. Up to eight links can be added for redundancy.' },
  ],
  status: 'published',
  reviewIntervalDays: 60,
  reviewNotes: 'Written 12 Dec 2026 by build chat 2 (content plan section 2, VMware exit wave). Requirements, commands, GUI paths, QDevice and node-removal rules from the Proxmox VE 9.3.1 Cluster Manager chapter; syntax checked against pvecm(1) and qm(1) for 9.3.1. Not run here: no Proxmox VE hosts in this environment. The live-migration ping expectation is ours, not Proxmox’s. Not lock-out risk (no sign-in or identity changes), but joining and leaving are hard to reverse, which the guide states.',
}
