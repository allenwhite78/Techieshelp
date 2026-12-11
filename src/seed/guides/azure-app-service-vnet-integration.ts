/**
 * G2: App Service with virtual network integration (deploy). Sources checked 10 Dec 2026 against Microsoft Learn:
 * Integrate your app with an Azure virtual network (outbound only; supported plans; dedicated subnet delegated to
 * Microsoft.Web/serverFarms; /28 minimum via API, /27 in the portal, /26 for multi-plan and recommended for a full
 * plan's scale; size can't change; up to two integrations per plan; private traffic only by default, outbound internet
 * traffic setting to route all; VNet DNS and linked private zones; NSG/UDR apply to routed traffic; dependencies such as
 * Entra ID and CRLs; same Region; disconnect before deleting the VNet), VNet integration routing (outboundVnetRouting.allTraffic
 * via az resource update; legacy vnetRouteAllEnabled kept for compatibility; rechecked 11 Dec 2026 guide audit), and az webapp vnet-integration / az network vnet subnet references.
 */
import type { GuideSeed } from '.'

const LEARN = 'https://learn.microsoft.com/en-us'
const S = {
  overview: { title: 'Integrate your app with an Azure virtual network', url: `${LEARN}/azure/app-service/overview-vnet-integration` },
  integrationCli: { title: 'az webapp vnet-integration', url: `${LEARN}/cli/azure/webapp/vnet-integration` },
  subnetCli: { title: 'az network vnet subnet', url: `${LEARN}/cli/azure/network/vnet/subnet` },
  configCli: { title: 'az webapp config', url: `${LEARN}/cli/azure/webapp/config` },
  routing: { title: 'Manage Azure App Service virtual network integration routing', url: `${LEARN}/azure/app-service/configure-vnet-integration-routing` },
}

