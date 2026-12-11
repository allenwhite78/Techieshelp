/**
 * G2: Azure landing zone starter (deploy). Sources checked 11 Dec 2026 against Microsoft Learn: Cloud Adoption
 * Framework management groups design area (intermediate root under the tenant root group with a prefix; Platform with
 * Management, Connectivity, Identity and Security; Landing zones with Corp, Online and Local; Sandboxes;
 * Decommissioned; keep the hierarchy to three or four levels; limit policy assignments at the root; a dedicated
 * default management group for new subscriptions; enable RBAC authorisation in hierarchy settings), Azure CLI
 * az account management-group create / show, subscription add and hierarchy-settings create (-m default group,
 * -r require authorisation; root management group only), az policy assignment create (--scope at a management group,
 * -p parameters, --enforcement-mode Default / DoNotEnforce), Manage management groups (move permissions; deleting needs
 * no children and write permissions; az account management-group delete), and the built-in policy list (Allowed
 * locations).
 */
import type { GuideSeed } from '.'

const CLI = 'https://learn.microsoft.com/en-us/cli/azure'
const S = {
  caf: { title: 'Management groups (Azure landing zone design area)', url: 'https://learn.microsoft.com/en-us/azure/cloud-adoption-framework/ready/landing-zone/design-area/resource-org-management-groups' },
  mg: { title: 'az account management-group', url: `${CLI}/account/management-group` },
  mgSub: { title: 'az account management-group subscription', url: `${CLI}/account/management-group/subscription` },
  hierarchy: { title: 'az account management-group hierarchy-settings', url: `${CLI}/account/management-group/hierarchy-settings` },
  assign: { title: 'az policy assignment', url: `${CLI}/policy/assignment` },
  manage: { title: 'Manage your Azure management groups', url: 'https://learn.microsoft.com/en-us/azure/governance/management-groups/manage' },
  allowedLocations: { title: 'Allowed locations policy definition (Azure/azure-policy)', url: 'https://github.com/Azure/azure-policy/blob/master/built-in-policies/policyDefinitions/General/AllowedLocations_Deny.json' },
  builtIn: { title: 'Azure Policy built-in policy definitions', url: 'https://learn.microsoft.com/en-us/azure/governance/policy/samples/built-in-policies' },
}

