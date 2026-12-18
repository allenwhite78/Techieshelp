import type { CatalogueItem, CatalogueRef, RefCell, RefLinks, RefSource } from '../engine/types'
import { cloudServiceEquivalents as r1 } from './cloud-service-equivalents'
import azureIcons from '../../../public/icons/azure/studio/manifest.json'

/**
 * Reference R4b: the Azure service catalogue (claude/build-handoff-reference-guides.md §R4). Written by build chat 2.
 *
 * Rules:
 * - The list and its groups follow Microsoft's own Azure products directory (azure.microsoft.com/products, checked
 *   18 Dec 2026). Microsoft lists many products in several groups; each product appears once here, in the group that
 *   fits it best, and its other Microsoft groups are listed on its row. Names follow the directory, except where the
 *   product's own page shows a newer name (Azure Update Manager, Azure Catalyst).
 * - Lifecycle lines come only from Microsoft's own pages: the product page (preview labels), the Microsoft Learn
 *   lifecycle pages, retirement guides and notices on Learn, and Azure Updates. A service with no line is generally
 *   available as far as those pages say.
 * - `summary` is our own words. Nothing is copied from Microsoft's descriptions.
 * - Equivalents come from R1 (cloud-service-equivalents) by row id, so the two pages can't drift apart.
 * - Icons come from the Azure architecture icons we already ship; a product without one shows its name only.
 */

const CHECKED = '2026-12-18'
const DIR = 'https://azure.microsoft.com/en-gb/products/'

type Cat =
  | 'ai' | 'analytics' | 'compute' | 'containers' | 'databases' | 'devtools' | 'devops' | 'hybrid' | 'identity'
  | 'integration' | 'iot' | 'management' | 'media' | 'migration' | 'mobile' | 'networking' | 'security' | 'storage'
  | 'vdi' | 'web'

/** Microsoft's groups, in its order. "Mixed reality" lists only Azure Digital Twins, which sits under Internet of Things here. */
const CATEGORIES: { id: Cat; name: string; frag: string }[] = [
  { id: 'ai', name: 'AI + machine learning', frag: 'ai-machine-learning' },
  { id: 'analytics', name: 'Analytics', frag: 'analytics' },
  { id: 'compute', name: 'Compute', frag: 'compute' },
  { id: 'containers', name: 'Containers', frag: 'containers' },
  { id: 'databases', name: 'Databases', frag: 'databases' },
  { id: 'devtools', name: 'Developer tools', frag: 'developer-tools' },
  { id: 'devops', name: 'DevOps', frag: 'devops' },
  { id: 'hybrid', name: 'Hybrid + multicloud', frag: 'hybrid-multicloud' },
  { id: 'identity', name: 'Identity', frag: 'identity' },
  { id: 'integration', name: 'Integration', frag: 'integration' },
  { id: 'iot', name: 'Internet of Things', frag: 'internet-of-things' },
  { id: 'management', name: 'Management and governance', frag: 'management-and-governance' },
  { id: 'media', name: 'Media', frag: 'media' },
  { id: 'migration', name: 'Migration', frag: 'migration' },
  { id: 'mobile', name: 'Mobile', frag: 'mobile' },
  { id: 'networking', name: 'Networking', frag: 'networking' },
  { id: 'security', name: 'Security', frag: 'security' },
  { id: 'storage', name: 'Storage', frag: 'storage' },
  { id: 'vdi', name: 'Virtual desktop infrastructure', frag: 'virtual-desktop-infrastructure' },
  { id: 'web', name: 'Web', frag: 'web' },
]

/**
 * Microsoft's directory as listed on 18 Dec 2026: every product name in every group, so we can check nothing was missed
 * and show each product's other groups. Names that differ from our row names are mapped in ALIASES.
 */
const DIRECTORY: Record<Cat | 'mixedreality', string[]> = {
  ai: ['Microsoft Foundry', 'Azure AI Bot Service', 'Azure Databricks', 'Foundry Control Plane', 'Azure Machine Learning', 'Azure Open Datasets', 'Foundry Tools', 'Azure AI Video Indexer', 'Azure AI Custom Vision', 'Data Science Virtual Machines', 'Azure Language in Foundry Tools', 'Azure Translator in Foundry Tools', 'Azure OpenAI in Foundry Models', 'Content Safety in Foundry Control Plane', 'Health Bot', 'Azure Document Intelligence in Foundry Tools', 'AI Anomaly Detector', 'Foundry Models', 'Microsoft Security Copilot', 'Azure AI Immersive Reader', 'Phi open models', 'Foundry IQ', 'Azure Speech in Foundry Tools', 'Microsoft Planetary Computer Pro', 'Foundry Agent Service', 'Azure SRE Agent', 'Observability in Foundry Control Plane', 'Azure Vision in Foundry Tools'],
  analytics: ['Azure Analysis Services', 'Azure Data Explorer', 'Azure Data Factory', 'Azure Data Lake Storage', 'Azure Data Share', 'Azure Databricks', 'Azure Stream Analytics', 'Azure Synapse Analytics', 'Data Catalog', 'Data Lake Analytics', 'Event Hubs', 'HDInsight', 'Power BI Embedded', 'Microsoft Graph Data Connect', 'Azure Chaos Studio', 'Microsoft Fabric', 'Microsoft Purview', 'Power BI', 'Microsoft Planetary Computer Pro'],
  compute: ['App Service', 'Azure Compute Fleet', 'Azure Quantum', 'Azure Spot Virtual Machines', 'Azure Spring Apps', 'Azure VMware Solution', 'Batch', 'Cloud Services', 'Linux Virtual Machines', 'SQL Server on Azure Virtual Machines', 'Static Web Apps', 'Virtual Machine Scale Sets', 'Virtual Machines', 'Azure Virtual Desktop', 'Windows Server', 'Azure Dedicated Host', 'Azure VM Image Builder', 'Azure Kubernetes Service (AKS)', 'Azure Functions', 'Azure Container Instances', 'Azure Container Apps', 'Nutanix Cloud Clusters', 'Azure Linux'],
  containers: ['App Configuration', 'Azure Kubernetes Service (AKS)', 'Azure Kubernetes Fleet Manager', 'Azure Red Hat OpenShift', 'Azure Container Apps', 'Azure Functions', 'Azure Container Instances', 'Azure Container Registry', 'Azure Container Storage'],
  databases: ['Azure Cosmos DB', 'Azure DocumentDB', 'Azure SQL', 'Azure SQL Database', 'Azure SQL Managed Instance', 'SQL Server on Azure Virtual Machines', 'Azure Database for PostgreSQL', 'Azure Database for MySQL', 'Azure Managed Redis', 'Azure Database Migration Service', 'Azure Managed Instance for Apache Cassandra', 'Azure Data Factory', 'Table Storage', 'Azure confidential ledger', 'Azure HorizonDB'],
  devtools: ['App Configuration', 'Azure DevOps', 'Azure DevTest Labs', 'Azure Pipelines', 'SDKs', 'Visual Studio', 'Visual Studio Code', 'Azure App Testing', 'Microsoft Dev Box', 'Azure Deployment Environments', 'Microsoft Playwright Testing', 'Artifact Signing'],
  devops: ['Azure Artifacts', 'Azure Boards', 'Azure DevOps', 'Azure DevTest Labs', 'Azure Monitor', 'Azure Pipelines', 'Azure Repos', 'Azure Test Plans', 'DevOps tool integrations', 'Azure App Testing', 'Azure Managed Grafana', 'Microsoft Dev Box', 'Azure Deployment Environments', 'GitHub Advanced Security for Azure DevOps', 'Microsoft Playwright Testing', 'Github Enterprise', 'GitHub Advanced Security', 'GitHub Copilot', 'Azure SRE Agent'],
  hybrid: ['Azure Arc', 'Azure Database for PostgreSQL', 'Azure DevOps', 'Azure ExpressRoute', 'Azure IoT Edge', 'Microsoft Sentinel', 'Azure SQL Database', 'Microsoft Defender for Cloud', 'Azure Local', 'Azure Stack Hub', 'Azure Stack Edge', 'Azure Operator Service Manager', 'Azure Operator Nexus', 'Azure Storage Mover'],
  identity: ['Microsoft Entra ID (formerly Azure AD)', 'Microsoft Entra Domain Services', 'Microsoft Entra Verified ID', 'Microsoft Entra External ID'],
  integration: ['API Management', 'Azure Health Data Services', 'Event Grid', 'Logic Apps', 'Service Bus', 'Azure Web PubSub', 'Microsoft Energy Data Services'],
  iot: ['API Management', 'Azure Cosmos DB', 'Azure Digital Twins', 'Azure IoT Central', 'Azure IoT Edge', 'Azure IoT Hub', 'Azure IoT Operations', 'Azure Functions', 'Azure Machine Learning', 'Azure Maps', 'Azure Stream Analytics', 'Notification Hubs', 'Windows for IoT', 'Logic Apps', 'Azure Sphere', 'Event Grid'],
  management: ['Azure Copilot', 'Automation', 'Azure Advisor', 'Defender External Attack Surface Management', 'Azure Backup', 'Azure Blueprints', 'Azure Lighthouse', 'Azure Managed Applications', 'Azure Catalyst', 'Microsoft Purview', 'Azure Monitor', 'Azure Policy', 'Azure Resource Manager', 'Azure Resource Manager templates', 'Azure Chaos Studio', 'Azure Site Recovery', 'Cloud Shell', 'Microsoft Cost Management', 'Azure Managed Grafana', 'Azure Network Watcher', 'Azure Traffic Manager', 'Azure Automanage', 'Azure Resource Mover', 'Update management center', 'Azure SRE Agent', 'Azure Infrastructure Resiliency Manager'],
  media: ['Content Delivery Network'],
  migration: ['Azure Database Migration Service', 'Azure Catalyst', 'Azure Site Recovery', 'Microsoft Cost Management', 'Azure Data Box', 'Azure Storage Mover'],
  mixedreality: ['Azure Digital Twins'],
  mobile: ['API Management', 'App Configuration', 'App Service', 'Notification Hubs', 'Azure Maps', 'Azure Communication Services'],
  networking: ['Azure Application Gateway', 'Azure Bastion', 'Azure DDoS Protection', 'Azure DNS', 'Azure ExpressRoute', 'Azure Firewall', 'Azure Content Delivery Network', 'Azure Route Server', 'Azure Web Application Firewall', 'Azure Front Door', 'Azure Network Function Manager', 'Azure Virtual Network Manager', 'Azure NAT Gateway', 'Azure Load Balancer', 'Azure Private Link', 'Azure Firewall Manager', 'Azure Network Watcher', 'Azure Traffic Manager', 'Azure Virtual Network', 'Azure Virtual WAN', 'Azure VPN Gateway', 'Azure Enclave', 'Azure Multicloud Interconnect', 'Azure Adaptive Virtual Patching'],
  security: ['Azure App Configuration', 'Azure Application Gateway', 'Microsoft Entra Domain Services', 'Microsoft Defender for Cloud', 'Microsoft Defender External Attack Surface Management', 'Azure Bastion', 'Azure DDoS Protection', 'Azure Cloud HSM', 'Azure Firewall', 'Azure Firewall Manager', 'Azure Front Door', 'Azure Information Protection', 'Microsoft Sentinel', 'Azure Key Vault', 'Azure confidential ledger', 'Azure VPN Gateway', 'Azure Web Application Firewall', 'Microsoft Azure Attestation', 'Microsoft Security Copilot', 'Azure Adaptive Virtual Patching'],
  storage: ['Archive Storage', 'Azure Managed Lustre', 'Azure Backup', 'Azure Data Lake Storage', 'Azure Data Share', 'Azure Files', 'Azure Storage Actions', 'Azure NetApp Files', 'Azure Blob Storage', 'Azure Data Box', 'Azure Disk Storage', 'Azure confidential ledger', 'Azure Elastic SAN', 'Queue Storage', 'Storage Accounts', 'Storage Explorer', 'Azure Container Storage', 'Azure Storage Discovery', 'Azure Storage Mover'],
  vdi: ['Azure Lab Services', 'Azure Virtual Desktop', 'Microsoft Dev Box'],
  web: ['API Management', 'App Configuration', 'App Service', 'Azure Container Apps', 'Azure Maps', 'Azure SignalR Service', 'Azure Content Delivery Network', 'Notification Hubs', 'Static Web Apps', 'Azure Communication Services', 'Azure Web PubSub', 'Azure Fluid Relay', 'Microsoft Playwright Testing'],
}

