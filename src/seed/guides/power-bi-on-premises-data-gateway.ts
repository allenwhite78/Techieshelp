/**
 * G8 (enterprise apps), guide 1: Power BI on-premises data gateway in standard mode on a dedicated server, a second
 * member for a cluster, a SQL Server connection with least-privilege access, and a network check.
 * Written under the label-to-source check (npm run guides:labels).
 * Sources checked 14 Dec 2026 (Microsoft Learn):
 * - Install an on-premises data gateway: .NET Framework 4.8; Windows 10/11, Server 2019/2022/2025; not a domain
 *   controller, not Server Core, not Windows containers; recommended 8 cores, 8 GB, 64-bit Server, SSD for spooling;
 *   Install; Sign in; Register a new gateway on this computer; unique name; recovery key (Microsoft can't retrieve it);
 *   Configure; Add to an existing gateway cluster; region; don't use a laptop; one standard gateway per computer; same
 *   version across members; Available gateway clusters; primary gateway.
 * - Adjust communication settings: outbound TCP 80, 443, 1433, 5671, 5672, 9350–9354; no inbound ports; HTTPS mode
 *   (Network); new installs default to HTTPS; Diagnostics > Network ports test > Start new test.
 * - Add or remove a gateway data source: Settings > Manage connections and gateways > New > On-premises; Gateway
 *   cluster name; Connection name; Data Source Type (SQL Server); Server; Database; Authentication method; Privacy
 *   level; Create; Manage users; User / User with resharing / Owner; Share.
 * - Manage gateway security roles / Power Platform admin center gateway management: Manage users on a gateway cluster;
 *   Admin, Connection creator, Connection creator with sharing; admins can add admins and delete the gateway.
 * Not run here (no Windows server or Power BI tenant).
 */
import type { GuideSeed } from '.'

const L = 'https://learn.microsoft.com/en-us'
const S = {
  install: { title: 'Install an on-premises data gateway', url: `${L}/data-integration/gateway/service-gateway-install` },
  comms: { title: 'Adjust communication settings for the on-premises data gateway', url: `${L}/data-integration/gateway/service-gateway-communication` },
  sources: { title: 'Add or remove a gateway data source', url: `${L}/power-bi/connect-data/service-gateway-data-sources` },
  roles: { title: 'Manage gateway security roles', url: `${L}/data-integration/gateway/manage-security-roles` },
  ppac: { title: 'Manage on-premises data gateways (Power Platform admin center)', url: `${L}/power-platform/admin/onpremises-data-gateway-management` },
}

