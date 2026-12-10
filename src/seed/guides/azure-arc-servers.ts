/**
 * G2: Azure Arc-enabled servers (deploy). Sources checked 10 Dec 2026 against Microsoft Learn: Connected Machine agent
 * prerequisites (resource providers and register commands; roles; supported OS; don't install on Azure VMs except to
 * test; networking requirements page), Connect hybrid machines using the Azure portal (local admin on the machine;
 * Azure Connected Machine Onboarding or Resource Administrator, not Owner; Azure Arc → Infrastructure → Machines →
 * Onboard/Create → Onboard existing machines; Authenticate machines manually; OnboardingScript.ps1/.sh; connect
 * parameters; verify in aka.ms/hybridmachineportal), Connect hybrid machines at scale with a service principal (role,
 * scope, secret duration, used only for onboarding, script with Authenticate machines automatically), azcmagent show,
 * and azcmagent disconnect.
 */
import type { GuideSeed } from '.'

const LEARN = 'https://learn.microsoft.com/en-us'
const S = {
  prereqs: { title: 'Connected Machine agent prerequisites', url: `${LEARN}/azure/azure-arc/servers/prerequisites` },
  network: { title: 'Connected Machine agent network requirements', url: `${LEARN}/azure/azure-arc/servers/network-requirements` },
  portal: { title: 'Connect hybrid machines to Azure using the Azure portal', url: `${LEARN}/azure/azure-arc/servers/onboard-portal` },
  scale: { title: 'Connect hybrid machines to Azure at scale with a service principal', url: `${LEARN}/azure/azure-arc/servers/onboard-service-principal` },
  show: { title: 'azcmagent show', url: `${LEARN}/azure/azure-arc/servers/azcmagent-show` },
  disconnect: { title: 'azcmagent disconnect', url: `${LEARN}/azure/azure-arc/servers/azcmagent-disconnect` },
  roleCli: { title: 'az role assignment', url: `${LEARN}/cli/azure/role/assignment` },
}