/** Directory names that map to a row with a different name. */
const ALIASES: Record<string, string> = {
  'Azure App Configuration': 'App Configuration',
  'Content Delivery Network': 'Azure Content Delivery Network',
  'Defender External Attack Surface Management': 'Microsoft Defender External Attack Surface Management',
  'DevOps tool integrations': 'Azure DevOps',
  'Github Enterprise': 'GitHub Enterprise',
  'SDKs': 'Azure SDKs and command-line tools',
  'Update management center': 'Azure Update Manager',
  'Cloud Services': 'Cloud Services (extended support)',
}

const OWN_SOURCES = {
  directory: { title: 'Azure products directory: every product by category (Microsoft Azure, checked 18 Dec 2026)', url: DIR },
  icons: { title: 'Azure architecture icons (Microsoft Learn)', url: 'https://learn.microsoft.com/en-us/azure/architecture/icons/' },
  eos2026: { title: 'Products ending support or retiring in 2026 (Microsoft Learn lifecycle)', url: 'https://learn.microsoft.com/en-us/lifecycle/end-of-support/end-of-support-2026' },
  eos2027: { title: 'Products ending support or retiring in 2027 (Microsoft Learn lifecycle)', url: 'https://learn.microsoft.com/en-us/lifecycle/end-of-support/end-of-support-2027' },
  springApps: { title: 'Azure Spring Apps retirement announcement (Microsoft Learn)', url: 'https://learn.microsoft.com/en-us/azure/spring-apps/basic-standard/retirement-announcement' },
  labServices: { title: 'Azure Lab Services retirement guide (Microsoft Learn)', url: 'https://learn.microsoft.com/en-us/azure/lab-services/retirement-guide' },
  cloudServices: { title: 'About Azure Cloud Services (extended support): deprecation notice (Microsoft Learn)', url: 'https://learn.microsoft.com/en-us/azure/cloud-services-extended-support/overview' },
  blueprints: { title: 'Azure Blueprints retirement FAQ (Microsoft Learn)', url: 'https://learn.microsoft.com/en-us/azure/governance/blueprints/blueprint-retirement-faq' },
  playwright: { title: 'Microsoft Playwright Testing REST API: retirement notice (Microsoft Learn)', url: 'https://learn.microsoft.com/en-us/rest/api/playwright' },
  dataLakeAnalytics: { title: 'What is Azure Data Lake Analytics? Retirement notice (Microsoft Learn)', url: 'https://learn.microsoft.com/en-us/previous-versions/azure/data-lake-analytics/data-lake-analytics-overview' },
  dataCatalog: { title: 'What is Azure Data Catalog? Retirement notice (Microsoft Learn)', url: 'https://learn.microsoft.com/en-us/azure/data-catalog/overview' },
  customVision: { title: 'Azure Custom Vision migration options and retirement date (Microsoft Learn)', url: 'https://learn.microsoft.com/en-us/azure/ai-services/custom-vision-service/migration-options' },
  imageAnalysis: { title: 'Azure Vision Image Analysis migration options and retirement date (Microsoft Learn)', url: 'https://learn.microsoft.com/en-us/azure/ai-services/computer-vision/migration-options' },
  purviewDg: { title: 'Microsoft Purview data governance billing FAQ: retirement notice (Microsoft Learn)', url: 'https://learn.microsoft.com/en-us/purview/data-governance-billing-faq' },
  deploymentEnvironments: { title: 'Azure Deployment Environments retirement (Microsoft Learn)', url: 'https://learn.microsoft.com/en-us/azure/deployment-environments/maintenance-mode' },
  devBox: { title: 'Microsoft Dev Box retirement guide (Microsoft Learn)', url: 'https://learn.microsoft.com/en-us/azure/dev-box/dev-box-retirement-guide' },
  redis: { title: 'Azure Cache for Redis retirement FAQ (Microsoft Learn)', url: 'https://learn.microsoft.com/en-us/azure/azure-cache-for-redis/retirement-faq' },
  cdnClassic: { title: 'Azure CDN Standard from Microsoft (classic) retirement FAQ (Microsoft Learn)', url: 'https://learn.microsoft.com/en-us/azure/cdn/classic-cdn-retirement-faq' },
  frontDoorClassic: { title: 'Front Door (classic) and CDN (classic) migration FAQ (Microsoft Learn)', url: 'https://learn.microsoft.com/en-us/azure/frontdoor/migration-faq' },
  dataShare: { title: 'Azure Data Share retirement (Microsoft Learn)', url: 'https://learn.microsoft.com/en-us/azure/data-share/retirement' },
  fluidRelay: { title: 'Retirement: Azure Fluid Relay, 2 February 2027 (Azure Updates, 2 Nov 2026)', url: 'https://azure.microsoft.com/en-us/updates?id=570498' },
  iotCentral: { title: 'Azure IoT Central is evolving: what you need to know (Microsoft Internet of Things blog, 23 Sep 2026)', url: 'https://techcommunity.microsoft.com/blog/iotblog/azure-iot-central-is-evolving-what-you-need-to-know/4554570' },
  sphere: { title: 'Azure Sphere is retiring in 2031: what you need to know (Microsoft Internet of Things blog, 20 Mar 2026)', url: 'https://techcommunity.microsoft.com/blog/iotblog/azure-sphere-is-retiring-in-2031---what-you-need-to-know/4504225' },
  catalyst: { title: 'Azure Catalyst, the new name for Azure Migrate (Microsoft Azure)', url: `${DIR}catalyst` },
  updateManager: { title: 'Azure Update Manager (Microsoft Azure)', url: `${DIR}azure-update-management-center/` },
  artifactSigning: { title: 'Artifact Signing, formerly Trusted Signing (Microsoft Azure)', url: `${DIR}artifact-signing` },
  enclave: { title: 'Azure Enclave (preview) (Microsoft Azure)', url: `${DIR}enclave` },
  multicloudInterconnect: { title: 'Azure Multicloud Interconnect (preview) (Microsoft Azure)', url: `${DIR}multicloud-interconnect` },
  resiliencyManager: { title: 'Azure Infrastructure Resiliency Manager (preview) (Microsoft Azure)', url: `${DIR}infrastructure-resiliency-manager` },
  virtualPatching: { title: 'Azure Adaptive Virtual Patching (preview) (Microsoft Azure)', url: `${DIR}adaptive-virtual-patching` },
  horizonDb: { title: 'Azure HorizonDB (preview) (Microsoft Azure)', url: `${DIR}horizondb` },
} satisfies Record<string, RefSource>

