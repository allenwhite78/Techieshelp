/**
 * IT Calendar: curated dates that belong in the studio but not in the IT deadline calendar tool (C2 curation, handoff
 * §4 and §11). The tool covers 2027 only; this list holds hand-checked dates for products we have guides for that
 * endoflife.date doesn't cover, in any year. Each date is copied from the vendor's own page on the day in lastChecked.
 *
 * Microsoft lifecycle pages give dates in Pacific Time; we keep that calendar day, as Microsoft's own lists do.
 */
import type { ItEvent, ProductInfo } from './model'

const CHECKED = '2026-12-12'
const BY = { type: 'curated', by: 'Techies Help' } as const
const LC = 'https://learn.microsoft.com/en-us/lifecycle/products'

const sc = (cycle: string, milestone: 'mainstream-end' | 'end-of-support', date: string, notes: string): ItEvent => ({
  id: `system-center/${cycle}/${milestone}`,
  product: 'system-center',
  cycle,
  vendor: 'Microsoft',
  category: 'windows-server',
  kind: 'ends',
  milestone,
  date,
  precision: 'day',
  certainty: 'confirmed',
  // Every System Center product of one version shares these dates; Operations Manager's page is the one we cite.
  source: `${LC}/system-center-${cycle}-operations-manager`,
  lastChecked: CHECKED,
  origin: BY,
  notes,
})

const GKE_SCHEDULE = 'https://docs.cloud.google.com/kubernetes-engine/docs/release-schedule'
const GKE_CHECKED = '2026-12-15'

/** GKE extended support ends: the import carries only the end of standard support (as end-of-support). */
const gkeExtended = (cycle: string, date: string): ItEvent => ({
  id: `google-kubernetes-engine/${cycle}/esu-end`,
  product: 'google-kubernetes-engine',
  cycle,
  vendor: 'Google',
  category: 'google-cloud',
  kind: 'ends',
  milestone: 'esu-end',
  date,
  precision: 'day',
  // Google's release schedule calls its dates best-effort predictions that may change.
  certainty: 'expected',
  source: GKE_SCHEDULE,
  lastChecked: GKE_CHECKED,
  origin: BY,
  notes: `End of extended support for GKE ${cycle}, from Google's release schedule (Google calls its dates best-effort predictions). Plan the minor-version upgrade before the end of standard support.`,
})

/**
 * AWS retirements (R4a, 18 Dec 2026): every service or feature on AWS's sunset list, plus Snowball's end of support,
 * copied from AWS's own pages. Each links to its row in /reference/aws-services.
 */
