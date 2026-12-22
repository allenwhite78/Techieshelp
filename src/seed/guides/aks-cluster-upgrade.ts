/**
 * Upgrade guide (C2 proposal round 2, batch D, 21 Dec 2026): upgrade an AKS cluster one Kubernetes minor version,
 * control plane first, then node pools. Adds an upgrade guide to /end-of-support/azure-kubernetes-service.
 * Label-to-source checked; roles sourced.
 * Sources checked 12–21 Dec 2026:
 * - Learn, Upgrade an AKS cluster: Azure CLI 2.34.1 or later; Azure Kubernetes Service Contributor role; enough compute quota;
 *   `az aks get-upgrades --resource-group --name --output table`; `az aks upgrade ... --kubernetes-version ...
 *   --control-plane-only`; `az aks show ... --output table`; `az aks nodepool list ... --query
 *   "[].{Name:name,Version:orchestratorVersion}"`; non-LTS minor versions in sequence; LTS can skip between LTS versions;
 *   check deprecated APIs first (kubent); cluster auto-upgrade upgrades everything together and blocks control-plane-only.
 * - Learn, Upgrade node pools: `az aks nodepool upgrade --resource-group --cluster-name --name --kubernetes-version
 *   --no-wait`; same major, within two minor versions, not newer than the control plane; no downgrades of control plane or
 *   node pools; provisioningState Upgrading → Succeeded; orchestratorVersion.
 * - Learn, Rolling upgrades of node pools: max surge default one node, 33% recommended for production and persistent;
 *   `az aks nodepool update --max-surge`; drain timeout default 30 minutes, upgrade stops if it elapses; PDBs.
 * - Learn, Stop cluster upgrades on API breaking changes: minor upgrades stop on deprecated API usage seen in the last
 *   12 hours; error ValidationError / UpgradeBlockedOnDeprecatedAPIUsage; fix and wait 12 hours (recommended), or
 *   bypass with --enable-force-upgrade and --upgrade-override-until, after which the deprecated calls fail.
 */
import type { GuideSeed } from '.'

const S = {
  upgrade: { title: 'Upgrade an Azure Kubernetes Service (AKS) cluster (Microsoft Learn)', url: 'https://learn.microsoft.com/azure/aks/upgrade-aks-cluster' },
  nodePools: { title: 'Upgrade node pools in Azure Kubernetes Service (AKS) (Microsoft Learn)', url: 'https://learn.microsoft.com/azure/aks/upgrade-node-pools' },
  rolling: { title: 'Customize rolling upgrades for AKS node pools (Microsoft Learn)', url: 'https://learn.microsoft.com/azure/aks/upgrade-aks-node-pools-rolling' },
  fieldSelectors: { title: 'Field selectors (Kubernetes documentation)', url: 'https://kubernetes.io/docs/concepts/overview/working-with-objects/field-selectors/' },
  breaking: { title: 'Stop AKS cluster upgrades automatically on API breaking changes (Microsoft Learn)', url: 'https://learn.microsoft.com/azure/aks/stop-cluster-upgrade-api-breaking-changes' },
}