export const powerBiOnPremisesDataGateway: GuideSeed = {
  slug: 'power-bi-on-premises-data-gateway',
  title: 'Power BI on-premises data gateway: a resilient, least-privilege set-up',
  summary: 'Connect Power BI to on-premises SQL Server through the on-premises data gateway the way Microsoft recommends: standard mode on a dedicated server (not a laptop or domain controller), the recovery key kept safe, a second member in a cluster, outbound-only network access in HTTPS mode, a SQL connection with a read-only login, and access granted per connection.',
  outcome: 'By the end a two-member gateway cluster connects Power BI to your SQL Server, with no inbound firewall ports, the recovery key in your password manager, more than one gateway admin, and report authors able to use only the connections they’re given.',
  inShort: 'Install the standard gateway on a domain-joined Windows Server 2022 or 2025 VM (8 cores, 8 GB, SSD), register it with a unique name and a recovery key you store safely, and install a second member on another server with Add to an existing gateway cluster. Check outbound ports with the Network ports test and keep HTTPS mode on. In Manage connections and gateways, add a SQL Server connection using a read-only login, then share it with the report authors as User.',
  keyPoints: [
    { point: 'The gateway needs no inbound ports; it connects out on 443 and a few other TCP ports.' },
    { point: 'Microsoft can’t recover the recovery key: without it you can’t move or restore the gateway.' },
    { point: 'Not on a domain controller, Server Core, a Windows container or a laptop that sleeps.' },
    { point: 'A cluster of two or more members on different servers removes the single point of failure; keep them on the same version.' },
    { point: 'Gateway admins can delete the gateway; give report authors only User on the connections they need.' },
  ],
  guideType: 'deploy',
  category: 'enterprise-apps',
  vendors: ['microsoft'],
  product: 'On-premises data gateway',
  difficulty: 'intermediate',
  timeMinutes: 60,
  costNote: 'The gateway software is free; the servers it runs on and Power BI licences aren’t',
  freeToTry: false,
  worksWith: 'On-premises data gateway (standard mode), Windows Server 2019/2022/2025, Power BI service (December 2026)',
  licences: 'Power BI Pro or Premium Per User for the people publishing reports (Microsoft’s licensing pages give the details).',
  roles: [{ role: 'Local administrator on the gateway servers' }, { role: 'A Power BI account that becomes the first gateway admin' }, { role: 'A SQL Server admin to create the read-only login' }],
  prerequisites: [
    { item: 'Two domain-joined Windows Server VMs ({{gw1}} and {{gw2}}) with .NET Framework 4.8, ideally 8 cores, 8 GB and SSD storage.' },
    { item: 'A SQL Server login with read-only access to {{database}} on {{sqlServer}}; its password goes into the connection form, never a script.' },
    { item: 'A second person to be a gateway admin, and your password manager for the recovery key.' },
  ],
  blastRadius: 'New servers and a new gateway. Existing reports only change when you point them at the new connection.',
  productionWarning: 'Store the recovery key before you need it: without it the gateway can’t be restored, moved or have members added.',
  sceneSlug: 'guide-pbi-gateway',
  variables: [
    { key: 'gw1', label: 'First gateway server', default: 'PBIGW01', pattern: '^[A-Za-z0-9-]{1,15}$' },
    { key: 'gw2', label: 'Second gateway server', default: 'PBIGW02', pattern: '^[A-Za-z0-9-]{1,15}$' },
    { key: 'clusterName', label: 'Gateway name', default: 'Contoso-Gateway-Prod', pattern: '^[A-Za-z0-9 ._-]{1,64}$' },
    { key: 'sqlServer', label: 'SQL Server', default: 'sql01.contoso.example', pattern: '^[A-Za-z0-9.\\\\-]+$' },
    { key: 'database', label: 'Database', default: 'SalesDW', pattern: '^[A-Za-z0-9_]{1,64}$' },
    { key: 'authors', label: 'Report authors group', default: 'PBI-Sales-Authors', pattern: '^[A-Za-z0-9 ._-]{1,64}$' },
  ],
  steps: [
    {
      key: 'server',
      title: 'Pick the right server',
      diagramFocus: ['gw1'],
      why: 'The gateway runs the queries, so its server matters. Microsoft rules out domain controllers, Server Core and Windows containers, warns against laptops that sleep, and recommends 8 cores, 8 GB, 64-bit Windows Server and SSD storage for spooling.',
      portal: {
        settings: [
          { setting: 'OS', value: 'Windows Server 2022 or 2025 with a desktop, .NET Framework 4.8' },
          { setting: 'Size', value: '8 cores, 8 GB memory, SSD' },
          { setting: 'Not', value: 'A domain controller, Server Core, a container or a laptop' },
        ],
      },
      verify: { expected: '{{gw1}} meets the requirements and stays on all the time.' },
      rollback: 'Nothing to undo.',
      sources: [S.install],
    },
    {
      key: 'install',
      title: 'Install and register the first gateway',
      diagramFocus: ['gw1', 'service'],
      why: 'Registering creates the gateway in your tenant under a unique name. The recovery key is the only way to restore, move or extend it, and Microsoft can’t retrieve it for you.',
      portal: {
        breadcrumb: [{ item: '{{gw1}}' }, { item: 'On-premises data gateway installer' }],
        settings: [
          { setting: 'Install', value: 'Default path, accept the terms' },
          { setting: 'Sign in', value: 'Your organisation account' },
          { setting: 'Register a new gateway on this computer', value: 'Name {{clusterName}}' },
          { setting: 'Recovery key', value: 'Generated in your password manager and saved there before you select Configure' },
        ],
      },
      watchOut: 'Leave the region as your tenant’s default: Power BI can only use a gateway in the default tenant region.',
      verify: { expected: 'The gateway app shows {{clusterName}} online and ready.' },
      rollback: 'Uninstall the gateway and remove the cluster in the Power Platform admin center.',
      sources: [S.install],
    },
    {
      key: 'network',
      title: 'Check outbound access and HTTPS mode',
      diagramFocus: ['gw1', 'service'],
      why: 'The gateway only connects outbound (TCP 80, 443, 1433, 5671, 5672 and 9350–9354), so no inbound firewall rules are needed. New installs use HTTPS by default; HTTPS mode keeps it that way.',
      portal: {
        breadcrumb: [{ item: 'On-premises data gateway app' }],
        settings: [
          { setting: 'Network', value: 'HTTPS mode: On' },
          { setting: 'Diagnostics > Network ports test', value: 'Start new test' },
        ],
      },
      verify: { expected: 'The network ports test completes without failures.' },
      rollback: 'Nothing to undo.',
      sources: [S.comms],
    },
    {
      key: 'cluster',
      title: 'Add a second member to make a cluster',
      diagramFocus: ['gw2', 'gw1'],
      why: 'Only one standard gateway can run per computer, so resilience means a second server. Microsoft says members should run the same version, and offline members should be removed or disabled.',
      portal: {
        breadcrumb: [{ item: '{{gw2}}' }, { item: 'On-premises data gateway installer' }],
        settings: [
          { setting: 'Add to an existing gateway cluster', value: 'Ticked' },
          { setting: 'Available gateway clusters', value: '{{clusterName}} (the primary gateway)' },
          { setting: 'Recovery key', value: 'The same key, from your password manager' },
        ],
      },
      verify: { expected: 'The Power Platform admin center shows {{clusterName}} with two members.' },
      rollback: 'Remove the member and uninstall the gateway from {{gw2}}.',
      sources: [S.install, S.ppac],
    },
    {
      key: 'admins',
      title: 'Add a second gateway admin',
      diagramFocus: ['service'],
      why: 'Admins have full control, including adding other admins and deleting the gateway, so you need more than one, and no more than you need. Connection creators can add connections but can’t manage the gateway.',
      portal: {
        breadcrumb: [{ item: 'Power Platform admin center' }, { item: 'On-premises data gateways' }, { item: '{{clusterName}}' }, { item: 'Manage users' }],
        settings: [{ setting: 'Second admin', value: 'Admin role' }],
      },
      verify: { expected: 'Two admins are listed on the gateway cluster.' },
      rollback: 'Remove the user from Manage users.',
      sources: [S.roles, S.ppac],
    },
    {
      key: 'connection',
      title: 'Add the SQL Server connection and share it',
      diagramFocus: ['sql', 'authors'],
      why: 'A connection holds the credentials the gateway uses for the data source. A read-only login limits what any report can do, and sharing as User lets authors use the connection without changing it.',
      portal: {
        breadcrumb: [{ item: 'Power BI' }, { item: 'Settings' }, { item: 'Manage connections and gateways' }, { item: 'New' }],
        settings: [
          { setting: 'On-premises: Gateway cluster name', value: '{{clusterName}}' },
          { setting: 'Connection name / Data Source Type', value: 'SalesDW (read-only) / SQL Server' },
          { setting: 'Server / Database', value: '{{sqlServer}} / {{database}}' },
          { setting: 'Authentication method', value: 'Basic, with the read-only login, typed into the form' },
          { setting: 'Manage users', value: '{{authors}} as User, then Share' },
        ],
      },
      verify: { expected: 'Settings shows Created new connection, and a report author can choose it when setting up a semantic model refresh.' },
      rollback: 'Remove the connection, or remove {{authors}} from it.',
      sources: [S.sources],
    },
  ],
  finalChecks: 'Two gateway members on dedicated servers, the recovery key in your password manager, the network test passing with HTTPS mode on, two admins, and a read-only SQL connection shared as User.',
  teardown: 'Remove connections, then the gateway cluster in the Power Platform admin center, then uninstall the gateway from both servers.',
  related: {
    tools: ['port-lookup', 'sql-formatter'],
    walkthroughs: ['integration-styles-evolution', 'etl-vs-elt'],
    articles: ['data-integration-patterns', 'choosing-database-sql-nosql-time-series'],
    cheatSheets: [],
    guides: ['windows-server-dns-dhcp', 'entra-saml-sso-enterprise-app', 'azure-private-endpoint-dns'],
  },
  nextSteps: [
    { label: 'Data integration patterns', href: '/articles/data-integration-patterns' },
    { label: 'Port lookup', href: '/apps/port-lookup' },
  ],
  faqs: [
    { question: 'Does the Power BI gateway need inbound firewall ports?', answer: 'No. It connects outbound only, on TCP 80, 443, 1433, 5671, 5672 and 9350–9354.' },
    { question: 'What happens if I lose the recovery key?', answer: 'Microsoft can’t retrieve it, and you need it to recover or move the gateway or add cluster members. Store it in your password manager when you create the gateway.' },
    { question: 'Can I install the gateway on a domain controller?', answer: 'No. Microsoft also rules out Server Core and Windows containers, and advises against laptops that might sleep or go offline.' },
    { question: 'How do I make the gateway highly available?', answer: 'Install a second standard gateway on another server and choose Add to an existing gateway cluster, using the primary gateway’s recovery key. Keep members on the same version.' },
  ],
  status: 'published',
  reviewIntervalDays: 90,
  reviewNotes: 'Written 14 Dec 2026 by build chat 2 (G8, enterprise apps) under the label-to-source check. Not run (no Windows server or Power BI tenant). The read-only SQL login, the connection name and “ideally domain-joined” are our advice. The semantic model refresh check in step 6 is a description of the expected result, not a Microsoft label. Licence names are left to Microsoft’s pages.',
}