type SrcKey = keyof typeof OWN_SOURCES
type Life = { text: string; src: SrcKey[] }
type Opts = {
  /** R1 row id whose AWS, Google Cloud and OCI cells this product shares. */
  r1?: string
  /** Lifecycle line, from Microsoft's own pages. */
  life?: Life
  /** Extra source keys. Products not in the directory need at least one. */
  src?: SrcKey[]
  /** Not in Microsoft's directory: added from Microsoft's own pages. */
  extra?: true
  /** Icon key from the Azure manifest. `false` = no icon in our set. */
  icon: string | false
  note?: string
  noteSrc?: SrcKey[]
  links?: RefLinks
}
type Row = [Cat, string, string, Opts]

const RETIRING = (date: string, src: SrcKey, alt: string, before = ''): Life => ({ text: `Retiring: Microsoft retires it on ${date}. ${before}${alt}`.trim(), src: [src] })
const RETIRED = (date: string, src: SrcKey, alt: string): Life => ({ text: `Retired: Microsoft retired it on ${date}. ${alt}`.trim(), src: [src] })
const PREVIEW = (src: SrcKey): Life => ({ text: 'Preview: Microsoft’s product page labels it a preview, so terms and features can still change.', src: [src] })

const ROWS: Row[] = [
  // AI + machine learning
  ['ai', 'Microsoft Foundry', 'Microsoft’s platform for building, testing and running generative AI apps and agents, with models from Microsoft, OpenAI and others.', { r1: 'generative-ai-platform', icon: 'ai-foundry' }],
  ['ai', 'Foundry Models', 'The catalogue of models you can deploy and call through Foundry, from OpenAI and Microsoft to open and partner models.', { icon: 'foundry-models' }],
  ['ai', 'Azure OpenAI in Foundry Models', 'OpenAI’s models hosted in Azure, with Azure’s networking, identity, quotas and regional deployments.', { icon: 'azure-openai' }],
  ['ai', 'Phi open models', 'Microsoft’s family of small open-weight language models that run in Azure or on your own hardware.', { icon: false }],
  ['ai', 'Foundry Agent Service', 'Hosts AI agents that call tools, use your data and carry out multi-step tasks.', { icon: 'foundry-agent-service' }],
  ['ai', 'Foundry IQ', 'A knowledge layer that lets agents search your organisation’s content while respecting who may see what.', { icon: 'azure-ai-foundry-iq' }],
  ['ai', 'Foundry Tools', 'Microsoft’s ready-made AI services for speech, language, vision, documents and translation, called through one endpoint.', { icon: 'cognitive-services' }],
  ['ai', 'Foundry Control Plane', 'One place to govern, secure and watch the agents and models running across your estate.', { icon: 'foundry-control-plane' }],
  ['ai', 'Observability in Foundry Control Plane', 'Tracing, evaluation and monitoring for AI apps and agents, to see what they did and how well.', { icon: 'foundry-control-plane' }],
  ['ai', 'Content Safety in Foundry Control Plane', 'Detects harmful text and images and adds guardrails such as prompt-attack checks to generative AI apps.', { r1: 'ai-content-safety', icon: 'content-safety' }],
  ['ai', 'Azure Language in Foundry Tools', 'Text analysis: entities, sentiment, personal data detection, summaries and conversational language understanding.', { r1: 'language-analysis', icon: 'language' }],
  ['ai', 'Azure Translator in Foundry Tools', 'Translates text and whole documents between languages.', { r1: 'translation', icon: 'translator-text' }],
  ['ai', 'Azure Speech in Foundry Tools', 'Speech to text, text to speech and speech translation.', { r1: 'speech-to-text', icon: 'speech-services', links: { references: ['cloud-service-equivalents#text-to-speech'] } }],
  ['ai', 'Azure Vision in Foundry Tools', 'Reads printed and handwritten text in images and describes what an image contains.', { r1: 'image-analysis', icon: 'computer-vision', note: 'Its Image Analysis API retires on 25 September 2028; reading text (OCR) is not part of that retirement notice.', noteSrc: ['imageAnalysis'] }],
  ['ai', 'Azure Document Intelligence in Foundry Tools', 'Pulls text, tables and named fields out of forms, invoices, receipts and other documents.', { r1: 'document-processing', icon: 'form-recognizers' }],
  ['ai', 'Azure AI Custom Vision', 'Train your own image classifier or object detector from labelled pictures.', { icon: 'custom-vision', life: RETIRING('25 September 2028', 'customVision', 'Microsoft points to models in Microsoft Foundry or Content Understanding instead.') }],
  ['ai', 'Azure AI Video Indexer', 'Extracts transcripts, faces, topics, labels and scenes from video and audio.', { icon: 'azure-video-indexer' }],
  ['ai', 'Azure AI Immersive Reader', 'Adds read-aloud, translation and focus tools to your app to help people read and understand text.', { icon: 'immersive-readers' }],
  ['ai', 'AI Anomaly Detector', 'Spotted unusual points in time-series data such as metrics and sensor readings.', { icon: 'anomaly-detector', life: RETIRED('1 October 2026', 'eos2026', 'It still appears in Microsoft’s directory.') }],
  ['ai', 'Azure AI Bot Service', 'Builds, connects and hosts conversational bots on Teams, web chat and other channels.', { icon: 'bot-services' }],
  ['ai', 'Health Bot', 'A bot service for healthcare, with medical content and symptom triage built in.', { icon: 'bot-services' }],
  ['ai', 'Azure Machine Learning', 'Build, train, deploy and manage machine learning models, with pipelines and MLOps.', { r1: 'ml-platform', icon: 'machine-learning' }],
  ['ai', 'Azure Open Datasets', 'Curated public data sets, such as weather, holidays and census data, ready to use in Azure.', { icon: false }],
  ['ai', 'Data Science Virtual Machines', 'Virtual machine images with data science tools and frameworks already installed.', { icon: 'virtual-machine' }],

  // Analytics
  ['analytics', 'Azure Analysis Services', 'Managed tabular models, the Analysis Services engine, as a semantic layer for reports.', { icon: 'analysis-services' }],
  ['analytics', 'Azure Data Explorer', 'Fast queries over large volumes of logs and telemetry using Kusto Query Language (KQL).', { r1: 'time-series', icon: 'azure-data-explorer-clusters', links: { tools: ['log-query-translator'] } }],
  ['analytics', 'Azure Data Factory', 'Pipelines that copy and transform data between hundreds of sources, with a visual designer.', { r1: 'etl', icon: 'data-factories', note: 'Memory Optimized Data Flows in Data Factory retire on 31 March 2027; general purpose data flows carry on.', noteSrc: ['eos2027'] }],
  ['analytics', 'Azure Data Share', 'Shares data sets with other organisations and keeps their copies up to date.', { icon: 'data-shares', life: { text: 'Retiring: closed to new accounts, and existing ones stay in maintenance mode until Microsoft retires it on 12 November 2029. Microsoft points to Microsoft Fabric’s sharing features or Data Factory pipelines.', src: ['dataShare'] } }],
  ['analytics', 'Azure Databricks', 'Databricks’ Spark and lakehouse platform, run as a first-party Azure service.', { r1: 'spark', icon: 'azure-databricks' }],
  ['analytics', 'Azure Stream Analytics', 'SQL-style queries over streaming data from Event Hubs, IoT Hub and others.', { r1: 'stream-processing', icon: 'stream-analytics-jobs' }],
  ['analytics', 'Azure Synapse Analytics', 'Data warehousing, Spark and data pipelines in one workspace.', { icon: 'azure-synapse-analytics' }],
  ['analytics', 'Data Catalog', 'A catalogue for registering and finding data sources.', { icon: 'azure-data-catalog', life: RETIRED('15 May 2024', 'dataCatalog', 'Microsoft pointed to Microsoft Purview. It still appears in Microsoft’s directory.') }],
  ['analytics', 'Data Lake Analytics', 'On-demand big data jobs written in U-SQL.', { icon: 'data-lake-analytics', life: RETIRED('29 February 2024', 'dataLakeAnalytics', 'Microsoft points to Azure Synapse Analytics or Microsoft Fabric. It still appears in Microsoft’s directory.') }],
  ['analytics', 'Event Hubs', 'Takes in millions of events a second for streaming pipelines, and speaks the Kafka protocol.', { r1: 'event-streaming', icon: 'event-hubs' }],
  ['analytics', 'HDInsight', 'Managed open-source clusters: Hadoop, Spark, Kafka, HBase and Hive.', { icon: 'hd-insight-clusters' }],
  ['analytics', 'Power BI Embedded', 'Puts Power BI reports inside your own app, paid for by capacity.', { icon: 'power-bi-embedded' }],
  ['analytics', 'Microsoft Graph Data Connect', 'Copies Microsoft 365 data in bulk into Azure for analytics, with admin consent controls.', { icon: false }],
  ['analytics', 'Microsoft Fabric', 'Microsoft’s all-in-one analytics platform on OneLake: data engineering, warehousing, real-time analytics and Power BI.', { r1: 'data-warehouse', icon: false }],
  ['analytics', 'Microsoft Purview', 'Data governance, data security and compliance: catalogue and classify data, label it and prevent leaks.', { r1: 'data-catalog', icon: false, note: 'Microsoft is retiring Purview’s data governance side (Unified Catalog, the Data Map and classic Azure Purview): no new accounts, and support ends on 12 November 2027. Purview’s data security and compliance tools carry on.', noteSrc: ['purviewDg'] }],
  ['analytics', 'Power BI', 'Microsoft’s reports and dashboards tool.', { r1: 'business-intelligence', icon: false }],
  ['analytics', 'Microsoft Planetary Computer Pro', 'Stores, catalogues and processes your own satellite and geospatial data.', { icon: 'planetary-computer-pro' }],

  // Compute
  ['compute', 'Virtual Machines', 'Windows and Linux virtual machines in hundreds of sizes, from tiny to GPU and high-memory.', { r1: 'virtual-machines', icon: 'virtual-machine', links: { tools: ['vm-size-converter'] } }],
  ['compute', 'Linux Virtual Machines', 'Virtual machines running Linux distributions from Microsoft and its partners.', { icon: 'virtual-machine' }],
  ['compute', 'Windows Server', 'Windows Server on Azure, including the Azure Edition with hotpatching.', { icon: false }],
  ['compute', 'Azure Spot Virtual Machines', 'Spare capacity at a large discount, which Azure can take back at short notice.', { icon: 'spot-vm' }],
  ['compute', 'Virtual Machine Scale Sets', 'Groups of identical VMs that grow and shrink with demand.', { r1: 'autoscaling', icon: 'vm-scale-sets' }],
  ['compute', 'Azure Dedicated Host', 'Whole physical servers for your VMs alone, for licensing or isolation.', { r1: 'dedicated-hosts', icon: 'hosts' }],
  ['compute', 'Azure Compute Fleet', 'Launches a mix of VM sizes and pricing models, including Spot, as one pool of capacity.', { icon: 'compute-fleet' }],
  ['compute', 'Azure VM Image Builder', 'Builds custom VM images from a template, ready to share through a gallery.', { icon: 'image-templates' }],
  ['compute', 'Azure Functions', 'Runs code when something happens, such as a request, message or timer, without servers to manage.', { r1: 'functions', icon: 'function-apps', note: 'Version 1.0 of the Functions runtime and the in-process model for .NET apps reached end of support during 2026; use the isolated worker model.', noteSrc: ['eos2026'] }],
  ['compute', 'Batch', 'Schedules large numbers of parallel or high-performance jobs across pools of VMs.', { r1: 'batch', icon: 'batch-accounts' }],
  ['compute', 'Azure Quantum', 'Access to quantum hardware from several providers, plus tools to write and test quantum programs.', { r1: 'quantum', icon: false }],
  ['compute', 'Azure Spring Apps', 'A managed service for running Java Spring applications.', { icon: 'azure-spring-apps', life: RETIRING('31 March 2028', 'springApps', 'Microsoft points to Azure Container Apps.', 'Closed to new customers since 17 March 2025. ') }],
  ['compute', 'Azure VMware Solution', 'VMware vSphere private clouds on dedicated Azure hardware, run by Microsoft.', { r1: 'vmware', icon: 'azure-vmware-solution' }],
  ['compute', 'Cloud Services (extended support)', 'An older platform for web and worker role applications, moved onto Azure Resource Manager.', { icon: 'cloud-services-extended-support', life: RETIRING('31 March 2027', 'cloudServices', 'Microsoft points to Service Fabric managed clusters.') }],
  ['compute', 'Nutanix Cloud Clusters', 'Runs Nutanix’s hyperconverged platform on bare-metal servers in Azure.', { icon: false }],
  ['compute', 'Azure Linux', 'Microsoft’s own lightweight Linux distribution for AKS nodes and containers.', { r1: 'container-os', icon: 'azure-linux' }],

  // Containers
  ['containers', 'Azure Kubernetes Service (AKS)', 'Managed Kubernetes clusters: Azure runs the control plane, you run the workloads.', { r1: 'kubernetes', icon: 'kubernetes-services', links: { guides: ['aks-baseline-cluster'] }, note: 'Windows Server 2022 node pools on AKS retire on 15 March 2027; move to Windows Server 2025 node pools.', noteSrc: ['eos2027'] }],
  ['containers', 'Azure Container Apps', 'Runs containers and microservices without managing Kubernetes, scaling to zero when idle.', { r1: 'serverless-containers', icon: 'container-apps-environments' }],
  ['containers', 'Azure Container Instances', 'Starts a single container in seconds with no VMs or cluster to manage.', { r1: 'serverless-containers', icon: 'container-instances' }],
  ['containers', 'Azure Kubernetes Fleet Manager', 'Manages many AKS clusters together: updates, workload placement and traffic.', { r1: 'kubernetes-fleets', icon: 'kubernetes-fleet-manager' }],
  ['containers', 'Azure Red Hat OpenShift', 'Red Hat OpenShift clusters run jointly by Microsoft and Red Hat.', { icon: 'azure-red-hat-openshift' }],
  ['containers', 'Azure Container Registry', 'A private registry for container images and other OCI artifacts.', { r1: 'container-registry', icon: 'container-registries' }],
  ['containers', 'Azure Container Storage', 'Persistent volumes for containers, built on Azure disks, Elastic SAN or local NVMe.', { icon: 'azure-container-storage' }],

  // Databases
  ['databases', 'Azure Cosmos DB', 'A globally distributed NoSQL database with several APIs and single-digit-millisecond reads.', { r1: 'key-value-document', icon: 'azure-cosmos-db', links: { references: ['cloud-service-equivalents#graph', 'cloud-service-equivalents#cassandra'] } }],
  ['databases', 'Azure DocumentDB', 'A MongoDB-compatible document database built on open-source DocumentDB.', { r1: 'mongodb-compatible', icon: 'azure-documentdb' }],
  ['databases', 'Azure SQL', 'The family of SQL Server-based services: SQL Database, SQL Managed Instance and SQL Server on Azure VMs.', { icon: 'azure-sql' }],
  ['databases', 'Azure SQL Database', 'A fully managed SQL Server database, from serverless to Hyperscale.', { r1: 'managed-relational', icon: 'sql-database' }],
  ['databases', 'Azure SQL Managed Instance', 'A managed SQL Server instance that’s close to fully compatible with SQL Server on premises.', { icon: 'sql-managed-instance' }],
  ['databases', 'SQL Server on Azure Virtual Machines', 'Full SQL Server in a VM you control, with licensing and patching help.', { icon: 'azure-sql-vm' }],
  ['databases', 'Azure Database for PostgreSQL', 'Managed PostgreSQL, including the pgvector extension for vector search.', { r1: 'managed-relational', icon: 'azure-database-postgresql-server', links: { references: ['cloud-service-equivalents#vector-database'] } }],
  ['databases', 'Azure Database for MySQL', 'Managed MySQL with high availability and automatic backups.', { r1: 'managed-relational', icon: 'azure-database-mysql-server' }],
  ['databases', 'Azure Managed Redis', 'A managed in-memory data store built on Redis Enterprise software.', { r1: 'in-memory-cache', icon: 'azure-managed-redis' }],
  ['databases', 'Azure Cache for Redis', 'Microsoft’s older managed Redis cache in Basic, Standard and Premium tiers.', { extra: true, icon: 'cache-redis', life: RETIRING('30 September 2028', 'redis', 'Caches left after that are disabled from 1 October 2028. Microsoft points to Azure Managed Redis.') }],
  ['databases', 'Azure Managed Instance for Apache Cassandra', 'Managed Apache Cassandra data centres that can join your own Cassandra rings.', { r1: 'cassandra', icon: 'managed-instance-apache-cassandra' }],
  ['databases', 'Table Storage', 'A simple key-attribute NoSQL store inside an Azure storage account.', { icon: 'storage-accounts' }],
  ['databases', 'Azure HorizonDB', 'A PostgreSQL-compatible, cloud-native database for high-throughput and AI workloads.', { r1: 'cloud-native-postgresql', icon: 'azure-horizondb', life: PREVIEW('horizonDb') }],

  // Developer tools
  ['devtools', 'App Configuration', 'Central settings and feature flags for your apps, kept outside the code.', { r1: 'app-configuration', icon: 'app-configuration' }],
  ['devtools', 'Azure DevTest Labs', 'Self-service lab VMs for development and testing, with cost limits and automatic shutdown.', { icon: 'devtest-labs' }],
  ['devtools', 'Azure SDKs and command-line tools', 'The Azure SDKs for many languages, plus the Azure CLI and Azure PowerShell.', { r1: 'cli-sdks', icon: false }],
  ['devtools', 'Visual Studio', 'Microsoft’s full IDE for .NET, C++ and more, with Azure tooling built in.', { icon: false }],
  ['devtools', 'Visual Studio Code', 'Microsoft’s free code editor, with extensions for working with Azure.', { icon: false }],
  ['devtools', 'Azure App Testing', 'Runs load tests (JMeter, Locust) and Playwright browser tests at scale from one service.', { icon: 'azure-app-testing' }],
  ['devtools', 'Microsoft Playwright Testing', 'Ran Playwright browser tests on cloud-hosted browsers.', { icon: false, life: RETIRED('8 March 2026', 'playwright', 'Microsoft points to Playwright Workspaces in Azure App Testing. It still appears in Microsoft’s directory.') }],
  ['devtools', 'Azure Deployment Environments', 'Lets developers spin up approved app infrastructure from templates on their own.', { icon: 'azure-deployment-environments', life: RETIRING('22 February 2027', 'deploymentEnvironments', 'Its closing-down period began on 14 September 2026, and Microsoft names no direct replacement.') }],
  ['devtools', 'Artifact Signing', 'Signs code, apps and documents with certificates that Microsoft manages for you. Formerly Trusted Signing.', { icon: false, src: ['artifactSigning'] }],

  // DevOps
  ['devops', 'Azure DevOps', 'Microsoft’s suite for planning, code, builds, tests and packages: Boards, Repos, Pipelines, Test Plans and Artifacts.', { icon: 'azure-devops' }],
  ['devops', 'Azure Boards', 'Work items, backlogs, sprints and Kanban boards.', { icon: 'azure-devops' }],
  ['devops', 'Azure Repos', 'Private Git repositories with pull requests and branch policies.', { r1: 'git-hosting', icon: 'azure-devops' }],
  ['devops', 'Azure Pipelines', 'Builds, tests and deploys code to any cloud or platform.', { r1: 'ci-cd', icon: 'azure-devops' }],
  ['devops', 'Azure Test Plans', 'Manual and exploratory testing, with results tracked against work items.', { icon: 'azure-devops' }],
  ['devops', 'Azure Artifacts', 'Package feeds for NuGet, npm, Maven, Python and more.', { icon: 'azure-devops' }],
  ['devops', 'GitHub Enterprise', 'GitHub for organisations, available with Azure billing.', { icon: false }],
  ['devops', 'GitHub Advanced Security', 'Code scanning, secret scanning and dependency review for GitHub repositories.', { icon: false }],
  ['devops', 'GitHub Advanced Security for Azure DevOps', 'The same code, secret and dependency scanning, inside Azure Repos.', { icon: false }],
  ['devops', 'GitHub Copilot', 'An AI coding assistant in your editor, terminal and GitHub.', { r1: 'ai-coding-assistant', icon: false }],

  // Hybrid + multicloud
  ['hybrid', 'Azure Arc', 'Brings servers, Kubernetes clusters and databases outside Azure under Azure management.', { r1: 'hybrid-infrastructure', icon: 'azure-arc', links: { guides: ['azure-arc-servers'], references: ['cloud-service-equivalents#hybrid-kubernetes'] } }],
  ['hybrid', 'Azure Local', 'Microsoft’s hyperconverged platform for running VMs and AKS in your own sites, managed from Azure.', { r1: 'hybrid-infrastructure', icon: 'azure-local' }],
  ['hybrid', 'Azure Stack Hub', 'Runs a set of Azure services on integrated hardware in your own data centre, even when disconnected.', { icon: false }],
  ['hybrid', 'Azure Stack Edge', 'A Microsoft-supplied edge appliance with compute, GPU and storage, managed from Azure.', { icon: false }],
  ['hybrid', 'Azure Operator Service Manager', 'Deploys and manages network functions for telecoms operators.', { icon: 'azure-operator-service-manager' }],
  ['hybrid', 'Azure Operator Nexus', 'A carrier-grade hybrid cloud platform for operators’ network workloads.', { icon: 'azure-operator-nexus' }],

  // Identity
  ['identity', 'Microsoft Entra ID (formerly Azure AD)', 'Microsoft’s cloud directory and sign-in service for people, apps and devices.', { r1: 'workforce-identity', icon: false, links: { references: ['entra-id'] } }],
  ['identity', 'Microsoft Entra Domain Services', 'Managed Active Directory domain services (LDAP, Kerberos, Group Policy) without domain controllers to run.', { r1: 'managed-active-directory', icon: 'entra-domain-services' }],
  ['identity', 'Microsoft Entra Verified ID', 'Issues and checks digital credentials, such as proof of employment, that people hold in a wallet.', { icon: 'entra-verified-id' }],
  ['identity', 'Microsoft Entra External ID', 'Sign-in and sign-up for customers and partners in your apps.', { r1: 'customer-identity', icon: 'external-id' }],

  // Integration
  ['integration', 'API Management', 'A gateway and developer portal to publish, secure and monitor APIs.', { r1: 'api-management', icon: 'api-management-services', note: 'API Management’s built-in analytics retire on 31 March 2027; Microsoft points to Azure Monitor-based dashboards.', noteSrc: ['eos2027'] }],
  ['integration', 'Azure Health Data Services', 'Managed FHIR, DICOM and MedTech services for exchanging health data.', { icon: 'fhir-service', note: 'The older, separate Azure API for FHIR retired on 30 September 2026; its replacement is the FHIR service here.', noteSrc: ['eos2026'] }],
  ['integration', 'Event Grid', 'Routes events from Azure services and your apps to handlers, including MQTT.', { r1: 'event-routing', icon: 'event-grid-topics' }],
  ['integration', 'Logic Apps', 'Low-code workflows with hundreds of connectors to SaaS and on-premises systems.', { r1: 'workflow-orchestration', icon: 'logic-apps', links: { references: ['cloud-service-equivalents#app-integration'] } }],
  ['integration', 'Service Bus', 'Enterprise message queues and topics with sessions, transactions and dead-lettering.', { r1: 'message-broker', icon: 'azure-service-bus', links: { tools: ['integration-retry-builder'] } }],
  ['integration', 'Microsoft Energy Data Services', 'A managed OSDU data platform for energy companies’ subsurface and well data.', { icon: false }],

  // Internet of Things
  ['iot', 'Azure IoT Hub', 'Connects, monitors and manages devices, with two-way messaging.', { r1: 'iot-hub', icon: 'iot-hub' }],
  ['iot', 'Azure IoT Edge', 'Runs cloud workloads as containers on your own devices, managed from IoT Hub.', { r1: 'iot-edge', icon: 'iot-edge' }],
  ['iot', 'Azure IoT Central', 'A ready-made application for connecting and managing devices, with dashboards.', { icon: 'iot-central-applications', life: RETIRING('20 September 2029', 'iotCentral', 'Microsoft points to Azure IoT Hub with Device Provisioning Service, and Microsoft Fabric for dashboards.', 'Closed to new applications since 23 September 2026. ') }],
  ['iot', 'Azure IoT Operations', 'Runs on Arc-enabled Kubernetes at industrial sites to collect, process and send device data.', { icon: 'azure-iot-operations' }],
  ['iot', 'Azure Digital Twins', 'Models buildings, factories and other environments as live digital twins.', { r1: 'digital-twins', icon: 'digital-twins' }],
  ['iot', 'Windows for IoT', 'Editions of Windows for devices such as kiosks, terminals and industrial PCs.', { icon: false }],
  ['iot', 'Azure Sphere', 'A secured microcontroller platform with its own OS and a Microsoft security service.', { icon: 'azure-sphere', life: RETIRING('31 July 2031', 'sphere', 'Devices keep working until then, after which updates and device authentication stop. Microsoft points to other secure microcontrollers with Azure IoT Hub.') }],

  // Management and governance
  ['management', 'Azure Copilot', 'An AI assistant in the Azure portal for designing, running and troubleshooting your resources.', { icon: false }],
  ['management', 'Azure SRE Agent', 'An AI agent that watches your Azure apps, finds likely causes of incidents and helps fix them.', { icon: false }],
  ['management', 'Automation', 'Runbooks and configuration jobs for Azure and on-premises machines.', { icon: 'automation-accounts' }],
  ['management', 'Azure Advisor', 'Personalised recommendations on cost, security, reliability and performance.', { r1: 'best-practice-advisor', icon: 'advisor' }],
  ['management', 'Azure Blueprints', 'Packaged sets of policies, role assignments and templates for new subscriptions.', { icon: 'blueprints', life: { text: 'Retiring: a preview service that Microsoft retires on 31 January 2027, in phases that began on 31 July 2026. Microsoft points to deployment stacks and template specs.', src: ['blueprints'] } }],
  ['management', 'Azure Lighthouse', 'Lets a service provider manage resources in many customer tenants from its own.', { icon: 'azure-lighthouse' }],
  ['management', 'Azure Managed Applications', 'Publish solutions that customers deploy into their subscriptions while you manage them.', { r1: 'service-catalog', icon: 'managed-applications-center' }],
  ['management', 'Azure Monitor', 'Metrics, logs, alerts and application insights for everything in Azure and beyond.', { r1: 'monitoring', icon: 'monitor', links: { guides: ['azure-log-analytics-alerts'], references: ['cloud-service-equivalents#logging', 'cloud-service-equivalents#tracing-apm'], tools: ['log-query-translator'] } }],
  ['management', 'Azure Managed Grafana', 'Managed Grafana dashboards that read Azure Monitor and other sources.', { r1: 'managed-grafana', icon: 'azure-managed-grafana' }],
  ['management', 'Azure Policy', 'Rules that audit or block resource settings across subscriptions.', { r1: 'policy-compliance', icon: 'policy' }],
  ['management', 'Azure Resource Manager', 'The control layer every Azure deployment goes through: resource groups, access control, locks and tags.', { icon: false, links: { references: ['cloud-service-equivalents#resource-permissions'] } }],
  ['management', 'Azure Resource Manager templates', 'Declarative JSON (and Bicep) files that deploy Azure resources the same way every time.', { r1: 'infrastructure-as-code', icon: false }],
  ['management', 'Azure Chaos Studio', 'Injects faults such as VM shutdowns or network delays to test how resilient your apps are.', { icon: 'azure-chaos-studio' }],
  ['management', 'Azure Site Recovery', 'Replicates VMs and servers to another region or to Azure for disaster recovery.', { icon: 'recovery-services-vaults', links: { guides: ['azure-site-recovery'] } }],
  ['management', 'Cloud Shell', 'A browser shell with the Azure CLI, PowerShell and common tools ready to use.', { r1: 'cloud-shell', icon: 'azure-cloud-shell' }],
  ['management', 'Microsoft Cost Management', 'Shows, analyses and budgets your cloud spend, including AWS.', { r1: 'cost-management', icon: 'cost-management-and-billing', links: { guides: ['azure-budgets-cost-alerts'], tools: ['cloud-cost-explorer'] } }],
  ['management', 'Azure Automanage', 'Applied Microsoft’s best-practice services, such as backup and patching, to VMs automatically.', { icon: 'automanaged-vm', life: RETIRING('30 September 2027', 'eos2027', 'Set up the individual services it configured, such as Azure Backup and Update Manager, yourself.') }],
  ['management', 'Azure Resource Mover', 'Moves groups of resources between Azure regions with their dependencies.', { icon: 'resource-mover' }],
  ['management', 'Azure Update Manager', 'Schedules and reports on OS updates for Windows and Linux machines in Azure, on premises and on other clouds. Microsoft’s directory still lists it as Update management center.', { r1: 'patch-management', icon: 'update-management-center', src: ['updateManager'] }],
  ['management', 'Azure Infrastructure Resiliency Manager', 'Sets resiliency goals, checks your setup against them and runs outage drills.', { icon: 'resiliency', life: PREVIEW('resiliencyManager') }],

  // Media
  ['media', 'Azure Content Delivery Network', 'Caches web content at edge locations to speed up delivery (Azure CDN Standard from Microsoft, classic).', { icon: 'cdn-profiles', life: RETIRING('30 September 2027', 'cdnClassic', 'New profiles can no longer be created; Microsoft points to Azure Front Door Standard or Premium.') }],

  // Migration
  ['migration', 'Azure Catalyst', 'Discovers, assesses and migrates servers, databases and apps to Azure, and helps modernise them. The new name for Azure Migrate.', { r1: 'migration-planning', icon: 'azure-migrate', src: ['catalyst'], links: { references: ['cloud-service-equivalents#server-migration'] } }],
  ['migration', 'Azure Database Migration Service', 'Moves databases such as SQL Server, PostgreSQL and MongoDB into Azure with little downtime.', { r1: 'database-migration', icon: 'azure-database-migration-services', note: 'The classic version’s SQL Server scenarios retired on 15 March 2026; the current service carries on.', noteSrc: ['eos2026'] }],
  ['migration', 'Azure Data Box', 'Rugged storage devices Microsoft ships to you for moving large amounts of data offline.', { r1: 'bulk-data-transfer', icon: 'data-box' }],
  ['migration', 'Azure Storage Mover', 'Copies file shares from your sites into Azure Files and Blob Storage, managed from Azure.', { r1: 'online-data-transfer', icon: 'azure-storage-mover' }],

  // Mobile
  ['mobile', 'Notification Hubs', 'Sends push notifications to iOS, Android and Windows apps at scale.', { r1: 'push-notifications', icon: 'notification-hubs' }],
  ['mobile', 'Azure Maps', 'Maps, routing, geocoding, traffic and weather data for apps.', { icon: 'azure-maps-accounts' }],
  ['mobile', 'Azure Communication Services', 'Adds voice, video, chat, SMS and email to your apps through APIs.', { r1: 'email-sending', icon: 'azure-communication-services' }],

  // Networking
  ['networking', 'Azure Virtual Network', 'Your private network in Azure: address space, subnets, routes and peering.', { r1: 'virtual-network', icon: 'virtual-networks', links: { guides: ['azure-hub-and-spoke-network'], references: ['cloud-service-equivalents#instance-firewall-rules', 'cloud-service-equivalents#flow-logs'] } }],
  ['networking', 'Azure Virtual Network Manager', 'Manages connectivity and security rules across many virtual networks from one place.', { icon: 'network-managers' }],
  ['networking', 'Azure NAT Gateway', 'Gives private subnets a fixed public address for outbound traffic.', { r1: 'nat-gateway', icon: 'nat' }],
  ['networking', 'Azure Load Balancer', 'A layer 4 load balancer for TCP and UDP traffic.', { r1: 'load-balancing', icon: 'load-balancers' }],
  ['networking', 'Azure Application Gateway', 'A layer 7 load balancer for web traffic, with an optional web application firewall.', { r1: 'load-balancing', icon: 'application-gateways', note: 'Application Gateway v1 retired on 28 April 2026; v2 carries on.', noteSrc: ['eos2026'] }],
  ['networking', 'Azure Front Door', 'A global entry point that caches, accelerates and protects web apps.', { r1: 'cdn', icon: 'front-door-and-cdn-profiles', note: 'Azure Front Door (classic) retires on 31 March 2027; Standard and Premium carry on.', noteSrc: ['frontDoorClassic'] }],
  ['networking', 'Azure Traffic Manager', 'DNS-based routing that sends users to the nearest or healthiest endpoint.', { icon: 'traffic-manager-profiles', links: { references: ['cloud-service-equivalents#dns'] } }],
  ['networking', 'Azure DNS', 'Hosts public and private DNS zones on Azure’s name servers.', { r1: 'dns', icon: 'dns-zones', links: { guides: ['azure-private-endpoint-dns'] } }],
  ['networking', 'Azure Private Link', 'Reaches Azure services and your own services over private IP addresses in your network.', { r1: 'private-endpoints', icon: 'private-link', links: { guides: ['azure-private-endpoint-dns'] } }],
  ['networking', 'Azure VPN Gateway', 'Encrypted site-to-site and point-to-site VPN connections into Azure.', { r1: 'site-to-site-vpn', icon: 'virtual-network-gateways', links: { guides: ['azure-site-to-site-vpn-gateway', 'fortigate-azure-site-to-site-vpn'] } }],
  ['networking', 'Azure ExpressRoute', 'Private connections from your sites to Azure that bypass the internet.', { r1: 'dedicated-connectivity', icon: 'expressroute-circuits' }],
  ['networking', 'Azure Virtual WAN', 'A Microsoft-run hub that joins branches, VPNs, ExpressRoute and virtual networks.', { r1: 'transit-hub', icon: 'virtual-wans' }],
  ['networking', 'Azure Route Server', 'Exchanges BGP routes between your network appliances and Azure virtual networks.', { icon: 'virtual-router' }],
  ['networking', 'Azure Bastion', 'Secure RDP and SSH to VMs from the browser without public IP addresses on them.', { r1: 'vm-remote-access', icon: 'bastions', links: { guides: ['azure-bastion'] } }],
  ['networking', 'Azure Firewall', 'A managed, stateful network firewall with threat intelligence.', { r1: 'network-firewall', icon: 'firewalls', links: { tools: ['firewall-rule-translator'], references: ['cloud-service-equivalents#secure-web-proxy'] } }],
  ['networking', 'Azure Firewall Manager', 'Central policy and routing for many Azure Firewalls and secured hubs.', { icon: 'azure-firewall-manager' }],
  ['networking', 'Azure Web Application Firewall', 'Blocks common web attacks on Application Gateway and Front Door.', { r1: 'waf', icon: 'web-application-firewall-policies-waf' }],
  ['networking', 'Azure DDoS Protection', 'Protects public IP addresses from distributed denial-of-service attacks.', { r1: 'ddos', icon: 'ddos-protection-plans' }],
  ['networking', 'Azure Network Watcher', 'Network diagnostics: connection checks, packet capture, topology and flow logs.', { r1: 'network-monitoring', icon: 'network-watcher' }],
  ['networking', 'Azure Network Function Manager', 'Deploys partner network functions, such as SD-WAN and mobile core, onto Azure Stack Edge.', { icon: 'azure-network-function-manager' }],
  ['networking', 'Azure Enclave', 'Deploys and manages isolated cloud environments for sensitive government and regulated workloads.', { icon: 'azure-enclaves', life: PREVIEW('enclave') }],
  ['networking', 'Azure Multicloud Interconnect', 'Connects Azure to other clouds over private links instead of the internet.', { icon: false, life: PREVIEW('multicloudInterconnect') }],

  // Security
  ['security', 'Microsoft Defender for Cloud', 'Security posture management and threat protection for Azure, other clouds and on-premises.', { r1: 'posture-threat-detection', icon: 'microsoft-defender-for-cloud', links: { guides: ['defender-for-cloud-baseline'], references: ['cloud-service-equivalents#container-image-scanning'] } }],
  ['security', 'Microsoft Defender External Attack Surface Management', 'Finds the internet-facing assets your organisation owns, including ones you didn’t know about.', { r1: 'attack-surface-management', icon: 'microsoft-defender-easm' }],
  ['security', 'Microsoft Sentinel', 'Microsoft’s cloud SIEM and SOAR: collects security data, detects threats and automates responses.', { r1: 'siem', icon: 'azure-sentinel' }],
  ['security', 'Microsoft Security Copilot', 'An AI assistant for security teams that investigates incidents, summarises alerts and writes queries.', { icon: false }],
  ['security', 'Azure Key Vault', 'Stores keys, secrets and certificates, with HSM-backed options.', { r1: 'key-management', icon: 'key-vaults', links: { guides: ['azure-key-vault-managed-identity'], references: ['cloud-service-equivalents#secrets', 'cloud-service-equivalents#certificates'] } }],
  ['security', 'Azure Cloud HSM', 'Single-tenant hardware security modules that you alone control.', { icon: false }],
  ['security', 'Azure Information Protection', 'Classifies and labels documents and emails; now part of Microsoft Purview Information Protection.', { icon: 'azure-information-protection' }],
  ['security', 'Azure confidential ledger', 'A tamper-evident ledger that runs inside hardware-protected enclaves.', { icon: 'confidential-ledgers', links: { references: ['cloud-service-equivalents#confidential-computing'] } }],
  ['security', 'Microsoft Azure Attestation', 'Checks that trusted execution environments and TPMs are genuine before you trust them.', { icon: 'azureattestation' }],
  ['security', 'Azure Adaptive Virtual Patching', 'Shields Azure VMs from known and new vulnerabilities before a software patch is out.', { icon: false, life: PREVIEW('virtualPatching') }],

  // Storage
  ['storage', 'Storage Accounts', 'The container for Azure Storage: blobs, files, queues and tables under one name and set of keys.', { icon: 'storage-accounts' }],
  ['storage', 'Azure Blob Storage', 'Object storage with hot, cool, cold and archive tiers.', { r1: 'object-storage', icon: 'storage-accounts', links: { tools: ['egress-cost-estimator'] } }],
  ['storage', 'Archive Storage', 'The lowest-cost Blob Storage tier for data you rarely read, with hours to rehydrate.', { r1: 'archive-storage', icon: 'storage-accounts' }],
  ['storage', 'Azure Data Lake Storage', 'Blob Storage with a hierarchical namespace, built for analytics.', { icon: 'storage-accounts' }],
  ['storage', 'Azure Files', 'Managed file shares over SMB and NFS, with sync to Windows servers.', { r1: 'file-storage-smb', icon: 'azure-fileshares', links: { references: ['cloud-service-equivalents#file-storage-nfs', 'cloud-service-equivalents#hybrid-file-sync'] } }],
  ['storage', 'Azure NetApp Files', 'NetApp’s enterprise file storage, run by Microsoft, over NFS and SMB.', { r1: 'file-storage-netapp', icon: 'azure-netapp-files' }],
  ['storage', 'Azure Managed Lustre', 'Managed Lustre file systems for HPC and AI training.', { r1: 'file-storage-lustre', icon: false }],
  ['storage', 'Azure Disk Storage', 'Managed block disks for VMs, from standard HDD to Ultra Disk.', { r1: 'block-storage', icon: 'disks' }],
  ['storage', 'Azure Elastic SAN', 'Pooled block storage presented over iSCSI, managed like a SAN.', { icon: 'elastic-san' }],
  ['storage', 'Queue Storage', 'Simple message queues inside a storage account.', { r1: 'message-queue', icon: 'storage-accounts' }],
  ['storage', 'Azure Backup', 'Backs up VMs, databases, files and more into vaults, with immutability options.', { r1: 'backup', icon: 'recovery-services-vaults', links: { guides: ['azure-backup-vms'] } }],
  ['storage', 'Azure Storage Actions', 'Serverless rules that act on millions of blobs at once, such as tiering, tagging or deleting.', { icon: 'storage-actions' }],
  ['storage', 'Azure Storage Discovery', 'Dashboards of capacity, activity, cost and security across all your Blob and Data Lake storage.', { icon: false }],
  ['storage', 'Storage Explorer', 'A free desktop app for browsing and managing Azure storage.', { icon: 'storage-explorer' }],

  // Virtual desktop infrastructure
  ['vdi', 'Azure Virtual Desktop', 'Windows desktops and apps hosted in Azure, including multi-session Windows 11.', { r1: 'virtual-desktops', icon: 'azure-virtual-desktop', note: 'Azure Virtual Desktop (classic) retired on 30 September 2026; the Azure Resource Manager version carries on.', noteSrc: ['eos2026'] }],
  ['vdi', 'Microsoft Dev Box', 'Ready-to-code cloud workstations for developers, set up per project.', { icon: 'microsoft-dev-box', life: RETIRING('18 September 2028', 'devBox', 'It is in maintenance mode, and its closing-down period began on 14 September 2026. Microsoft points to Windows 365.') }],
  ['vdi', 'Azure Lab Services', 'Classroom and training labs of VMs with schedules and quotas.', { icon: 'lab-services', life: RETIRING('28 June 2027', 'labServices', 'Microsoft points to Azure DevTest Labs, Azure Virtual Desktop, Windows 365 or partner lab services.') }],

  // Web
  ['web', 'App Service', 'Hosts web apps and APIs in .NET, Java, Node.js, Python and PHP, without managing servers.', { r1: 'web-app-platform', icon: 'app-services', links: { guides: ['azure-app-service-vnet-integration'] } }],
  ['web', 'Static Web Apps', 'Hosts static sites and single-page apps with built-in APIs and sign-in.', { r1: 'static-hosting', icon: 'static-apps', links: { guides: ['azure-static-web-apps-entra-sign-in'] } }],
  ['web', 'Azure SignalR Service', 'Adds real-time updates to ASP.NET SignalR apps without running the connections yourself.', { icon: 'signalr' }],
  ['web', 'Azure Web PubSub', 'Real-time messaging to many clients over WebSockets.', { icon: 'pubsub' }],
  ['web', 'Azure Fluid Relay', 'A managed service for Fluid Framework apps with real-time co-editing.', { icon: false, life: RETIRING('2 February 2027', 'fluidRelay', 'Microsoft points to running the open-source Fluid service yourself.') }],
]