const AWS_SUNSET = 'https://docs.aws.amazon.com/general/latest/gr/sunset_services.html'
const AWS_CHECKED = '2026-12-18'
type AwsEnd = [product: string, cycle: string | undefined, date: string, refRow: string, notes: string, source?: string]
const AWS_ENDS: AwsEnd[] = [
  ['aws-infrastructure-composer', undefined, '2026-12-07', 'aws-infrastructure-composer', 'AWS Infrastructure Composer in the console ends; its visual authoring carries on in the AWS Toolkit for VS Code.'],
  ['aws-snowball', 'devices', '2026-12-31', 'aws-snowball-edge', 'AWS ends support for Snowball Edge devices in all commercial Regions and closes the Snow console. Finish jobs and return devices first; AWS points to AWS DataSync, AWS Data Transfer Terminal or AWS Outposts.', 'https://aws.amazon.com/snow/'],
  ['amazon-rds-custom', 'oracle', '2027-03-31', 'amazon-relational-database-service', 'RDS Custom for Oracle ends; AWS suggests running Oracle yourself on EC2. Standard RDS for Oracle is not affected.'],
  ['aws-service-management-connector', undefined, '2027-03-31', 'aws-service-management-connector', 'The connector for ServiceNow and Jira Service Management ends; AWS suggests partner integrations, the AWS SDKs, or Security Hub’s own Jira and ServiceNow integrations.'],
  ['amazon-workmail', undefined, '2027-03-31', 'amazon-workmail', 'Amazon WorkMail ends; move mailboxes to another email provider before then.'],
  ['amazon-workspaces-thin-client', undefined, '2027-03-31', 'amazon-workspaces-thin-client', 'AWS’s own thin client device and service end; AWS suggests partner thin clients that support WorkSpaces.'],
  ['amazon-q-developer', 'ide-plugins', '2027-04-30', 'amazon-q-developer', 'The Amazon Q Developer IDE plugins end; AWS suggests Kiro.'],
  ['aws-managed-services', 'advanced', '2027-06-30', 'aws-managed-services', 'AMS Advanced ends; AWS suggests AMS Accelerate, a support plan, a partner, or running it yourself.'],
  ['aws-repost-private', undefined, '2027-06-30', 'aws-re-post-private', 'AWS re:Post Private ends; plan a move to another private Q&A tool.'],
  ['amazon-sagemaker-ai', 'profiler', '2027-06-30', 'amazon-sagemaker-ai', 'SageMaker AI Profiler ends; AWS suggests the PyTorch or TensorFlow profiler with TensorBoard, plus CloudWatch.'],
  ['amazon-devops-guru', undefined, '2027-09-29', 'amazon-devops-guru', 'Amazon DevOps Guru ends; AWS suggests CloudWatch anomaly detection and AWS Ops Agent for investigations.'],
  ['amazon-managed-blockchain', undefined, '2027-09-29', 'amazon-managed-blockchain', 'Amazon Managed Blockchain ends; run nodes yourself or use a third-party provider.'],
  ['aws-backint-agent', 'sap-ase', '2027-09-29', 'aws-backint-agent', 'AWS Backint Agent for SAP ASE ends; AWS recommends SAP ASE’s own backup to Amazon S3.'],
  ['amazon-workspaces', 'pcoip', '2027-10-31', 'amazon-workspaces', 'The PCoIP streaming protocol for WorkSpaces ends; move WorkSpaces to Amazon DCV first.'],
  ['amazon-data-firehose', 'snowflake-destination', '2027-12-15', 'amazon-data-firehose', 'Snowflake as an Amazon Data Firehose destination ends; Firehose itself carries on. AWS suggests Snowflake’s Snowpipe Streaming instead.'],
  ['aws-transform-mgn', 'agentless-replication', '2027-12-15', 'aws-transform-mgn', 'Agentless replication in AWS Transform MGN ends; switch to agent-based replication.'],
  ['amazon-workspaces', 'pools', '2027-12-31', 'amazon-workspaces', 'WorkSpaces Pools end; AWS suggests Amazon WorkSpaces Applications.'],
  ['amazon-chime-sdk', 'voice-connector-cnam', '2028-01-15', 'amazon-chime-sdk', 'Calling name (CNAM) on Chime SDK Voice Connector ends; AWS points to branded calling from third-party providers.'],
  ['aws-data-exchange', undefined, '2028-02-28', 'aws-data-exchange', 'AWS Data Exchange ends; AWS suggests Data as a Service on AWS Marketplace.'],
]
const awsEnd = ([product, cycle, date, refRow, notes, source]: AwsEnd): ItEvent => ({
  id: `${product}/${cycle ?? 'service'}/retirement`,
  product,
  ...(cycle ? { cycle } : {}),
  vendor: 'AWS',
  category: 'aws',
  kind: 'ends',
  milestone: 'retirement',
  date,
  precision: 'day',
  certainty: 'confirmed',
  source: source ?? AWS_SUNSET,
  lastChecked: AWS_CHECKED,
  origin: BY,
  help: [{ label: 'AWS services reference', href: `/reference/aws-services#${refRow}` }],
  notes,
})
/** Products for the AWS retirements, with a cycle per retiring feature. */
const AWS_PRODUCT_NAMES: Record<string, string> = {
  'aws-infrastructure-composer': 'AWS Infrastructure Composer', 'aws-snowball': 'AWS Snowball Edge', 'amazon-rds-custom': 'Amazon RDS Custom',
  'aws-service-management-connector': 'AWS Service Management Connector', 'amazon-workmail': 'Amazon WorkMail', 'amazon-workspaces-thin-client': 'Amazon WorkSpaces Thin Client',
  'amazon-q-developer': 'Amazon Q Developer', 'aws-managed-services': 'AWS Managed Services (AMS)', 'aws-repost-private': 'AWS re:Post Private',
  'amazon-sagemaker-ai': 'Amazon SageMaker AI', 'amazon-devops-guru': 'Amazon DevOps Guru', 'amazon-managed-blockchain': 'Amazon Managed Blockchain',
  'aws-backint-agent': 'AWS Backint Agent', 'amazon-workspaces': 'Amazon WorkSpaces', 'amazon-data-firehose': 'Amazon Data Firehose',
  'aws-transform-mgn': 'AWS Transform MGN', 'amazon-chime-sdk': 'Amazon Chime SDK', 'aws-data-exchange': 'AWS Data Exchange',
}
const AWS_CYCLE_LABELS: Record<string, string> = {
  devices: 'Snowball Edge devices', oracle: 'for Oracle', 'ide-plugins': 'IDE plugins', advanced: 'AMS Advanced', profiler: 'Profiler', 'sap-ase': 'for SAP ASE',
  pcoip: 'PCoIP protocol', 'snowflake-destination': 'Snowflake destination', 'agentless-replication': 'Agentless replication', pools: 'Pools', 'voice-connector-cnam': 'Voice Connector calling name (CNAM)',
}
const awsProducts = (): ProductInfo[] => Object.entries(AWS_PRODUCT_NAMES).map(([id, name]) => ({
  id, name, vendor: 'AWS', category: 'aws' as const,
  cycles: [...new Set(AWS_ENDS.filter((e) => e[0] === id && e[1]).map((e) => e[1]!))].map((c) => ({ id: c, label: AWS_CYCLE_LABELS[c] ?? c })),
}))