export const azureAppServiceVnetIntegration: GuideSeed = {
  slug: 'azure-app-service-vnet-integration',
  title: 'App Service with virtual network integration',
  summary: 'Let an App Service web app reach private resources (a database or storage behind a private endpoint, a server on-premises over VPN) through your virtual network, optionally sending all its outbound traffic through your firewall, and know what integration does not do: it’s outbound only.',
  outcome: 'By the end your web app makes outbound calls through a dedicated, delegated subnet in your VNet, resolves private endpoint names through your private DNS zones, and (if you choose) sends all outbound traffic through the VNet.',
  inShort: 'To connect App Service to a VNet, create a dedicated subnet delegated to Microsoft.Web/serverFarms (a /26 suits a full plan’s scale), then run az webapp vnet-integration add. By default only private traffic goes through the VNet; turn on routing of all outbound traffic (outboundVnetRouting.allTraffic) to send internet traffic through your firewall too. The app uses the VNet’s DNS and linked private zones. VNet integration is outbound only: use a private endpoint for private inbound access.',
  keyPoints: [
    { point: 'VNet integration is outbound only. Private inbound access needs a private endpoint.' },
    { point: 'The subnet must be dedicated and delegated to Microsoft.Web/serverFarms, and its size can’t change later: a /26 covers a full plan’s maximum scale.' },
    { point: 'Only private traffic uses the VNet by default; route all outbound traffic to send internet calls through your firewall.' },
    { point: 'The app uses the VNet’s DNS, so private endpoint names resolve through your linked private zones.' },
    { point: 'If you route traffic through a firewall, allow the app’s dependencies (Microsoft Entra ID, certificate revocation lists and so on).' },
  ],
  guideType: 'deploy',
  category: 'azure',
  vendors: ['azure'],
  product: 'Azure App Service',
  difficulty: 'intermediate',
  timeMinutes: 30,
  costNote: 'No extra charge for VNet integration beyond the App Service plan (Basic or higher); traffic through a firewall or NAT gateway is charged there',
  costGbp: 0,
  freeToTry: false,
  worksWith: 'Azure CLI, Azure portal, App Service Basic, Standard, Premium v2/v3/v4 and Elastic Premium plans (December 2026)',
  licences: 'None beyond your Azure subscription. The App Service plan must be Basic or higher.',
  roles: [{ role: 'Website Contributor on the web app' }, { role: 'Network Contributor on the VNet (to create and delegate the subnet)' }],
  prerequisites: [
    { item: 'A web app {{appName}} on a Basic or higher plan, in the same Region as the VNet.' },
    { item: 'A VNet {{vnetName}} with a free range for the integration subnet, {{intPrefix}}.' },
  ],
  blastRadius: 'One web app (and others on the same plan, which share the integration). Routing all traffic changes the app’s outbound path and source IP.',
  productionWarning: 'Routing all outbound traffic through a firewall breaks anything the firewall doesn’t allow, including sign-in and certificate checks. Test on a staging slot or a quiet period, with the firewall logs open.',
  sceneSlug: 'guide-app-service-vnet',
  variables: [
    { key: 'rg', label: 'Resource group (web app)', default: 'rg-app-uks-001', pattern: '^[A-Za-z0-9._()-]{1,89}[A-Za-z0-9_()-]$' },
    { key: 'appName', label: 'Web app name', default: 'app-web-uks-001', pattern: '^[A-Za-z0-9-]{2,60}$' },
    { key: 'vnetRg', label: 'VNet resource group', default: 'rg-app-uks-001', pattern: '^[A-Za-z0-9._()-]{1,89}[A-Za-z0-9_()-]$' },
    { key: 'vnetName', label: 'Virtual network', default: 'vnet-spoke-uks-001', pattern: '^[A-Za-z0-9._-]{2,64}$' },
    { key: 'intPrefix', label: 'Integration subnet range', default: '10.1.2.0/26', pattern: '^\\d{1,3}(\\.\\d{1,3}){3}/(2[0-8]|1\\d)$' },
  ],
  steps: [
    {
      key: 'subnet',
      title: 'Create a dedicated, delegated subnet',
      diagramFocus: ['subnet'],
      why: 'Integration needs a subnet of its own, delegated to App Service. Its size can’t change once used, and scaling briefly doubles the addresses in use, so give it room.',
      cli: { tool: 'az', code: 'az network vnet subnet create --resource-group {{vnetRg}} --vnet-name {{vnetName}} --name snet-appsvc-int \\\n  --address-prefixes {{intPrefix}} --delegations Microsoft.Web/serverFarms' },
      watchOut: 'Avoid ranges that overlap App Service’s own worker ranges (some 10.x and 172.16–31.x ranges, depending on SKU): Windows apps can’t reach them.',
      verify: { shell: 'bash', code: 'az network vnet subnet show --resource-group {{vnetRg}} --vnet-name {{vnetName}} --name snet-appsvc-int --query "{prefix:addressPrefix, delegation:delegations[0].serviceName}" --output tsv', expected: '{{intPrefix}}  Microsoft.Web/serverFarms' },
      rollback: 'az network vnet subnet delete --resource-group {{vnetRg}} --vnet-name {{vnetName}} --name snet-appsvc-int',
      sources: [S.overview, S.subnetCli],
    },
    {
      key: 'integrate',
      title: 'Connect the web app to the subnet',
      diagramFocus: ['app', 'subnet'],
      why: 'Once integrated, the app’s private outbound calls leave from addresses in this subnet, so NSGs, route tables and private endpoints apply to them.',
      cli: { tool: 'az', code: 'vnetId=$(az network vnet show --resource-group {{vnetRg}} --name {{vnetName}} --query id --output tsv)\naz webapp vnet-integration add --resource-group {{rg}} --name {{appName}} --vnet "$vnetId" --subnet snet-appsvc-int' },
      watchOut: 'Every app on the same App Service plan shares the plan’s integration; a plan supports at most two.',
      verify: { shell: 'bash', code: 'az webapp vnet-integration list --resource-group {{rg}} --name {{appName}} --output table', expected: 'An integration to snet-appsvc-int in {{vnetName}}.' },
      rollback: 'az webapp vnet-integration remove --resource-group {{rg}} --name {{appName}}',
      sources: [S.overview, S.integrationCli],
    },
    {
      key: 'dns',
      title: 'Check the app resolves private names',
      diagramFocus: ['app', 'dns'],
      why: 'The app uses the VNet’s DNS settings and any private DNS zones linked to it, so a database behind a private endpoint should resolve to its private IP.',
      portal: {
        breadcrumb: [{ item: 'App Services' }, { item: '{{appName}}' }, { item: 'Development Tools' }, { item: 'Console (or SSH)' }],
        settings: [{ setting: 'Look up', value: 'Your database’s host name (for example with nslookup in an SSH session)' }],
      },
      verify: { expected: 'The database’s name resolves to a private IP.' },
      rollback: 'Nothing to undo: this step only reads.',
      sources: [S.overview],
    },
    {
      key: 'route-all',
      title: 'Optional: send all outbound traffic through the VNet',
      diagramFocus: ['app', 'firewall'],
      why: 'By default only private traffic goes into the VNet and internet calls leave directly. Routing everything through the VNet lets your firewall inspect it and gives the app a fixed outbound IP (via NAT gateway or firewall).',
      cli: { tool: 'az', code: 'az resource update --resource-group {{rg}} --name {{appName}} --resource-type "Microsoft.Web/sites" --set properties.outboundVnetRouting.allTraffic=true' },
      watchOut: 'Your firewall must allow what the app needs, such as Microsoft Entra ID and certificate revocation lists, and storage accounts it uses without a private endpoint, or those calls fail. The portal’s Outbound internet traffic box routes application traffic only; Microsoft says to use the CLI to route all traffic. The older vnetRouteAllEnabled setting still works but is kept only for backwards compatibility.',
      verify: { shell: 'bash', code: 'az resource show --resource-group {{rg}} --name {{appName}} --resource-type "Microsoft.Web/sites" --query properties.outboundVnetRouting.allTraffic --output tsv', expected: 'true' },
      rollback: 'az resource update --resource-group {{rg}} --name {{appName}} --resource-type "Microsoft.Web/sites" --set properties.outboundVnetRouting.allTraffic=false',
      sources: [S.routing, S.overview],
    },
    {
      key: 'nsg',
      title: 'Control outbound with an NSG (and a route table if needed)',
      diagramFocus: ['subnet', 'firewall'],
      why: 'NSG and route table rules on the integration subnet apply to the traffic the app sends through the VNet. Inbound NSG rules don’t affect the app.',
      portal: {
        breadcrumb: [{ item: 'Virtual networks' }, { item: '{{vnetName}}' }, { item: 'Subnets' }, { item: 'snet-appsvc-int' }],
        settings: [
          { setting: 'Network security group', value: 'Outbound rules for what the app may reach' },
          { setting: 'Route table', value: '0.0.0.0/0 to your firewall, if you routed all traffic' },
          { setting: 'Keep open', value: 'UDP 30,000 and TCP/UDP 20,000–30,000 within the subnet (platform health and private ports)' },
        ],
      },
      verify: { expected: 'The app still works, and the firewall logs show its traffic coming from {{intPrefix}}.' },
      rollback: 'Dissociate the NSG or route table from the subnet.',
      sources: [S.overview],
    },
    {
      key: 'inbound',
      title: 'Remember: inbound is separate',
      diagramFocus: ['app'],
      why: 'Integration doesn’t make the app private. To stop public inbound access, add a private endpoint for the app and access restrictions.',
      portal: {
        settings: [
          { setting: 'Private inbound', value: 'A private endpoint for the web app (see the private endpoint guide)' },
          { setting: 'Restrict public inbound', value: 'Access restrictions, or disable public network access once the private endpoint works' },
        ],
      },
      verify: { expected: 'You know whether the app should still be reachable from the internet, and have planned accordingly.' },
      rollback: 'Nothing to undo: this step is planning only.',
      local: true,
      sources: [S.overview],
    },
  ],
  goodLooksLike: [
    { item: 'Each plan integrates with a dedicated, delegated subnet sized for its maximum scale.' },
    { item: 'Private dependencies are reached over private endpoints and resolve through linked private zones.' },
    { item: 'If all outbound traffic is routed, the firewall allows the app’s dependencies and logs the rest.' },
    { item: 'Inbound privacy is handled separately with a private endpoint and access restrictions.' },
  ],
  teardown: 'To remove a trial:\n\naz webapp vnet-integration remove --resource-group {{rg}} --name {{appName}}\naz network vnet subnet delete --resource-group {{vnetRg}} --vnet-name {{vnetName}} --name snet-appsvc-int\n\nDisconnect the app before deleting the VNet: a VNet with an integrated app can’t be deleted.',
  related: {
    tools: ['cidr-subnet-planner', 'address-overlap-checker', 'firewall-rule-translator'],
    walkthroughs: ['private-endpoint-dns', 'azure-hub-spoke-packet-path'],
    articles: ['subnet-planning-azure-aws-guide', 'overlapping-ip-ranges-vnet-vpc-peering'],
    cheatSheets: ['azure-cli', 'subnetting-cidr'],
    guides: ['azure-private-endpoint-dns', 'azure-key-vault-managed-identity'],
  },
  nextSteps: [
    { label: 'Azure private endpoint and private DNS', href: '/guides/azure-private-endpoint-dns' },
    { label: 'Azure Key Vault with managed identity', href: '/guides/azure-key-vault-managed-identity' },
    { label: 'CIDR & Subnet Planner', href: '/apps/cidr-subnet-planner' },
  ],
  faqs: [
    { question: 'Does App Service VNet integration make my app private?', answer: 'No. It’s outbound only: it lets the app reach resources in or through the VNet. For private inbound access, use a private endpoint and access restrictions.' },
    { question: 'What size subnet does App Service VNet integration need?', answer: 'At least /28 through the API (/27 in the portal). A /26 covers a single plan’s maximum scale, and the size can’t be changed once the subnet is in use.' },
    { question: 'Why does my app’s internet traffic not go through my firewall?', answer: 'By default only private traffic uses the VNet. Turn on routing of all outbound traffic (outboundVnetRouting.allTraffic) and add a route to the firewall.' },
    { question: 'Which plans support VNet integration?', answer: 'Basic, Standard, Premium v2, Premium v3, Premium v4 and Elastic Premium.' },
    { question: 'Does the app use my VNet’s DNS?', answer: 'Yes. It uses the VNet’s DNS servers, or Azure DNS plus any private DNS zones linked to the VNet.' },
  ],
  status: 'published',
  reviewNotes: 'Audit 11 Dec 2026: route-all step moved from legacy vnetRouteAllEnabled to outboundVnetRouting.allTraffic per the VNet integration routing page. Written 10 Dec 2026 from Microsoft Learn: VNet integration overview (outbound only; plans; dedicated delegated subnet; sizes incl. /28 API, /27 portal, /26 MPSJ and full scale; can’t resize; two integrations per plan; default private-only routing and the outbound internet traffic setting; DNS; NSG/UDR; ports 30,000 and 20,000–30,000; dependencies; Region; can’t delete VNet while integrated; worker range overlap), Key Vault references page (az webapp config set --generic-configurations vnetRouteAllEnabled). CLI per az webapp vnet-integration and az network vnet subnet references.',
}