// ---------- Building the catalogue ----------

const iconKeys = new Set((azureIcons as { key: string }[]).map((i) => i.key))
const r1Rows = new Map(r1.items.map((i) => [i.id, i]))
const r1Used = new Set<string>()
const slug = (s: string) => s.toLowerCase().replace(/\(.*?\)/g, '').replace(/&/g, 'and').replace(/\+/g, ' ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

function equivalentsFor(rowId: string): Record<string, RefCell | null> {
  const row = r1Rows.get(rowId)
  if (!row) throw new Error(`azure-services: unknown R1 row ${rowId}`)
  const out: Record<string, RefCell | null> = {}
  for (const p of ['aws', 'gcp', 'oci']) {
    const c = row.equivalents?.[p]
    if (!c) { out[p] = null; continue }
    c.src.forEach((k) => r1Used.add(k))
    out[p] = { ...c, src: c.src.map((k) => `r1-${k}`) }
  }
  return out
}

const rowName = (dirName: string) => ALIASES[dirName] ?? dirName
const catName = new Map<string, string>([...CATEGORIES.map((c) => [c.id, c.name] as [string, string]), ['mixedreality', 'Mixed reality']])
/** Every Microsoft group a row's product is listed under. */
const groupsOf = new Map<string, string[]>()
for (const [cat, names] of Object.entries(DIRECTORY)) {
  for (const n of names) {
    const k = rowName(n)
    groupsOf.set(k, [...new Set([...(groupsOf.get(k) ?? []), cat])])
  }
}

/** Directory names that have no row: must be empty (checked in tests). */
export const AZURE_DIRECTORY_MISSING = [...groupsOf.keys()].filter((n) => !ROWS.some((r) => r[1] === n))
/** Rows whose home group isn't one of Microsoft's groups for that product (extras excepted): must be empty. */
export const AZURE_GROUP_MISMATCH = ROWS.filter(([cat, name, , o]) => !o.extra && !(groupsOf.get(name) ?? []).includes(cat)).map((r) => r[1])
/** Icon keys not in the shipped manifest: must be empty. */
export const AZURE_BAD_ICONS = ROWS.filter(([, , , o]) => o.icon && !iconKeys.has(o.icon)).map((r) => r[1])
export const AZURE_ROWS = ROWS

const items: CatalogueItem[] = ROWS.map(([cat, name, summary, o]) => {
  const otherGroups = (groupsOf.get(name) ?? []).filter((g) => g !== cat).map((g) => catName.get(g)!)
  const dirSrc = o.extra ? [] : [`dir-${(groupsOf.get(name) ?? [cat]).includes(cat) ? cat : groupsOf.get(name)![0]}`]
  const src = [...new Set([...dirSrc, ...(o.src ?? []), ...(o.life?.src ?? [])])]
  const details = [
    ...(o.life ? [{ label: 'Lifecycle', text: o.life.text }] : []),
    ...(otherGroups.length ? [{ label: 'Also in Microsoft’s groups', text: otherGroups.join(', ') }] : []),
  ]
  const links: RefLinks | undefined = o.r1
    ? { ...(o.links ?? {}), references: [`cloud-service-equivalents#${o.r1}`, ...(o.links?.references ?? [])] }
    : o.links
  return {
    id: slug(name),
    name,
    category: cat,
    summary,
    ...(o.icon && iconKeys.has(o.icon) ? { icon: { pack: 'azure' as const, key: o.icon } } : {}),
    ...(o.r1 ? { equivalents: equivalentsFor(o.r1) } : {}),
    ...(links ? { links } : {}),
    ...(details.length ? { details } : {}),
    ...(o.note ? { note: o.note, noteSrc: o.noteSrc ?? src } : {}),
    src,
  }
})

const sources: Record<string, RefSource> = {
  ...OWN_SOURCES,
  ...Object.fromEntries(CATEGORIES.map((c) => [`dir-${c.id}`, { title: `Azure products directory: ${c.name} (Microsoft Azure)`, url: `${DIR}#${c.frag}` }])),
  ...Object.fromEntries([...r1Used].map((k) => [`r1-${k}`, r1.sources[k]!])),
}

const retiring = ROWS.filter(([, , , o]) => o.life?.text.startsWith('Retiring')).length
const retired = ROWS.filter(([, , , o]) => o.life?.text.startsWith('Retired')).length

export const azureServices: CatalogueRef = {
  kind: 'catalogue',
  id: 'azure-services',
  group: 'cloud',
  title: 'Azure services: what each one does',
  shortName: 'Azure services',
  tagline: 'Every product in Microsoft’s Azure directory, in Microsoft’s own groups, in one line each, with its AWS, Google Cloud and OCI equivalents and which are in preview, retiring or retired.',
  description: 'All Azure services by category, each in one plain line, with AWS, Google Cloud and OCI equivalents and which are in preview or retiring, with dates.',
  inShort: `Every product in Microsoft’s Azure products directory, grouped as Microsoft groups them, with one plain line on what each does. Where Microsoft has announced a retirement, the row gives the date and what Microsoft points to instead, from Microsoft’s own pages; ${retiring} products are retiring and ${retired} have already retired but still appear in the directory. Equivalents on other clouds come from our cloud service equivalents reference, so the two always agree. Checked against Microsoft’s pages on 18 December 2026.`,
  version: 'Microsoft’s Azure products directory and retirement notices, as of December 2026',
  updated: CHECKED,
  faqs: [
    { question: 'How many services does Azure have?', answer: `This page lists ${ROWS.length} products: everything in Microsoft’s Azure products directory, plus Azure Cache for Redis, which has left the directory but is still running until its retirement. Microsoft often says “200+”; the count depends on whether you count families such as Azure SQL once or each member separately.` },
    { question: 'Why is a product in a different group from the one I expected?', answer: 'Microsoft lists many products in several groups; Azure Functions, for example, appears under Compute, Containers and Internet of Things. Each product appears once here, in the group that fits it best, and its row lists Microsoft’s other groups for it. Microsoft’s Mixed reality group holds only Azure Digital Twins, which sits under Internet of Things here.' },
    { question: 'What do “preview”, “retiring” and “retired” mean here?', answer: 'Preview means Microsoft’s own product page labels the whole service a preview. Retiring means Microsoft has announced a date after which the service stops; the row gives the date and what Microsoft suggests instead. Retired means that date has passed, even though some retired products still appear in Microsoft’s directory. A notice about one feature or older version, such as Front Door (classic), is shown as a note on the product rather than as a retirement of the whole product.' },
    { question: 'Where do the AWS, Google Cloud and OCI equivalents come from?', answer: 'From our cloud service equivalents reference, which takes each mapping from the providers’ own comparison pages. A dash means no official source maps one yet, not that there’s no equivalent.' },
    { question: 'Are these retirement dates in the IT Calendar?', answer: 'Yes. Every whole-service retirement on this page that hasn’t happened yet is in the IT Calendar studio, with a link back to its row here, so you can add them to your own calendar or export them.' },
  ],
  sources,
  mainSources: ['directory', 'eos2026', 'eos2027'],
  notice: 'Microsoft, Azure and the names of Azure products are trademarks of the Microsoft group of companies. Azure icons are from Microsoft’s Azure architecture icons and are used under Microsoft’s terms for them. Techies Help isn’t affiliated with or endorsed by Microsoft. Descriptions are our own words.',
  termSetName: 'Azure services',
  published: true,
  related: { references: ['cloud-service-equivalents', 'aws-services', 'entra-id'], tools: ['cloud-cost-explorer', 'vm-size-converter'] },
  providers: [
    { id: 'aws', name: 'AWS' },
    { id: 'gcp', name: 'Google Cloud' },
    { id: 'oci', name: 'OCI' },
  ],
  categories: CATEGORIES.map(({ id, name }) => ({ id, name })),
  itemNoun: { one: 'product', many: 'products' },
  items,
}