export const azureLandingZoneStarter: GuideSeed = {
  slug: 'azure-landing-zone-starter',
  title: 'Azure landing zone starter',
  summary: 'Lay the foundations of an Azure landing zone the way the Cloud Adoption Framework describes: an intermediate root management group under the tenant root, Platform, Landing zones, Sandbox and Decommissioned groups beneath it, new subscriptions landing in Sandbox by default, only authorised people creating management groups, subscriptions moved into place, and an Allowed locations policy trialled in DoNotEnforce mode before it’s enforced.',
  outcome: 'By the end your subscriptions sit in a Cloud Adoption Framework-style management group hierarchy, new ones can’t land at the root, and resources can only be created in the regions you allow.',
  inShort: 'To start an Azure landing zone, create an intermediate root management group under the tenant root group, then Platform (with Management, Connectivity and Identity), Landing zones (with Corp and Online), Sandbox and Decommissioned beneath it. Set Sandbox as the default management group for new subscriptions and require authorisation to create management groups. Move your subscriptions into place, then assign the built-in Allowed locations policy at the intermediate root in DoNotEnforce mode, check compliance, and switch it to Default.',
  keyPoints: [
    { point: 'Put everything under your own intermediate root, not the tenant root group.' },
    { point: 'Keep the hierarchy flat: three or four levels at most.' },
    { point: 'Send new subscriptions to a dedicated default group, such as Sandbox.' },
    { point: 'Only let authorised people create management groups.' },
    { point: 'Trial policies in DoNotEnforce mode before enforcing them.' },
  ],
  guideType: 'deploy',
  category: 'azure',
  vendors: ['azure'],
  product: 'Azure management groups and Azure Policy',
  difficulty: 'intermediate',
  timeMinutes: 60,
  costNote: 'Management groups and Azure Policy assignments like these have no charge',
  costGbp: 0,
  freeToTry: true,
  worksWith: 'Azure CLI 2.x and the Azure portal (December 2026)',
  licences: 'No extra licences.',
  roles: [{ role: 'Management Group Contributor (or Owner) at the tenant root management group' }, { role: 'Owner on each subscription you move' }, { role: 'Resource Policy Contributor (or Owner) at {{prefix}} for the policy assignment' }],
  prerequisites: [
    { item: 'Your tenant ID ({{tenantId}}), which is also the name of the tenant root management group.' },
    { item: 'The subscriptions you want to place, and which group each belongs in.' },
    { item: 'The Azure regions your organisation allows ({{region1}}, {{region2}}).' },
  ],
  blastRadius: 'Every subscription you move under {{prefix}}. Policy assignments and role assignments inherited from management groups apply to them.',
  productionWarning: 'Moving a subscription changes which inherited policies and role assignments apply to it. Check existing assignments at the old and new parents before moving production subscriptions.',
  sceneSlug: 'guide-azure-landing-zone',
  variables: [
    { key: 'prefix', label: 'Management group prefix', default: 'contoso', pattern: '^[a-z0-9-]{2,30}$' },
    { key: 'orgName', label: 'Organisation display name', default: 'Contoso', pattern: '^[A-Za-z0-9 ._-]{2,64}$' },
    { key: 'tenantId', label: 'Tenant ID', default: '00000000-0000-0000-0000-000000000000', pattern: '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' },
    { key: 'subscriptionId', label: 'Subscription to move', default: '00000000-0000-0000-0000-000000000001', pattern: '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' },
    { key: 'region1', label: 'Allowed region 1', default: 'uksouth', pattern: '^[a-z0-9]{3,30}$' },
    { key: 'region2', label: 'Allowed region 2', default: 'ukwest', pattern: '^[a-z0-9]{3,30}$' },
  ],
  steps: [
    {
      key: 'root',
      title: 'Create your intermediate root',
      diagramFocus: ['root'],
      why: 'A prefixed group under the tenant root holds everything you manage, so you never assign policy to the tenant root group itself.',
      cli: { tool: 'az', code: 'az account management-group create --name {{prefix}} --display-name "{{orgName}}"' },
      verify: { shell: 'bash', code: 'az account management-group show --name {{prefix}}', expected: 'The group exists with display name {{orgName}}.' },
      rollback: 'az account management-group delete --name {{prefix}} (only while it’s empty).',
      sources: [S.caf, S.mg, S.manage],
    },
    {
      key: 'hierarchy',
      title: 'Create the Platform, Landing zones, Sandbox and Decommissioned groups',
      diagramFocus: ['platform', 'landing', 'sandbox'],
      why: 'This is the Cloud Adoption Framework layout: shared platform services, application landing zones, a place to experiment, and a place for retired subscriptions.',
      cli: { tool: 'az', code: 'az account management-group create --name {{prefix}}-platform --display-name "Platform" --parent {{prefix}}\naz account management-group create --name {{prefix}}-management --display-name "Management" --parent {{prefix}}-platform\naz account management-group create --name {{prefix}}-connectivity --display-name "Connectivity" --parent {{prefix}}-platform\naz account management-group create --name {{prefix}}-identity --display-name "Identity" --parent {{prefix}}-platform\naz account management-group create --name {{prefix}}-landingzones --display-name "Landing zones" --parent {{prefix}}\naz account management-group create --name {{prefix}}-corp --display-name "Corp" --parent {{prefix}}-landingzones\naz account management-group create --name {{prefix}}-online --display-name "Online" --parent {{prefix}}-landingzones\naz account management-group create --name {{prefix}}-sandbox --display-name "Sandbox" --parent {{prefix}}\naz account management-group create --name {{prefix}}-decommissioned --display-name "Decommissioned" --parent {{prefix}}' },
      watchOut: 'Keep it to three or four levels. Add Security or Local groups only when you have subscriptions for them.',
      verify: { shell: 'bash', code: 'az account management-group show --name {{prefix}} -e -r', expected: 'The tree shows Platform (Management, Connectivity, Identity), Landing zones (Corp, Online), Sandbox and Decommissioned under {{prefix}}.' },
      rollback: 'Delete empty groups with az account management-group delete, children first.',
      sources: [S.caf, S.mg],
    },
    {
      key: 'settings',
      title: 'Send new subscriptions to Sandbox and lock down group creation',
      diagramFocus: ['tenant', 'sandbox'],
      why: 'Without this, new subscriptions land at the tenant root, and anyone can create management groups.',
      cli: { tool: 'az', code: 'az account management-group hierarchy-settings create --name {{tenantId}} -m /providers/Microsoft.Management/managementGroups/{{prefix}}-sandbox -r True' },
      watchOut: 'Hierarchy settings can only be set on the tenant root management group, whose name is the tenant ID.',
      verify: { expected: 'The command’s output shows defaultManagementGroup as {{prefix}}-sandbox and requireAuthorizationForGroupCreation as true.' },
      rollback: 'Run the same command with -m pointing at the tenant root and -r False.',
      sources: [S.hierarchy, S.caf],
    },
    {
      key: 'move',
      title: 'Move subscriptions into place',
      diagramFocus: ['landing', 'subs'],
      why: 'A subscription inherits the policies and access of the group it sits in, so placing it is what applies your governance.',
      cli: { tool: 'az', code: 'az account management-group subscription add --name {{prefix}}-corp --subscription {{subscriptionId}}' },
      watchOut: 'Moving needs write access on the subscription and on both the old and new parent groups.',
      verify: { shell: 'bash', code: 'az account management-group show --name {{prefix}}-corp -e', expected: 'The subscription is listed as a child of {{prefix}}-corp.' },
      rollback: 'Run subscription add again with the previous group’s name.',
      sources: [S.mgSub, S.manage],
    },
    {
      key: 'policy',
      title: 'Trial an Allowed locations policy, then enforce it',
      diagramFocus: ['root', 'policy'],
      why: 'Allowed locations stops resources being created outside your approved regions. DoNotEnforce shows what would be denied without denying it.',
      cli: { tool: 'az', code: 'az policy assignment create --name allowed-locations --display-name "Allowed locations" --scope "/providers/Microsoft.Management/managementGroups/{{prefix}}" --policy e56962a6-4747-49cd-b67b-bf8b01975c4c -p "{ \'listOfAllowedLocations\': { \'value\': [ \'{{region1}}\', \'{{region2}}\' ] } }" --enforcement-mode DoNotEnforce' },
      watchOut: 'Once compliance results look right, update the assignment’s enforcement mode to Default (in the portal under Policy → Assignments, or with az policy assignment update).',
      verify: { expected: 'Policy → Compliance shows the assignment at {{prefix}}, listing any existing resources outside {{region1}} and {{region2}} as non-compliant.' },
      rollback: 'az policy assignment delete --name allowed-locations --scope "/providers/Microsoft.Management/managementGroups/{{prefix}}"',
      sources: [S.assign, S.builtIn, S.allowedLocations, S.caf],
    },
  ],
  teardown: 'Delete the policy assignment, move subscriptions back to their previous group, reset the hierarchy settings, then delete the empty management groups, children first.',
  related: {
    tools: ['cloud-naming-generator', 'tag-strategy-builder', 'budget-alert-generator'],
    walkthroughs: ['azure-landing-zone', 'azure-management-hierarchy', 'azure-policy-effects'],
    articles: ['cloud-tagging-strategy', 'cloud-naming-convention-azure-aws-gcp'],
    cheatSheets: ['azure-cli'],
    guides: ['azure-hub-and-spoke-network', 'azure-budgets-cost-alerts', 'defender-for-cloud-baseline'],
  },
  nextSteps: [
    { label: 'Azure hub-and-spoke network', href: '/guides/azure-hub-and-spoke-network' },
    { label: 'Azure management hierarchy (walkthrough)', href: '/walkthroughs/azure-management-hierarchy' },
  ],
  faqs: [
    { question: 'What management groups does an Azure landing zone use?', answer: 'An intermediate root under the tenant root group, with Platform (Management, Connectivity, Identity, Security), Landing zones (Corp, Online, Local), Sandbox and Decommissioned beneath it.' },
    { question: 'How do I stop new subscriptions landing at the tenant root?', answer: 'Set a default management group in the hierarchy settings of the tenant root management group, for example with az account management-group hierarchy-settings create -m.' },
    { question: 'How deep should a management group hierarchy be?', answer: 'The Cloud Adoption Framework recommends keeping it reasonably flat, ideally three to four levels.' },
    { question: 'How do I test an Azure Policy without blocking anything?', answer: 'Assign it with enforcement mode DoNotEnforce, review compliance, then change it to Default.' },
  ],
  status: 'published',
  reviewIntervalDays: 180,
  reviewNotes: 'Written 11 Dec 2026 from Microsoft Learn: CAF management groups design area, the az account management-group commands, az policy assignment and Manage management groups. Group names follow the CAF table with the prefix; Sandbox as the default group is our choice of “dedicated management group”. Deliberately a starter: no platform resources (logging, connectivity) are deployed here.',
}