export const aksClusterUpgrade: GuideSeed = {
  slug: 'aks-cluster-upgrade',
  title: 'Upgrade an AKS cluster to the next Kubernetes version',
  summary: 'Upgrade an Azure Kubernetes Service cluster one minor version yourself, in a controlled order: check for deprecated APIs and quota, find the versions on offer, upgrade the control plane only, set the node pools’ surge, then upgrade each node pool and check it succeeded.',
  outcome: 'By the end the control plane and every node pool run the new Kubernetes version, upgraded one node pool at a time with surge settings you chose.',
  inShort: 'AKS clusters (other than LTS) upgrade one minor version at a time, and neither the control plane nor a node pool can be downgraded. Check for deprecated APIs first: AKS stops a minor upgrade if the cluster used an API the new version removes in the last 12 hours. Run az aks get-upgrades to see the versions on offer, upgrade the control plane alone with --control-plane-only, set max surge (Microsoft suggests 33% in production), then upgrade each node pool with az aks nodepool upgrade and wait for provisioningState Succeeded.',
  keyPoints: [
    { point: 'Minor versions go in order (1.34 → 1.35 → 1.36), except between AKS LTS versions.' },
    { point: 'You can’t downgrade the control plane or a node pool.' },
    { point: 'AKS stops a minor upgrade if the cluster used an API the new version removes in the last 12 hours.' },
    { point: 'Node pools must be within two minor versions of the control plane and never newer.' },
    { point: 'Surge nodes need compute quota; without it the upgrade can fail.' },
  ],
  guideType: 'migrate',
  category: 'azure',
  vendors: ['azure'],
  product: 'Azure Kubernetes Service',
  difficulty: 'intermediate',
  timeMinutes: 90,
  costNote: 'No charge for the upgrade; surge nodes are billed while they run',
  freeToTry: false,
  worksWith: 'AKS clusters with Azure CLI 2.34.1 or later (December 2026)',
  roles: [
    { role: 'Azure Kubernetes Service Contributor Role on the cluster, or equivalent permissions' },
  ],
  prerequisites: [
    { item: 'An AKS cluster, and the Azure CLI 2.34.1 or later signed in to its subscription.' },
    { item: 'kubectl set up for the cluster.' },
    { item: 'Enough compute quota in the region for the extra surge nodes.' },
    { item: 'The target version’s release notes, and Kubernetes’ deprecated API migration guide.' },
  ],
  blastRadius: 'Everything in the cluster. Node pool upgrades add surge nodes, drain the old ones and move pods.',
  productionWarning: 'Upgrade a non-production cluster first. If the cluster has automatic upgrades turned on, you can’t upgrade the control plane on its own: plan the order with that in mind.',
  sceneSlug: 'guide-aks-upgrade',
  variables: [
    { key: 'resourceGroup', label: 'Resource group', default: 'rg-contoso-aks', pattern: '^[A-Za-z0-9._()-]+$' },
    { key: 'clusterName', label: 'Cluster name', default: 'aks-contoso-prod', pattern: '^[A-Za-z0-9][A-Za-z0-9_-]*$' },
    { key: 'toVersion', label: 'Target Kubernetes version', default: '1.35.1', pattern: '^1\\.[0-9]{2}\\.[0-9]+$' },
    { key: 'nodePool', label: 'Node pool', default: 'userpool', pattern: '^[a-z][a-z0-9]{0,11}$' },
  ],
  steps: [
    {
      key: 'apis',
      title: 'Check for deprecated APIs and quota',
      diagramFocus: ['cp'],
      why: 'AKS stops a minor version upgrade if the cluster used an API the target version removes within the last 12 hours, so find and fix those first. Microsoft suggests kube-no-trouble (kubent); update each listed manifest to a supported API version. The upgrade also needs enough compute quota for surge nodes.',
      cli: { tool: 'other', code: '# With kubectl pointed at the cluster\nkubent' },
      watchOut: 'After fixing the manifests, wait 12 hours from the last deprecated call before upgrading, or the check still sees it. Forcing past the check means those calls fail after the upgrade.',
      verify: { expected: 'kubent lists nothing for the target version, and there’s quota for the surge nodes.' },
      rollback: 'Nothing has changed yet.',
      sources: [S.upgrade, S.breaking],
    },
    {
      key: 'versions',
      title: 'See which versions you can upgrade to',
      diagramFocus: ['cp'],
      why: 'get-upgrades lists the versions this cluster can move to. Unless it’s on an AKS long-term support version, it must go up one minor version at a time.',
      cli: { tool: 'az', code: 'az aks get-upgrades --resource-group {{resourceGroup}} --name {{clusterName}} --output table' },
      watchOut: 'If the version you want isn’t listed, you may need to go through the minor version in between first. If the cluster is already on an unsupported version, upgrade the whole cluster at once (leave out --control-plane-only in the next step): Microsoft doesn’t support a control-plane-only upgrade there.',
      verify: { expected: '{{toVersion}} appears in the list of available upgrades.' },
      rollback: 'Nothing has changed yet.',
      sources: [S.upgrade],
    },
    {
      key: 'control-plane',
      title: 'Upgrade the control plane only',
      diagramFocus: ['cp'],
      why: 'Upgrading the control plane on its own lets you then do the node pools one at a time. Without --control-plane-only, az aks upgrade does the control plane and every node pool together. This doesn’t work with cluster auto-upgrade turned on, which always upgrades everything together.',
      cli: { tool: 'az', code: 'az aks upgrade \\\n    --resource-group {{resourceGroup}} \\\n    --name {{clusterName}} \\\n    --kubernetes-version {{toVersion}} \\\n    --control-plane-only\n\naz aks show --resource-group {{resourceGroup}} --name {{clusterName}} --output table' },
      watchOut: 'If AKS stops with UpgradeBlockedOnDeprecatedAPIUsage, go back to the first step. Microsoft recommends fixing the API usage rather than forcing the upgrade.',
      verify: { expected: 'az aks show reports the new Kubernetes version and a provisioning state of Succeeded.' },
      rollback: 'There’s no downgrade for the control plane. The way back is a new cluster on the old version, so test on a non-production cluster first.',
      sources: [S.upgrade, S.nodePools, S.breaking],
    },
    {
      key: 'surge',
      title: 'Set the node pools’ max surge',
      diagramFocus: ['pool'],
      why: 'By default AKS adds one extra node at a time. Microsoft recommends 33% for production node pools, which goes faster; the setting stays for later upgrades. A drain that takes longer than the drain timeout (30 minutes by default) stops the upgrade.',
      cli: { tool: 'az', code: 'az aks nodepool update \\\n    --name {{nodePool}} \\\n    --resource-group {{resourceGroup}} \\\n    --cluster-name {{clusterName}} \\\n    --max-surge 33%' },
      watchOut: 'More surge means more nodes at once, so more quota. Pod disruption budgets for critical workloads keep enough replicas running while nodes drain.',
      verify: { expected: 'The node pool shows the max surge you set.' },
      rollback: 'Set --max-surge back to its earlier value.',
      sources: [S.rolling],
    },
    {
      key: 'node-pools',
      title: 'Upgrade each node pool',
      diagramFocus: ['pool', 'cp'],
      why: 'Each node pool must stay within two minor versions of the control plane and can’t be newer than it. Upgrade the pools one at a time and wait for each to finish: its provisioningState goes from Upgrading to Succeeded.',
      cli: { tool: 'az', code: 'az aks nodepool upgrade \\\n    --resource-group {{resourceGroup}} \\\n    --cluster-name {{clusterName}} \\\n    --name {{nodePool}} \\\n    --kubernetes-version {{toVersion}} \\\n    --no-wait\n\naz aks nodepool list --resource-group {{resourceGroup}} --cluster-name {{clusterName}} \\\n    --query "[].{Name:name,Version:orchestratorVersion,State:provisioningState}" --output table\n\nkubectl get events -A | grep -E "Drain|Surge|Upgrade"' },
      watchOut: 'If the drain timeout runs out while pods are still running, the upgrade stops. Find the pod that won’t move (often a too-strict pod disruption budget), fix it, then run the upgrade again to resume.',
      verify: { expected: 'Each pool shows Version {{toVersion}} and State Succeeded.' },
      rollback: 'Node pools can’t be downgraded either. A failed pool can be upgraded again once the cause is fixed.',
      sources: [S.nodePools, S.rolling, S.fieldSelectors],
    },
    {
      key: 'check',
      title: 'Check the cluster',
      diagramFocus: ['cp', 'pool'],
      why: 'Confirm the control plane and every pool match, and nothing is stuck.',
      cli: { tool: 'other', code: 'kubectl get nodes\nkubectl get pods -A | grep -v -E "Running|Completed"' },
      watchOut: 'If you turned off auto-upgrade to do this by hand, decide whether to turn it back on.',
      verify: { expected: 'Every node is Ready on v{{toVersion}} and no pods are stuck outside Running or Completed.' },
      rollback: 'None: see the control plane step.',
      sources: [S.upgrade],
    },
  ],
  finalChecks: 'az aks show and az aks nodepool list show {{toVersion}} with Succeeded everywhere, no deprecated APIs remain for the next version, and workloads are running.',
  teardown: 'Nothing to remove. Note when the next version leaves support.',
  related: {
    tools: ['kubernetes-yaml-generator', 'cidr-subnet-planner', 'json-yaml-formatter'],
    walkthroughs: ['change-advisory-board'],
    articles: ['it-end-of-support-dates'],
    cheatSheets: [],
    guides: ['aks-baseline-cluster', 'kubeadm-minor-version-upgrade', 'eks-cluster-version-upgrade'],
  },
  nextSteps: [
    { label: 'AKS baseline cluster', href: '/guides/aks-baseline-cluster' },
    { label: 'Generate Kubernetes YAML', href: '/apps/kubernetes-yaml-generator' },
  ],
  faqs: [
    { question: 'Can I skip a Kubernetes version on AKS?', answer: 'Not on a standard version: AKS upgrades go through each minor version in turn. Clusters on AKS long-term support versions can skip minor versions to reach a higher LTS version.' },
    { question: 'Can I downgrade an AKS cluster?', answer: 'No. Neither the control plane nor a node pool can be downgraded, so test the upgrade on a non-production cluster first.' },
    { question: 'Why was my AKS upgrade blocked on deprecated APIs?', answer: 'AKS stops a minor version upgrade if the cluster used a Kubernetes API that the target version removes in the last 12 hours. Update the manifests to supported API versions, wait 12 hours and try again.' },
    { question: 'What max surge should I use for AKS node pools?', answer: 'The default is one extra node at a time. Microsoft recommends 33% for production node pools, as long as you have the quota for the extra nodes.' },
  ],
  status: 'published',
  reviewIntervalDays: 60,
  reviewNotes: 'Written 21 Dec 2026 by build chat 2 (C2 proposal round 2, batch D) under the label-to-source check, roles sourced. Sources: Learn’s Upgrade an AKS cluster, Upgrade node pools, Customize rolling upgrades, and Stop AKS cluster upgrades on API breaking changes. Not run: no Azure subscription here; CI checks the az commands against the CLI’s help. Ours, not Microsoft’s: the State column in the nodepool list query (provisioningState is named on the node pools page), the kubectl get pods filter, a new cluster as the only way back, and the watch-outs about turning auto-upgrade back on and about quota scaling with surge. Rechecked 22 Dec 2026 (re-audit round 10, whole batch): Microsoft’s kubectl get events line joins three reasons with commas, which Kubernetes reads as “all of these”, so it can’t match anything; we use grep instead. Added the unsupported-version case. Microsoft’s pages disagree on how far node pools may lag (two minor versions on the node pools page, three from 1.28 on the cluster page); we keep the stricter two.',
}