/**
 * Azure retirements (R4b, 18 Dec 2026): every whole-service retirement in /reference/azure-services that hasn't happened
 * yet, plus two whole-feature ones (CDN classic, Purview data governance, Image Analysis), from Microsoft's own pages.
 * Front Door (classic) and Automanage are already in the deadline calendar, so they aren't repeated here.
 */
const AZURE_CHECKED = '2026-12-18'
type AzureEnd = [product: string, cycle: string | undefined, date: string, refRow: string, notes: string, source: string]
const AZURE_ENDS: AzureEnd[] = [
  ['azure-blueprints', undefined, '2027-01-31', 'azure-blueprints', 'Azure Blueprints (a preview service) is fully retired after a phased shutdown that began on 31 July 2026. Microsoft points to deployment stacks and template specs.', 'https://learn.microsoft.com/en-us/azure/governance/blueprints/blueprint-retirement-faq'],
  ['azure-fluid-relay', undefined, '2027-02-02', 'azure-fluid-relay', 'Azure Fluid Relay retires; Microsoft points to running the open-source Fluid service yourself.', 'https://azure.microsoft.com/en-us/updates?id=570498'],
  ['azure-deployment-environments', undefined, '2027-02-22', 'azure-deployment-environments', 'Azure Deployment Environments retires; its closing-down period began on 14 September 2026 and Microsoft names no direct replacement.', 'https://learn.microsoft.com/en-us/azure/deployment-environments/maintenance-mode'],
  ['azure-cloud-services', 'extended-support', '2027-03-31', 'cloud-services', 'Cloud Services (extended support) retires; Microsoft points to Service Fabric managed clusters.', 'https://learn.microsoft.com/en-us/azure/cloud-services-extended-support/overview'],
  ['azure-lab-services', undefined, '2027-06-28', 'azure-lab-services', 'Azure Lab Services retires and labs become unavailable; Microsoft points to Azure DevTest Labs, Azure Virtual Desktop, Windows 365 or partner lab services.', 'https://learn.microsoft.com/en-us/azure/lab-services/retirement-guide'],
  ['azure-cdn', 'standard-microsoft-classic', '2027-09-30', 'azure-content-delivery-network', 'Azure CDN Standard from Microsoft (classic) retires; migrate profiles to Azure Front Door Standard or Premium.', 'https://learn.microsoft.com/en-us/azure/cdn/classic-cdn-retirement-faq'],
  ['microsoft-purview', 'data-governance', '2027-11-12', 'microsoft-purview', 'Support ends for Purview data governance (Unified Catalog, the Data Map and classic Azure Purview) as governance moves into Microsoft Fabric. Purview’s data security and compliance tools are not affected.', 'https://learn.microsoft.com/en-us/purview/data-governance-billing-faq'],
  ['azure-spring-apps', undefined, '2028-03-31', 'azure-spring-apps', 'Azure Spring Apps retires; Microsoft points to Azure Container Apps.', 'https://learn.microsoft.com/en-us/azure/spring-apps/basic-standard/retirement-announcement'],
  ['microsoft-dev-box', undefined, '2028-09-18', 'microsoft-dev-box', 'Microsoft Dev Box retires (at 17:00 UTC); Microsoft points to Windows 365.', 'https://learn.microsoft.com/en-us/azure/dev-box/dev-box-retirement-guide'],
  ['azure-custom-vision', undefined, '2028-09-25', 'azure-ai-custom-vision', 'Azure AI Custom Vision retires; Microsoft points to models in Microsoft Foundry or Content Understanding.', 'https://learn.microsoft.com/en-us/azure/ai-services/custom-vision-service/migration-options'],
  ['azure-vision', 'image-analysis', '2028-09-25', 'azure-vision-in-foundry-tools', 'The Image Analysis API in Azure Vision retires, in the cloud and in containers.', 'https://learn.microsoft.com/en-us/azure/ai-services/computer-vision/migration-options'],
  ['azure-cache-for-redis', undefined, '2028-09-30', 'azure-cache-for-redis', 'Azure Cache for Redis (Basic, Standard and Premium) retires; caches left are disabled from 1 October 2028. Move to Azure Managed Redis.', 'https://learn.microsoft.com/en-us/azure/azure-cache-for-redis/retirement-faq'],
  ['azure-iot-central', undefined, '2029-09-20', 'azure-iot-central', 'Azure IoT Central applications stop being available. Microsoft points to Azure IoT Hub with Device Provisioning Service, and Microsoft Fabric for dashboards.', 'https://techcommunity.microsoft.com/blog/iotblog/azure-iot-central-is-evolving-what-you-need-to-know/4554570'],
  ['azure-data-share', undefined, '2029-11-12', 'azure-data-share', 'Azure Data Share retires; Microsoft points to Microsoft Fabric’s sharing features or Data Factory pipelines.', 'https://learn.microsoft.com/en-us/azure/data-share/retirement'],
  ['azure-sphere', undefined, '2031-07-31', 'azure-sphere', 'Azure Sphere retires: devices stop getting OS and security updates, and device authentication ends.', 'https://techcommunity.microsoft.com/blog/iotblog/azure-sphere-is-retiring-in-2031---what-you-need-to-know/4504225'],
]
const azureEnd = ([product, cycle, date, refRow, notes, source]: AzureEnd): ItEvent => ({
  id: `${product}/${cycle ?? 'service'}/retirement`,
  product,
  ...(cycle ? { cycle } : {}),
  vendor: 'Microsoft',
  category: 'azure',
  kind: 'ends',
  milestone: 'retirement',
  date,
  precision: 'day',
  certainty: 'confirmed',
  source,
  lastChecked: AZURE_CHECKED,
  origin: BY,
  help: [{ label: 'Azure services reference', href: `/reference/azure-services#${refRow}` }],
  notes,
})
const AZURE_PRODUCT_NAMES: Record<string, string> = {
  'azure-blueprints': 'Azure Blueprints', 'azure-fluid-relay': 'Azure Fluid Relay', 'azure-deployment-environments': 'Azure Deployment Environments',
  'azure-cloud-services': 'Azure Cloud Services', 'azure-lab-services': 'Azure Lab Services', 'azure-cdn': 'Azure Content Delivery Network',
  'microsoft-purview': 'Microsoft Purview', 'azure-spring-apps': 'Azure Spring Apps', 'microsoft-dev-box': 'Microsoft Dev Box',
  'azure-custom-vision': 'Azure AI Custom Vision', 'azure-vision': 'Azure Vision', 'azure-cache-for-redis': 'Azure Cache for Redis',
  'azure-iot-central': 'Azure IoT Central', 'azure-data-share': 'Azure Data Share', 'azure-sphere': 'Azure Sphere',
}
const AZURE_CYCLE_LABELS: Record<string, string> = {
  'extended-support': 'Extended support', 'standard-microsoft-classic': 'Standard from Microsoft (classic)', 'data-governance': 'Data governance', 'image-analysis': 'Image Analysis API',
}
const azureProducts = (): ProductInfo[] => Object.entries(AZURE_PRODUCT_NAMES).map(([id, name]) => ({
  id, name, vendor: 'Microsoft', category: 'azure' as const,
  cycles: [...new Set(AZURE_ENDS.filter((e) => e[0] === id && e[1]).map((e) => e[1]!))].map((c) => ({ id: c, label: AZURE_CYCLE_LABELS[c] ?? c })),
}))

