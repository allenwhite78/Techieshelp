/**
 * Upgrade guide (C2 proposal round 2, batch D, 21 Dec 2026): upgrade an Amazon EKS cluster one Kubernetes minor version.
 * Fills /end-of-support/amazon-eks. Label-to-source checked; roles sourced to the API operation names on AWS's pages.
 * Sources checked 20–21 Dec 2026:
 * - EKS User Guide, Update existing cluster to new Kubernetes version: one minor version at a time; up to five free IP
 *   addresses in the cluster's subnets; security group rules; can't pause or stop once started; kubelet up to three minor
 *   versions older from 1.28, but match nodes to the control plane first as best practice; VPC CNI below 1.8.0 update first;
 *   upgrade insights and the Deprecated API Migration Guide; AWS Backup for EKS; `kubectl version`, `kubectl get nodes`;
 *   `aws eks update-cluster-version --name --kubernetes-version --region`; `aws eks describe-update ... --update-id`
 *   (Successful); console Upgrade now → Upgrade; roll back to the previous minor within 7 days; then nodes, Cluster
 *   Autoscaler, add-ons (VPC CNI, CoreDNS, kube-proxy; console Update now), kubectl within one minor version.
 * - EKS User Guide, View cluster insights: `aws eks list-insights --cluster-name --region` with
 *   `--filter '{"categories": [...]}'`; UPGRADE_READINESS in the list output; `aws eks describe-insight --id`.
 * - EKS User Guide, Cluster insights: deprecated built-in APIs checked; CRD versions aren't; refreshed every 24 hours.
 * - EKS User Guide, Update an Amazon EKS add-on: describe-addon, describe-addon-versions table query, update-addon with
 *   --resolve-conflicts PRESERVE / OVERWRITE / NONE; ACTIVE when done; AWS CLI 2.12.3 or later.
 * - EKS User Guide, Update a managed node group: Rolling update respects PDBs; Force update doesn't; update-nodegroup-version.
 * - EKS User Guide, Roll back a cluster to a previous Kubernetes version: within 7 days; N to N-1 only; managed node groups
 *   rolled back first with UpdateNodegroupVersion; etcd data, workloads and volumes kept; not after an automatic upgrade at
 *   the end of extended support. AWS What's New, 1 Jul 2026: rollback launched.
 */
import type { GuideSeed } from '.'

const S = {
  update: { title: 'Update existing cluster to new Kubernetes version (Amazon EKS User Guide)', url: 'https://docs.aws.amazon.com/eks/latest/userguide/update-cluster.html' },
  insights: { title: 'View cluster insights (Amazon EKS User Guide)', url: 'https://docs.aws.amazon.com/eks/latest/userguide/view-cluster-insights.html' },
  insightsAbout: { title: 'Prepare for Kubernetes version upgrades with cluster insights (Amazon EKS User Guide)', url: 'https://docs.aws.amazon.com/eks/latest/userguide/cluster-insights.html' },
  addon: { title: 'Update an Amazon EKS add-on (Amazon EKS User Guide)', url: 'https://docs.aws.amazon.com/eks/latest/userguide/updating-an-add-on.html' },
  nodegroup: { title: 'Update a managed node group for your cluster (Amazon EKS User Guide)', url: 'https://docs.aws.amazon.com/eks/latest/userguide/update-managed-node-group.html' },
  rollback: { title: 'Roll back a cluster to a previous Kubernetes version (Amazon EKS User Guide)', url: 'https://docs.aws.amazon.com/eks/latest/userguide/rollback-cluster.html' },
  rollbackNews: { title: 'Amazon EKS now supports Kubernetes version rollback (AWS What’s New, 1 Jul 2026)', url: 'https://aws.amazon.com/about-aws/whats-new/2026/07/amazon-eks-version-rollback/' },
}

