/**
 * G2: Hyper-V failover cluster (deploy). Sources checked 11 Dec 2026 against Microsoft Learn: Create a failover cluster
 * (same Windows Server version on every node; same domain and time zone; no DC on the nodes; own OU recommended;
 * domain user with local admin rights on every node and Create Computer objects on the OU, or a prestaged cluster
 * object; Install-WindowsFeature Failover-Clustering, Test-Cluster, New-Cluster with -StaticAddress; only configurations
 * that pass all validation tests are supported; the Virtual Machine role needs the Hyper-V role), Deploy a quorum
 * witness (file share witness on a Windows server in the same forest, no DFS or replicated storage; cloud witness
 * needs a Standard general-purpose v2 storage account and port 443; run Validate Quorum Configuration afterwards),
 * Set-ClusterQuorum (-FileShareWitness), Add-ClusterSharedVolume, Add-ClusterVirtualMachineRole, Move-ClusterVirtualMachineRole
 * and Install Hyper-V on Windows Server.
 */
import type { GuideSeed } from '.'

const FC = 'https://learn.microsoft.com/en-us/powershell/module/failoverclusters'
const S = {
  create: { title: 'Create a failover cluster', url: 'https://learn.microsoft.com/en-us/windows-server/failover-clustering/create-failover-cluster' },
  witness: { title: 'Deploy a quorum witness', url: 'https://learn.microsoft.com/en-us/windows-server/failover-clustering/deploy-quorum-witness' },
  hyperv: { title: 'Install the Hyper-V role on Windows Server', url: 'https://learn.microsoft.com/en-us/windows-server/virtualization/hyper-v/get-started/install-hyper-v' },
  quorum: { title: 'Set-ClusterQuorum', url: `${FC}/set-clusterquorum` },
  csv: { title: 'Add-ClusterSharedVolume', url: `${FC}/add-clustersharedvolume` },
  vmRole: { title: 'Add-ClusterVirtualMachineRole', url: `${FC}/add-clustervirtualmachinerole` },
  csvs: { title: 'Use Cluster Shared Volumes in a failover cluster', url: 'https://learn.microsoft.com/en-us/windows-server/failover-clustering/failover-cluster-csvs' },
  move: { title: 'Move-ClusterVirtualMachineRole', url: `${FC}/move-clustervirtualmachinerole` },
}

