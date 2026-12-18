import type { CatalogueRef } from '../engine/types'

/**
 * Reference R1: cloud service equivalents across AWS, Azure, Google Cloud and OCI
 * (claude/build-handoff-reference-guides.md §R1). Written by build chat 2.
 *
 * Rules:
 * - Every cell names its evidence (`src`, keys into SOURCES): a provider's own comparison page maps it, or the
 *   provider's own product page shows the name and purpose. `null` means "not mapped by any official source yet",
 *   NOT "no equivalent"; only `none: true` claims there's no equivalent, and only where a provider page says so.
 * - Names follow each provider's own current naming for its own services (renames checked 16 Dec 2026), even where
 *   another provider's comparison still uses an older name.
 * - `summary` and `note` are our own words. Nothing is copied from the comparison pages.
 */

type ProviderId = 'aws' | 'azure' | 'gcp' | 'oci'
type Cell = {
  name: string
  src: (keyof typeof SOURCES)[]
  status?: 'retired' | 'retiring' | 'closed-to-new' | 'preview'
  statusNote?: string
  none?: boolean
}
type EquivalentRow = {
  id: string
  name: string
  category: Category
  summary: string
  equivalents: Record<ProviderId, Cell | null>
  note?: string
  noteSrc?: (keyof typeof SOURCES)[]
  links?: { tools?: string[]; guides?: string[]; templates?: string[] }
}
type Category =
  | 'compute' | 'containers' | 'serverless' | 'storage' | 'databases' | 'networking' | 'identity' | 'security'
  | 'monitoring' | 'management' | 'integration' | 'analytics' | 'ai' | 'devtools' | 'hybrid' | 'iot' | 'migration'
  | 'end-user' | 'media'

const CHECKED = '2026-12-18'

const SOURCES = {
  msServices: { title: 'AWS to Azure services comparison (Microsoft Learn, updated 2026-11-20)', url: 'https://learn.microsoft.com/azure/architecture/aws-professional/services' },
  msCompute: { title: 'Compute services on Azure and AWS (Microsoft Learn)', url: 'https://learn.microsoft.com/azure/architecture/aws-professional/compute' },
  msNetworking: { title: 'Networking on Azure and AWS (Microsoft Learn, updated 2026-11-04)', url: 'https://learn.microsoft.com/azure/architecture/aws-professional/networking' },
  msStorage: { title: 'Storage on Azure and AWS (Microsoft Learn, updated 2026-10-09)', url: 'https://learn.microsoft.com/azure/architecture/aws-professional/storage' },
  msDatabases: { title: 'Database services on Azure and AWS (Microsoft Learn, updated 2026-10-09)', url: 'https://learn.microsoft.com/azure/architecture/aws-professional/databases' },
  msMessaging: { title: 'Messaging services on Azure and AWS (Microsoft Learn)', url: 'https://learn.microsoft.com/azure/architecture/aws-professional/messaging' },
  msAnalytics: { title: 'Analytics services on Azure and AWS (Microsoft Learn)', url: 'https://learn.microsoft.com/azure/architecture/aws-professional/analytics' },
  msAi: { title: 'AI and machine learning on Azure and AWS (Microsoft Learn)', url: 'https://learn.microsoft.com/azure/architecture/aws-professional/data-ai' },
  msSecurity: { title: 'Identity on Azure and AWS (Microsoft Learn)', url: 'https://learn.microsoft.com/azure/architecture/aws-professional/security-identity' },
  gTable: { title: 'Compare AWS and Azure services to Google Cloud (Google Cloud, updated 2026-12-08)', url: 'https://docs.cloud.google.com/docs/get-started/aws-azure-gcp-service-comparison' },
  oAws: { title: 'OCI for AWS professionals: service mapping (Oracle, April 2026)', url: 'https://docs.oracle.com/en/solutions/oci-for-aws-professionals/index.html' },
  oAzure: { title: 'OCI for Azure professionals: service mapping (Oracle, April 2026)', url: 'https://docs.oracle.com/en/solutions/oci-for-azure-professionals/index.html' },
  awsAppMesh: { title: 'AWS App Mesh end of support (AWS docs)', url: 'https://docs.aws.amazon.com/app-mesh/latest/userguide/what-is-app-mesh.html' },
  awsCodeCommit: { title: 'AWS CodeCommit document history: available to new customers again, 25 Nov 2025 (AWS docs)', url: 'https://docs.aws.amazon.com/codecommit/latest/userguide/history.html' },
  azRedis: { title: 'Azure Cache for Redis retirement FAQ (Microsoft Learn)', url: 'https://learn.microsoft.com/azure/azure-cache-for-redis/retirement-faq' },
  gSpark: { title: 'Managed Service for Apache Spark, formerly Dataproc (Google Cloud)', url: 'https://docs.cloud.google.com/managed-spark/docs/reference' },
  gAirflow: { title: 'Managed Service for Apache Airflow, formerly Cloud Composer (Google Cloud)', url: 'https://docs.cloud.google.com/composer/docs' },
  gAgentPlatform: { title: 'Gemini Enterprise Agent Platform release notes: Vertex AI naming changes (Google Cloud)', url: 'https://docs.cloud.google.com/gemini-enterprise-agent-platform/release-notes' },
  gKnowledgeCatalog: { title: 'Knowledge Catalog, formerly Dataplex Universal Catalog (Google Cloud)', url: 'https://docs.cloud.google.com/dataplex/docs/faq' },
  gArtifactRegistry: { title: 'Artifact Registry overview (Google Cloud)', url: 'https://docs.cloud.google.com/artifact-registry/docs/overview' },
  gStorageClasses: { title: 'Storage classes: Archive storage, 365-day minimum (Google Cloud)', url: 'https://docs.cloud.google.com/storage/docs/storage-classes' },
  gBackupDr: { title: 'Backup and DR Service overview (Google Cloud)', url: 'https://docs.cloud.google.com/backup-disaster-recovery/docs/concepts/backup-dr' },
  gInfraManager: { title: 'Infrastructure Manager overview: deploys Terraform (Google Cloud)', url: 'https://docs.cloud.google.com/infrastructure-manager/docs/overview' },
  gKafka: { title: 'Managed Service for Apache Kafka overview (Google Cloud)', url: 'https://docs.cloud.google.com/managed-service-for-apache-kafka/docs/overview' },
  oResourceManager: { title: 'Resource Manager and Terraform (Oracle docs)', url: 'https://docs.oracle.com/iaas/Content/ResourceManager/Concepts/resource-manager-and-terraform.htm' },
  oContainerInstances: { title: 'Overview of Container Instances (Oracle docs)', url: 'https://docs.oracle.com/en-us/iaas/Content/container-instances/overview-of-container-instances.htm' },
  oNetworkFirewall: { title: 'Overview of Network Firewall (Oracle docs)', url: 'https://docs.oracle.com/iaas/Content/network-firewall/overview.htm' },
  oDrg: { title: 'Dynamic Routing Gateways (Oracle docs)', url: 'https://docs.oracle.com/iaas/Content/Network/Tasks/managingDRGs.htm' },
  oGenAi: { title: 'OCI Generative AI overview (Oracle docs)', url: 'https://docs.oracle.com/iaas/Content/generative-ai/overview.htm' },
  awsEvs: { title: 'Amazon Elastic VMware Service general availability, 5 Aug 2025 (AWS)', url: 'https://aws.amazon.com/about-aws/whats-new/2025/08/aws-general-availability-amazon-elastic-evs' },
  awsSageMakerAi: { title: 'What is Amazon SageMaker AI? (renamed 3 Dec 2024, AWS docs)', url: 'https://docs.aws.amazon.com/sagemaker/latest/dg/whatis.html' },
  awsSnowball: { title: 'AWS Snowball Edge availability change (AWS docs)', url: 'https://docs.aws.amazon.com/snowball/latest/developer-guide/snowball-edge-availability-change.html' },
  awsSnowEnd: { title: 'AWS Snowball: end of support notice, 31 Dec 2026 (AWS)', url: 'https://aws.amazon.com/snow/' },
  awsMigrationHub: { title: 'AWS Migration Hub availability change (AWS docs)', url: 'https://docs.aws.amazon.com/migrationhub/latest/ug/migrationhub-availability-change.html' },
  awsQDeveloper: { title: 'Amazon Q Developer IDE plugins end of support (AWS docs)', url: 'https://docs.aws.amazon.com/amazonq/latest/qdeveloper-ug/q-developer-ide-end-of-support.html' },
  gVpc: { title: 'VPC networks: global networks, regional subnets (Google Cloud)', url: 'https://docs.cloud.google.com/vpc/docs/vpc' },
  gDms: { title: 'Database Migration Service overview (Google Cloud)', url: 'https://docs.cloud.google.com/database-migration/docs/overview' },
  gIotCore: { title: 'Cloud IoT API client library: IoT Core retired 16 Aug 2023 (Google Cloud)', url: 'https://docs.cloud.google.com/dotnet/docs/reference/Google.Cloud.Iot.V1/latest' },
  gFlowLogs: { title: 'VPC Flow Logs (Google Cloud)', url: 'https://docs.cloud.google.com/vpc/docs/flow-logs' },
  gRecommender: { title: 'Recommender key concepts: cost, performance, security and manageability (Google Cloud)', url: 'https://docs.cloud.google.com/recommender/docs/key-concepts' },
  oBastion: { title: 'Bastion overview (Oracle Cloud Infrastructure docs)', url: 'https://docs.oracle.com/iaas/Content/Bastion/Concepts/bastionoverview.htm' },
  oNat: { title: 'NAT gateway (Oracle Cloud Infrastructure docs)', url: 'https://docs.oracle.com/iaas/Content/Network/Tasks/NATgateway.htm' },
  oSecurityRules: { title: 'Security rules: security lists and network security groups compared (Oracle Cloud Infrastructure docs)', url: 'https://docs.oracle.com/iaas/Content/Network/Concepts/securityrules.htm' },
  oCertificates: { title: 'Overview of Certificates (Oracle Cloud Infrastructure docs)', url: 'https://docs.oracle.com/iaas/Content/certificates/overview.htm' },
  oApiGateway: { title: 'API Gateway overview (Oracle Cloud Infrastructure docs)', url: 'https://docs.oracle.com/iaas/Content/APIGateway/Concepts/apigatewayoverview.htm' },
  oDevOps: { title: 'DevOps overview: code repositories, build and deployment pipelines (Oracle Cloud Infrastructure docs)', url: 'https://docs.oracle.com/en-us/iaas/Content/devops/using/devops_overview.htm' },
  gFirewalls: { title: 'VPC firewall rules (Google Cloud)', url: 'https://docs.cloud.google.com/vpc/docs/firewalls' },
  oPolicies: { title: 'IAM policies overview: policy statement syntax (Oracle Cloud Infrastructure docs)', url: 'https://docs.oracle.com/iaas/Content/Identity/policieshow/Policy_Basics.htm' },
  oCompartments: { title: 'Understanding compartments (Oracle Cloud Infrastructure docs)', url: 'https://docs.oracle.com/iaas/Content/GSG/Concepts/compartments.htm' },
  oSecrets: { title: 'Overview of the Secret Management service (Oracle Cloud Infrastructure docs)', url: 'https://docs.oracle.com/en-us/iaas/Content/secret-management/overview.htm' },
  oOcvs: { title: 'Overview of Oracle Cloud VMware Solution (Oracle Cloud Infrastructure docs)', url: 'https://docs.oracle.com/iaas/Content/VMware/Concepts/ocvsoverview.htm' },
  oDedicatedRegion: { title: 'Dedicated Region overview (Oracle Cloud Infrastructure docs)', url: 'https://docs.oracle.com/iaas/Content/dedicated/dedicated-region/dedicated-region-overview.htm' },
  awsDedicatedHosts: { title: 'Amazon EC2 Dedicated Hosts (AWS docs)', url: 'https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/dedicated-hosts-overview.html' },
  awsQuickSight: { title: 'AWS Quick Sight developer guide overview (AWS docs)', url: 'https://docs.aws.amazon.com/quicksight/latest/developerguide/welcome.html' },
  awsCloud9: { title: 'AWS Cloud9 document history: no longer available to new customers (AWS docs)', url: 'https://docs.aws.amazon.com/cloud9/latest/user-guide/history.html' },
  azEmail: { title: 'Overview of Azure Communication Services email (Microsoft Learn)', url: 'https://learn.microsoft.com/azure/communication-services/concepts/email/email-overview' },
  gGke: { title: 'GKE overview (Google Cloud)', url: 'https://docs.cloud.google.com/kubernetes-engine/docs/concepts/kubernetes-engine-overview' },
  gSpanner: { title: 'Spanner: TrueTime and external consistency (Google Cloud)', url: 'https://docs.cloud.google.com/spanner/docs/true-time-external-consistency' },
  azCosmosConsistency: { title: 'Consistency levels in Azure Cosmos DB (Microsoft Learn)', url: 'https://learn.microsoft.com/azure/cosmos-db/consistency-levels' },
  azFrontDoor: { title: 'Accelerate and secure your web application with Azure Front Door (Microsoft Learn)', url: 'https://learn.microsoft.com/azure/frontdoor/scenarios' },
  awsGlobalAccelerator: { title: 'How AWS Global Accelerator works (AWS docs)', url: 'https://docs.aws.amazon.com/global-accelerator/latest/dg/introduction-how-it-works.html' },
  awsIdentitySource: { title: 'Manage your identity source: IAM Identity Center (AWS docs)', url: 'https://docs.aws.amazon.com/singlesignon/latest/userguide/manage-your-identity-source.html' },
  msCloudPki: { title: 'Overview of Microsoft Cloud PKI for Microsoft Intune (Microsoft Learn)', url: 'https://learn.microsoft.com/intune/cloud-pki/' },
  awsSecurityLake: { title: 'What is Amazon Security Lake? (AWS docs)', url: 'https://docs.aws.amazon.com/security-lake/latest/userguide/what-is-security-lake.html' },
  gBillingReports: { title: 'Analyse billing data and cost trends with Reports (Google Cloud)', url: 'https://docs.cloud.google.com/billing/docs/how-to/reports' },
  awsVerifiedAccess: { title: 'AWS Verified Access general availability (AWS)', url: 'https://aws.amazon.com/blogs/networking-and-content-delivery/introducing-aws-verified-access-general-availability/' },
  msAppProxy: { title: 'Microsoft Entra application proxy (Microsoft Learn)', url: 'https://learn.microsoft.com/entra/identity/app-proxy/overview-what-is-app-proxy' },
  awsMediaConvert: { title: 'What is AWS Elemental MediaConvert? (AWS docs)', url: 'https://docs.aws.amazon.com/mediaconvert/latest/ug/what-is.html' },
  awsMediaFaq: { title: 'AWS Elemental MediaConvert FAQs: live video goes to MediaLive (AWS)', url: 'https://aws.amazon.com/mediaconvert/faqs/' },
  awsMgn: { title: 'AWS Application Migration Service documentation (AWS docs)', url: 'https://docs.aws.amazon.com/mgn/' },
  awsApp2Container: { title: 'AWS App2Container documentation (AWS docs)', url: 'https://docs.aws.amazon.com/app2container/' },
  azServiceOperator: { title: 'Azure Service Operator v2 (Microsoft, GitHub Pages)', url: 'https://azure.github.io/azure-service-operator/' },
  msDefenderContainers: { title: 'Introduction to Microsoft Defender for Containers (Microsoft Learn)', url: 'https://learn.microsoft.com/azure/defender-for-cloud/defender-for-containers-introduction' },
  msDefenderRegistriesDeprecated: { title: 'Microsoft Defender for container registries (deprecated) (Microsoft Learn)', url: 'https://learn.microsoft.com/azure/defender-for-cloud/defender-for-container-registries-introduction' },
  azFirewallProxy: { title: 'Azure Firewall explicit proxy (preview) (Microsoft Learn)', url: 'https://learn.microsoft.com/azure/firewall/explicit-proxy' },
  azOracleDb: { title: 'Overview: Oracle AI Database@Azure (Microsoft Learn)', url: 'https://learn.microsoft.com/azure/oracle/oracle-db/database-overview' },
  gOracleDb: { title: 'Oracle Database@Google Cloud overview (Google Cloud)', url: 'https://docs.cloud.google.com/oracle/database/docs/overview' },
  oCliAutoscaling: { title: 'Autoscaling: OCI CLI command reference (Oracle)', url: 'https://docs.oracle.com/en-us/iaas/tools/oci-cli/latest/oci_cli_docs/cmdref/autoscaling.html' },
  oCliBatch: { title: 'Batch: OCI CLI command reference (Oracle)', url: 'https://docs.oracle.com/en-us/iaas/tools/oci-cli/latest/oci_cli_docs/cmdref/batch.html' },
  oCliOke: { title: 'Kubernetes Engine (ce), including virtual node pools: OCI CLI command reference (Oracle)', url: 'https://docs.oracle.com/en-us/iaas/tools/oci-cli/latest/oci_cli_docs/cmdref/ce.html' },
  oLustre: { title: 'Overview of File Storage with Lustre (Oracle)', url: 'https://docs.oracle.com/en-us/iaas/Content/lustre/overview.htm' },
  oPostgres: { title: 'Overview of OCI Database with PostgreSQL (Oracle)', url: 'https://docs.oracle.com/en-us/iaas/Content/postgresql/overview.htm' },
  oCliDbMigration: { title: 'Database Migration: OCI CLI command reference (Oracle)', url: 'https://docs.oracle.com/en-us/iaas/tools/oci-cli/latest/oci_cli_docs/cmdref/database-migration.html' },
  oCliGoldenGate: { title: 'GoldenGate: OCI CLI command reference (Oracle)', url: 'https://docs.oracle.com/en-us/iaas/tools/oci-cli/latest/oci_cli_docs/cmdref/goldengate.html' },
  oCliDataIntegration: { title: 'Data Integration: OCI CLI command reference (Oracle)', url: 'https://docs.oracle.com/en-us/iaas/tools/oci-cli/latest/oci_cli_docs/cmdref/data-integration.html' },
  oCliIntegration: { title: 'Oracle Integration: OCI CLI command reference (Oracle)', url: 'https://docs.oracle.com/en-us/iaas/tools/oci-cli/latest/oci_cli_docs/cmdref/integration.html' },
  oKafka: { title: 'Overview of Streaming with Apache Kafka (Oracle)', url: 'https://docs.oracle.com/en-us/iaas/Content/kafka/overview.htm' },
  oCliSpeech: { title: 'Speech: OCI CLI command reference (Oracle)', url: 'https://docs.oracle.com/en-us/iaas/tools/oci-cli/latest/oci_cli_docs/cmdref/speech.html' },
  oCliLanguage: { title: 'Language (ai language): OCI CLI command reference (Oracle)', url: 'https://docs.oracle.com/en-us/iaas/tools/oci-cli/latest/oci_cli_docs/cmdref/ai.html' },
  oCliDocument: { title: 'Document Understanding: OCI CLI command reference (Oracle)', url: 'https://docs.oracle.com/en-us/iaas/tools/oci-cli/latest/oci_cli_docs/cmdref/ai-document.html' },
  oCliVision: { title: 'Vision: OCI CLI command reference (Oracle)', url: 'https://docs.oracle.com/en-us/iaas/tools/oci-cli/latest/oci_cli_docs/cmdref/ai-vision.html' },
  oCliApm: { title: 'Application Performance Monitoring: OCI CLI command reference (Oracle)', url: 'https://docs.oracle.com/en-us/iaas/tools/oci-cli/latest/oci_cli_docs/cmdref/apm-control-plane.html' },
  oCliAdvisor: { title: 'Cloud Advisor (optimizer): OCI CLI command reference (Oracle)', url: 'https://docs.oracle.com/en-us/iaas/tools/oci-cli/latest/oci_cli_docs/cmdref/optimizer.html' },
  oCliUsage: { title: 'Usage API: OCI CLI command reference (Oracle)', url: 'https://docs.oracle.com/en-us/iaas/tools/oci-cli/latest/oci_cli_docs/cmdref/usage-api.html' },
  oCliCerts: { title: 'Certificates service management: OCI CLI command reference (Oracle)', url: 'https://docs.oracle.com/en-us/iaas/tools/oci-cli/latest/oci_cli_docs/cmdref/certs-mgmt.html' },
  oCliDataSafe: { title: 'Data Safe: OCI CLI command reference (Oracle)', url: 'https://docs.oracle.com/en-us/iaas/tools/oci-cli/latest/oci_cli_docs/cmdref/data-safe.html' },
  oCliCloudGuard: { title: 'Cloud Guard and Security Zones: OCI CLI command reference (Oracle)', url: 'https://docs.oracle.com/en-us/iaas/tools/oci-cli/latest/oci_cli_docs/cmdref/cloud-guard.html' },
  oCliMigrations: { title: 'Oracle Cloud Migrations: OCI CLI command reference (Oracle)', url: 'https://docs.oracle.com/en-us/iaas/tools/oci-cli/latest/oci_cli_docs/cmdref/cloud-migrations.html' },
  oCliSearch: { title: 'Search: OCI CLI command reference (Oracle)', url: 'https://docs.oracle.com/en-us/iaas/tools/oci-cli/latest/oci_cli_docs/cmdref/search.html' },
  oCliVnMonitoring: { title: 'Network Monitoring: OCI CLI command reference (Oracle)', url: 'https://docs.oracle.com/en-us/iaas/tools/oci-cli/latest/oci_cli_docs/cmdref/vn-monitoring.html' },
  oCliScanning: { title: 'Vulnerability Scanning: OCI CLI command reference (Oracle)', url: 'https://docs.oracle.com/en-us/iaas/tools/oci-cli/latest/oci_cli_docs/cmdref/vulnerability-scanning.html' },
  oCliServiceCatalog: { title: 'Service Catalog: OCI CLI command reference (Oracle)', url: 'https://docs.oracle.com/en-us/iaas/tools/oci-cli/latest/oci_cli_docs/cmdref/service-catalog.html' },
  oSecureDesktops: { title: 'Getting Started with Secure Desktops (Oracle)', url: 'https://docs.oracle.com/en-us/iaas/secure-desktops/get-started.htm' },
  oIot: { title: 'Overview of Internet of Things Platform (Oracle)', url: 'https://docs.oracle.com/en-us/iaas/Content/internet-of-things/overview.htm' },
  oIotTwins: { title: 'Creating a Digital Twin Model: Internet of Things Platform (Oracle)', url: 'https://docs.oracle.com/en-us/iaas/Content/internet-of-things/create-digital-twin-model.htm' },
  awsEuc: { title: 'Overview of Amazon Web Services: End user computing (AWS whitepaper, June 2026)', url: 'https://docs.aws.amazon.com/whitepapers/latest/aws-overview/end-user-computing.html' },
  awsMgnRename: { title: 'AWS Application Migration Service is now AWS Transform MGN (AWS What’s New, 8 Jun 2026)', url: 'https://aws.amazon.com/about-aws/whats-new/2026/06/aws-transform-mgn-rebrand/' },
  awsBusinessApps: { title: 'Overview of Amazon Web Services: Business applications (AWS whitepaper)', url: 'https://docs.aws.amazon.com/whitepapers/latest/aws-overview/business-applications.html' },
  oCloudShell: { title: 'Cloud Shell (Oracle)', url: 'https://docs.oracle.com/en-us/iaas/Content/API/Concepts/cloudshellintro.htm' },
  oFlowLogs: { title: 'Flow Logs (Oracle)', url: 'https://docs.oracle.com/en-us/iaas/Content/Network/Concepts/vcn-flow-logs.htm' },
  oOsmh: { title: 'OS Management Hub (Oracle)', url: 'https://docs.oracle.com/en-us/iaas/osmh/doc/home.htm' },
  oOpctl: { title: 'Overview of Oracle Operator Access Control (Oracle)', url: 'https://docs.oracle.com/en-us/iaas/operator-access-control/doc/overview-of-operator-access-control.html' },
  oConfidential: { title: 'Confidential Computing (Oracle)', url: 'https://docs.oracle.com/en-us/iaas/Content/Compute/References/confidential_compute.htm' },
  oMediaFlow: { title: 'Overview of Media Services: Media Flow and Media Streams (Oracle)', url: 'https://docs.oracle.com/en-us/iaas/Content/media-services/overview.htm' },
  oOda: { title: 'Oracle Digital Assistant on Oracle Cloud Infrastructure (Oracle)', url: 'https://docs.oracle.com/en-us/iaas/digital-assistant/index.html' },
  oPrivateAccess: { title: 'Private Access to services (Oracle)', url: 'https://docs.oracle.com/en-us/iaas/Content/Network/Concepts/privateaccess.htm' },
  oGdd: { title: 'Oracle Globally Distributed Database (Oracle Database documentation)', url: 'https://docs.oracle.com/en/database/oracle/oracle-database/26/odpnt/featDataSharding.html' },
  oOsok: { title: 'OCI Service Operator for Kubernetes (Oracle)', url: 'https://docs.oracle.com/en-us/iaas/Content/API/SDKDocs/operator-kubernetes.htm' },
  oGov: { title: 'Oracle US Government Cloud and Oracle US Defense Cloud (Oracle)', url: 'https://docs.oracle.com/en-us/iaas/Content/gov-cloud/govoverview.htm' },
  oEuSov: { title: 'Oracle EU Sovereign Cloud (Oracle)', url: 'https://docs.oracle.com/en-us/iaas/Content/sovereign-cloud/eu-sovereign-cloud.htm' },
  oApex: { title: 'Oracle APEX Application Development (Oracle)', url: 'https://docs.oracle.com/en-us/iaas/apex/index.html' },
  oVector: { title: 'Overview of Oracle AI Vector Search (Oracle)', url: 'https://docs.oracle.com/en/database/oracle/oracle-database/26/vecse/overview-ai-vector-search.html' },
  oMongoApi: { title: 'Using Oracle AI Database API for MongoDB: Autonomous AI Database (Oracle)', url: 'https://docs.oracle.com/en/cloud/paas/autonomous-database/serverless/adbsb/mongo-using-oracle-database-api-mongodb.html' },
  oShapes: { title: 'Compute Shapes: GPU shapes (Oracle)', url: 'https://docs.oracle.com/en-us/iaas/Content/Compute/References/computeshapes.htm' },
  oSdks: { title: 'SDK Quick Starts with Cloud Shell: OCI CLI and SDKs (Oracle)', url: 'https://docs.oracle.com/en-us/iaas/Content/API/Concepts/developerquickstarts.htm' },
  azCatalyst: { title: 'Azure Catalyst, the new name for Azure Migrate (Microsoft Azure)', url: 'https://azure.microsoft.com/en-gb/products/catalyst' },
  azDirectory: { title: 'Azure products directory: AI + machine learning (Microsoft Azure, checked 18 Dec 2026)', url: 'https://azure.microsoft.com/en-gb/products/#ai-machine-learning' },
  azPurviewDg: { title: 'Microsoft Purview data governance billing FAQ: retirement notice (Microsoft Learn)', url: 'https://learn.microsoft.com/en-us/purview/data-governance-billing-faq' },
} as const