export const azureArcServers: GuideSeed = {
  slug: 'azure-arc-servers',
  title: 'Azure Arc-enabled servers',
  summary: 'Bring on-premises and other-cloud Windows and Linux servers into Azure with Azure Arc, so you can tag them, apply Azure Policy, monitor them with Log Analytics and update them with Azure Update Manager: register the providers, onboard one server by hand, then onboard the rest with a least-privileged service principal.',
  outcome: 'By the end your test server shows as an Azure Arc machine in a dedicated resource group with a recent heartbeat, and you have a safe, repeatable way to onboard the rest.',
  inShort: 'To Arc-enable servers, register the Microsoft.HybridCompute, Microsoft.GuestConfiguration and Microsoft.HybridConnectivity resource providers, check the server can reach the Azure Arc endpoints, then in Azure Arc → Infrastructure → Machines → Onboard/Create → Onboard existing machines generate a script and run it as an administrator on the server. Check azcmagent show reports Connected. For many servers, use a service principal with only the Azure Connected Machine Onboarding role on the target resource group.',
  keyPoints: [
    { point: 'Arc is for machines outside Azure: don’t install it on Azure VMs except to test.' },
    { point: 'Register the Arc resource providers in the subscription first.' },
    { point: 'Onboard with the Azure Connected Machine Onboarding role, not Owner.' },
    { point: 'For scale, use a service principal scoped to one resource group, with a short-lived secret that is only used during onboarding.' },
    { point: 'The agent needs outbound access to Azure endpoints (directly, through a proxy or Private Link): check the networking requirements first.' },
  ],
  guideType: 'deploy',
  category: 'azure',
  vendors: ['azure'],
  product: 'Azure Arc',
  difficulty: 'intermediate',
  timeMinutes: 45,
  costNote: 'Connecting servers to Azure Arc is free; services you then use on them (such as Defender for Servers, Update Manager or Log Analytics) are charged as normal. Check the Azure pricing calculator',
  costGbp: 0,
  freeToTry: true,
  worksWith: 'Azure portal, Azure CLI, Azure Connected Machine agent on supported Windows Server and Linux (December 2026)',
  licences: 'None to connect. Each Azure service you then apply to the machines has its own pricing.',
  roles: [
    { role: 'Azure Connected Machine Onboarding on the target resource group (to onboard)' },
    { role: 'Owner or User Access Administrator on the subscription (to assign that role and register providers)' },
    { role: 'Local administrator (Windows) or root (Linux) on each server' },
  ],
  prerequisites: [
    { item: 'A server running a supported 64-bit Windows Server or Linux version, outside Azure.' },
    { item: 'Outbound access from the server to the Azure Arc endpoints for your Region.' },
    { item: 'A resource group for the machines, for example {{rg}}.' },
  ],
  blastRadius: 'Installs the Connected Machine agent on each server you onboard and creates an Azure resource for it. Nothing else changes on the server until you apply extensions or policies.',
  sceneSlug: 'guide-azure-arc',
  variables: [
    { key: 'subscriptionId', label: 'Subscription ID', default: '00000000-0000-0000-0000-000000000000', pattern: '^[0-9a-fA-F]{8}-([0-9a-fA-F]{4}-){3}[0-9a-fA-F]{12}$' },
    { key: 'rg', label: 'Resource group for Arc machines', default: 'rg-arc-servers-uks-001', pattern: '^[A-Za-z0-9._()-]{1,89}[A-Za-z0-9_()-]$' },
    { key: 'location', label: 'Azure Region', default: 'uksouth', pattern: '^[a-z0-9]{3,30}$' },
    { key: 'onboarder', label: 'Account that onboards servers', default: 'arc-onboarding@contoso.example', pattern: '^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$' },
  ],
  steps: [
    {
      key: 'providers',
      title: 'Register the Azure Arc resource providers',
      diagramFocus: ['azure'],
      why: 'The subscription has to know about Arc machines before it can hold them. This is a one-off per subscription.',
      cli: { tool: 'az', code: 'az account set --subscription {{subscriptionId}}\naz provider register --namespace Microsoft.HybridCompute\naz provider register --namespace Microsoft.GuestConfiguration\naz provider register --namespace Microsoft.HybridConnectivity' },
      watchOut: 'Also register Microsoft.AzureArcData if you’ll Arc-enable SQL Server, and Microsoft.Compute for Azure Update Manager and automatic extension upgrades.',
      verify: { shell: 'bash', code: 'az provider show --namespace Microsoft.HybridCompute --query registrationState --output tsv', expected: 'Registered (repeat for the other two).' },
      rollback: 'Nothing to undo: registered providers are harmless if unused.',
      sources: [S.prereqs],
    },
    {
      key: 'network',
      title: 'Check the server can reach Azure',
      diagramFocus: ['server', 'azure'],
      why: 'The agent talks to Azure over outbound HTTPS. A firewall or proxy that blocks its endpoints is the most common reason onboarding fails.',
      portal: {
        settings: [
          { setting: 'Connectivity method', value: 'Public endpoint, proxy server, or Private Link' },
          { setting: 'Firewall', value: 'Allow the endpoints listed in the networking requirements for your Region' },
        ],
      },
      verify: { expected: 'Your firewall team has confirmed the required endpoints are allowed from {{location}}’s list.' },
      rollback: 'Nothing to undo: this step is planning only.',
      local: true,
      sources: [S.network, S.prereqs],
    },
    {
      key: 'rbac',
      title: 'Give the onboarding account the least privilege it needs',
      diagramFocus: ['rg'],
      why: 'Azure Connected Machine Onboarding can create Arc machines and nothing else. Microsoft advises against onboarding with an Owner account.',
      cli: { tool: 'az', code: 'az group create --name {{rg}} --location {{location}}\nrgId=$(az group show --name {{rg}} --query id --output tsv)\naz role assignment create --role "Azure Connected Machine Onboarding" --assignee {{onboarder}} --scope "$rgId"' },
      verify: { shell: 'bash', code: 'az role assignment list --scope "$(az group show --name {{rg}} --query id --output tsv)" --query "[].{who:principalName, role:roleDefinitionName}" --output table', expected: '{{onboarder}} with Azure Connected Machine Onboarding.' },
      rollback: 'az role assignment delete --role "Azure Connected Machine Onboarding" --assignee {{onboarder}} --scope "$rgId"',
      sources: [S.portal, S.prereqs, S.roleCli],
    },
    {
      key: 'script',
      title: 'Generate the onboarding script',
      diagramFocus: ['azure', 'rg'],
      why: 'The portal builds a script with your subscription, resource group and Region filled in, which installs the agent and connects it.',
      portal: {
        breadcrumb: [{ item: 'Azure portal' }, { item: 'Azure Arc' }, { item: 'Infrastructure' }, { item: 'Machines' }, { item: 'Onboard/Create' }, { item: 'Onboard existing machines' }],
        settings: [
          { setting: 'Subscription / resource group / Region', value: '{{subscriptionId}} / {{rg}} / {{location}}' },
          { setting: 'Operating system', value: 'Windows or Linux' },
          { setting: 'Connectivity method', value: 'As decided in step 2' },
          { setting: 'Authentication', value: 'Authenticate machines manually' },
        ],
      },
      verify: { expected: 'You have OnboardingScript.ps1 (Windows) or OnboardingScript.sh (Linux).' },
      rollback: 'Delete the script file.',
      sources: [S.portal],
    },
    {
      key: 'run',
      title: 'Run it on a test server',
      diagramFocus: ['server', 'azure'],
      why: 'Onboarding one server by hand proves the network path and permissions before you automate anything.',
      portal: {
        settings: [
          { setting: 'Windows', value: 'Run OnboardingScript.ps1 in an elevated PowerShell window' },
          { setting: 'Linux', value: 'Run OnboardingScript.sh as root' },
          { setting: 'Sign-in', value: 'Sign in as {{onboarder}} when prompted' },
        ],
      },
      watchOut: 'Don’t onboard Azure VMs: they already have these capabilities, and Microsoft supports Arc on them for testing only.',
      verify: { shell: 'bash', code: '# On the server\nazcmagent show status lastHeartbeat', expected: 'Agent Status: Connected, with a recent heartbeat.' },
      rollback: 'azcmagent disconnect on the server (removes the Azure resource), then uninstall the agent.',
      sources: [S.portal, S.show],
    },
    {
      key: 'portal-check',
      title: 'Find the machine in Azure',
      diagramFocus: ['rg'],
      why: 'Once connected, the server is an Azure resource you can tag, put under Azure Policy and monitor.',
      portal: {
        breadcrumb: [{ item: 'Azure Arc' }, { item: 'Infrastructure' }, { item: 'Machines' }],
        settings: [{ setting: 'Status', value: 'Connected, in {{rg}}' }],
      },
      verify: { expected: 'The server appears in {{rg}} as an Azure Arc machine.' },
      rollback: 'Nothing to undo: this step only reads.',
      sources: [S.portal],
    },
    {
      key: 'scale',
      title: 'Onboard the rest with a service principal',
      diagramFocus: ['sp', 'rg'],
      why: 'A service principal lets a deployment tool onboard many servers without anyone signing in. Give it only the onboarding role, only on this resource group, with a short-lived secret.',
      portal: {
        breadcrumb: [{ item: 'Azure Arc' }, { item: 'Additional setup' }, { item: 'Service principals' }, { item: 'Add' }],
        settings: [
          { setting: 'Scope', value: 'Resource group {{rg}} only' },
          { setting: 'Role', value: 'Azure Connected Machine Onboarding' },
          { setting: 'Client secret duration', value: 'As short as your rollout' },
          { setting: 'Onboarding script', value: 'Authenticate machines automatically, with this service principal' },
        ],
      },
      watchOut: 'The secret goes into your deployment tool’s secret store and is passed at run time; never leave it in a script on a file share. Delete the secret when the rollout ends.',
      verify: { expected: 'A pilot group of servers onboards through your deployment tool and shows as Connected.' },
      rollback: 'Delete the service principal’s secret (or the service principal) once onboarding is finished.',
      sources: [S.scale],
    },
  ],
  goodLooksLike: [
    { item: 'Every on-premises and other-cloud server is an Azure Arc machine in a resource group that reflects who owns it.' },
    { item: 'Onboarding uses the Azure Connected Machine Onboarding role, never Owner.' },
    { item: 'Onboarding service principals are scoped narrowly and their secrets are removed after use.' },
    { item: 'Arc machines report Connected with a recent heartbeat.' },
  ],
  teardown: 'To remove a test server, run on it:\n\nazcmagent disconnect\n\nthen uninstall the Azure Connected Machine agent. Remove the role assignment and the resource group if they were only for the test:\n\naz role assignment delete --role "Azure Connected Machine Onboarding" --assignee {{onboarder}} --scope "$(az group show --name {{rg}} --query id --output tsv)"\naz group delete --name {{rg}}',
  related: {
    tools: ['tag-strategy-builder', 'cloud-naming-generator', 'windows-event-id-lookup'],
    walkthroughs: ['azure-landing-zone', 'azure-policy-effects'],
    articles: ['cloud-tagging-strategy'],
    cheatSheets: ['azure-cli'],
    guides: ['azure-log-analytics-alerts', 'defender-for-cloud-baseline'],
  },
  nextSteps: [
    { label: 'Log Analytics workspace and alerts', href: '/guides/azure-log-analytics-alerts' },
    { label: 'Microsoft Defender for Cloud baseline', href: '/guides/defender-for-cloud-baseline' },
    { label: 'Cloud Tagging Strategy Builder', href: '/apps/tag-strategy-builder' },
  ],
  faqs: [
    { question: 'Should I install Azure Arc on Azure VMs?', answer: 'No. Azure VMs already have these capabilities; Microsoft supports Arc on them only to simulate on-premises machines for testing.' },
    { question: 'What role does onboarding need?', answer: 'Azure Connected Machine Onboarding (or Azure Connected Machine Resource Administrator) on the target resource group. Microsoft advises against using an Owner account.' },
    { question: 'Which resource providers does Azure Arc need?', answer: 'Microsoft.HybridCompute, Microsoft.GuestConfiguration and Microsoft.HybridConnectivity, plus Microsoft.AzureArcData for SQL Server and Microsoft.Compute for Update Manager.' },
    { question: 'How do I check a server is connected?', answer: 'Run azcmagent show on the server and look for Agent Status Connected with a recent heartbeat, or check Azure Arc → Machines in the portal.' },
    { question: 'Does Azure Arc cost anything?', answer: 'Connecting servers is free; the Azure services you use on them, such as Defender for Servers or Update Manager, are charged as normal.' },
  ],
  status: 'published',
  reviewNotes: 'Written 10 Dec 2026 from Microsoft Learn: Arc prerequisites (providers and az provider register; roles; supported OS; not on Azure VMs except testing; networking page pointer), onboard with the portal (local admin; Onboarding/Resource Administrator, not Owner; portal path and Basics fields; script names; verify in the portal), onboard at scale with a service principal (role, scope, secret duration, used only for onboarding, Additional setup → Service principals, Authenticate machines automatically), azcmagent show (status/lastHeartbeat). azcmagent disconnect per its reference page. “Connecting is free” is from the Azure Arc pricing model; services used on Arc machines are billed separately.',
}
