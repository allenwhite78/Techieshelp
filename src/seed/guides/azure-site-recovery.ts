/**
 * G2: Azure Site Recovery, Azure to Azure (deploy). Sources checked 11 Dec 2026 against Microsoft Learn: Tutorial:
 * set up disaster recovery for Azure VMs (permissions: subscription Owner/Admin to create the vault, Site Recovery
 * Contributor, Virtual Machine Contributor; vault in any region except the source; Recovery Services vaults → +
 * Create; Enable Site Recovery; Site Recovery → Azure virtual machines → Enable replication; Source, Virtual machines
 * (up to 10), Replication settings, Manage, Review; Replicated items; outbound URLs and service tags; not for
 * encrypted VMs in this tutorial), Run a disaster recovery drill (Replicated items → VM → Test Failover; recovery
 * point options; non-production network; Cleanup test failover → Testing is complete), and Remove servers and disable
 * protection (Replicated items → Disable replication; Mobility service isn't uninstalled automatically).
 */
import type { GuideSeed } from '.'

const ASR = 'https://learn.microsoft.com/en-us/azure/site-recovery'
const S = {
  enable: { title: 'Tutorial: Set up disaster recovery for Azure VMs', url: `${ASR}/azure-to-azure-tutorial-enable-replication` },
  drill: { title: 'Run a disaster recovery drill for Azure VMs', url: `${ASR}/azure-to-azure-tutorial-dr-drill` },
  disable: { title: 'Remove servers and disable protection', url: `${ASR}/site-recovery-manage-registration-and-protection` },
  pricing: { title: 'Azure Site Recovery pricing', url: 'https://azure.microsoft.com/en-gb/pricing/details/site-recovery/' },
}