const c = (name: string, ...src: (keyof typeof SOURCES)[]): Cell => ({ name, src })

const ROWS: EquivalentRow[] = [
  // ── Compute ────────────────────────────────────────────────────────────────
  {
    id: 'virtual-machines', name: 'Virtual machines', category: 'compute',
    summary: 'Rent a server by the second or hour and choose its CPU, memory, disks and operating system.',
    equivalents: {
      aws: c('Amazon EC2', 'msCompute', 'gTable', 'oAws'),
      azure: c('Azure Virtual Machines', 'msCompute', 'gTable', 'oAzure'),
      gcp: c('Compute Engine', 'gTable'),
      oci: c('OCI Compute (virtual machine instances)', 'oAws', 'oAzure'),
    },
    note: 'Sizes don’t line up one to one: compare vCPU, memory and storage per family rather than by name.',
    links: { tools: ['vm-size-converter', 'vm-rightsizing-calculator'], guides: ['aws-ec2-session-manager', 'oci-always-free-vm'] },
  },
  {
    id: 'dedicated-hosts', name: 'Dedicated (single-tenant) hosts', category: 'compute',
    summary: 'Run your VMs on physical servers that aren’t shared with other customers, usually for licensing or compliance.',
    note: 'AWS offers two kinds: a Dedicated Host gives you the whole server and control over placement, which suits bring-your-own licences; Dedicated Instances only guarantee the hardware isn’t shared with other accounts (AWS).',
    equivalents: {
      aws: c('Amazon EC2 Dedicated Hosts (or Dedicated Instances)', 'oAws', 'awsDedicatedHosts'),
      azure: c('Azure Dedicated Host', 'oAzure'),
      gcp: null,
      oci: c('OCI dedicated virtual machine hosts', 'oAws', 'oAzure'),
    },
  },
  {
    id: 'bare-metal', name: 'Bare-metal servers', category: 'compute',
    summary: 'A whole physical server with no hypervisor, for workloads that need direct hardware access.',
    equivalents: {
      aws: c('Amazon EC2 bare metal instances', 'oAws'),
      azure: c('Azure BareMetal Infrastructure', 'oAzure'),
      gcp: null,
      oci: c('OCI bare metal instances', 'oAws', 'oAzure'),
    },
  },
  {
    id: 'autoscaling', name: 'VM autoscaling', category: 'compute',
    summary: 'Add or remove identical VMs automatically as load changes.',
    equivalents: {
      aws: c('Amazon EC2 Auto Scaling', 'msCompute', 'gTable'),
      azure: c('Azure Virtual Machine Scale Sets', 'msCompute', 'gTable'),
      gcp: c('Compute Engine autoscaler (managed instance groups)', 'gTable'),
      oci: c('OCI Autoscaling (instance pools)', 'oCliAutoscaling'),
    },
  },
  {
    id: 'batch', name: 'Batch computing', category: 'compute',
    summary: 'Queue large numbers of jobs and let the service provision compute to run them.',
    equivalents: {
      aws: c('AWS Batch', 'msCompute', 'gTable'),
      azure: c('Azure Batch', 'msCompute', 'gTable'),
      gcp: c('Batch', 'gTable'),
      oci: c('OCI Batch', 'oCliBatch'),
    },
  },
  {
    id: 'hpc-clusters', name: 'HPC cluster management', category: 'compute',
    summary: 'Build and manage high-performance computing clusters with a scheduler such as Slurm.',
    equivalents: {
      aws: c('AWS ParallelCluster', 'msCompute'),
      azure: c('Azure CycleCloud', 'msCompute'),
      gcp: null,
      oci: null,
    },
  },
  {
    id: 'vmware', name: 'VMware in the cloud', category: 'compute',
    summary: 'Run a VMware vSphere environment on the provider’s hardware, managed with the usual VMware tools.',
    equivalents: {
      aws: c('Amazon Elastic VMware Service (Amazon EVS)', 'awsEvs'),
      azure: c('Azure VMware Solution', 'msServices', 'gTable'),
      gcp: c('Google Cloud VMware Engine', 'gTable'),
      oci: c('Oracle Cloud VMware Solution', 'oOcvs'),
    },
    note: 'Google’s table still lists VMware Cloud on AWS, which Broadcom runs; Amazon EVS is AWS’s own service, generally available since August 2025.',
    links: { tools: ['vmware-exit-calculator'], guides: ['vmware-to-proxmox-migration'] },
  },
  {
    id: 'simple-vps', name: 'Simple virtual private servers', category: 'compute',
    summary: 'A low-cost bundled server with storage and networking at a fixed monthly price.',
    equivalents: {
      aws: c('Amazon Lightsail', 'msCompute', 'msServices'),
      azure: { name: 'Azure App Service or B-series virtual machines', src: ['msCompute'], none: true },
      gcp: null,
      oci: null,
    },
    note: 'Azure has no single bundled VPS product; Microsoft points to App Service or burstable B-series VMs instead.',
  },
  {
    id: 'vm-remote-access', name: 'Remote access to private VMs', category: 'compute',
    summary: 'Reach VMs that have no public IP address over SSH or RDP without opening inbound ports.',
    equivalents: {
      aws: c('AWS Systems Manager Session Manager or EC2 Instance Connect Endpoint', 'msNetworking', 'gTable'),
      azure: c('Azure Bastion', 'msNetworking', 'gTable'),
      gcp: c('Identity-Aware Proxy (IAP) TCP forwarding', 'gTable'),
      oci: c('OCI Bastion', 'oBastion'),
    },
    links: { guides: ['aws-ec2-session-manager', 'oci-bastion-private-vm', 'gcp-vpc-private-subnets-nat'] },
  },

  // ── Containers ─────────────────────────────────────────────────────────────
  {
    id: 'kubernetes', name: 'Managed Kubernetes', category: 'containers',
    summary: 'A Kubernetes control plane run by the provider, with worker nodes you choose.',
    equivalents: {
      aws: c('Amazon Elastic Kubernetes Service (EKS)', 'msCompute', 'oAws'),
      azure: c('Azure Kubernetes Service (AKS)', 'msCompute', 'oAzure'),
      gcp: c('Google Kubernetes Engine (GKE)', 'gTable', 'gGke'),
      oci: c('OCI Kubernetes Engine', 'oAws', 'oAzure'),
    },
    links: { tools: ['kubernetes-yaml-generator', 'k8s-cost-estimator'], guides: ['aks-baseline-cluster', 'k3s-cluster-ubuntu'] },
  },
  {
    id: 'kubernetes-hands-off', name: 'Kubernetes without managing nodes', category: 'containers',
    summary: 'Kubernetes where the provider also runs and scales the worker nodes for you.',
    equivalents: {
      aws: c('AWS Fargate with Amazon EKS', 'gTable'),
      azure: c('AKS Automatic', 'gTable'),
      gcp: c('GKE Autopilot', 'gTable'),
      oci: c('OCI Kubernetes Engine (OKE) with virtual nodes', 'oCliOke'),
    },
  },
  {
    id: 'container-registry', name: 'Container registry', category: 'containers',
    summary: 'Store, scan and serve container images close to where they run.',
    equivalents: {
      aws: c('Amazon Elastic Container Registry (ECR)', 'msCompute', 'oAws'),
      azure: c('Azure Container Registry', 'msCompute', 'oAzure'),
      gcp: c('Artifact Registry', 'gArtifactRegistry'),
      oci: c('OCI Registry', 'oAws', 'oAzure'),
    },
  },
  {
    id: 'serverless-containers', name: 'Serverless containers', category: 'containers',
    summary: 'Run a container image on demand and scale it, including to zero, without managing servers or a cluster.',
    equivalents: {
      aws: c('AWS Fargate or AWS App Runner', 'msCompute', 'gTable'),
      azure: c('Azure Container Apps or Azure Container Instances', 'msCompute', 'gTable'),
      gcp: c('Cloud Run', 'gTable'),
      oci: c('OCI Container Instances', 'oContainerInstances'),
    },
    note: 'Azure Container Instances runs single containers on demand; Container Apps adds scaling, revisions and traffic splitting, which is closer to Cloud Run and App Runner.',
    links: { guides: ['gcp-cloud-run-deploy'], tools: ['dockerfile-generator'] },
  },
  {
    id: 'container-orchestration', name: 'Container orchestration (non-Kubernetes)', category: 'containers',
    summary: 'The provider’s own scheduler for running long-lived containerised services.',
    equivalents: {
      aws: c('Amazon Elastic Container Service (ECS)', 'msCompute'),
      azure: c('Azure Container Apps', 'msCompute'),
      gcp: null,
      oci: null,
    },
  },
  {
    id: 'hybrid-kubernetes', name: 'Kubernetes on premises and in other clouds', category: 'containers',
    summary: 'Manage clusters outside the provider’s data centres from the provider’s console.',
    equivalents: {
      aws: c('Amazon EKS Anywhere and Amazon ECS Anywhere', 'msCompute'),
      azure: c('Azure Arc-enabled Kubernetes', 'msCompute'),
      gcp: c('GKE attached clusters', 'gTable'),
      oci: null,
    },
  },
  {
    id: 'service-mesh', name: 'Service-to-service networking (service mesh)', category: 'containers',
    summary: 'Discovery, encryption and traffic control between microservices.',
    equivalents: {
      aws: c('Amazon ECS Service Connect or Amazon VPC Lattice', 'msCompute', 'awsAppMesh'),
      azure: c('Istio-based service mesh add-on for AKS', 'msCompute'),
      gcp: c('Cloud Service Mesh', 'gTable'),
      oci: null,
    },
    note: 'AWS App Mesh was discontinued on 30 September 2026; AWS points ECS users to Service Connect and EKS users to VPC Lattice. Google’s comparison table still lists App Mesh.',
  },

  // ── Serverless ─────────────────────────────────────────────────────────────
  {
    id: 'functions', name: 'Functions as a service', category: 'serverless',
    summary: 'Run a small piece of code in response to an event, billed per invocation and duration.',
    equivalents: {
      aws: c('AWS Lambda', 'msCompute', 'gTable', 'oAws'),
      azure: c('Azure Functions', 'msCompute', 'gTable', 'oAzure'),
      gcp: c('Cloud Run functions', 'gTable'),
      oci: c('OCI Functions', 'oAws', 'oAzure'),
    },
    links: { tools: ['integration-retry-builder'] },
  },
  {
    id: 'workflow-orchestration', name: 'Serverless workflows', category: 'serverless',
    summary: 'Chain service calls into a workflow with branching, retries and waits, defined as code or in a designer.',
    equivalents: {
      aws: c('AWS Step Functions', 'msCompute', 'msServices', 'gTable'),
      azure: c('Azure Logic Apps or Durable Functions', 'msCompute', 'msServices', 'gTable'),
      gcp: c('Workflows', 'gTable'),
      oci: null,
    },
    note: 'Durable Functions is code-first; Logic Apps is a low-code designer with hundreds of connectors.',
    links: { tools: ['integration-retry-builder'] },
  },
  {
    id: 'event-routing', name: 'Event routing', category: 'serverless',
    summary: 'Route events from services and apps to handlers by rules, without polling.',
    equivalents: {
      aws: c('Amazon EventBridge', 'msCompute', 'msMessaging', 'gTable'),
      azure: c('Azure Event Grid', 'msCompute', 'msMessaging', 'gTable', 'oAzure'),
      gcp: c('Eventarc', 'gTable'),
      oci: c('OCI Events', 'oAws', 'oAzure'),
    },
  },
  {
    id: 'web-app-platform', name: 'Managed web app platform', category: 'serverless',
    summary: 'Deploy web apps and APIs from code; the platform handles servers, scaling and patching.',
    equivalents: {
      aws: c('AWS Elastic Beanstalk', 'msServices', 'gTable'),
      azure: c('Azure App Service', 'msServices'),
      gcp: c('App Engine', 'gTable'),
      oci: null,
    },
  },
  {
    id: 'static-hosting', name: 'Static site and front-end hosting', category: 'serverless',
    summary: 'Host static sites and single-page apps from a Git repository with a global CDN.',
    equivalents: {
      aws: c('AWS Amplify Hosting', 'gTable'),
      azure: c('Azure Static Web Apps', 'gTable'),
      gcp: c('Firebase Hosting or Firebase App Hosting', 'gTable'),
      oci: null,
    },
    links: { guides: ['aws-s3-cloudfront-static-site-oac'] },
  },

  // ── Storage ────────────────────────────────────────────────────────────────
  {
    id: 'object-storage', name: 'Object storage', category: 'storage',
    summary: 'Store files as objects in buckets, reached over HTTPS, priced by gigabyte and request.',
    equivalents: {
      aws: c('Amazon S3', 'msStorage', 'gTable', 'oAws'),
      azure: c('Azure Blob Storage', 'msStorage', 'gTable', 'oAzure'),
      gcp: c('Cloud Storage', 'gTable'),
      oci: c('OCI Object Storage', 'oAws', 'oAzure'),
    },
    links: { guides: ['aws-s3-object-lock-immutable-backups', 'aws-s3-cloudfront-static-site-oac'], tools: ['egress-cost-estimator'] },
  },
  {
    id: 'archive-storage', name: 'Archive storage', category: 'storage',
    summary: 'Very cheap storage for data you rarely read, with retrieval taking minutes to hours.',
    equivalents: {
      aws: c('Amazon S3 Glacier Flexible Retrieval and S3 Glacier Deep Archive', 'msStorage', 'oAws'),
      azure: c('Azure Blob Storage archive tier', 'msStorage', 'oAzure'),
      gcp: c('Cloud Storage Archive storage class', 'gStorageClasses'),
      oci: c('OCI Archive Storage', 'oAws', 'oAzure'),
    },
    note: 'Minimum storage periods and retrieval differ: Google’s Archive class has a 365-day minimum but reads in milliseconds, while S3 Glacier Flexible Retrieval and Deep Archive and Azure’s archive tier need hours to restore (Google, Microsoft).',
  },
  {
    id: 'block-storage', name: 'Block storage (VM disks)', category: 'storage',
    summary: 'Network-attached disks for VMs, with performance tiers and snapshots.',
    equivalents: {
      aws: c('Amazon Elastic Block Store (EBS)', 'msCompute', 'msStorage', 'gTable', 'oAws'),
      azure: c('Azure managed disks', 'msCompute', 'msStorage', 'gTable', 'oAzure'),
      gcp: c('Google Cloud Hyperdisk', 'gTable'),
      oci: c('OCI Block Volumes', 'oAws', 'oAzure'),
    },
    note: 'Azure disks sit outside storage accounts; Premium SSD v2 is closest to EBS gp3 and Ultra Disk to io2 Block Express (Microsoft).',
  },
  {
    id: 'file-storage-nfs', name: 'Managed file shares (NFS)', category: 'storage',
    summary: 'Shared file systems that many servers can mount at once.',
    equivalents: {
      aws: c('Amazon Elastic File System (EFS)', 'msCompute', 'msStorage', 'gTable', 'oAws'),
      azure: c('Azure Files', 'msCompute', 'msStorage', 'gTable', 'oAzure'),
      gcp: c('Filestore', 'gTable'),
      oci: c('OCI File Storage', 'oAws', 'oAzure'),
    },
  },
  {
    id: 'file-storage-smb', name: 'Windows (SMB) file shares', category: 'storage',
    summary: 'Managed SMB shares for Windows servers and users, joined to Active Directory.',
    equivalents: {
      aws: c('Amazon FSx for Windows File Server', 'msStorage'),
      azure: c('Azure Files', 'msStorage'),
      gcp: null,
      oci: null,
    },
  },
  {
    id: 'file-storage-lustre', name: 'High-performance file systems (Lustre)', category: 'storage',
    summary: 'Parallel file systems for HPC, machine learning and analytics.',
    equivalents: {
      aws: c('Amazon FSx for Lustre', 'msStorage', 'gTable'),
      azure: c('Azure Managed Lustre', 'msStorage', 'gTable'),
      gcp: c('Google Cloud Managed Lustre', 'gTable'),
      oci: c('OCI File Storage with Lustre', 'oLustre'),
    },
  },
  {
    id: 'file-storage-netapp', name: 'NetApp file storage', category: 'storage',
    summary: 'NetApp ONTAP storage run by the provider, with NFS and SMB, snapshots and replication.',
    equivalents: {
      aws: c('Amazon FSx for NetApp ONTAP', 'msStorage', 'gTable'),
      azure: c('Azure NetApp Files', 'msStorage', 'gTable'),
      gcp: c('Google Cloud NetApp Volumes', 'gTable'),
      oci: null,
    },
  },
  {
    id: 'backup', name: 'Managed backup', category: 'storage',
    summary: 'Policy-based backups of VMs, disks, databases and file shares, with retention and restore.',
    equivalents: {
      aws: c('AWS Backup', 'msStorage'),
      azure: c('Azure Backup', 'msStorage'),
      gcp: c('Backup and DR Service', 'gBackupDr'),
      oci: null,
    },
    links: { guides: ['aws-backup-plan-vault-lock'] },
  },
  {
    id: 'bulk-data-transfer', name: 'Offline bulk data transfer', category: 'storage',
    summary: 'Ship a rugged storage device to move large amounts of data into the cloud.',
    equivalents: {
      aws: { name: 'AWS Snowball Edge (existing customers only)', src: ['msStorage', 'awsSnowball', 'awsSnowEnd'], status: 'retiring', statusNote: 'Closed to new customers since 7 November 2025, and AWS ends support for Snowball devices in all commercial Regions on 31 December 2026; AWS points to AWS DataSync, AWS Data Transfer Terminal or partners.' },
      azure: c('Azure Data Box', 'msStorage', 'gTable'),
      gcp: c('Transfer Appliance', 'gTable'),
      oci: c('OCI Roving Edge Infrastructure', 'oAws', 'oAzure'),
    },
  },
  {
    id: 'hybrid-file-sync', name: 'Hybrid file caching and sync', category: 'storage',
    summary: 'Keep on-premises file servers in step with cloud storage, with local caching.',
    equivalents: {
      aws: c('AWS Storage Gateway (S3 File Gateway)', 'msStorage'),
      azure: c('Azure File Sync', 'msStorage'),
      gcp: null,
      oci: null,
    },
  },
  {
    id: 'online-data-transfer', name: 'Online data transfer', category: 'storage',
    summary: 'Copy large datasets between storage systems over the network on a schedule.',
    equivalents: {
      aws: c('AWS DataSync', 'gTable'),
      azure: c('Azure Storage Mover', 'gTable'),
      gcp: c('Storage Transfer Service', 'gTable'),
      oci: null,
    },
  },

  // ── Databases ──────────────────────────────────────────────────────────────
  {
    id: 'managed-relational', name: 'Managed relational databases', category: 'databases',
    summary: 'MySQL, PostgreSQL, SQL Server and other engines with backups, patching and failover handled for you.',
    equivalents: {
      aws: c('Amazon RDS', 'msDatabases', 'gTable'),
      azure: c('Azure SQL Database, Azure Database for MySQL and Azure Database for PostgreSQL', 'msDatabases', 'oAzure'),
      gcp: c('Cloud SQL', 'gTable'),
      oci: c('MySQL HeatWave, OCI Database with PostgreSQL and Autonomous AI Transaction Processing', 'oAws', 'oAzure'),
    },
    note: 'Azure splits RDS’s engines across separate services, so choose by engine first (Microsoft).',
    links: { guides: ['mysql-80-to-84-upgrade', 'postgresql-ubuntu-automated-backups', 'oci-autonomous-database-free'], tools: ['sql-formatter'] },
  },
  {
    id: 'cloud-native-postgresql', name: 'Cloud-native PostgreSQL', category: 'databases',
    summary: 'PostgreSQL-compatible databases with storage separated from compute for faster scaling and failover.',
    equivalents: {
      aws: c('Amazon Aurora PostgreSQL', 'msDatabases', 'gTable'),
      azure: { name: 'Azure HorizonDB', src: ['msDatabases'], status: 'preview' },
      gcp: c('AlloyDB for PostgreSQL', 'gTable'),
      oci: c('OCI Database with PostgreSQL', 'oPostgres'),
    },
  },
  {
    id: 'distributed-sql', name: 'Globally distributed databases', category: 'databases',
    summary: 'Databases that replicate across regions and stay consistent for global apps.',
    equivalents: {
      aws: null,
      azure: c('Azure Cosmos DB', 'gTable'),
      gcp: c('Spanner', 'gTable'),
      oci: c('Oracle Globally Distributed Database', 'oGdd'),
    },
    note: 'Spanner is relational and gives external consistency, stronger than plain strong consistency, by default; Cosmos DB lets you pick one of five consistency levels, from strong to eventual. Close, not the same.',
    noteSrc: ['gSpanner', 'azCosmosConsistency'],
  },
  {
    id: 'key-value-document', name: 'Key-value and document databases (NoSQL)', category: 'databases',
    summary: 'Serverless NoSQL databases for very high request rates with single-digit millisecond reads.',
    equivalents: {
      aws: c('Amazon DynamoDB', 'msDatabases', 'gTable', 'oAws'),
      azure: c('Azure Cosmos DB for NoSQL', 'msDatabases', 'gTable', 'oAzure'),
      gcp: c('Firestore or Bigtable', 'gTable'),
      oci: c('Oracle NoSQL Database Cloud Service', 'oAws', 'oAzure'),
    },
    note: 'Consistency models, indexing and pricing (capacity units vs request units) differ (Microsoft).',
  },
  {
    id: 'mongodb-compatible', name: 'MongoDB-compatible databases', category: 'databases',
    summary: 'Managed document databases that speak the MongoDB API.',
    equivalents: {
      aws: c('Amazon DocumentDB', 'msDatabases', 'gTable'),
      azure: c('Azure DocumentDB or Azure Cosmos DB for MongoDB', 'msDatabases'),
      gcp: c('Firestore with MongoDB compatibility', 'gTable'),
      oci: c('Oracle Database API for MongoDB (on Autonomous AI Database)', 'oMongoApi'),
    },
  },
  {
    id: 'cassandra', name: 'Cassandra-compatible databases', category: 'databases',
    summary: 'Wide-column databases that use the Apache Cassandra query language.',
    equivalents: {
      aws: c('Amazon Keyspaces (for Apache Cassandra)', 'msDatabases'),
      azure: c('Azure Cosmos DB for Apache Cassandra or Azure Managed Instance for Apache Cassandra', 'msDatabases'),
      gcp: null,
      oci: null,
    },
  },
  {
    id: 'graph', name: 'Graph databases', category: 'databases',
    summary: 'Store and query highly connected data such as networks and relationships.',
    equivalents: {
      aws: c('Amazon Neptune', 'msDatabases'),
      azure: c('Azure Cosmos DB for Apache Gremlin', 'msDatabases'),
      gcp: null,
      oci: null,
    },
    note: 'Neptune also supports RDF; Cosmos DB for Apache Gremlin doesn’t (Microsoft).',
  },
  {
    id: 'in-memory-cache', name: 'In-memory cache (Redis-compatible)', category: 'databases',
    summary: 'Managed Redis or Valkey for caching, sessions and fast lookups.',
    equivalents: {
      aws: c('Amazon ElastiCache', 'msDatabases', 'gTable', 'oAws'),
      azure: c('Azure Managed Redis', 'msDatabases', 'azRedis'),
      gcp: c('Memorystore', 'gTable'),
      oci: c('OCI Cache', 'oAws'),
    },
    note: 'Azure Cache for Redis is retiring: Enterprise tiers on 31 March 2027 and Basic, Standard and Premium on 30 September 2028; Microsoft recommends Azure Managed Redis. Google’s comparison table still lists Azure Cache for Redis.',
  },
  {
    id: 'data-warehouse', name: 'Data warehouse', category: 'databases',
    summary: 'Columnar SQL analytics over very large datasets.',
    equivalents: {
      aws: c('Amazon Redshift', 'msAnalytics', 'gTable', 'oAws'),
      azure: c('Microsoft Fabric Data Warehouse', 'msAnalytics'),
      gcp: c('BigQuery', 'gTable'),
      oci: c('Oracle Autonomous AI Lakehouse', 'oAws', 'oAzure'),
    },
    note: 'Google’s and Oracle’s tables still map Azure Synapse Analytics here; Microsoft’s own comparison now points to Fabric Data Warehouse or Azure Databricks SQL.',
    links: { tools: ['query-cost-estimator', 'file-format-comparer'], guides: ['gcp-bigquery-dataset-access'] },
  },
  {
    id: 'database-migration', name: 'Database migration', category: 'databases',
    summary: 'Copy a database to the cloud with minimal downtime, keeping changes in sync until cut-over.',
    equivalents: {
      aws: c('AWS Database Migration Service', 'msDatabases', 'msAnalytics'),
      azure: c('Azure Database Migration Service', 'msDatabases', 'msAnalytics'),
      gcp: c('Database Migration Service', 'gDms'),
      oci: c('OCI Database Migration', 'oCliDbMigration'),
    },
  },
  {
    id: 'time-series', name: 'Time-series and log analytics databases', category: 'databases',
    summary: 'Fast queries over timestamped telemetry, metrics and events.',
    equivalents: {
      aws: c('Amazon Timestream', 'msAnalytics'),
      azure: c('Azure Data Explorer or Fabric Eventhouse', 'msAnalytics'),
      gcp: null,
      oci: null,
    },
  },

  // ── Networking ─────────────────────────────────────────────────────────────
  {
    id: 'virtual-network', name: 'Virtual network', category: 'networking',
    summary: 'Your private network in the cloud, with address ranges, subnets and routing.',
    equivalents: {
      aws: c('Amazon VPC', 'msNetworking', 'gTable', 'oAws'),
      azure: c('Azure Virtual Network', 'msNetworking', 'gTable', 'oAzure'),
      gcp: c('Virtual Private Cloud (VPC)', 'gTable'),
      oci: c('Virtual Cloud Network (VCN)', 'oAws', 'oAzure'),
    },
    note: 'AWS subnets live in one Availability Zone; Azure subnets span the region’s zones (Microsoft). Google VPC networks are global, with regional subnets.',
    noteSrc: ['msNetworking', 'gVpc'],
    links: { tools: ['cidr-subnet-planner'], guides: ['aws-vpc-public-private-subnets-nat', 'gcp-vpc-private-subnets-nat'] },
  },
  {
    id: 'nat-gateway', name: 'NAT gateway', category: 'networking',
    summary: 'Let private resources reach the internet without being reachable from it.',
    equivalents: {
      aws: c('AWS NAT gateway', 'msNetworking', 'gTable'),
      azure: c('Azure NAT Gateway', 'msNetworking', 'gTable'),
      gcp: c('Cloud NAT', 'gTable'),
      oci: c('NAT gateway', 'oNat'),
    },
    note: 'An AWS NAT gateway has one public IP; an Azure NAT Gateway can have several (Microsoft).',
  },
  {
    id: 'site-to-site-vpn', name: 'Site-to-site VPN', category: 'networking',
    summary: 'Encrypted IPsec tunnels between your network and the cloud over the internet.',
    equivalents: {
      aws: c('AWS Site-to-Site VPN', 'msNetworking', 'gTable', 'oAws'),
      azure: c('Azure VPN Gateway', 'msNetworking', 'gTable', 'oAzure'),
      gcp: c('Cloud VPN', 'gTable'),
      oci: c('OCI Site-to-Site VPN', 'oAws', 'oAzure'),
    },
    links: { guides: ['fortigate-aws-site-to-site-vpn'] },
  },
  {
    id: 'dedicated-connectivity', name: 'Dedicated private connectivity', category: 'networking',
    summary: 'A private circuit from your data centre or colocation to the cloud, bypassing the internet.',
    equivalents: {
      aws: c('AWS Direct Connect', 'msNetworking', 'gTable', 'oAws'),
      azure: c('Azure ExpressRoute', 'msNetworking', 'gTable', 'oAzure'),
      gcp: c('Cloud Interconnect', 'gTable'),
      oci: c('OCI FastConnect', 'oAws', 'oAzure'),
    },
  },
  {
    id: 'dns', name: 'DNS hosting and traffic routing', category: 'networking',
    summary: 'Host DNS zones and route users to healthy endpoints by latency, geography or weight.',
    equivalents: {
      aws: c('Amazon Route 53', 'msNetworking', 'gTable', 'oAws'),
      azure: c('Azure DNS and Azure Traffic Manager', 'msNetworking', 'oAzure'),
      gcp: c('Cloud DNS', 'gTable'),
      oci: c('OCI DNS and OCI Traffic Management', 'oAws', 'oAzure'),
    },
    note: 'Route 53 does both hosting and DNS-based routing; Azure splits them between Azure DNS and Traffic Manager (Microsoft).',
    links: { guides: ['cloudflare-move-dns'], tools: ['dns-lookup'] },
  },
  {
    id: 'load-balancing', name: 'Load balancing', category: 'networking',
    summary: 'Spread traffic across healthy servers at layer 4 (TCP/UDP) or layer 7 (HTTP).',
    equivalents: {
      aws: c('Elastic Load Balancing (Network and Application Load Balancers)', 'msNetworking', 'gTable', 'oAws'),
      azure: c('Azure Load Balancer (layer 4) and Azure Application Gateway (layer 7)', 'msNetworking', 'oAzure'),
      gcp: c('Cloud Load Balancing', 'gTable'),
      oci: c('OCI Load Balancer', 'oAws', 'oAzure'),
    },
  },
  {
    id: 'cdn', name: 'Content delivery network', category: 'networking',
    summary: 'Cache and serve content from edge locations near users.',
    equivalents: {
      aws: c('Amazon CloudFront', 'msNetworking', 'msServices', 'gTable'),
      azure: c('Azure Front Door', 'msNetworking', 'msServices', 'gTable'),
      gcp: c('Cloud CDN', 'gTable'),
      oci: null,
    },
    note: 'Azure Front Door bundles CDN, global layer 7 load balancing and an optional WAF. On AWS that’s CloudFront plus AWS WAF, with Global Accelerator for non-HTTP traffic.',
    noteSrc: ['azFrontDoor', 'awsGlobalAccelerator'],
    links: { guides: ['aws-s3-cloudfront-static-site-oac'] },
  },
  {
    id: 'private-endpoints', name: 'Private access to services', category: 'networking',
    summary: 'Reach a managed service or partner service on a private IP in your network instead of over the internet.',
    equivalents: {
      aws: c('AWS PrivateLink (interface VPC endpoints)', 'msNetworking', 'gTable'),
      azure: c('Azure Private Link (private endpoints)', 'msNetworking', 'gTable'),
      gcp: c('Private Service Connect', 'gTable'),
      oci: c('OCI private endpoints and Private Service Access', 'oPrivateAccess'),
    },
  },
  {
    id: 'transit-hub', name: 'Hub-and-spoke network transit', category: 'networking',
    summary: 'Connect many networks and on-premises sites through a central hub.',
    equivalents: {
      aws: c('AWS Transit Gateway', 'msNetworking', 'gTable'),
      azure: c('Azure Virtual WAN', 'msNetworking', 'gTable'),
      gcp: c('Network Connectivity Center', 'gTable'),
      oci: c('OCI Dynamic Routing Gateway (DRG)', 'oDrg'),
    },
    note: 'Neither VPC peering nor VNet peering is transitive; Azure can also build a hub with a firewall or gateway in a hub VNet (Microsoft).',
  },
  {
    id: 'network-firewall', name: 'Managed network firewall', category: 'networking',
    summary: 'A stateful firewall service for filtering traffic between networks and to the internet.',
    equivalents: {
      aws: c('AWS Network Firewall', 'msNetworking', 'msServices', 'gTable'),
      azure: c('Azure Firewall', 'msNetworking', 'msServices', 'gTable'),
      gcp: c('Cloud Next Generation Firewall (Cloud NGFW)', 'gTable'),
      oci: c('OCI Network Firewall', 'oNetworkFirewall'),
    },
    links: { tools: ['firewall-rule-translator'] },
  },
  {
    id: 'waf', name: 'Web application firewall', category: 'networking',
    summary: 'Block common web attacks such as SQL injection and cross-site scripting before they reach your app.',
    equivalents: {
      aws: c('AWS WAF', 'msNetworking', 'msServices', 'gTable', 'oAws'),
      azure: c('Azure Web Application Firewall (on Application Gateway or Front Door)', 'msNetworking', 'msServices', 'oAzure'),
      gcp: c('Cloud Armor', 'gTable'),
      oci: c('OCI Web Application Firewall', 'oAws', 'oAzure'),
    },
    links: { tools: ['security-header-builder'] },
  },
  {
    id: 'ddos', name: 'DDoS protection', category: 'networking',
    summary: 'Absorb and filter distributed denial-of-service attacks.',
    equivalents: {
      aws: c('AWS Shield (Standard and Advanced)', 'msNetworking', 'msServices', 'oAws'),
      azure: c('Azure DDoS Protection', 'msNetworking', 'msServices', 'oAzure'),
      gcp: c('Cloud Armor Enterprise', 'gTable'),
      oci: c('OCI DDoS Protection', 'oAws', 'oAzure'),
    },
  },
  {
    id: 'flow-logs', name: 'Network flow logs', category: 'networking',
    summary: 'Record which IP addresses talked to which, on what port, and whether it was allowed.',
    equivalents: {
      aws: c('VPC Flow Logs', 'msNetworking'),
      azure: c('Virtual network flow logs', 'msNetworking'),
      gcp: c('VPC Flow Logs', 'gFlowLogs'),
      oci: c('OCI VCN flow logs', 'oFlowLogs'),
    },
  },
  {
    id: 'instance-firewall-rules', name: 'Instance-level firewall rules', category: 'networking',
    summary: 'Allow or deny traffic to individual VMs and interfaces.',
    equivalents: {
      aws: c('Security groups', 'msNetworking'),
      azure: c('Network security groups (and application security groups)', 'msNetworking'),
      gcp: c('VPC firewall rules (and Cloud NGFW firewall policies)', 'gFirewalls'),
      oci: c('Network security groups (and security lists)', 'oSecurityRules'),
    },
    note: 'AWS security groups attach to network interfaces; Azure NSGs attach to subnets or NICs. Azure application security groups are the closest match to AWS rules that reference other security groups (Microsoft). Google’s VPC firewall rules belong to one network and are enforced at each VM; firewall policies group rules across networks or a whole organisation (Google). OCI offers both subnet-wide security lists and per-interface network security groups, and recommends NSGs (Oracle).',
    links: { tools: ['firewall-rule-translator'] },
  },

  // ── Identity ───────────────────────────────────────────────────────────────
  {
    id: 'workforce-identity', name: 'Workforce identity and single sign-on', category: 'identity',
    summary: 'The directory your staff sign in with, and single sign-on to the cloud console and apps.',
    equivalents: {
      aws: c('AWS IAM Identity Center', 'msServices', 'msSecurity', 'gTable'),
      azure: c('Microsoft Entra ID', 'msServices', 'msSecurity', 'gTable', 'oAzure'),
      gcp: c('Cloud Identity', 'gTable'),
      oci: c('OCI Identity and Access Management (identity domains)', 'oAws', 'oAzure'),
    },
    note: 'Entra ID is a full directory used by Microsoft 365 too. IAM Identity Center can hold its own users, but is often pointed at an external identity provider such as Entra ID or Okta, or at Active Directory (AWS).',
    noteSrc: ['awsIdentitySource'],
    links: { guides: ['gcp-organization-folders-projects'], tools: ['entra-role-finder'] },
  },
  {
    id: 'resource-permissions', name: 'Resource permissions', category: 'identity',
    summary: 'Who can do what to which cloud resources.',
    equivalents: {
      aws: c('AWS Identity and Access Management (IAM)', 'msServices', 'msSecurity', 'gTable', 'oAws'),
      azure: c('Azure role-based access control (Azure RBAC)', 'msServices', 'msSecurity'),
      gcp: c('Identity and Access Management (IAM)', 'gTable'),
      oci: c('OCI IAM policies', 'oAws'),
    },
    note: 'Azure has two role systems: Azure RBAC for resources and Microsoft Entra roles for the directory (Microsoft). OCI policies are readable statements of the form “Allow <subject> to <verb> <resource> in <location>” (Oracle).',
    noteSrc: ['msSecurity', 'oPolicies'],
    links: { guides: ['gcp-iam-least-privilege', 'oci-compartments-iam-policies'], tools: ['entra-role-finder'] },
  },
  {
    id: 'org-hierarchy', name: 'Account and resource hierarchy', category: 'identity',
    summary: 'Group accounts, subscriptions or projects so policies and billing apply across them.',
    equivalents: {
      aws: c('AWS Organizations', 'msServices', 'msSecurity', 'gTable'),
      azure: c('Azure management groups', 'msServices', 'msSecurity'),
      gcp: c('Resource Manager (organisation, folders and projects)', 'gTable'),
      oci: c('OCI compartments and Organization Management', 'oAws', 'oCompartments'),
    },
    links: { guides: ['gcp-organization-folders-projects', 'oci-compartments-iam-policies'] },
  },
  {
    id: 'managed-active-directory', name: 'Managed Active Directory', category: 'identity',
    summary: 'Domain controllers run by the provider, for apps that need LDAP, Kerberos or domain join.',
    equivalents: {
      aws: c('AWS Directory Service (AWS Managed Microsoft AD)', 'msServices', 'msSecurity', 'gTable'),
      azure: c('Microsoft Entra Domain Services', 'msServices', 'msSecurity', 'gTable'),
      gcp: c('Managed Service for Microsoft Active Directory', 'gTable'),
      oci: null,
    },
  },
  {
    id: 'customer-identity', name: 'Customer identity (CIAM)', category: 'identity',
    summary: 'Sign-up and sign-in for your app’s customers, including social logins.',
    equivalents: {
      aws: c('Amazon Cognito', 'msServices', 'msSecurity', 'gTable'),
      azure: c('Microsoft Entra External ID', 'msServices', 'msSecurity', 'gTable'),
      gcp: c('Identity Platform', 'gTable'),
      oci: null,
    },
  },
  {
    id: 'workload-identity-federation', name: 'Workload identity federation', category: 'identity',
    summary: 'Let workloads outside the cloud get short-lived credentials without stored keys.',
    equivalents: {
      aws: c('IAM Roles Anywhere', 'gTable'),
      azure: c('Workload identity federation in Microsoft Entra Workload ID', 'gTable'),
      gcp: c('Workload Identity Federation', 'gTable'),
      oci: null,
    },
  },

  // ── Security ───────────────────────────────────────────────────────────────
  {
    id: 'key-management', name: 'Key management and HSMs', category: 'security',
    summary: 'Create and control encryption keys, optionally in hardware security modules.',
    equivalents: {
      aws: c('AWS Key Management Service (KMS) and AWS CloudHSM', 'msServices', 'gTable', 'oAws'),
      azure: c('Azure Key Vault and Azure Key Vault Managed HSM', 'msServices', 'gTable', 'oAzure'),
      gcp: c('Cloud KMS and Cloud HSM', 'gTable'),
      oci: c('OCI Vault', 'oAws', 'oAzure'),
    },
    links: { guides: ['oci-vault-secrets'] },
  },
  {
    id: 'secrets', name: 'Secrets management', category: 'security',
    summary: 'Store passwords, API keys and connection strings, with access control, versions and rotation.',
    equivalents: {
      aws: c('AWS Secrets Manager (or Systems Manager Parameter Store)', 'gTable'),
      azure: c('Azure Key Vault', 'gTable'),
      gcp: c('Secret Manager', 'gTable'),
      oci: c('OCI Secret Management (in OCI Vault)', 'oSecrets'),
    },
    links: { guides: ['oci-vault-secrets'] },
  },
  {
    id: 'certificates', name: 'TLS certificate management', category: 'security',
    summary: 'Issue, store and renew TLS certificates for load balancers and apps.',
    equivalents: {
      aws: c('AWS Certificate Manager', 'msServices', 'gTable'),
      azure: c('Azure Key Vault certificates', 'msServices', 'gTable'),
      gcp: c('Certificate Manager', 'gTable'),
      oci: c('OCI Certificates', 'oCertificates'),
    },
    links: { guides: ['automate-certificate-renewal'], tools: ['ssl-certificate-csr-toolkit'] },
  },
  {
    id: 'private-ca', name: 'Private certificate authority', category: 'security',
    summary: 'Run your own internal CA without managing CA servers.',
    equivalents: {
      aws: c('AWS Private CA', 'gTable'),
      azure: c('Microsoft Cloud PKI', 'msServices'),
      gcp: c('Certificate Authority Service', 'gTable'),
      oci: c('OCI Certificates (private certificate authorities)', 'oCliCerts'),
    },
    note: 'Microsoft Cloud PKI is run from Intune and issues certificates to Intune-enrolled devices; it isn’t a general-purpose private CA for servers.',
    noteSrc: ['msCloudPki'],
  },
  {
    id: 'posture-threat-detection', name: 'Security posture and threat detection', category: 'security',
    summary: 'Find misconfigurations, vulnerabilities and suspicious activity across your cloud estate.',
    equivalents: {
      aws: c('Amazon GuardDuty, AWS Security Hub and Amazon Inspector', 'msServices', 'gTable', 'oAws'),
      azure: c('Microsoft Defender for Cloud', 'msServices', 'gTable', 'oAzure'),
      gcp: c('Security Command Center', 'gTable'),
      oci: c('Oracle Cloud Guard', 'oAws', 'oAzure'),
    },
  },
  {
    id: 'siem', name: 'SIEM and SOAR', category: 'security',
    summary: 'Collect security logs, correlate them into incidents and automate the response.',
    equivalents: {
      aws: c('Amazon Security Lake', 'gTable', 'awsSecurityLake'),
      azure: c('Microsoft Sentinel', 'msServices', 'gTable', 'oAzure'),
      gcp: c('Google Security Operations', 'gTable'),
      oci: null,
    },
    links: { tools: ['alert-rule-builder', 'log-query-translator'] },
    note: 'Security Lake is a security data lake: it gathers logs into your account in a standard schema (OCSF) for other tools to analyse. It doesn’t correlate incidents or automate responses itself, as Sentinel and Google Security Operations do (AWS).',
  },
  {
    id: 'sensitive-data-discovery', name: 'Sensitive data discovery', category: 'security',
    summary: 'Find and classify personal and sensitive data in storage.',
    equivalents: {
      aws: c('Amazon Macie', 'gTable'),
      azure: c('Microsoft Purview', 'gTable'),
      gcp: c('Sensitive Data Protection', 'gTable'),
      oci: c('Oracle Data Safe (for Oracle databases)', 'oCliDataSafe'),
    },
  },
  {
    id: 'audit-logging', name: 'API audit logging', category: 'security',
    summary: 'A record of who changed what, when and from where.',
    equivalents: {
      aws: c('AWS CloudTrail', 'msServices', 'gTable', 'oAws'),
      azure: c('Azure Activity log', 'msServices', 'gTable', 'oAzure'),
      gcp: c('Cloud Audit Logs', 'gTable'),
      oci: c('OCI Audit', 'oAws', 'oAzure'),
    },
  },
  {
    id: 'policy-compliance', name: 'Configuration policy and compliance', category: 'security',
    summary: 'Define rules for allowed configurations and report or block resources that break them.',
    equivalents: {
      aws: c('AWS Config', 'msServices', 'gTable'),
      azure: c('Azure Policy', 'msServices', 'gTable'),
      gcp: c('Organization Policy Service', 'gTable'),
      oci: c('OCI Cloud Guard and Security Zones', 'oCliCloudGuard'),
    },
  },
  {
    id: 'confidential-computing', name: 'Confidential computing', category: 'security',
    summary: 'Protect data while it’s being processed, inside hardware-isolated environments.',
    equivalents: {
      aws: c('AWS Nitro Enclaves', 'msServices', 'gTable'),
      azure: c('Azure confidential computing', 'msServices', 'gTable'),
      gcp: c('Confidential Computing', 'gTable'),
      oci: c('OCI Confidential Computing (confidential VMs)', 'oConfidential'),
    },
  },

  // ── Monitoring and management ──────────────────────────────────────────────
  {
    id: 'monitoring', name: 'Metrics and alerting', category: 'monitoring',
    summary: 'Collect resource and app metrics, build dashboards and alert on thresholds.',
    equivalents: {
      aws: c('Amazon CloudWatch', 'msServices', 'gTable', 'oAws'),
      azure: c('Azure Monitor', 'msServices', 'gTable', 'oAzure'),
      gcp: c('Cloud Monitoring', 'gTable'),
      oci: c('OCI Monitoring', 'oAws', 'oAzure'),
    },
    links: { guides: ['prometheus-grafana-docker'], tools: ['alert-rule-builder'] },
  },
  {
    id: 'logging', name: 'Log collection and search', category: 'monitoring',
    summary: 'Gather logs from services and apps in one place and query them.',
    equivalents: {
      aws: c('Amazon CloudWatch Logs', 'gTable', 'oAws'),
      azure: c('Azure Monitor Logs', 'gTable', 'oAzure'),
      gcp: c('Cloud Logging', 'gTable'),
      oci: c('OCI Logging', 'oAws', 'oAzure'),
    },
    links: { tools: ['log-query-translator'] },
  },
  {
    id: 'tracing-apm', name: 'Application performance monitoring and tracing', category: 'monitoring',
    summary: 'Follow a request through your services to find slow or failing parts.',
    equivalents: {
      aws: c('AWS X-Ray and CloudWatch Application Signals', 'msServices', 'gTable'),
      azure: c('Application Insights (Azure Monitor)', 'gTable'),
      gcp: c('Cloud Trace', 'gTable'),
      oci: c('OCI Application Performance Monitoring', 'oCliApm'),
    },
  },
  {
    id: 'managed-grafana', name: 'Managed Grafana', category: 'monitoring',
    summary: 'Hosted Grafana dashboards connected to the provider’s monitoring data.',
    equivalents: {
      aws: c('Amazon Managed Grafana', 'msAnalytics'),
      azure: c('Azure Managed Grafana', 'msAnalytics'),
      gcp: null,
      oci: null,
    },
  },
  {
    id: 'infrastructure-as-code', name: 'Infrastructure as code', category: 'management',
    summary: 'Declare resources in templates and let the provider create and update them.',
    equivalents: {
      aws: c('AWS CloudFormation and AWS Cloud Development Kit (CDK)', 'msServices', 'oAws'),
      azure: c('Azure Resource Manager templates and Bicep', 'msServices', 'oAzure'),
      gcp: c('Infrastructure Manager', 'gInfraManager'),
      oci: c('OCI Resource Manager', 'oAws', 'oAzure'),
    },
    note: 'Terraform works on all four and is often the practical common choice; OCI Resource Manager and Google’s Infrastructure Manager both run Terraform.',
    links: { tools: ['iac-snippet-generator'], guides: ['terraform-s3-remote-state'] },
    noteSrc: ['gInfraManager', 'oResourceManager'],
  },
  {
    id: 'cost-management', name: 'Cost management', category: 'management',
    summary: 'See what you spend, by service and tag, set budgets and export detailed bills.',
    equivalents: {
      aws: c('AWS Billing and Cost Management (Cost Explorer, Cost and Usage Reports)', 'msServices'),
      azure: c('Microsoft Cost Management', 'msServices'),
      gcp: c('Cloud Billing (reports, budgets and billing export)', 'gBillingReports'),
      oci: c('OCI Cost Analysis (Usage API)', 'oCliUsage'),
    },
    links: { tools: ['cloud-cost-explorer'] },
  },
  {
    id: 'best-practice-advisor', name: 'Best-practice recommendations', category: 'management',
    summary: 'Automated advice on cost, security, reliability and performance.',
    equivalents: {
      aws: c('AWS Trusted Advisor', 'msServices'),
      azure: c('Azure Advisor', 'msServices'),
      gcp: c('Recommender', 'gTable', 'gRecommender'),
      oci: c('OCI Cloud Advisor', 'oCliAdvisor'),
    },
  },
  {
    id: 'patch-management', name: 'VM patching and fleet management', category: 'management',
    summary: 'Patch, inventory and run commands across many VMs.',
    equivalents: {
      aws: c('AWS Systems Manager', 'msServices', 'gTable'),
      azure: c('Azure Update Manager', 'msServices', 'gTable'),
      gcp: c('VM Manager', 'gTable'),
      oci: c('OCI OS Management Hub', 'oOsmh'),
    },
  },
  {
    id: 'cloud-shell', name: 'Browser-based cloud shell', category: 'management',
    summary: 'A command line in the browser with the provider’s CLI already signed in.',
    equivalents: {
      aws: c('AWS CloudShell', 'msServices', 'gTable'),
      azure: c('Azure Cloud Shell', 'msServices', 'gTable'),
      gcp: c('Cloud Shell', 'gTable'),
      oci: c('OCI Cloud Shell', 'oCloudShell'),
    },
  },
  {
    id: 'app-configuration', name: 'App configuration and feature flags', category: 'management',
    summary: 'Change app settings and feature flags without redeploying.',
    equivalents: {
      aws: c('AWS AppConfig', 'msServices', 'gTable'),
      azure: c('Azure App Configuration', 'msServices', 'gTable'),
      gcp: c('Firebase Remote Config', 'gTable'),
      oci: null,
    },
  },
  {
    id: 'service-health', name: 'Service health and outages', category: 'management',
    summary: 'See provider incidents and planned maintenance that affect your resources.',
    equivalents: {
      aws: c('AWS Health Dashboard', 'msServices'),
      azure: c('Azure Resource Health', 'msServices'),
      gcp: null,
      oci: null,
    },
  },
  {
    id: 'marketplace', name: 'Software marketplace', category: 'management',
    summary: 'Buy and deploy third-party software billed through your cloud account.',
    equivalents: {
      aws: c('AWS Marketplace', 'msServices'),
      azure: c('Microsoft Marketplace', 'msServices'),
      gcp: null,
      oci: null,
    },
  },

  // ── Integration and messaging ──────────────────────────────────────────────
  {
    id: 'message-queue', name: 'Message queues', category: 'integration',
    summary: 'Hold messages until a worker processes them, smoothing out bursts of load.',
    equivalents: {
      aws: c('Amazon Simple Queue Service (SQS)', 'msMessaging', 'oAws'),
      azure: c('Azure Queue Storage or Azure Service Bus queues', 'msMessaging', 'oAzure'),
      gcp: c('Cloud Tasks or Pub/Sub', 'gTable'),
      oci: c('OCI Queue', 'oAws'),
    },
    note: 'Queue Storage is simple and very large-scale; Service Bus adds transactions, FIFO sessions, duplicate detection and dead-lettering (Microsoft).',
    links: { tools: ['integration-retry-builder'] },
  },
  {
    id: 'pub-sub', name: 'Publish and subscribe', category: 'integration',
    summary: 'Send one message to many subscribers at once.',
    equivalents: {
      aws: c('Amazon Simple Notification Service (SNS)', 'msMessaging', 'oAws'),
      azure: c('Azure Service Bus topics or Azure Event Grid', 'msMessaging', 'oAzure'),
      gcp: c('Pub/Sub', 'gTable'),
      oci: c('OCI Notifications', 'oAws', 'oAzure'),
    },
    note: 'SNS also sends SMS and email to people; on Azure that needs a communications service instead (Microsoft).',
  },
  {
    id: 'event-streaming', name: 'Event streaming', category: 'integration',
    summary: 'Ingest high-volume streams of events that several consumers can read and replay.',
    equivalents: {
      aws: c('Amazon Kinesis Data Streams', 'msMessaging', 'msAnalytics', 'gTable', 'oAws'),
      azure: c('Azure Event Hubs', 'msMessaging', 'msAnalytics', 'gTable'),
      gcp: c('Pub/Sub', 'gTable'),
      oci: c('OCI Streaming', 'oAws', 'oAzure'),
    },
  },
  {
    id: 'managed-kafka', name: 'Managed Apache Kafka', category: 'integration',
    summary: 'Run Kafka-compatible streaming without managing brokers.',
    equivalents: {
      aws: c('Amazon Managed Streaming for Apache Kafka (MSK)', 'msAnalytics'),
      azure: c('Azure Event Hubs (Kafka endpoint)', 'msAnalytics'),
      gcp: c('Google Cloud Managed Service for Apache Kafka', 'gKafka'),
      oci: c('OCI Streaming with Apache Kafka', 'oKafka'),
    },
    note: 'Event Hubs speaks the Kafka protocol but isn’t a Kafka cluster, so some broker features are missing (Microsoft).',
  },
  {
    id: 'message-broker', name: 'Message brokers (JMS, AMQP)', category: 'integration',
    summary: 'Managed ActiveMQ or RabbitMQ-style brokers for apps that use standard messaging protocols.',
    equivalents: {
      aws: c('Amazon MQ', 'msMessaging'),
      azure: c('Azure Service Bus', 'msMessaging'),
      gcp: null,
      oci: null,
    },
    note: 'Service Bus Premium supports JMS 2.0; Standard supports only part of JMS 1.1 (Microsoft).',
  },
  {
    id: 'api-management', name: 'API gateway and management', category: 'integration',
    summary: 'Publish APIs with authentication, rate limits, versioning and a developer portal.',
    equivalents: {
      aws: c('Amazon API Gateway', 'msServices', 'gTable'),
      azure: c('Azure API Management', 'msServices', 'gTable'),
      gcp: c('API Gateway or Apigee', 'gTable'),
      oci: c('OCI API Gateway', 'oApiGateway'),
    },
  },
  {
    id: 'app-integration', name: 'Application integration (iPaaS)', category: 'integration',
    summary: 'Connect SaaS apps and data with prebuilt connectors and low-code flows.',
    equivalents: {
      aws: c('Amazon AppFlow', 'msAnalytics', 'gTable'),
      azure: c('Azure Logic Apps', 'msAnalytics', 'gTable'),
      gcp: c('Application Integration and Integration Connectors', 'gTable'),
      oci: c('Oracle Integration', 'oCliIntegration'),
    },
  },
  {
    id: 'email-sending', name: 'Transactional email sending', category: 'integration',
    summary: 'Send app email such as receipts and password resets at volume.',
    equivalents: {
      aws: c('Amazon Simple Email Service (SES)', 'oAws'),
      azure: c('Azure Communication Services Email', 'azEmail'),
      gcp: null,
      oci: c('OCI Email Delivery', 'oAws'),
    },
    links: { tools: ['email-auth-record-generator', 'mail-flow-troubleshooter'] },
  },

  // ── Analytics ──────────────────────────────────────────────────────────────
  {
    id: 'etl', name: 'Data integration and ETL', category: 'analytics',
    summary: 'Extract, transform and load data between sources on a schedule or as pipelines.',
    equivalents: {
      aws: c('AWS Glue', 'msAnalytics', 'gTable'),
      azure: c('Azure Data Factory or Data Factory in Microsoft Fabric', 'msAnalytics', 'gTable'),
      gcp: c('Cloud Data Fusion', 'gTable'),
      oci: c('OCI Data Integration', 'oCliDataIntegration'),
    },
  },
  {
    id: 'spark', name: 'Managed Spark and Hadoop', category: 'analytics',
    summary: 'Run Apache Spark and related big-data frameworks on managed clusters or serverless.',
    equivalents: {
      aws: c('Amazon EMR', 'msAnalytics', 'gTable', 'oAws'),
      azure: c('Azure Databricks or Fabric Data Engineering', 'msAnalytics'),
      gcp: c('Managed Service for Apache Spark (formerly Dataproc)', 'gTable', 'gSpark'),
      oci: c('OCI Data Flow and OCI Big Data Service', 'oAws', 'oAzure'),
    },
  },
  {
    id: 'stream-processing', name: 'Stream processing', category: 'analytics',
    summary: 'Run continuous queries over event streams for real-time results.',
    equivalents: {
      aws: c('Amazon Managed Service for Apache Flink', 'msAnalytics', 'gTable'),
      azure: c('Azure Stream Analytics or Fabric eventstreams', 'msAnalytics', 'gTable'),
      gcp: c('Dataflow', 'gTable'),
      oci: null,
    },
  },
  {
    id: 'query-in-place', name: 'Serverless SQL over files', category: 'analytics',
    summary: 'Query files in object storage with SQL without loading them into a database.',
    equivalents: {
      aws: c('Amazon Athena', 'msAnalytics', 'gTable', 'oAws'),
      azure: c('Fabric lakehouse SQL analytics endpoint or Azure Databricks SQL', 'msAnalytics'),
      gcp: c('BigQuery (external tables)', 'gTable'),
      oci: null,
    },
    links: { tools: ['query-cost-estimator', 'file-format-comparer'] },
  },
  {
    id: 'business-intelligence', name: 'Business intelligence', category: 'analytics',
    summary: 'Dashboards and reports for business users.',
    note: 'Amazon QuickSight is now AWS Quick Sight, the BI part of AWS Quick; Microsoft’s and Oracle’s comparison pages still use the old name.',
    equivalents: {
      aws: c('AWS Quick Sight (formerly Amazon QuickSight)', 'msAnalytics', 'oAws', 'awsQuickSight'),
      azure: c('Power BI', 'msAnalytics', 'gTable', 'oAzure'),
      gcp: c('Looker', 'gTable'),
      oci: c('Oracle Analytics Cloud', 'oAws', 'oAzure'),
    },
  },
  {
    id: 'data-catalog', name: 'Data catalog and governance', category: 'analytics',
    summary: 'Find, describe and govern data assets across stores, with lineage.',
    equivalents: {
      aws: c('AWS Glue Data Catalog and Amazon DataZone', 'msAi', 'gTable', 'oAws'),
      azure: { name: 'Microsoft Purview', src: ['msAi', 'gTable', 'azPurviewDg'], status: 'retiring', statusNote: 'Microsoft is retiring Purview’s data governance side (Unified Catalog, the Data Map and classic Azure Purview): no new accounts, and support ends on 12 November 2027 as governance moves into Microsoft Fabric. Purview’s data security and compliance tools carry on.' },
      gcp: c('Knowledge Catalog (formerly Dataplex Universal Catalog)', 'gTable', 'gKnowledgeCatalog'),
      oci: c('OCI Data Catalog', 'oAws', 'oAzure'),
    },
  },
  {
    id: 'managed-airflow', name: 'Managed Apache Airflow', category: 'analytics',
    summary: 'Run Airflow pipelines without managing the scheduler and workers.',
    equivalents: {
      aws: c('Amazon Managed Workflows for Apache Airflow (MWAA)', 'msAnalytics', 'gTable'),
      azure: c('Apache Airflow jobs in Microsoft Fabric', 'msAnalytics'),
      gcp: c('Managed Service for Apache Airflow (formerly Cloud Composer)', 'gTable', 'gAirflow'),
      oci: null,
    },
  },
  {
    id: 'search', name: 'Search service', category: 'analytics',
    summary: 'Managed full-text and vector search for apps, logs and AI retrieval.',
    equivalents: {
      aws: c('Amazon OpenSearch Service', 'msAi'),
      azure: c('Azure AI Search', 'msAi'),
      gcp: null,
      oci: c('OCI Search with OpenSearch', 'oAws'),
    },
  },

  // ── AI ─────────────────────────────────────────────────────────────────────
  {
    id: 'generative-ai-platform', name: 'Generative AI platform', category: 'ai',
    summary: 'Use foundation models through an API, and build, evaluate and run AI apps and agents.',
    equivalents: {
      aws: c('Amazon Bedrock', 'msAi'),
      azure: c('Microsoft Foundry', 'msAi'),
      gcp: c('Gemini Enterprise Agent Platform (formerly Vertex AI)', 'gAgentPlatform'),
      oci: c('OCI Generative AI', 'oGenAi'),
    },
    links: { tools: ['llm-cost-estimator', 'token-counter', 'tool-schema-builder'] },
  },
  {
    id: 'ml-platform', name: 'Machine learning platform', category: 'ai',
    summary: 'Build, train, tune and deploy your own machine learning models.',
    equivalents: {
      aws: c('Amazon SageMaker AI', 'msAi', 'oAws', 'awsSageMakerAi'),
      azure: c('Azure Machine Learning', 'msAi', 'oAzure'),
      gcp: c('Gemini Enterprise Agent Platform (formerly Vertex AI)', 'gAgentPlatform'),
      oci: c('OCI Data Science', 'oAws', 'oAzure'),
    },
    links: { tools: ['llm-vram-calculator'] },
  },
  {
    id: 'speech-to-text', name: 'Speech to text', category: 'ai',
    summary: 'Turn audio into text.',
    equivalents: {
      aws: c('Amazon Transcribe', 'msAi', 'gTable'),
      azure: c('Azure Speech in Foundry Tools (speech to text)', 'msAi', 'gTable', 'azDirectory'),
      gcp: c('Speech-to-Text', 'gTable'),
      oci: c('OCI Speech', 'oCliSpeech'),
    },
  },
  {
    id: 'text-to-speech', name: 'Text to speech', category: 'ai',
    summary: 'Turn text into natural-sounding speech.',
    equivalents: {
      aws: c('Amazon Polly', 'msAi'),
      azure: c('Azure Speech in Foundry Tools (text to speech)', 'msAi', 'azDirectory'),
      gcp: null,
      oci: null,
    },
  },
  {
    id: 'translation', name: 'Machine translation', category: 'ai',
    summary: 'Translate text between languages through an API.',
    equivalents: {
      aws: c('Amazon Translate', 'msAi'),
      azure: c('Azure Translator in Foundry Tools', 'msAi', 'azDirectory'),
      gcp: null,
      oci: null,
    },
  },
  {
    id: 'document-processing', name: 'Document data extraction', category: 'ai',
    summary: 'Pull text, tables and fields out of scanned documents and forms.',
    equivalents: {
      aws: c('Amazon Textract', 'msAi', 'gTable'),
      azure: c('Azure Document Intelligence in Foundry Tools', 'msAi', 'gTable', 'azDirectory'),
      gcp: c('Document AI', 'gTable'),
      oci: c('OCI Document Understanding', 'oCliDocument'),
    },
  },
  {
    id: 'image-analysis', name: 'Image and video analysis', category: 'ai',
    summary: 'Detect objects, text and faces in images and video.',
    equivalents: {
      aws: c('Amazon Rekognition', 'msAi', 'gTable'),
      azure: c('Azure AI Vision (and models in Microsoft Foundry)', 'msAi', 'gTable'),
      gcp: c('Vision AI', 'gTable'),
      oci: c('OCI Vision', 'oCliVision'),
    },
  },
  {
    id: 'language-analysis', name: 'Text analysis (NLP)', category: 'ai',
    summary: 'Find entities, key phrases, sentiment and personal data in text.',
    equivalents: {
      aws: c('Amazon Comprehend', 'msAi'),
      azure: c('Azure Language in Foundry Tools', 'msAi', 'azDirectory'),
      gcp: null,
      oci: c('OCI Language', 'oCliLanguage'),
    },
  },
  {
    id: 'conversational-ai', name: 'Chatbots and conversational AI', category: 'ai',
    summary: 'Build chat and voice bots that understand what users ask.',
    equivalents: {
      aws: c('Amazon Lex', 'msAi', 'gTable'),
      azure: c('Conversational language understanding in Microsoft Foundry', 'msAi'),
      gcp: c('Dialogflow and Conversational Agents', 'gTable'),
      oci: c('Oracle Digital Assistant', 'oOda'),
    },
  },
  {
    id: 'ai-coding-assistant', name: 'AI coding assistant', category: 'ai',
    summary: 'Code suggestions, chat and agents inside the editor.',
    note: 'Amazon Q Developer’s IDE plugins reach end of support on 30 April 2027 and AWS directs users to Kiro; Q Developer stays in the AWS console. Google’s table still lists Q Developer.',
    equivalents: {
      aws: c('Kiro', 'awsQDeveloper'),
      azure: c('GitHub Copilot', 'gTable'),
      gcp: c('Gemini Code Assist', 'gTable'),
      oci: null,
    },
  },

  // ── Developer tools ────────────────────────────────────────────────────────
  {
    id: 'git-hosting', name: 'Git repositories', category: 'devtools',
    summary: 'Private Git hosting with pull requests and access control.',
    equivalents: {
      aws: c('AWS CodeCommit', 'msServices', 'gTable', 'awsCodeCommit'),
      azure: c('Azure Repos (Azure DevOps) or GitHub', 'msServices', 'gTable'),
      gcp: c('Secure Source Manager', 'gTable'),
      oci: c('OCI DevOps code repositories', 'oDevOps'),
    },
    note: 'AWS closed CodeCommit to new customers in July 2024 and reopened it on 25 November 2025, so older articles describing it as deprecated are out of date. Microsoft’s comparison still marks it deprecated.',
    links: { tools: ['cicd-pipeline-generator'], guides: ['gitlab-runner-docker-ubuntu'] },
  },
  {
    id: 'ci-cd', name: 'CI/CD pipelines', category: 'devtools',
    summary: 'Build, test and deploy code automatically on every change.',
    equivalents: {
      aws: c('AWS CodePipeline, AWS CodeBuild and AWS CodeDeploy', 'msServices', 'gTable'),
      azure: c('Azure Pipelines (Azure DevOps) or GitHub Actions', 'msServices', 'gTable'),
      gcp: c('Cloud Build and Cloud Deploy', 'gTable'),
      oci: c('OCI DevOps build and deployment pipelines', 'oDevOps'),
    },
    links: { tools: ['cicd-pipeline-generator'], guides: ['gitlab-runner-docker-ubuntu'] },
  },
  {
    id: 'cli-sdks', name: 'Command-line tools and SDKs', category: 'devtools',
    summary: 'Manage resources from scripts and code.',
    equivalents: {
      aws: c('AWS CLI and AWS SDKs', 'msServices', 'gTable'),
      azure: c('Azure CLI, Azure PowerShell and Azure SDKs', 'msServices', 'gTable'),
      gcp: c('Google Cloud CLI (gcloud) and client libraries', 'gTable'),
      oci: c('OCI CLI and OCI SDKs', 'oSdks'),
    },
    links: { tools: ['powershell-bash-translator'] },
  },
  {
    id: 'cloud-dev-environment', name: 'Cloud development environments', category: 'devtools',
    summary: 'A ready-made development machine reached from the browser or IDE.',
    equivalents: {
      aws: { name: 'AWS Cloud9', src: ['gTable', 'awsCloud9'], status: 'closed-to-new', statusNote: 'Closed to new customers since 25 July 2024; existing customers can keep using it (AWS).' },
      azure: c('GitHub Codespaces', 'gTable'),
      gcp: c('Cloud Workstations', 'gTable'),
      oci: null,
    },
  },

  // ── Hybrid, IoT, migration, end-user ───────────────────────────────────────
  {
    id: 'hybrid-infrastructure', name: 'Cloud infrastructure in your data centre', category: 'hybrid',
    summary: 'Provider-managed hardware and services running on your premises.',
    equivalents: {
      aws: c('AWS Outposts', 'msServices', 'gTable'),
      azure: c('Azure Local and Azure Arc', 'msServices'),
      gcp: c('Google Distributed Cloud', 'gTable'),
      oci: c('OCI Dedicated Region', 'oDedicatedRegion'),
    },
    note: 'OCI Dedicated Region is a full OCI region that Oracle runs inside a data centre you choose (Oracle).',
  },
  {
    id: 'iot-hub', name: 'IoT device connectivity', category: 'iot',
    summary: 'Connect, authenticate and message with fleets of devices.',
    equivalents: {
      aws: c('AWS IoT Core', 'msServices'),
      azure: c('Azure IoT Hub', 'msServices'),
      gcp: null,
      oci: c('OCI Internet of Things Platform', 'oIot'),
    },
    note: 'Google retired Cloud IoT Core on 16 August 2023.',
    noteSrc: ['gIotCore'],
  },
  {
    id: 'iot-edge', name: 'IoT edge runtime', category: 'iot',
    summary: 'Run cloud workloads on devices at the edge, managed from the cloud.',
    equivalents: {
      aws: c('AWS IoT Greengrass', 'msServices'),
      azure: c('Azure IoT Edge', 'msServices'),
      gcp: null,
      oci: null,
    },
  },
  {
    id: 'digital-twins', name: 'Digital twins', category: 'iot',
    summary: 'Model physical spaces and equipment and connect them to live data.',
    equivalents: {
      aws: c('AWS IoT TwinMaker', 'msServices'),
      azure: c('Azure Digital Twins', 'msServices'),
      gcp: null,
      oci: c('OCI Internet of Things Platform (digital twin models, DTDL v3)', 'oIotTwins'),
    },
  },
  {
    id: 'migration-planning', name: 'Migration discovery and planning', category: 'migration',
    summary: 'Discover servers and apps, assess them and plan and track a move to the cloud.',
    equivalents: {
      aws: c('AWS Transform', 'awsMigrationHub'),
      azure: c('Azure Catalyst (formerly Azure Migrate)', 'gTable', 'azCatalyst'),
      gcp: c('Google Cloud Migration Center', 'gTable'),
      oci: c('Oracle Cloud Migrations', 'oCliMigrations'),
    },
    note: 'AWS Migration Hub closed to new customers on 7 November 2025; AWS points to AWS Transform instead. Google’s table still lists Migration Hub.',
    links: { tools: ['vmware-exit-calculator'] },
  },
  {
    id: 'virtual-desktops', name: 'Virtual desktops', category: 'end-user',
    summary: 'Windows desktops and apps hosted in the cloud and streamed to users.',
    equivalents: {
      aws: c('Amazon WorkSpaces and Amazon WorkSpaces Applications (formerly AppStream 2.0)', 'msServices', 'awsEuc'),
      azure: c('Azure Virtual Desktop', 'msServices'),
      gcp: null,
      oci: c('OCI Secure Desktops', 'oSecureDesktops'),
    },
  },
  {
    id: 'quantum', name: 'Quantum computing', category: 'end-user',
    summary: 'Run experiments on quantum hardware and simulators.',
    equivalents: {
      aws: c('Amazon Braket', 'msServices'),
      azure: c('Azure Quantum', 'msServices'),
      gcp: null,
      oci: null,
    },
  },
  // ── Added 16 Dec 2026 from Google's comparison table and owners' pages ─────
  {
    id: 'zero-trust-app-access', name: 'Zero-trust access to internal apps', category: 'security',
    summary: 'Let staff reach private web apps without a VPN, checking who they are (and often their device) on every request.',
    equivalents: {
      aws: c('AWS Verified Access', 'gTable', 'awsVerifiedAccess'),
      azure: c('Microsoft Entra application proxy', 'gTable', 'msAppProxy'),
      gcp: c('Identity-Aware Proxy (IAP)', 'gTable'),
      oci: null,
    },
    note: 'Entra application proxy is built for publishing on-premises web apps, through a connector you install on your network (Microsoft).',
    noteSrc: ['msAppProxy'],
  },
  {
    id: 'resource-inventory', name: 'Resource inventory and search', category: 'management',
    summary: 'Find and query every resource you own across accounts, subscriptions or projects.',
    equivalents: {
      aws: c('AWS Config', 'gTable'),
      azure: c('Azure Resource Graph', 'gTable'),
      gcp: c('Cloud Asset Inventory', 'gTable'),
      oci: c('OCI Search', 'oCliSearch'),
    },
  },
  {
    id: 'push-notifications', name: 'Mobile push notifications', category: 'serverless',
    summary: 'Send push messages to phones and apps at scale.',
    equivalents: {
      aws: c('Amazon Simple Notification Service (SNS) mobile push', 'gTable'),
      azure: c('Azure Notification Hubs', 'gTable'),
      gcp: c('Firebase Cloud Messaging', 'gTable'),
      oci: null,
    },
  },
  {
    id: 'job-scheduler', name: 'Scheduled jobs (cron)', category: 'serverless',
    summary: 'Run a task, call an endpoint or start a workflow on a schedule.',
    equivalents: {
      aws: c('Amazon EventBridge', 'gTable'),
      azure: c('Azure Logic Apps', 'gTable'),
      gcp: c('Cloud Scheduler', 'gTable'),
      oci: null,
    },
  },
  {
    id: 'low-code-apps', name: 'Low-code app builders', category: 'devtools',
    summary: 'Build simple business apps and automations without writing much code.',
    equivalents: {
      aws: null,
      azure: c('Microsoft Power Platform', 'gTable'),
      gcp: c('AppSheet', 'gTable'),
      oci: c('Oracle APEX Application Development', 'oApex'),
    },
  },
  {
    id: 'service-discovery', name: 'Service discovery', category: 'networking',
    summary: 'A registry where services publish where they run, so other services can find them.',
    equivalents: {
      aws: c('AWS Cloud Map', 'gTable'),
      azure: null,
      gcp: c('Service Directory', 'gTable'),
      oci: null,
    },
    note: 'Google’s table points Azure users to a HashiCorp Consul offering rather than a Microsoft service.',
    noteSrc: ['gTable'],
  },
  {
    id: 'network-monitoring', name: 'Network monitoring and diagnostics', category: 'monitoring',
    summary: 'See network topology, test connectivity and troubleshoot routing problems.',
    equivalents: {
      aws: c('AWS Network Manager', 'gTable'),
      azure: c('Azure Network Watcher', 'gTable'),
      gcp: c('Network Intelligence Center', 'gTable'),
      oci: c('OCI Network Monitoring', 'oCliVnMonitoring'),
    },
  },
  {
    id: 'gpu-accelerators', name: 'GPU and AI accelerator VMs', category: 'compute',
    summary: 'Virtual machines with GPUs or custom AI chips for training and running models.',
    equivalents: {
      aws: c('Amazon EC2 accelerated instances (P5, Trn1, Inf1 and others)', 'gTable'),
      azure: c('Azure ND-series virtual machines', 'gTable'),
      gcp: c('Cloud GPUs and Cloud TPU', 'gTable'),
      oci: c('OCI Compute GPU shapes (NVIDIA, bare metal and VM)', 'oShapes'),
    },
  },
  {
    id: 'high-memory-vms', name: 'Very large memory VMs', category: 'compute',
    summary: 'VMs with terabytes of memory, mainly for SAP HANA and other in-memory databases.',
    equivalents: {
      aws: c('Amazon EC2 High Memory U7i instances', 'gTable'),
      azure: c('Azure M-series (Mv3) virtual machines', 'gTable'),
      gcp: c('Compute Engine memory-optimised machine family', 'gTable'),
      oci: null,
    },
  },
  {
    id: 'sap', name: 'Running SAP', category: 'compute',
    summary: 'Certified infrastructure, guides and tools for running SAP workloads.',
    equivalents: {
      aws: c('SAP on AWS', 'gTable'),
      azure: c('SAP on Azure', 'gTable'),
      gcp: c('SAP on Google Cloud', 'gTable'),
      oci: null,
    },
  },
  {
    id: 'container-os', name: 'Container-optimised operating system', category: 'containers',
    summary: 'A minimal, locked-down Linux built only to run containers.',
    equivalents: {
      aws: c('Bottlerocket', 'gTable'),
      azure: null,
      gcp: c('Container-Optimized OS', 'gTable'),
      oci: null,
    },
  },
  {
    id: 'k8s-cloud-operators', name: 'Manage cloud resources from Kubernetes', category: 'containers',
    summary: 'Create databases, buckets and other cloud resources by applying Kubernetes manifests.',
    equivalents: {
      aws: c('AWS Controllers for Kubernetes (ACK)', 'gTable'),
      azure: c('Azure Service Operator', 'gTable', 'azServiceOperator'),
      gcp: c('Config Connector', 'gTable'),
      oci: c('OCI Service Operator for Kubernetes', 'oOsok'),
    },
    links: { tools: ['iac-snippet-generator'] },
  },
  {
    id: 'kubernetes-fleets', name: 'Managing many Kubernetes clusters', category: 'containers',
    summary: 'Group clusters into a fleet to roll out updates and policies across them.',
    equivalents: {
      aws: null,
      azure: c('Azure Kubernetes Fleet Manager', 'gTable'),
      gcp: c('GKE fleets', 'gTable'),
      oci: null,
    },
  },
  {
    id: 'container-image-scanning', name: 'Container image vulnerability scanning', category: 'security',
    summary: 'Scan images in your registry for known vulnerabilities before and after you deploy them.',
    equivalents: {
      aws: c('Amazon ECR image scanning', 'gTable'),
      azure: c('Microsoft Defender for Containers', 'msDefenderContainers'),
      gcp: c('Artifact Analysis', 'gTable'),
      oci: c('OCI Vulnerability Scanning', 'oCliScanning'),
    },
    note: 'Google’s table still names Microsoft Defender for container registries, which Microsoft lists as deprecated; registry scanning is now part of Defender for Containers.',
    noteSrc: ['msDefenderRegistriesDeprecated', 'msDefenderContainers'],
  },
  {
    id: 'government-cloud', name: 'Government cloud regions', category: 'security',
    summary: 'Isolated regions or controls for public-sector and regulated workloads.',
    equivalents: {
      aws: c('AWS GovCloud (US)', 'gTable'),
      azure: c('Azure Government', 'gTable'),
      gcp: c('Assured Workloads', 'gTable'),
      oci: c('Oracle US Government Cloud and US Defense Cloud', 'oGov'),
    },
    note: 'AWS GovCloud and Azure Government are separate US regions; Assured Workloads applies controls inside Google Cloud’s ordinary regions. Different models for similar goals.',
    noteSrc: ['gTable'],
  },
  {
    id: 'sovereign-cloud', name: 'Sovereign cloud', category: 'security',
    summary: 'Options that keep data, operations and staff access within one country or region.',
    equivalents: {
      aws: c('AWS European Sovereign Cloud', 'gTable'),
      azure: c('Microsoft Cloud for Sovereignty', 'gTable'),
      gcp: c('Sovereign Controls by Partners and Google Cloud Dedicated', 'gTable'),
      oci: c('Oracle EU Sovereign Cloud', 'oEuSov'),
    },
  },
  {
    id: 'service-catalog', name: 'Approved product catalogue', category: 'management',
    summary: 'Publish pre-approved templates that teams can deploy themselves.',
    equivalents: {
      aws: c('AWS Service Catalog', 'gTable'),
      azure: c('Azure Managed Applications', 'gTable'),
      gcp: c('Service Catalog', 'gTable'),
      oci: c('OCI Service Catalog', 'oCliServiceCatalog'),
    },
  },
  {
    id: 'bot-protection', name: 'Bot and CAPTCHA protection', category: 'security',
    summary: 'Tell people from bots on sign-up, login and checkout pages.',
    equivalents: {
      aws: c('AWS WAF CAPTCHA', 'gTable'),
      azure: null,
      gcp: c('reCAPTCHA Enterprise', 'gTable'),
      oci: null,
    },
  },
  {
    id: 'video-transcoding', name: 'Video transcoding', category: 'media',
    summary: 'Convert video files into the formats and bitrates players need.',
    equivalents: {
      aws: c('AWS Elemental MediaConvert', 'gTable', 'awsMediaConvert'),
      azure: null,
      gcp: c('Transcoder API', 'gTable'),
      oci: c('OCI Media Flow', 'oMediaFlow'),
    },
  },
  {
    id: 'live-video', name: 'Live video encoding', category: 'media',
    summary: 'Encode live video for streaming to any device.',
    equivalents: {
      aws: c('AWS Elemental MediaLive', 'gTable', 'awsMediaFaq'),
      azure: null,
      gcp: c('Live Stream API', 'gTable'),
      oci: null,
    },
  },
  {
    id: 'server-migration', name: 'Server migration (lift and shift)', category: 'migration',
    summary: 'Replicate existing servers into the cloud and cut over with little change.',
    equivalents: {
      aws: c('AWS Transform MGN (formerly AWS Application Migration Service)', 'awsMgn', 'awsMgnRename'),
      azure: c('Azure Catalyst (formerly Azure Migrate)', 'gTable', 'azCatalyst'),
      gcp: c('Migrate to Virtual Machines', 'gTable'),
      oci: c('Oracle Cloud Migrations', 'oCliMigrations'),
    },
    note: 'Google’s table still lists AWS Server Migration Service; AWS’s own docs name Application Migration Service as its lift-and-shift service.',
    noteSrc: ['gTable', 'awsMgn'],
    links: { tools: ['vmware-exit-calculator'] },
  },
  {
    id: 'container-migration', name: 'Containerise existing apps', category: 'migration',
    summary: 'Turn apps running on servers into container images without rewriting them.',
    equivalents: {
      aws: c('AWS App2Container', 'gTable', 'awsApp2Container'),
      azure: c('Azure Migrate: App Containerization', 'gTable'),
      gcp: c('Migrate to Containers', 'gTable'),
      oci: null,
    },
  },
  {
    id: 'warehouse-migration', name: 'Data warehouse migration', category: 'migration',
    summary: 'Translate schemas and SQL from another warehouse and move the data across.',
    equivalents: {
      aws: c('AWS Schema Conversion Tool', 'gTable'),
      azure: null,
      gcp: c('BigQuery Migration Service', 'gTable'),
      oci: null,
    },
  },
  {
    id: 'saas-data-transfer', name: 'Scheduled data loads from SaaS apps', category: 'integration',
    summary: 'Pull data from SaaS apps and other sources into your analytics on a schedule.',
    equivalents: {
      aws: c('Amazon AppFlow', 'gTable'),
      azure: c('Azure Data Factory', 'gTable'),
      gcp: c('BigQuery Data Transfer Service', 'gTable'),
      oci: null,
    },
  },
  {
    id: 'change-data-capture', name: 'Change data capture and replication', category: 'analytics',
    summary: 'Stream database changes into a warehouse or another database as they happen.',
    equivalents: {
      aws: c('AWS Database Migration Service', 'gTable'),
      azure: c('Azure Data Factory', 'gTable'),
      gcp: c('Datastream', 'gTable'),
      oci: c('OCI GoldenGate', 'oCliGoldenGate'),
    },
  },
  {
    id: 'ai-content-safety', name: 'AI guardrails and content safety', category: 'ai',
    summary: 'Filter harmful prompts and responses and block prompt-injection attempts in AI apps.',
    equivalents: {
      aws: c('Amazon Bedrock Guardrails', 'gTable'),
      azure: c('Content Safety in Foundry Control Plane', 'gTable', 'azDirectory'),
      gcp: c('Model Armor', 'gTable'),
      oci: null,
    },
  },
  {
    id: 'provider-access-approval', name: 'Approve provider staff access', category: 'security',
    summary: 'See, and approve, when the cloud provider’s engineers need to access your data.',
    equivalents: {
      aws: null,
      azure: c('Customer Lockbox for Microsoft Azure', 'gTable'),
      gcp: c('Access Transparency and Access Approval', 'gTable'),
      oci: c('Oracle Operator Access Control (Exadata Cloud@Customer and Compute Cloud@Customer)', 'oOpctl'),
    },
  },
  {
    id: 'attack-surface-management', name: 'External attack surface management', category: 'security',
    summary: 'Discover your internet-facing assets and the weaknesses an attacker would see.',
    equivalents: {
      aws: null,
      azure: c('Microsoft Defender External Attack Surface Management', 'gTable'),
      gcp: c('Mandiant Attack Surface Management', 'gTable'),
      oci: null,
    },
  },
  {
    id: 'managed-threat-hunting', name: 'Managed threat hunting', category: 'security',
    summary: 'The provider’s own analysts hunt for threats in your environment.',
    equivalents: {
      aws: null,
      azure: c('Microsoft Defender Experts for Hunting', 'gTable'),
      gcp: c('Mandiant Threat Defense', 'gTable'),
      oci: null,
    },
  },
  {
    id: 'conditional-access', name: 'Context-aware access rules', category: 'identity',
    summary: 'Allow or block sign-ins based on device, location and risk, not just the password.',
    equivalents: {
      aws: null,
      azure: c('Microsoft Entra Conditional Access', 'gTable'),
      gcp: c('Access Context Manager', 'gTable'),
      oci: null,
    },
    links: { tools: ['entra-role-finder'] },
  },
  {
    id: 'secure-web-proxy', name: 'Outbound web proxy', category: 'networking',
    summary: 'A managed forward proxy that filters the web traffic your workloads send out.',
    equivalents: {
      aws: null,
      azure: { name: 'Azure Firewall explicit proxy', src: ['gTable', 'azFirewallProxy'], status: 'preview', statusNote: 'In preview (Microsoft).' },
      gcp: c('Secure Web Proxy', 'gTable'),
      oci: null,
    },
  },
  {
    id: 'vector-database', name: 'Vector search in a relational database', category: 'databases',
    summary: 'Store embeddings beside your data and run similarity search for AI apps.',
    equivalents: {
      aws: c('Amazon Aurora PostgreSQL with pgvector', 'gTable'),
      azure: c('Azure Database for PostgreSQL with pgvector', 'gTable'),
      gcp: c('AlloyDB AI', 'gTable'),
      oci: c('Oracle AI Vector Search (in Oracle AI Database 26ai)', 'oVector'),
    },
  },
  {
    id: 'oracle-database', name: 'Oracle Database as a managed service', category: 'databases',
    summary: 'Run Oracle Database without managing the servers, including Exadata inside other clouds.',
    equivalents: {
      aws: c('Amazon RDS for Oracle and Oracle AI Database@AWS', 'gTable', 'oAws'),
      azure: c('Oracle AI Database@Azure', 'azOracleDb'),
      gcp: c('Oracle Database@Google Cloud', 'gOracleDb'),
      oci: c('Oracle Autonomous AI Transaction Processing', 'oAws'),
    },
    note: 'Oracle AI Database@Azure and Oracle Database@Google Cloud are OCI database services running on Exadata in Microsoft’s and Google’s data centres; you need an OCI tenancy as well.',
    noteSrc: ['azOracleDb', 'gOracleDb'],
  },
  {
    id: 'contact-centre', name: 'Cloud contact centre', category: 'end-user',
    summary: 'Phone and chat contact centre software run as a cloud service.',
    equivalents: {
      aws: c('Amazon Connect Customer (formerly Amazon Connect)', 'gTable', 'awsBusinessApps'),
      azure: c('Microsoft Dynamics 365 Contact Center', 'gTable'),
      gcp: c('Google Cloud Contact Center as a Service', 'gTable'),
      oci: null,
    },
  },
  {
    id: 'mobile-console-app', name: 'Console mobile app', category: 'management',
    summary: 'Check resources, alarms and costs from your phone.',
    equivalents: {
      aws: c('AWS Console Mobile Application', 'gTable'),
      azure: c('Azure mobile app', 'gTable'),
      gcp: c('Google Cloud app', 'gTable'),
      oci: null,
    },
  },
]

