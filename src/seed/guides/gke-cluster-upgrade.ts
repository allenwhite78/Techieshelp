/**
 * Upgrade guide (C2 proposal round 2, batch D, 21 Dec 2026): manually upgrade a GKE Standard cluster one minor version.
 * Fills /end-of-support/google-kubernetes-engine. Label-to-source checked; roles sourced; gcloud help checked here (570.0.0).
 * Sources checked 13–21 Dec 2026:
 * - GKE, Manually upgrading a cluster or node pool: automatic upgrades on by default; Autopilot always upgrades nodes;
 *   `gcloud container get-server-config --location`; `gcloud container clusters upgrade CLUSTER --master --location
 *   --cluster-version`; no more than one minor version at a time for the control plane; 1.34 control planes work with nodes
 *   up to two minor versions earlier; release-channel clusters must pick a valid version for the channel; downgrade only
 *   to an earlier patch of the same minor (and a two-step minor upgrade during its soak); a zonal control plane can't be
 *   changed for a few minutes; node pools `--node-pool=NAME --location` (add --cluster-version); `gcloud container
 *   operations list` / `describe`.
 * - GKE, Node pool upgrade strategies (concepts and how-to): new pools use surge maxSurge=1 maxUnavailable=0; drain
 *   respects PodDisruptionBudget and termination grace for up to one hour, then remaining pods are evicted; surge nodes
 *   use your quota; `gcloud container node-pools update POOL --cluster --max-surge-upgrade --max-unavailable-upgrade`.
 * - GKE, Cluster upgrades: one node pool at a time automatically; node pool upgrades can take a few hours.
 * - Google Cloud IAM, Google Kubernetes Engine roles: roles/container.admin, full management of clusters.
 * - gcloud 570.0.0 help (run here): clusters upgrade (--master, --node-pool, --cluster-version, --location),
 *   get-server-config, operations describe, node-pools list, node-pools rollback (canceled or failed upgrades, best effort).
 */
import type { GuideSeed } from '.'

const S = {
  manual: { title: 'Manually upgrading a cluster or node pool (GKE documentation)', url: 'https://docs.cloud.google.com/kubernetes-engine/docs/how-to/upgrading-a-cluster' },
  strategies: { title: 'Node pool upgrade strategies (GKE documentation)', url: 'https://docs.cloud.google.com/kubernetes-engine/docs/concepts/node-pool-upgrade-strategies' },
  strategiesHowTo: { title: 'Configure node pool upgrade strategies (GKE documentation)', url: 'https://docs.cloud.google.com/kubernetes-engine/docs/how-to/node-pool-upgrade-strategies' },
  upgrades: { title: 'About GKE cluster upgrades (GKE documentation)', url: 'https://docs.cloud.google.com/kubernetes-engine/docs/concepts/cluster-upgrades' },
  roles: { title: 'Google Kubernetes Engine roles and permissions (Google Cloud IAM)', url: 'https://docs.cloud.google.com/iam/docs/roles-permissions/container' },
  rollbackRef: { title: 'gcloud container node-pools rollback (Google Cloud SDK reference)', url: 'https://cloud.google.com/sdk/gcloud/reference/container/node-pools/rollback' },
}