export const azureSiteRecovery: GuideSeed = {
  slug: 'azure-site-recovery',
  title: 'Azure Site Recovery for Azure VMs',
  summary: 'Replicate Azure virtual machines to a second region with Azure Site Recovery, so a regional outage doesn’t take them down for good: create a Recovery Services vault in the target region, enable replication, open the outbound connections it needs, then prove it with a test failover into an isolated network and clean up.',
  outcome: 'By the end your chosen VMs replicate continuously to a second Azure region, and you’ve proved with a drill that they start there.',
  inShort: 'To protect Azure VMs with Site Recovery, create a Recovery Services vault in a region other than the VMs’ region, select Enable Site Recovery, and under Azure virtual machines select Enable replication. Pick the source region and up to 10 VMs, keep the default replication settings to start, and allow outbound HTTPS to the Site Recovery service tags. Then run a test failover into a non-production network and select Cleanup test failover.',
  keyPoints: [
    { point: 'Create the vault in the target region, never the region the VMs run in.' },
    { point: 'The VMs need outbound HTTPS to Storage, Microsoft Entra ID, EventsHub and AzureSiteRecovery.' },
    { point: 'Test failovers go into a separate, non-production network so they don’t clash with the live VMs.' },
    { point: 'Always select Cleanup test failover afterwards, or the test VMs keep running and costing money.' },
    { point: 'A DR plan you haven’t drilled isn’t a plan: repeat the drill on a schedule.' },
  ],
  guideType: 'deploy',
  category: 'backup',
  vendors: ['microsoft'],
  product: 'Azure Site Recovery',
  difficulty: 'intermediate',
  timeMinutes: 60,
  costNote: 'Charged per protected VM, plus replica storage and compute during failovers; see the Azure Site Recovery pricing page',
  costGbp: null,
  freeToTry: false,
  worksWith: 'Azure portal, Azure Resource Manager VMs (December 2026)',
  licences: 'An Azure subscription. Site Recovery is charged per protected instance.',
  roles: [{ role: 'Owner (or an admin) on the subscription, to create the vault' }, { role: 'Site Recovery Contributor, to manage replication' }, { role: 'Virtual Machine Contributor (or equivalent), to create the replica VMs' }],
  prerequisites: [
    { item: 'The VMs to protect, in {{sourceRegion}}, without disk encryption (encrypted VMs follow a separate Microsoft guide).' },
    { item: 'A target region with capacity for the same VM sizes, for example {{targetRegion}}.' },
    { item: 'An isolated virtual network in the target region for drills, for example {{drillVnet}}.' },
  ],
  blastRadius: 'The VMs you protect. Replication adds a small extension and outbound traffic; drills create separate test VMs.',
  sceneSlug: 'guide-azure-site-recovery',
  variables: [
    { key: 'sourceRegion', label: 'VMs’ region', default: 'UK South', pattern: '^[A-Za-z0-9 ]{3,40}$' },
    { key: 'targetRegion', label: 'Recovery region', default: 'UK West', pattern: '^[A-Za-z0-9 ]{3,40}$' },
    { key: 'rg', label: 'Vault resource group', default: 'rg-dr-ukw-001', pattern: '^[A-Za-z0-9._()-]{1,90}$' },
    { key: 'vaultName', label: 'Recovery Services vault', default: 'rsv-dr-ukw-001', pattern: '^[A-Za-z][A-Za-z0-9-]{1,49}$' },
    { key: 'drillVnet', label: 'Drill virtual network (target region)', default: 'vnet-drill-ukw-001', pattern: '^[A-Za-z0-9._-]{2,64}$' },
  ],
  steps: [
    {
      key: 'vault',
      title: 'Create the vault in the recovery region',
      diagramFocus: ['vault'],
      why: 'The vault holds the replication settings and must survive the outage you’re protecting against, so it goes in the target region.',
      portal: {
        breadcrumb: [{ item: 'Azure portal' }, { item: 'Recovery Services vaults' }, { item: '+ Create' }],
        settings: [
          { setting: 'Resource group', value: '{{rg}}' },
          { setting: 'Vault name', value: '{{vaultName}}' },
          { setting: 'Region', value: '{{targetRegion}} (not {{sourceRegion}})' },
          { setting: 'Then', value: 'Go to resource → Enable Site Recovery' },
        ],
      },
      cli: { tool: 'az', code: 'az backup vault create --resource-group {{rg}} --name {{vaultName}} --location "{{targetRegion}}"' },
      verify: { shell: 'bash', code: 'az backup vault show --resource-group {{rg}} --name {{vaultName}} --query location --output tsv', expected: 'The target region’s name, not the source region’s.' },
      rollback: 'Delete the vault while nothing is protected in it.',
      sources: [S.enable],
    },
    {
      key: 'network',
      title: 'Allow the outbound connections replication needs',
      diagramFocus: ['source', 'vault'],
      why: 'Replication traffic leaves the VMs over HTTPS. If a network security group or firewall blocks it, replication fails.',
      portal: {
        breadcrumb: [{ item: 'Network security groups (or your firewall)' }, { item: 'Outbound security rules' }],
        settings: [
          { setting: 'Allow outbound 443 to service tags', value: 'Storage, AzureActiveDirectory, EventHub, AzureSiteRecovery' },
          { setting: 'Optional', value: 'GuestAndHybridManagement, for automatic agent upgrades' },
          { setting: 'Proxies', value: 'No authenticating proxy; bypass 169.254.169.254' },
        ],
      },
      watchOut: 'Microsoft lists these service tags as Storage, Microsoft Entra ID, EventsHub and AzureSiteRecovery. Check the tag names in the NSG picker match.',
      verify: { expected: 'The VMs’ NSGs or firewall allow HTTPS to those service tags.' },
      rollback: 'Remove the rules (replication then stops working).',
      sources: [S.enable],
    },
    {
      key: 'replicate',
      title: 'Enable replication',
      diagramFocus: ['source', 'vault', 'target'],
      why: 'Site Recovery copies the VMs’ disks to the target region continuously and keeps recovery points.',
      portal: {
        breadcrumb: [{ item: '{{vaultName}}' }, { item: 'Site Recovery' }, { item: 'Azure virtual machines' }, { item: 'Enable replication' }],
        settings: [
          { setting: 'Source: Region', value: '{{sourceRegion}}' },
          { setting: 'Virtual machines', value: 'Up to 10 per run' },
          { setting: 'Replication settings', value: 'Defaults to start (target region {{targetRegion}})' },
          { setting: 'Manage', value: 'Default replication policy; replication group only for multi-VM consistency' },
        ],
      },
      verify: { expected: 'The VMs appear under {{vaultName}} → Replicated items, and their status moves to protected once initial replication completes.' },
      rollback: 'Replicated items → the VM → Disable replication.',
      sources: [S.enable],
    },
    {
      key: 'drill',
      title: 'Run a test failover into the drill network',
      diagramFocus: ['target'],
      why: 'A drill proves the VMs start in the recovery region, without touching the live VMs or their network.',
      portal: {
        breadcrumb: [{ item: '{{vaultName}}' }, { item: 'Replicated items' }, { item: 'The VM' }, { item: 'Test Failover' }],
        settings: [
          { setting: 'Recovery point', value: 'Latest processed (low RTO) or Latest app-consistent' },
          { setting: 'Azure virtual network', value: '{{drillVnet}} (non-production)' },
        ],
      },
      verify: { expected: 'The test VM is running in {{targetRegion}}, the right size, on {{drillVnet}}, and your application check passes.' },
      rollback: 'Clean up the test failover (next step).',
      sources: [S.drill],
    },
    {
      key: 'cleanup',
      title: 'Clean up the test failover and record the result',
      diagramFocus: ['target', 'vault'],
      why: 'Test VMs cost money and can confuse people. Recording what you found makes the next drill better.',
      portal: {
        breadcrumb: [{ item: 'Replicated items' }, { item: 'The VM' }, { item: 'Essentials' }, { item: 'Cleanup test failover' }],
        settings: [
          { setting: 'Notes', value: 'What worked, what didn’t, how long it took' },
          { setting: 'Testing is complete', value: 'Tick, then OK' },
        ],
      },
      watchOut: 'Put the next drill in the calendar now, on a schedule agreed with the service owner.',
      verify: { expected: 'The test VMs are gone, and the notes are in your DR records.' },
      rollback: 'Nothing to undo.',
      sources: [S.drill],
    },
  ],
  goodLooksLike: [
    { item: 'The vault is in the recovery region, and every critical VM is in Replicated items.' },
    { item: 'Outbound HTTPS to the Site Recovery service tags is allowed.' },
    { item: 'Drills run on a schedule into an isolated network, always cleaned up.' },
    { item: 'RPO and RTO targets written down, and drill results compared against them.' },
  ],
  teardown: 'For a trial: in the vault, open Replicated items and select Disable replication for each VM. The Mobility service isn’t removed automatically, so uninstall it from the VM if you won’t protect it again. Then delete the vault and {{rg}}:\n\naz group delete --name {{rg}} --yes',
  related: {
    tools: ['ha-dr-planner', 'sla-ola-builder', 'backup-retention-calculator'],
    walkthroughs: ['dr-failover-failback', 'backup-3-2-1-restore'],
    articles: ['rpo-rto-disaster-recovery-strategy'],
    cheatSheets: ['azure-cli'],
    guides: ['azure-backup-vms', 'azure-budgets-cost-alerts'],
  },
  nextSteps: [
    { label: 'Azure Backup for VMs', href: '/guides/azure-backup-vms' },
    { label: 'HA & DR Planner', href: '/apps/ha-dr-planner' },
  ],
  faqs: [
    { question: 'Which region should the Recovery Services vault be in?', answer: 'Any region except the one the VMs run in. Put it in the region you’d fail over to.' },
    { question: 'How do I enable replication for Azure VMs?', answer: 'In the vault, go to Site Recovery → Azure virtual machines → Enable replication, choose the source region and up to 10 VMs, and review.' },
    { question: 'What network access does Site Recovery need?', answer: 'Outbound HTTPS (443) to the Storage, Microsoft Entra ID, EventsHub and AzureSiteRecovery service tags. Authenticating proxies aren’t supported.' },
    { question: 'How do I test Azure Site Recovery without affecting production?', answer: 'Run a Test Failover into a non-production virtual network, check the VM, then select Cleanup test failover.' },
    { question: 'Is Site Recovery the same as Azure Backup?', answer: 'No. Backup keeps restore points for recovering data; Site Recovery keeps VMs replicated to another region so you can run them there during an outage. Many services need both.' },
  ],
  status: 'published',
  reviewNotes: 'Written 11 Dec 2026 from Microsoft Learn: the Azure-to-Azure enable replication tutorial (permissions, vault region, portal path, wizard tabs, up to 10 VMs, outbound URLs and service tags, proxies), the DR drill tutorial (Test Failover, recovery point options, non-production network, cleanup) and the disable protection page. The NSG service tag names in the portal (AzureActiveDirectory, EventHub) differ slightly from Learn’s list, so the guide asks readers to check them. az backup vault create also creates Recovery Services vaults; only the portal path is from the tutorial.',
}