const CATEGORY_NAMES: Record<Category, string> = {
  compute: 'Compute',
  containers: 'Containers',
  serverless: 'Serverless and events',
  storage: 'Storage',
  databases: 'Databases',
  networking: 'Networking',
  identity: 'Identity',
  security: 'Security and compliance',
  monitoring: 'Monitoring',
  management: 'Management and governance',
  integration: 'Integration',
  analytics: 'Analytics',
  ai: 'AI and machine learning',
  devtools: 'Developer tools',
  hybrid: 'Hybrid and edge',
  iot: 'Internet of things',
  migration: 'Migration',
  'end-user': 'End-user and business apps',
  media: 'Media',
}

export const cloudServiceEquivalents: CatalogueRef = {
  kind: 'catalogue',
  id: 'cloud-service-equivalents',
  group: 'cloud',
  title: 'Cloud service equivalents: AWS, Azure, Google Cloud and OCI',
  shortName: 'Cloud service equivalents',
  tagline: 'Find the matching service on each of the four big clouds, with the differences that catch people out.',
  description:
    `AWS vs Azure vs Google Cloud vs OCI: ${ROWS.length} services side by side, each mapped from the providers’ own comparison pages, with current names and the gotchas.`,
  inShort:
    'Each row is one job, such as object storage or managed Kubernetes, with the service each provider sells for it. Every name comes from the providers’ own comparison or product pages, uses the provider’s current name, and links to its source. A dash means no official page maps one yet, not that none exists. Notes flag where two services look alike but behave differently.',
  version: `${ROWS.length} services across AWS, Azure, Google Cloud and OCI`,
  updated: CHECKED,
  faqs: [
    {
      question: 'Where do these mappings come from?',
      answer:
        'From the providers themselves: Microsoft’s AWS-to-Azure comparison, Google Cloud’s AWS and Azure comparison table, and Oracle’s OCI guides for AWS and Azure professionals, plus each provider’s own product pages where a name has changed since those tables were written. Every cell links to the page it came from.',
    },
    {
      question: 'What does a dash mean?',
      answer:
        'That no official page we could find maps a service for that provider yet. It doesn’t mean the provider has nothing that does the job. Where a provider says outright that it has no equivalent, the row says so.',
    },
    {
      question: 'Why do some names differ from the comparison tables?',
      answer:
        'Providers rename services faster than their comparison pages change. Where a provider’s own page shows a newer name (for example AWS Quick Sight for QuickSight, or Microsoft Defender for Containers for Defender for container registries), we use that name and say so in the row’s note.',
    },
    {
      question: 'Are equivalent services drop-in replacements?',
      answer:
        'Rarely. They do the same job, but limits, pricing, consistency, networking and APIs differ. Read the row’s note and the linked pages before planning a migration, and test with your own workload.',
    },
    {
      question: 'How often is this checked?',
      answer:
        'The date at the top shows the last full check. Source links are re-checked weekly by our freshness job, and renames or retirements are updated when a provider announces them.',
    },
  ],
  sources: SOURCES,
  mainSources: ['msServices', 'gTable', 'oAws', 'oAzure'],
  notice:
    'Amazon Web Services and AWS, Microsoft Azure, Google Cloud, and Oracle and OCI are trademarks of their respective owners. Techies Help isn’t affiliated with or endorsed by any of them. Service names are theirs; summaries and notes are ours.',
  termSetName: 'Cloud service equivalents',
  published: true,
  related: {
    tools: ['cloud-cost-explorer', 'vm-size-converter', 'egress-cost-estimator'],
    cheatSheets: ['cloud-service-equivalents'],
    guides: ['aws-vpc-public-private-subnets-nat', 'gcp-vpc-private-subnets-nat', 'oci-compartments-iam-policies'],
  },
  providers: [
    { id: 'aws', name: 'AWS' },
    { id: 'azure', name: 'Azure' },
    { id: 'gcp', name: 'Google Cloud' },
    { id: 'oci', name: 'OCI' },
  ],
  categories: (Object.keys(CATEGORY_NAMES) as Category[])
    .filter((id) => ROWS.some((r) => r.category === id))
    .map((id) => ({ id, name: CATEGORY_NAMES[id] })),
  itemNoun: { one: 'service', many: 'services' },
  items: ROWS,
}
