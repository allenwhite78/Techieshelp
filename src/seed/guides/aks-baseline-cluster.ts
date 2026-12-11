/**
 * G2: AKS baseline cluster (deploy). Sources checked 11 Dec 2026 against Microsoft Learn: AKS pricing tiers (Free for
 * dev/test; Standard for production, with the uptime SLA; --tier standard; changeable with az aks update), Availability
 * zones (--zones 1 2 3 with --node-count 3; zones can't be changed after a node pool is created), Azure CNI Overlay
 * (--network-plugin azure --network-plugin-mode overlay --pod-cidr; default 10.244.0.0/16), Microsoft Entra
 * authorisation with Azure RBAC (--enable-aad --enable-azure-rbac; az role assignment create at the cluster scope),
 * Disable local accounts (--disable-local-accounts with --enable-aad and --aad-admin-group-object-ids; get-credentials
 * --admin then fails), Auto-upgrade (stable or rapid recommended for AKS Standard; --auto-upgrade-channel stable;
 * maintenance windows of four hours or more), and System node pools (at least two nodes, three recommended; user pools
 * hold apps; the CriticalAddonsOnly taint).
 */
import type { GuideSeed } from '.'

const AKS = 'https://learn.microsoft.com/en-us/azure/aks'
const S = {
  tier: { title: 'Free and Standard pricing tiers for AKS cluster management', url: `${AKS}/free-standard-pricing-tiers` },
  zones: { title: 'Configure availability zones in AKS', url: `${AKS}/reliability-availability-zones-configure` },
  overlay: { title: 'Configure Azure CNI Overlay networking in AKS', url: `${AKS}/azure-cni-overlay` },
  rbac: { title: 'Use Microsoft Entra ID and Azure RBAC for Kubernetes authorization', url: `${AKS}/entra-id-authorization` },
  local: { title: 'Manage local accounts with Microsoft Entra integration', url: `${AKS}/local-accounts` },
  upgrade: { title: 'Automatically upgrade an AKS cluster', url: `${AKS}/auto-upgrade-cluster` },
  pools: { title: 'Manage system node pools in AKS', url: `${AKS}/use-system-pools` },
}