export const hyperVFailoverCluster: GuideSeed = {
  slug: 'hyper-v-failover-cluster',
  title: 'Hyper-V failover cluster',
  summary: 'Build a two-node Hyper-V failover cluster on Windows Server: install Hyper-V and Failover Clustering on both nodes, pass cluster validation, create the cluster with a static address, add a file share witness, turn the shared disk into a Cluster Shared Volume, make a VM highly available, and prove it with a live migration.',
  outcome: 'By the end two Hyper-V hosts run as one cluster with a witness, a Cluster Shared Volume for VM storage, and a highly available VM you’ve moved between nodes with no downtime.',
  inShort: 'To build a Hyper-V failover cluster, install the Hyper-V role and Failover Clustering feature on two domain-joined Windows Servers that both see the same shared storage. Run Test-Cluster and fix any failures, then New-Cluster with a name and static IP. Add a file share witness with Set-ClusterQuorum -FileShareWitness, add the shared disk as a Cluster Shared Volume, create a VM on it, make it highly available with Add-ClusterVirtualMachineRole, and test with a live migration.',
  keyPoints: [
    { point: 'Every node runs the same Windows Server version, in the same domain and time zone.' },
    { point: 'Microsoft only supports clusters that pass all validation tests on certified hardware.' },
    { point: 'A two-node cluster needs a witness: a file share or a cloud witness.' },
    { point: 'Store VMs on a Cluster Shared Volume so any node can run them.' },
    { point: 'Prove failover with a live migration before you rely on it.' },
  ],
  guideType: 'deploy',
  category: 'virtualisation',
  vendors: ['microsoft'],
  product: 'Windows Server Failover Clustering with Hyper-V',
  difficulty: 'advanced',
  timeMinutes: 180,
  costNote: 'Hyper-V and Failover Clustering come with Windows Server; you need Windows Server licences for the hosts and guests, plus shared storage',
  costGbp: null,
  freeToTry: false,
  worksWith: 'Windows Server 2019, 2022 and 2025 Datacenter or Standard (December 2026)',
  licences: 'Windows Server licences for each host (and for Windows guest VMs).',
  roles: [{ role: 'A domain account with local Administrator rights on both nodes and Create Computer objects on {{clusterOu}} (or a prestaged cluster object)' }],
  prerequisites: [
    { item: 'Two domain-joined servers ({{node1}}, {{node2}}) on the same Windows Server version, neither of them a domain controller.' },
    { item: 'Shared storage (iSCSI, Fibre Channel or SAS) presented to both nodes, plus separate networks for management and live migration where possible.' },
    { item: 'A free static IP for the cluster ({{clusterIp}}) and a file share for the witness ({{witnessShare}}) on another server in the same forest.' },
    { item: 'The node computer accounts in their own OU ({{clusterOu}}).' },
  ],
  blastRadius: 'The two nodes and the VMs they host. Creating the cluster adds a computer object and DNS record for {{clusterName}}.',
  productionWarning: 'Run validation before production VMs go on the shared storage, and again after any hardware, driver or network change.',
  sceneSlug: 'guide-hyperv-cluster',
  variables: [
    { key: 'node1', label: 'First node', default: 'HV01', pattern: '^[A-Za-z0-9-]{1,15}$' },
    { key: 'node2', label: 'Second node', default: 'HV02', pattern: '^[A-Za-z0-9-]{1,15}$' },
    { key: 'clusterName', label: 'Cluster name', default: 'HVCLUSTER01', pattern: '^[A-Za-z0-9-]{1,15}$' },
    { key: 'clusterIp', label: 'Cluster IP address', default: '192.0.2.50', pattern: '^\\d{1,3}(\\.\\d{1,3}){3}$' },
    { key: 'clusterOu', label: 'Cluster OU', default: 'OU=Hyper-V Cluster,OU=Servers,DC=contoso,DC=example', pattern: '^(OU|CN)=.+,DC=.+$' },
    { key: 'witnessShare', label: 'File share witness path', default: '\\\\fs01.contoso.example\\fsw-hvcluster01', pattern: '^\\\\\\\\[^\\\\]+\\\\.+$' },
    { key: 'vmName', label: 'Test VM name', default: 'VM-TEST01', pattern: '^[A-Za-z0-9 ._-]{1,64}$' },
  ],
  steps: [
    {
      key: 'features',
      title: 'Install Hyper-V and Failover Clustering on both nodes',
      diagramFocus: ['node1', 'node2'],
      why: 'Each node needs the Hyper-V role to run VMs and the Failover Clustering feature to join the cluster.',
      powershell: 'Invoke-Command -ComputerName {{node1}}, {{node2}} -ScriptBlock {\n  Install-WindowsFeature -Name Hyper-V, Failover-Clustering -IncludeManagementTools -Restart\n}',
      watchOut: 'The nodes restart. Do one at a time if anything is already running on them.',
      verify: { shell: 'powershell', code: 'Get-WindowsFeature -ComputerName {{node1}} Hyper-V, Failover-Clustering', expected: 'Both features show Installed on each node.' },
      rollback: 'Uninstall-WindowsFeature for either feature, then restart.',
      sources: [S.hyperv, S.create],
    },
    {
      key: 'validate',
      title: 'Validate the configuration',
      diagramFocus: ['node1', 'node2', 'storage'],
      why: 'Microsoft only supports clusters that pass every validation test, and the report finds network and storage problems early.',
      powershell: 'Test-Cluster -Node {{node1}}, {{node2}}',
      watchOut: 'Run it before any VMs use the shared disks. Read every warning in the report; fix failures before going on.',
      verify: { expected: 'The validation report shows no failures. Any warnings are understood and recorded.' },
      rollback: 'Nothing to undo.',
      sources: [S.create],
    },
    {
      key: 'create',
      title: 'Create the cluster',
      diagramFocus: ['cluster', 'node1', 'node2'],
      why: 'The cluster gets one name and address that stays the same whichever node is in charge.',
      powershell: 'New-Cluster -Name {{clusterName}} -Node {{node1}}, {{node2}} -StaticAddress {{clusterIp}}',
      watchOut: 'Shared disks every node can see are added as cluster disks. If you lack Create Computer objects on the OU, ask a domain admin to prestage {{clusterName}}.',
      verify: { shell: 'powershell', code: 'Get-ClusterNode -Cluster {{clusterName}}\nGet-ClusterResource -Cluster {{clusterName}}', expected: 'Both nodes are Up, and the cluster IP and name resources are Online.' },
      rollback: 'Remove-Cluster -Cluster {{clusterName}} (destroys the cluster configuration; the nodes keep their roles).',
      sources: [S.create],
    },
    {
      key: 'witness',
      title: 'Add a file share witness',
      diagramFocus: ['witness', 'cluster'],
      why: 'With two nodes, the witness is the tie-breaker that keeps the cluster running when one node goes down.',
      powershell: 'Set-ClusterQuorum -Cluster {{clusterName}} -FileShareWitness "{{witnessShare}}"',
      watchOut: 'The share must be on a Windows server in the same forest, not on DFS or replicated storage. For a cloud witness instead, use the Configure Cluster Quorum wizard in Failover Cluster Manager so the storage key is entered there, never in a script.',
      verify: { shell: 'powershell', code: 'Get-ClusterQuorum -Cluster {{clusterName}}', expected: 'The quorum resource is the File Share Witness. Then run the Validate Quorum Configuration test in Failover Cluster Manager.' },
      rollback: 'Run Set-ClusterQuorum again with a different witness.',
      sources: [S.quorum, S.witness],
    },
    {
      key: 'csv',
      title: 'Make the shared disk a Cluster Shared Volume',
      diagramFocus: ['storage', 'node1', 'node2'],
      why: 'A Cluster Shared Volume is readable and writable from every node at once, so any node can run a VM stored on it.',
      powershell: 'Add-ClusterSharedVolume -Cluster {{clusterName}} -Name "Cluster Disk 1"',
      watchOut: 'Use the disk name Failover Cluster Manager shows under Storage → Disks.',
      verify: { shell: 'powershell', code: 'Get-ClusterSharedVolume -Cluster {{clusterName}}', expected: 'The volume is Online and mounted under C:\\ClusterStorage on both nodes.' },
      rollback: 'Remove-ClusterSharedVolume returns it to a normal cluster disk (only when no VMs use it).',
      sources: [S.csv, S.csvs],
    },
    {
      key: 'vm',
      title: 'Make a VM highly available and live-migrate it',
      diagramFocus: ['node1', 'node2'],
      why: 'A clustered VM restarts on the other node if its host fails, and can move between nodes with no downtime for maintenance.',
      powershell: 'Add-ClusterVirtualMachineRole -Cluster {{clusterName}} -VMName "{{vmName}}"\nMove-ClusterVirtualMachineRole -Cluster {{clusterName}} -Name "{{vmName}}" -Node {{node2}} -MigrationType Live',
      watchOut: 'Create the VM with its configuration and disks under C:\\ClusterStorage first.',
      verify: { shell: 'powershell', code: 'Get-ClusterGroup -Cluster {{clusterName}} -Name "{{vmName}}"', expected: 'The VM role is Online with {{node2}} as owner, and the VM kept running during the move.' },
      rollback: 'Remove the VM role in Failover Cluster Manager (the VM itself stays on the host).',
      sources: [S.vmRole, S.move],
    },
  ],
  teardown: 'Remove the VM roles, remove the Cluster Shared Volume, then Remove-Cluster, and delete the witness share and the {{clusterName}} computer object.',
  related: {
    tools: ['ha-dr-planner', 'cidr-subnet-planner', 'port-lookup'],
    walkthroughs: ['active-active-vs-passive', 'dr-failover-failback'],
    articles: ['rpo-rto-disaster-recovery-strategy'],
    guides: ['active-directory-new-forest', 'azure-site-recovery'],
  },
  nextSteps: [
    { label: 'Active-active vs active-passive (walkthrough)', href: '/walkthroughs/active-active-vs-passive' },
  ],
  faqs: [
    { question: 'How many nodes does a Hyper-V cluster need?', answer: 'At least two. With two nodes, add a witness (file share or cloud) so the cluster keeps quorum when one node is down.' },
    { question: 'Do I have to pass cluster validation?', answer: 'Yes for support: Microsoft only supports clusters whose complete configuration passes all validation tests on certified hardware.' },
    { question: 'What is a Cluster Shared Volume?', answer: 'A cluster disk every node can read and write at the same time, so VMs on it can run on any node.' },
    { question: 'Can the file share witness be on DFS?', answer: 'No. Microsoft says DFS and replicated storage aren’t supported for the witness; use a share on a Windows server in the same forest.' },
  ],
  status: 'published',
  reviewIntervalDays: 180,
  reviewNotes: 'Written 11 Dec 2026 from Microsoft Learn: Create a failover cluster, Deploy a quorum witness (the old deploy-cloud-witness URL now redirects there), the FailoverClusters cmdlets and Install Hyper-V. The cloud witness is wizard-only here because the CLI route takes the storage key.',
}