/**
 * Elastic ends maintenance (fixes and security patches) of the 8.x stack six months before support. endoflife.date carries
 * only the support date. Source checked 21 Dec 2026: elastic.co/support/eol, 8.x, End of Maintenance Term 15 Jan 2027.
 */
const elasticMaintenance = (product: string, name: string, category: ItEvent['category']): ItEvent => ({
  id: `${product}/8.19/mainstream-end`,
  product,
  cycle: '8.19',
  vendor: 'Elastic',
  category,
  kind: 'ends',
  milestone: 'mainstream-end',
  date: '2027-01-15',
  precision: 'day',
  certainty: 'confirmed',
  notes: `Elastic stops maintaining ${name} 8.x, including security patches. Support for subscribers runs to 15 July 2027. Move to 9.x.`,
  source: 'https://www.elastic.co/support/eol',
  lastChecked: '2026-12-21',
  origin: BY,
})

export const CURATED_DATES: ItEvent[] = [
  elasticMaintenance('elasticsearch', 'Elasticsearch', 'databases'),
  elasticMaintenance('kibana', 'Kibana', 'monitoring'),
  elasticMaintenance('logstash', 'Logstash', 'monitoring'),
  elasticMaintenance('beats', 'Beats', 'enterprise-apps'),
  sc('2022', 'mainstream-end', '2027-04-13', 'The System Center 2022 products (Operations Manager, Data Protection Manager, Virtual Machine Manager, Orchestrator and Service Manager) move to extended support, which carries security updates only.'),
  sc('2019', 'end-of-support', '2029-04-09', 'The whole System Center 2019 suite reaches end of extended support. Plan the move to System Center 2025 or a cloud replacement well before.'),
  sc('2025', 'mainstream-end', '2030-01-08', 'System Center 2025 moves to extended support, which carries security updates only.'),
  sc('2022', 'end-of-support', '2032-04-13', 'The whole System Center 2022 suite reaches end of extended support.'),
  sc('2025', 'end-of-support', '2035-01-09', 'The whole System Center 2025 suite reaches end of extended support.'),
  gkeExtended('1.34', '2027-11-25'),
  gkeExtended('1.35', '2028-02-11'),
  gkeExtended('1.36', '2028-06-09'),
  gkeExtended('1.37', '2028-10-22'),
  ...AWS_ENDS.map(awsEnd),
  ...AZURE_ENDS.map(azureEnd),
]