export const gkeClusterUpgrade: GuideSeed = {
  slug: 'gke-cluster-upgrade',
  title: 'Upgrade a GKE cluster and its node pools to the next Kubernetes version',
  summary: 'Upgrade a Google Kubernetes Engine Standard cluster yourself before its version’s standard support ends, instead of waiting for an automatic upgrade: list the versions your release channel offers, upgrade the control plane one minor version with gcloud, set each node pool’s surge settings, then upgrade the node pools and check the operations.',
  outcome: 'By the end the control plane and every node pool run the new version, upgraded at a time you chose, with surge settings that suit your workloads.',
  inShort: 'GKE upgrades clusters automatically by default, but you can upgrade sooner, at a time you choose. List the valid versions with gcloud container get-server-config. Upgrade the control plane with gcloud container clusters upgrade --master, one minor version at a time. Then upgrade each Standard node pool with --node-pool. By default a node pool adds one surge node at a time, and each drain respects pod disruption budgets for up to an hour. After a normal upgrade you can’t take the control plane back to the earlier minor version, so test on another cluster first or use Google’s two-step upgrade.',
  keyPoints: [
    { point: 'The control plane goes up one minor version at a time.' },
    { point: 'After a normal upgrade the control plane can’t go back to the earlier minor version. Only a two-step upgrade can, during its soak time.' },
    { point: 'Autopilot clusters upgrade their nodes themselves; only Standard node pools are upgraded by hand.' },
    { point: 'Node drains respect pod disruption budgets for up to one hour; then the remaining pods are evicted.' },
    { point: 'Surge nodes come out of your quota, so check it before a big node pool upgrade.' },
  ],
  guideType: 'migrate',
  category: 'google-cloud',
  vendors: ['google'],
  product: 'Google Kubernetes Engine',
  difficulty: 'intermediate',
  timeMinutes: 90,
  costNote: 'No charge for the upgrade; surge nodes are billed while they run',
  freeToTry: false,
  worksWith: 'GKE Standard clusters (and Autopilot for the control plane step), gcloud CLI 570.0.0 (December 2026)',
  roles: [
    { role: 'Kubernetes Engine Admin (roles/container.admin) on the project, or a role with the same cluster update permissions' },
  ],
  prerequisites: [
    { item: 'A GKE cluster, and the gcloud CLI signed in with access to its project.' },
    { item: 'kubectl set up for the cluster.' },
    { item: 'The target version’s release notes, and Kubernetes’ deprecated API migration guide.' },
    { item: 'Enough Compute Engine quota for at least one extra node per node pool.' },
  ],
  blastRadius: 'Everything in the cluster. On a zonal cluster you can’t change the cluster’s configuration for a few minutes during the control plane upgrade; node pool upgrades replace nodes and move pods.',
  productionWarning: 'Upgrade a non-production cluster on the same release channel first. Pods that can’t move within an hour are evicted, so make sure important workloads have more than one replica.',
  sceneSlug: 'guide-gke-upgrade',
  variables: [
    { key: 'clusterName', label: 'Cluster name', default: 'contoso-prod', pattern: '^[a-z][a-z0-9-]*$' },
    { key: 'location', label: 'Control plane location (region or zone)', default: 'europe-west2', pattern: '^[a-z]+-[a-z]+[0-9](-[a-z])?$' },
    { key: 'toVersion', label: 'Target GKE version', default: '1.35', pattern: '^1\\.[0-9]{2}(\\.[0-9]+-gke\\.[0-9]+)?$' },
    { key: 'nodePool', label: 'Node pool', default: 'default-pool', pattern: '^[a-z][a-z0-9-]*$' },
  ],
  steps: [
    {
      key: 'versions',
      title: 'Find the versions you can move to',
      diagramFocus: ['cp'],
      why: 'Clusters in a release channel must pick a version that’s valid for that channel. get-server-config lists the valid versions for your location, including each channel’s. Remember the control plane can only go up one minor version at a time.',
      cli: { tool: 'gcloud', code: 'gcloud container clusters describe {{clusterName}} --location={{location}} \\\n    --format="value(currentMasterVersion,releaseChannel.channel)"\n\ngcloud container get-server-config --location={{location}}' },
      watchOut: 'Pick the exact version from the list for your channel (for example 1.35.x-gke.y). GKE also accepts a patch version from a newer channel, but the minor version has to be one your channel offers.',
      verify: { expected: 'You know the cluster’s current version and channel, and the target version is in the list for that channel.' },
      rollback: 'Nothing has changed yet.',
      sources: [S.manual],
    },
    {
      key: 'control-plane',
      title: 'Upgrade the control plane',
      diagramFocus: ['cp'],
      why: 'gcloud container clusters upgrade --master upgrades only the control plane. Leave out --cluster-version to go to the default version. Then check the upgrade operation.',
      cli: { tool: 'gcloud', code: 'gcloud container clusters upgrade {{clusterName}} \\\n    --master \\\n    --location={{location}} \\\n    --cluster-version={{toVersion}}\n\ngcloud container operations list \\\n    --filter="TYPE:UPGRADE_MASTER AND TARGET:{{clusterName}}" \\\n    --location={{location}}' },
      watchOut: 'On a zonal cluster the control plane is briefly unavailable, and you can’t change the cluster’s configuration until it’s back, in a few minutes.',
      verify: { expected: 'The UPGRADE_MASTER operation is DONE and the cluster’s currentMasterVersion is the new version.' },
      rollback: 'After this one-step upgrade you can only go back to an earlier patch of the same minor version. If you want a way back to the previous minor, use Google’s two-step upgrade instead: gcloud beta container clusters upgrade with --control-plane-soak-duration (6 hours to 7 days), for control planes going to 1.33 or later. You can roll back until the soak time ends, but you can’t move node pools to the new minor until then.',
      sources: [S.manual],
    },
    {
      key: 'surge',
      title: 'Set each node pool’s surge settings',
      diagramFocus: ['pool'],
      why: 'New node pools upgrade with maxSurge=1 and maxUnavailable=0: one extra node at a time, so capacity never drops. A larger maxSurge goes faster but needs more quota; maxUnavailable above 0 needs no extra nodes but takes capacity away during the upgrade.',
      cli: { tool: 'gcloud', code: 'gcloud container node-pools list --cluster={{clusterName}} --location={{location}}\n\ngcloud container node-pools update {{nodePool}} \\\n    --cluster={{clusterName}} --location={{location}} \\\n    --max-surge-upgrade=1 --max-unavailable-upgrade=0' },
      watchOut: 'Surge nodes are subject to your Compute Engine quotas and to available capacity. If quota runs out, the upgrade waits.',
      verify: { expected: 'Each pool you’ll upgrade has the surge settings you chose.' },
      rollback: 'Set the values back with the same command.',
      sources: [S.strategies, S.strategiesHowTo],
    },
    {
      key: 'node-pools',
      title: 'Upgrade the node pools',
      diagramFocus: ['pool', 'cp'],
      why: 'Standard node pools stay on the old version until they’re upgraded. For each node GKE adds a new node, cordons the old one and drains it, respecting pod disruption budgets and termination grace periods for up to one hour, then deletes it. Node pools can run up to two minor versions behind the control plane, so you can do them one at a time.',
      cli: { tool: 'gcloud', code: 'gcloud container clusters upgrade {{clusterName}} \\\n    --node-pool={{nodePool}} \\\n    --location={{location}} \\\n    --cluster-version={{toVersion}}\n\n# Follow it\ngcloud container operations list --location={{location}}\ngcloud container operations describe <operation-id> --location={{location}}' },
      watchOut: 'After an hour, pods that still haven’t moved are evicted so the upgrade can carry on. A pod disruption budget that can never be met (for example, one replica with maxUnavailable 0) doesn’t stop the upgrade; it only delays it.',
      verify: { expected: 'The node pool upgrade operation is DONE and kubectl get nodes shows the pool’s nodes Ready on the new version.' },
      rollback: 'If a node pool upgrade fails or you cancel it, gcloud container node-pools rollback {{nodePool}} --cluster={{clusterName}} --location={{location}} makes a best-effort attempt to return the pool to its original state. Once an upgrade has completed, you can downgrade the pool instead: set a maintenance exclusion, then run the upgrade command with the earlier version, up to two minor versions behind the control plane.',
      sources: [S.manual, S.strategies, S.upgrades, S.rollbackRef],
    },
    {
      key: 'check',
      title: 'Check the cluster',
      diagramFocus: ['cp', 'pool'],
      why: 'Confirm every pool has moved, and that nothing is stuck. A node pool upgrade can take a few hours, depending on the strategy, the number of nodes and the workloads.',
      cli: { tool: 'other', code: 'kubectl get nodes\nkubectl get pods -A | grep -v -E "Running|Completed"' },
      watchOut: 'If you upgraded by hand to get ahead of an automatic upgrade, auto-upgrade is still on for the next version. Use maintenance windows and exclusions to choose when that happens.',
      verify: { expected: 'Every node is Ready on the new version and no pods are stuck outside Running or Completed.' },
      rollback: 'See the node pool step; after a one-step upgrade the control plane stays on the new minor version.',
      sources: [S.upgrades, S.manual],
    },
  ],
  finalChecks: 'The control plane and every Standard node pool are on the new version, the upgrade operations are DONE, the surge settings are what you chose, and workloads are running.',
  teardown: 'Nothing to remove. Note the next version’s end of standard support in your calendar.',
  related: {
    tools: ['kubernetes-yaml-generator', 'cidr-subnet-planner', 'json-yaml-formatter'],
    walkthroughs: ['change-advisory-board'],
    articles: ['it-end-of-support-dates'],
    cheatSheets: [],
    guides: ['kubeadm-minor-version-upgrade', 'gcp-vpc-private-subnets-nat', 'gcp-iam-least-privilege'],
  },
  nextSteps: [
    { label: 'Upgrade a kubeadm cluster', href: '/guides/kubeadm-minor-version-upgrade' },
    { label: 'Generate Kubernetes YAML', href: '/apps/kubernetes-yaml-generator' },
  ],
  faqs: [
    { question: 'Does GKE upgrade clusters automatically?', answer: 'Yes. Automatic upgrades are on by default for GKE clusters and Standard node pools. Upgrading by hand lets you go earlier, at a time you choose.' },
    { question: 'Can I skip a minor version when upgrading GKE?', answer: 'Not for the control plane: it goes up one minor version at a time. Node pools can be up to two minor versions behind the control plane.' },
    { question: 'Can I downgrade a GKE cluster?', answer: 'Only to an earlier patch release of the same minor version (and during the soak period of a two-step minor upgrade). Otherwise you can’t downgrade the control plane.' },
    { question: 'How long does GKE wait for pods to drain during a node upgrade?', answer: 'With surge upgrades GKE respects pod disruption budgets and termination grace periods for up to one hour per node, then evicts the remaining pods.' },
  ],
  status: 'published',
  reviewIntervalDays: 60,
  reviewNotes: 'Written 21 Dec 2026 by build chat 2 (C2 proposal round 2, batch D) under the label-to-source check. Sources: GKE’s Manually upgrading a cluster or node pool, Node pool upgrade strategies (concepts and how-to), About cluster upgrades, and Google Cloud IAM’s GKE roles page. Checked here against gcloud 570.0.0 help: clusters upgrade, clusters describe, get-server-config, operations list and describe, node-pools list, update and rollback. Not run against a cluster (no Google Cloud project here). Ours, not Google’s: the clusters describe --format line, the kubectl get pods filter, “or a role with the same cluster update permissions” on the role line, and the note that an unmeetable disruption budget only delays the upgrade (our reading of the one-hour eviction). Google’s how-to shows node-pools update without --location; we add it because the CLI accepts it and the other commands use it. Rechecked 22 Dec 2026 (re-audit round 10, whole batch): added the two-step upgrade as the way back to the earlier minor (the guide said there was none), corrected which versions a channel cluster can take, and added node pool downgrades. The two-step command isn’t shown as a code block because the gcloud beta component couldn’t be installed here to check it.',
}