export const eksClusterVersionUpgrade: GuideSeed = {
  slug: 'eks-cluster-version-upgrade',
  title: 'Upgrade an Amazon EKS cluster to the next Kubernetes version',
  summary: 'Move an Amazon EKS cluster up one Kubernetes minor version before its standard support ends: read the upgrade insights, check the subnets and node versions, upgrade the control plane with the AWS CLI, then the managed node groups and the VPC CNI, CoreDNS and kube-proxy add-ons, with EKS’s 7-day rollback as the way back.',
  outcome: 'By the end the control plane, every managed node group and the core add-ons run the new Kubernetes version, and the upgrade insights show no errors.',
  inShort: 'EKS upgrades one minor version at a time and can’t be paused once it starts. First read the cluster’s upgrade insights for deprecated APIs, check the subnets have five free IP addresses, and bring managed and Fargate nodes to the control plane’s version. Run aws eks update-cluster-version and watch it with describe-update. Then update each managed node group (a rolling update respects pod disruption budgets) and the VPC CNI, CoreDNS and kube-proxy add-ons. Since July 2026 you can roll the control plane back one minor version within 7 days, after rolling back the node groups and any add-ons that don’t work with the older version.',
  keyPoints: [
    { point: 'One minor version at a time: 1.34 goes to 1.35, then 1.36.' },
    { point: 'Once started, a control plane upgrade can’t be paused or stopped.' },
    { point: 'Upgrade insights check deprecated built-in APIs, but not the versions your CRDs define.' },
    { point: 'You can roll the control plane back one minor version within 7 days; roll back managed node groups and incompatible add-ons first.' },
    { point: 'Update nodes and the VPC CNI, CoreDNS and kube-proxy add-ons after the control plane.' },
  ],
  guideType: 'migrate',
  category: 'aws',
  vendors: ['aws'],
  product: 'Amazon EKS',
  difficulty: 'intermediate',
  timeMinutes: 90,
  costNote: 'No charge for the upgrade itself; clusters left on a version in extended support cost more per hour',
  freeToTry: false,
  worksWith: 'Amazon EKS with managed node groups, AWS CLI 2.12.3 or later, and kubectl (December 2026)',
  roles: [
    { role: 'IAM permissions for the EKS UpdateClusterVersion, UpdateNodegroupVersion and UpdateAddon operations (and their Describe and List actions)' },
    { role: 'Kubernetes read access, to run kubectl get nodes' },
  ],
  prerequisites: [
    { item: 'An EKS cluster you manage, and the AWS CLI 2.12.3 or later signed in to its account.' },
    { item: 'kubectl, within one minor version of the cluster.' },
    { item: 'The release notes for the target Kubernetes version, and Kubernetes’ deprecated API migration guide.' },
    { item: 'A test or staging cluster on the same version, if you have one.' },
  ],
  blastRadius: 'Everything running in the cluster. The control plane stays available during the upgrade; node group updates replace nodes and move pods.',
  productionWarning: 'Upgrade a non-production cluster first. Self-managed add-ons, operators and Helm charts can stop working on a new version: check each one’s compatibility list, because EKS doesn’t.',
  sceneSlug: 'guide-eks-upgrade',
  variables: [
    { key: 'clusterName', label: 'Cluster name', default: 'contoso-prod', pattern: '^[A-Za-z0-9][A-Za-z0-9_-]*$' },
    { key: 'region', label: 'AWS Region', default: 'eu-west-2', pattern: '^[a-z]{2}-[a-z]+-[0-9]$' },
    { key: 'fromVersion', label: 'Current Kubernetes version', default: '1.34', pattern: '^1\\.[0-9]{2}$' },
    { key: 'toVersion', label: 'Target Kubernetes version', default: '1.35', pattern: '^1\\.[0-9]{2}$' },
    { key: 'nodegroup', label: 'Managed node group', default: 'general', pattern: '^[A-Za-z0-9][A-Za-z0-9_-]*$' },
  ],
  steps: [
    {
      key: 'insights',
      title: 'Read the upgrade insights',
      diagramFocus: ['insights', 'cp'],
      why: 'EKS checks the cluster for upgrade problems, such as deprecated built-in Kubernetes APIs that the next version removes, and refreshes the results every 24 hours. Fix anything in ERROR first. Insights don’t check API versions defined by your CRDs, so check those separately.',
      cli: { tool: 'aws', code: 'aws eks list-insights --region {{region}} --cluster-name {{clusterName}} \\\n  --filter \'{"categories": ["UPGRADE_READINESS"]}\'\n\n# Details of one insight, by its id from the list\naws eks describe-insight --region {{region}} --cluster-name {{clusterName}} --id <insight-id>' },
      watchOut: 'An insight that says PASSING only covers what EKS checks. Read the target version’s release notes and Kubernetes’ deprecated API migration guide as well.',
      verify: { expected: 'No upgrade-readiness insight shows ERROR, and any warnings are understood.' },
      rollback: 'Nothing has changed yet.',
      sources: [S.insights, S.insightsAbout, S.update],
    },
    {
      key: 'prepare',
      title: 'Check nodes, subnets and add-ons',
      diagramFocus: ['cp', 'nodes'],
      why: 'Before the control plane moves, managed and Fargate nodes must be on its current minor version; AWS recommends the same for self-managed and hybrid nodes. EKS needs up to five free IP addresses in the subnets the cluster was created with, and working security group rules, or the update can fail. Update the VPC CNI first if it’s older than 1.8.0. AWS Backup can back up an EKS cluster if you want a copy first.',
      cli: { tool: 'other', code: 'kubectl version\nkubectl get nodes\n\n# Current add-on versions\naws eks describe-addon --cluster-name {{clusterName}} --region {{region}} --addon-name vpc-cni --query "addon.addonVersion" --output text' },
      watchOut: 'kubelet may run up to three minor versions behind the API server, but that isn’t a reason to skip this. A Fargate pod on an older version has to be deleted, so that it’s recreated on the current one.',
      verify: { expected: 'kubectl get nodes shows every node on v{{fromVersion}}, and the subnets have free addresses.' },
      rollback: 'Nothing has changed yet.',
      sources: [S.update, S.addon],
    },
    {
      key: 'control-plane',
      title: 'Upgrade the control plane',
      diagramFocus: ['cp'],
      why: 'EKS runs a highly available control plane, so it upgrades one minor version at a time. The command returns an update id; describe-update shows Successful when it’s finished. In the console, the same is Upgrade now, then the version, then Upgrade.',
      cli: { tool: 'aws', code: 'aws eks update-cluster-version --name {{clusterName}} \\\n  --kubernetes-version {{toVersion}} --region {{region}}\n\n# Use the update id from the output\naws eks describe-update --name {{clusterName}} \\\n  --region {{region}} --update-id <update-id>' },
      watchOut: 'Once started, the upgrade can’t be paused or stopped. Start it when you have time to finish the node groups and add-ons too.',
      verify: { expected: 'describe-update shows the status Successful, and kubectl version reports a v{{toVersion}} server.' },
      rollback: 'Within 7 days you can roll the control plane back to v{{fromVersion}} by running update-cluster-version with the previous version. First read the ROLLBACK_READINESS insights, then roll back managed node groups, delete Fargate pods on the new version and downgrade any add-ons the insights flag: an insight in ERROR blocks the rollback. If v{{fromVersion}} is already in extended support, change the upgrade policy to EXTENDED first, which costs more. EKS keeps etcd data, workloads and persistent volumes. After 7 days the only way back is a new cluster on the old version.',
      sources: [S.update, S.rollback, S.rollbackNews],
    },
    {
      key: 'nodegroups',
      title: 'Update the managed node groups',
      diagramFocus: ['nodes'],
      why: 'Nodes stay on the old version until you update them. A Rolling update replaces nodes and respects your pod disruption budgets; it fails rather than force pods off if a budget can’t be met. Its pace follows the node group’s maxUnavailable setting. New Fargate pods start on the new version; existing ones don’t change.',
      cli: { tool: 'aws', code: 'aws eks update-nodegroup-version \\\n  --cluster-name {{clusterName}} \\\n  --nodegroup-name {{nodegroup}} \\\n  --kubernetes-version {{toVersion}} \\\n  --region {{region}}' },
      watchOut: 'Don’t choose Force update to get past a failed drain: it ignores pod disruption budgets and restarts nodes anyway. Fix the budget or add capacity instead.',
      verify: { expected: 'kubectl get nodes shows the group’s nodes Ready on v{{toVersion}}.' },
      rollback: 'Run update-nodegroup-version with --kubernetes-version {{fromVersion}}. It follows the same update settings as the upgrade.',
      sources: [S.nodegroup, S.update, S.rollback],
    },
    {
      key: 'addons',
      title: 'Update the VPC CNI, CoreDNS and kube-proxy add-ons',
      diagramFocus: ['addons'],
      why: 'AWS lists the add-ons to update after the control plane. List the versions that work with the new Kubernetes version (the default one is marked True), then update. PRESERVE keeps any custom settings; OVERWRITE resets them to EKS defaults.',
      cli: { tool: 'aws', code: 'aws eks describe-addon-versions --kubernetes-version {{toVersion}} --addon-name vpc-cni \\\n    --query \'addons[].addonVersions[].{Version: addonVersion, Defaultversion: compatibilities[0].defaultVersion}\' --output table\n\naws eks update-addon --cluster-name {{clusterName}} --region {{region}} \\\n    --addon-name vpc-cni --addon-version <version> --resolve-conflicts PRESERVE\n\n# Repeat for coredns and kube-proxy, then check\naws eks describe-addon --cluster-name {{clusterName}} --region {{region}} --addon-name vpc-cni' },
      watchOut: 'If an add-on uses an IAM role through its service account, keep --service-account-role-arn on the update. Leaving out --configuration-values keeps your custom settings.',
      verify: { expected: 'describe-addon shows status ACTIVE on the new version for vpc-cni, coredns and kube-proxy.' },
      rollback: 'Update the add-on again to the version you noted before. Do this before a control plane rollback too: EKS doesn’t roll add-ons back for you.',
      sources: [S.addon, S.update],
    },
    {
      key: 'finish',
      title: 'Check the cluster and update the tools around it',
      diagramFocus: ['cp', 'nodes', 'addons'],
      why: 'Finish with the parts EKS doesn’t change for you: Cluster Autoscaler’s image to match the new minor version, the NVIDIA device plugin on GPU nodes, and kubectl within one minor version of the cluster.',
      cli: { tool: 'other', code: 'kubectl get nodes\nkubectl get pods -A | grep -v -E "Running|Completed"' },
      watchOut: 'Note the date: the 7-day rollback window closes a week after the control plane upgrade finished.',
      verify: { expected: 'Every node is Ready on v{{toVersion}} and no pods are stuck outside Running or Completed.' },
      rollback: 'Within the 7 days, follow the control plane step’s rollback.',
      sources: [S.update, S.rollback],
    },
  ],
  finalChecks: 'describe-update showed Successful, every managed node group and node runs v{{toVersion}}, the VPC CNI, CoreDNS and kube-proxy add-ons are ACTIVE on compatible versions, list-insights shows no ERROR, and workloads are running.',
  teardown: 'Nothing to remove. Plan the next upgrade: each EKS version has a fixed end of standard support, after which extended support costs more.',
  related: {
    tools: ['kubernetes-yaml-generator', 'cidr-subnet-planner', 'json-yaml-formatter'],
    walkthroughs: ['change-advisory-board'],
    articles: ['it-end-of-support-dates'],
    cheatSheets: [],
    guides: ['kubeadm-minor-version-upgrade', 'aws-vpc-public-private-subnets-nat', 'k3s-cluster-ubuntu'],
  },
  nextSteps: [
    { label: 'Upgrade a kubeadm cluster', href: '/guides/kubeadm-minor-version-upgrade' },
    { label: 'Generate Kubernetes YAML', href: '/apps/kubernetes-yaml-generator' },
  ],
  faqs: [
    { question: 'Can I skip a Kubernetes version when upgrading EKS?', answer: 'No. EKS upgrades the control plane one minor version at a time, so 1.33 to 1.35 means upgrading to 1.34 first.' },
    { question: 'Can I roll back an EKS upgrade?', answer: 'Since July 2026, yes, within limits: you can roll the control plane back one minor version within 7 days of the upgrade, after rolling back any managed node groups you upgraded and any add-ons that don’t work with the older version. After 7 days you’d need a new cluster on the old version.' },
    { question: 'Does an EKS upgrade cause downtime?', answer: 'The control plane is highly available during the upgrade. Node group updates replace nodes, so pods move; a rolling update respects pod disruption budgets.' },
    { question: 'Which add-ons do I update after an EKS upgrade?', answer: 'AWS lists the Amazon VPC CNI plugin, CoreDNS and kube-proxy. Also update Cluster Autoscaler and, on GPU nodes, the NVIDIA device plugin if you run them.' },
  ],
  status: 'published',
  reviewIntervalDays: 60,
  reviewNotes: 'Written 21 Dec 2026 by build chat 2 (C2 proposal round 2, batch D) under the label-to-source check. Sources: the EKS User Guide pages on updating a cluster, viewing cluster insights, cluster insights, updating an add-on, updating a managed node group and rolling back a cluster, plus AWS What’s New (1 Jul 2026). Not run: no AWS account here; CI’s aws help check covers the commands. Ours, not AWS’s: the kubectl get pods filter, the IAM permissions line (named from the EKS API operations on AWS’s pages), the 7-day watch-out, and noting add-on versions before updating. The UPGRADE_READINESS filter follows the list output on the View cluster insights page, which shows the filter syntax with ROLLBACK_READINESS. Rechecked 22 Dec 2026 (re-audit round 10, whole batch): managed and Fargate nodes must match the control plane first (it said only that AWS recommends it), and the rollback now covers add-ons, Fargate, blocking insights and the extended support policy.',
}