/**
 * Products for the dates above, plus products whose vendor publishes no end dates: give those `cycles: []` and a
 * `lifecycleNote` (our own words, the vendor's page, and the day it was checked). For a product the import already
 * lists, use its id: the note is added to it.
 */
/**
 * Products whose vendor publishes no end dates (C2, 23 Dec 2026). Each note says what the vendor does publish, from its
 * own page. No version numbers that go out of date every few months, unless the policy itself is per version.
 */
const NOTES_CHECKED = '2026-12-23'
const undated = (id: string, name: string, vendor: string, category: ProductInfo['category'], text: string, source: string): ProductInfo =>
  ({ id, name, vendor, category, cycles: [], lifecycleNote: { text, source, lastChecked: NOTES_CHECKED } })
const UNDATED: ProductInfo[] = [
  undated('wsus', 'Windows Server Update Services (WSUS)', 'Microsoft', 'windows-server',
    'WSUS has no end date of its own: it’s supported for as long as the Windows Server version it runs on. Microsoft has stopped adding features, and plans to leave the role out of Windows Server 2028, which is still in preview.',
    'https://learn.microsoft.com/en-us/windows-server/get-started/removed-deprecated-features-windows-server'),
  undated('pfsense', 'pfSense', 'Netgate', 'networking',
    'Netgate marks each pfSense Plus and pfSense CE release as supported or unsupported, but gives no end dates. Only the newest release series of each was marked as supported when we checked, so plan to upgrade soon after each new one.',
    'https://docs.netgate.com/pfsense/en/latest/releases/versions.html'),
  undated('caddy', 'Caddy', 'Caddy', 'runtimes',
    'Caddy publishes no end dates. Its security policy supports only the latest version 2 release, so a fix means upgrading to the newest one.',
    'https://github.com/caddyserver/caddy/blob/master/.github/SECURITY.md'),
  undated('certbot', 'Certbot', 'Electronic Frontier Foundation', 'certificates',
    'Certbot publishes no end dates. Version 5 has full support, version 4 gets fixes only at the team’s discretion, and version 3 and earlier get none. Certbot from a Linux distribution’s own packages may be older.',
    'https://github.com/certbot/certbot/blob/main/SECURITY.md'),
  undated('win-acme', 'win-acme', 'win-acme', 'certificates',
    'win-acme publishes no end dates. Version 2.4.1 (November 2026) was its first release in over two years, and its support has moved to the simple-acme project. New installs now use ZeroSSL unless you choose another certificate authority.',
    'https://github.com/win-acme/win-acme/releases'),
]

export const CURATED_DATE_PRODUCTS: ProductInfo[] = [
  { id: 'system-center', name: 'Microsoft System Center', vendor: 'Microsoft', category: 'windows-server', cycles: [{ id: '2025', label: '2025' }, { id: '2022', label: '2022' }, { id: '2019', label: '2019' }] },
  ...awsProducts(),
  ...azureProducts(),
  ...UNDATED,
]