export const aksBaselineCluster: GuideSeed = {
  slug: 'aks-baseline-cluster',
  title: 'AKS baseline cluster',
  summary: 'Create a production-ready Azure Kubernetes Service cluster with safe defaults from the start: the Standard tier with its uptime SLA, nodes across three availability zones, Azure CNI Overlay networking, Microsoft Entra sign-in with Azure RBAC and no local accounts, automatic upgrades on the stable channel, and a separate user node pool for your apps.',
  outcome: 'By the end you have a zone-redundant AKS cluster where every person signs in with Entra ID, access is granted with Azure roles, the static admin credential is switched off, and Kubernetes keeps itself on a supported version.',
  inShort: 'To create a baseline AKS cluster, run az aks create with --tier standard, --node-count 3 --zones 1 2 3, --network-plugin azure --network-plugin-mode overlay, --enable-aad --enable-azure-rbac with your admin group, --disable-local-accounts and --auto-upgrade-channel stable. Add a user node pool for applications, give teams access with Azure Kubernetes Service RBAC roles at the cluster scope, and check that az aks get-credentials --admin is refused.',
  keyPoints: [
    { point: 'Use the Standard tier for production: it includes the uptime SLA.' },
    { point: 'Choose zones when you create a node pool; you can’t change them later.' },
    { point: 'Microsoft Entra sign-in with Azure RBAC means access is managed like any other Azure resource.' },
    { point: 'Disabling local accounts stops anyone using the static cluster-admin credential.' },
    { point: 'Keep apps on a user node pool and the system pool for system pods.' },
  ],
  guideType: 'deploy',
  category: 'azure',
  vendors: ['azure'],
  product: 'Azure Kubernetes Service',
  difficulty: 'intermediate',
  timeMinutes: 60,
  costNote: 'You pay for the node VMs and disks, plus the Standard tier’s hourly cluster charge; see the Azure pricing calculator for your VM size and Region',
  costGbp: null,
  freeToTry: false,
  worksWith: 'Azure CLI 2.x and kubectl (December 2026)',
  licences: 'No licence; Azure consumption charges apply.',
  roles: [{ role: 'Contributor on the resource group (to create the cluster)' }, { role: 'User Access Administrator or Owner at the cluster scope (to assign Kubernetes RBAC roles)' }],
  prerequisites: [
    { item: 'Azure CLI and kubectl installed, signed in to the right subscription.' },
    { item: 'An Entra group for cluster admins ({{adminGroupId}}) and one for app teams ({{teamGroupId}}).' },
    { item: 'A pod address range ({{podCidr}}) that doesn’t clash with your networks.' },
  ],
  blastRadius: 'Only the new resource group and cluster.',
  productionWarning: 'Auto-upgrade restarts nodes. Set a planned maintenance window (Microsoft suggests four hours or more) before running production workloads.',
  sceneSlug: 'guide-aks-baseline',
  variables: [
    { key: 'resourceGroup', label: 'Resource group', default: 'rg-aks-uks-001', pattern: '^[A-Za-z0-9._()-]{1,90}$' },
    { key: 'location', label: 'Azure region', default: 'uksouth', pattern: '^[a-z0-9]{3,30}$' },
    { key: 'clusterName', label: 'Cluster name', default: 'aks-uks-001', pattern: '^[A-Za-z0-9-]{1,63}$' },
    { key: 'podCidr', label: 'Pod CIDR', default: '192.168.0.0/16', pattern: '^\\d{1,3}(\\.\\d{1,3}){3}/\\d{1,2}$' },
    { key: 'adminGroupId', label: 'Cluster admins group object ID', default: '00000000-0000-0000-0000-000000000000', pattern: '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' },
    { key: 'teamGroupId', label: 'App team group object ID', default: '00000000-0000-0000-0000-000000000001', pattern: '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' },
  ],
  steps: [
    {
      key: 'rg',
      title: 'Create the resource group',
      diagramFocus: ['cluster'],
      why: 'Keeping the cluster in its own resource group makes access, cost and teardown simple.',
      cli: { tool: 'az', code: 'az group create --name {{resourceGroup}} --location {{location}}' },
      verify: { shell: 'bash', code: 'az group show --name {{resourceGroup}} --query properties.provisioningState -o tsv', expected: 'Succeeded' },
      rollback: 'az group delete --name {{resourceGroup}}',
      sources: [S.tier],
    },
    {
      key: 'create',
      title: 'Create the cluster with baseline settings',
      diagramFocus: ['cluster', 'system', 'entra'],
      why: 'These settings are hard or impossible to change later (zones especially), so they go in at creation.',
      cli: { tool: 'az', code: 'az aks create \\\n  --resource-group {{resourceGroup}} \\\n  --name {{clusterName}} \\\n  --location {{location}} \\\n  --tier standard \\\n  --node-count 3 \\\n  --zones 1 2 3 \\\n  --network-plugin azure \\\n  --network-plugin-mode overlay \\\n  --pod-cidr {{podCidr}} \\\n  --enable-aad \\\n  --enable-azure-rbac \\\n  --aad-admin-group-object-ids {{adminGroupId}} \\\n  --disable-local-accounts \\\n  --auto-upgrade-channel stable \\\n  --generate-ssh-keys' },
      watchOut: 'You can’t change the zones of a node pool after it’s created; you’d have to add a new pool and move workloads.',
      verify: { shell: 'bash', code: 'az aks show --resource-group {{resourceGroup}} --name {{clusterName}} --query "{tier:sku.tier, localAccountsDisabled:disableLocalAccounts, upgrade:autoUpgradeProfile.upgradeChannel}" -o table', expected: 'Standard, true, stable.' },
      rollback: 'az aks delete --resource-group {{resourceGroup}} --name {{clusterName}}',
      sources: [S.tier, S.zones, S.overlay, S.rbac, S.local, S.upgrade],
    },
    {
      key: 'userpool',
      title: 'Add a user node pool for applications',
      diagramFocus: ['user', 'system'],
      why: 'The system pool runs Kubernetes’ own pods; apps on a separate user pool can’t starve them, and the user pool can scale independently.',
      cli: { tool: 'az', code: 'az aks nodepool add \\\n  --resource-group {{resourceGroup}} \\\n  --cluster-name {{clusterName}} \\\n  --name apps \\\n  --mode User \\\n  --node-count 3 \\\n  --zones 1 2 3' },
      watchOut: 'To keep app pods off the system pool entirely, Microsoft’s pattern is a system pool with the CriticalAddonsOnly=true:NoSchedule taint.',
      verify: { shell: 'bash', code: 'az aks nodepool list --resource-group {{resourceGroup}} --cluster-name {{clusterName}} --query "[].{name:name, mode:mode, count:count}" -o table', expected: 'The system pool and apps (User), three nodes each.' },
      rollback: 'az aks nodepool delete --resource-group {{resourceGroup}} --cluster-name {{clusterName}} --name apps',
      sources: [S.pools],
    },
    {
      key: 'access',
      title: 'Give the app team access with an Azure role',
      diagramFocus: ['entra', 'cluster'],
      why: 'With Azure RBAC, Kubernetes permissions are Azure role assignments, so they’re audited and reviewed like everything else.',
      cli: { tool: 'az', code: 'AKS_ID=$(az aks show --resource-group {{resourceGroup}} --name {{clusterName}} --query id --output tsv)\naz role assignment create --role "Azure Kubernetes Service RBAC Admin" --assignee {{teamGroupId}} --scope $AKS_ID' },
      watchOut: 'Scope roles to a namespace (append /namespaces/<name> to the scope) when a team only needs its own namespace.',
      verify: { shell: 'bash', code: 'az role assignment list --scope $AKS_ID --query "[].{role:roleDefinitionName, principal:principalId}" -o table', expected: 'The app team group holds Azure Kubernetes Service RBAC Admin on the cluster.' },
      rollback: 'az role assignment delete --role "Azure Kubernetes Service RBAC Admin" --assignee {{teamGroupId}} --scope $AKS_ID',
      sources: [S.rbac],
    },
    {
      key: 'verify',
      title: 'Sign in with Entra ID and prove local accounts are off',
      diagramFocus: ['entra', 'cluster'],
      why: 'This confirms people get in only with their own Entra identity, and that the static admin credential can’t be fetched.',
      cli: { tool: 'az', code: 'az aks get-credentials --resource-group {{resourceGroup}} --name {{clusterName}}\nkubectl get nodes -o wide\naz aks get-credentials --resource-group {{resourceGroup}} --name {{clusterName}} --admin' },
      verify: { expected: 'kubectl asks you to sign in with Entra ID, then lists six nodes across zones. The --admin request fails with “Getting static credential isn’t allowed because this cluster is set to disable local accounts.”' },
      rollback: 'Nothing to undo.',
      sources: [S.local, S.rbac],
    },
  ],
  teardown: 'az group delete --name {{resourceGroup}} removes the cluster and everything in its resource group, including the separate node resource group AKS created.',
  related: {
    tools: ['cidr-subnet-planner', 'cloud-naming-generator', 'iac-snippet-generator'],
    walkthroughs: ['azure-rbac-evaluation', 'azure-landing-zone'],
    articles: ['subnet-planning-azure-aws-guide'],
    cheatSheets: ['azure-cli'],
    guides: ['azure-landing-zone-starter', 'azure-key-vault-managed-identity'],
  },
  nextSteps: [
    { label: 'Azure landing zone starter', href: '/guides/azure-landing-zone-starter' },
  ],
  faqs: [
    { question: 'Should I use the Free or Standard tier for AKS?', answer: 'Free is for development, testing and learning. Standard is for production: it includes the uptime SLA, and you can switch tiers later with az aks update --tier.' },
    { question: 'Can I add availability zones to an existing AKS node pool?', answer: 'No. Zones are fixed when a node pool is created; add a new pool with the zones you want and move workloads.' },
    { question: 'Why disable local accounts in AKS?', answer: 'It stops anyone fetching the static cluster-admin credential, so every sign-in goes through Microsoft Entra ID. It needs Entra integration enabled.' },
    { question: 'Which auto-upgrade channel should I use?', answer: 'Microsoft suggests stable or rapid for AKS Standard clusters, so they stay within the supported version window.' },
  ],
  status: 'published',
  reviewIntervalDays: 90,
  reviewNotes: 'Written 11 Dec 2026 from Microsoft Learn: pricing tiers, availability zones, CNI Overlay, Entra authorisation with Azure RBAC, local accounts, auto-upgrade and system node pools. The flags combine Learn’s separate examples into one create command. Node OS upgrade channel and the maintenance window command aren’t shown because the fetched pages didn’t give them. AKS changes quickly: 90-day review.',
}
