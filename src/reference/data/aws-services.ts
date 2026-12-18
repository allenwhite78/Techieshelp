import type { CatalogueItem, CatalogueRef, RefCell, RefLinks, RefSource } from '../engine/types'
import { cloudServiceEquivalents as r1 } from './cloud-service-equivalents'
import awsIcons from '../../../public/icons/aws/studio/manifest.json'

/**
 * Reference R4a: the AWS service catalogue (claude/build-handoff-reference-guides.md §R4). Written by build chat 2.
 *
 * Rules:
 * - The list and its grouping follow AWS's own "Overview of Amazon Web Services" whitepaper (published 2 June 2026),
 *   one source per category page. Services AWS has launched or renamed since are added from AWS's own pages, and
 *   names follow AWS's renames announced since (AWS Transform MGN, Connect Customer, AWS Quick, AWS Ops Agent).
 * - Lifecycle lines come only from AWS's lifecycle pages (maintenance, sunset, full shutdown) or the service's own
 *   availability-change page. A service with no line is generally available as far as those pages say.
 * - `summary` is our own words. Nothing is copied from AWS's descriptions.
 * - Equivalents come from R1 (cloud-service-equivalents) by row id, so the two pages can't drift apart.
 * - Icons come from the AWS Architecture Icons we already ship; a service without one shows its name only.
 */

const CHECKED = '2026-12-18'
const WP = 'https://docs.aws.amazon.com/whitepapers/latest/aws-overview/'

type Cat =
  | 'analytics' | 'integration' | 'blockchain' | 'business' | 'cost' | 'compute' | 'enablement' | 'containers'
  | 'databases' | 'devtools' | 'euc' | 'frontend' | 'games' | 'iot' | 'ai' | 'management' | 'media' | 'migration'
  | 'networking' | 'quantum' | 'satellite' | 'security' | 'storage'

const CATEGORIES: { id: Cat; name: string; page: string }[] = [
  { id: 'analytics', name: 'Analytics', page: 'analytics.html' },
  { id: 'integration', name: 'Application integration', page: 'application-integration.html' },
  { id: 'blockchain', name: 'Blockchain', page: 'blockchain.html' },
  { id: 'business', name: 'Business applications', page: 'business-applications.html' },
  { id: 'cost', name: 'Cloud financial management', page: 'aws-cost-management.html' },
  { id: 'compute', name: 'Compute', page: 'compute-services.html' },
  { id: 'enablement', name: 'Customer enablement', page: 'customer-enablement.html' },
  { id: 'containers', name: 'Containers', page: 'containers.html' },
  { id: 'databases', name: 'Databases', page: 'database.html' },
  { id: 'devtools', name: 'Developer tools', page: 'developer-tools.html' },
  { id: 'euc', name: 'End user computing', page: 'end-user-computing.html' },
  { id: 'frontend', name: 'Front-end web and mobile', page: 'mobile-services.html' },
  { id: 'games', name: 'Game tech', page: 'game-tech.html' },
  { id: 'iot', name: 'Internet of Things (IoT)', page: 'internet-of-things-services.html' },
  { id: 'ai', name: 'Machine learning and AI', page: 'machine-learning.html' },
  { id: 'management', name: 'Management and governance', page: 'management-governance.html' },
  { id: 'media', name: 'Media', page: 'media-services.html' },
  { id: 'migration', name: 'Migration and transfer', page: 'migration-services.html' },
  { id: 'networking', name: 'Networking and content delivery', page: 'networking-services.html' },
  { id: 'quantum', name: 'Quantum technologies', page: 'quantum-technologies.html' },
  { id: 'satellite', name: 'Satellite', page: 'satellite.html' },
  { id: 'security', name: 'Security, identity and compliance', page: 'security-services.html' },
  { id: 'storage', name: 'Storage', page: 'storage-services.html' },
]

const OWN_SOURCES = {
  wpHome: { title: 'Overview of Amazon Web Services: AWS services (AWS whitepaper, 2 June 2026)', url: `${WP}amazon-web-services-cloud-platform.html` },
  lifecycle: { title: 'AWS lifecycle changes: maintenance, sunset and full shutdown explained (AWS General Reference)', url: 'https://docs.aws.amazon.com/general/latest/gr/service-lifecycle.html' },
  maint: { title: 'Services in maintenance (AWS General Reference, checked 18 Dec 2026)', url: 'https://docs.aws.amazon.com/general/latest/gr/maintenance_services.html' },
  sunset: { title: 'Services in sunset (AWS General Reference, checked 18 Dec 2026)', url: 'https://docs.aws.amazon.com/general/latest/gr/sunset_services.html' },
  shutdown: { title: 'Services in full shutdown (AWS General Reference, checked 18 Dec 2026)', url: 'https://docs.aws.amazon.com/general/latest/gr/full_shutdown_services.html' },
  icons: { title: 'AWS Architecture Icons (AWS)', url: 'https://aws.amazon.com/architecture/icons/' },
  dataPipeline: { title: 'AWS Data Pipeline document history: no longer available to new customers (AWS docs)', url: 'https://docs.aws.amazon.com/datapipeline/latest/DeveloperGuide/DocHistory.html' },
  snowball: { title: 'AWS Snowball: end of support notice, 31 Dec 2026 (AWS)', url: 'https://aws.amazon.com/snow/' },
  snowballChange: { title: 'AWS Snowball Edge availability change (AWS docs)', url: 'https://docs.aws.amazon.com/snowball/latest/developer-guide/snowball-edge-availability-change.html' },
  quick: { title: 'Amazon Quick is now AWS Quick (AWS What’s New, 9 Nov 2026)', url: 'https://aws.amazon.com/about-aws/whats-new/2026/11/amazon-quick-aws-quick/' },
  mgn: { title: 'AWS Application Migration Service is now AWS Transform MGN (AWS What’s New, 8 Jun 2026)', url: 'https://aws.amazon.com/about-aws/whats-new/2026/06/aws-transform-mgn-rebrand/' },
  opsAgent: { title: 'AWS Ops Agent user guide: what’s new (AWS DevOps Agent is now AWS Ops Agent, 2 Dec 2026)', url: 'https://docs.aws.amazon.com/devopsagent/latest/userguide/whats-new.html' },
  securityAgent: { title: 'AWS launches frontier agents for security testing and cloud operations (AWS blog)', url: 'https://aws.amazon.com/blogs/machine-learning/aws-launches-frontier-agents-for-security-testing-and-cloud-operations/' },
  interconnect: { title: 'AWS announces general availability of AWS Interconnect - multicloud (AWS What’s New, 13 Apr 2026)', url: 'https://aws.amazon.com/about-aws/whats-new/2026/04/aws-announces-ga-AWS-interconnect-multicloud/' },
  rtbFabric: { title: 'Now generally available: AWS RTB Fabric (AWS What’s New, 23 Oct 2025)', url: 'https://aws.amazon.com/about-aws/whats-new/2025/10/aws-rtb-fabric-generally-available' },
  codeCommit: { title: 'AWS CodeCommit document history: available to new customers again, 25 Nov 2025 (AWS docs)', url: 'https://docs.aws.amazon.com/codecommit/latest/userguide/history.html' },
} satisfies Record<string, RefSource>

// ---------- Items ----------

type Life = { text: string; src: (keyof typeof OWN_SOURCES)[] }
type Opts = {
  /** Anchor on the whitepaper's category page, where it has one. */
  a?: string
  /** R1 row id whose Azure, Google Cloud and OCI cells this service shares. */
  r1?: string
  /** Lifecycle line, from AWS's own lifecycle pages. */
  life?: Life
  /** Extra source keys (from OWN_SOURCES). For services not in the whitepaper, at least one is required. */
  src?: (keyof typeof OWN_SOURCES)[]
  /** Not in the whitepaper: added from AWS's own pages. */
  extra?: true
  /** Icon key override where the manifest's name differs. `false` = no icon. */
  icon?: string | false
  note?: string
  links?: RefLinks
}
type Row = [Cat, string, string, Opts?]

const M = (since: string, alt?: string): Life => ({ text: `Closed to new customers (AWS maintenance list, announced ${since}). Existing customers can keep using it.${alt ? ` ${alt}` : ''}`, src: ['maint'] })
const S = (ends: string, alt: string): Life => ({ text: `Retiring: AWS ends support on ${ends} (AWS sunset list). ${alt}`, src: ['sunset'] })
const X = (ended: string, alt?: string): Life => ({ text: `Retired: AWS shut it down on ${ended} (AWS full shutdown list).${alt ? ` ${alt}` : ''}`, src: ['shutdown'] })

const ROWS: Row[] = [
  // Analytics
  ['analytics', 'Amazon Athena', 'Run SQL straight over files in S3 and other sources, paying per query for the data scanned.', { a: 'amazon-athena', r1: 'query-in-place', links: { tools: ['query-cost-estimator', 'file-format-comparer'] } }],
  ['analytics', 'Amazon CloudSearch', 'An older managed search engine for adding search to a website or app.', { a: 'amazon-cloudsearch', life: M('25 Jul 2024', 'AWS points to Amazon OpenSearch Service instead.') }],
  ['analytics', 'Amazon DataZone', 'A catalogue where teams publish, find and request access to data across accounts.', { a: 'amazon-datazone', r1: 'data-catalog' }],
  ['analytics', 'Amazon EMR', 'Managed Spark, Hive, Presto and other big-data frameworks on clusters, on EKS or serverless.', { a: 'amazon-emr', r1: 'spark' }],
  ['analytics', 'Amazon FinSpace', 'A data and analytics service built for financial services firms.', { a: 'amazon-finspace', life: X('7 Oct 2026') }],
  ['analytics', 'Amazon Data Firehose', 'Loads streaming data into S3, Redshift, OpenSearch and other destinations without servers to run.', { a: 'amazon-kinesis-firehose', note: 'Snowflake as a Firehose destination is retiring on 15 Dec 2027 (AWS sunset list); the rest of Firehose carries on.', links: { tools: ['integration-retry-builder'] } }],
  ['analytics', 'Amazon Managed Service for Apache Flink', 'Runs Apache Flink applications that process streams in real time.', { a: 'amazon-kinesis-analytics', r1: 'stream-processing' }],
  ['analytics', 'Amazon Kinesis Data Streams', 'A durable stream that many producers write to and many consumers read from, in order per shard.', { a: 'amazon-kinesis-streams', r1: 'event-streaming' }],
  ['analytics', 'Amazon Kinesis Video Streams', 'Takes in video from cameras and devices for playback, storage and analysis.', { a: 'amazon-kinesis-video' }],
  ['analytics', 'Amazon OpenSearch Service', 'Managed OpenSearch clusters for search, log analytics and vector search.', { a: 'amazon-opensearch-service', r1: 'search', links: { tools: ['log-query-translator'] } }],
  ['analytics', 'Amazon OpenSearch Serverless', 'OpenSearch collections that scale on their own, with no clusters to size.', { a: 'amazon-opensearch-serverless', icon: 'amazon-opensearch-service' }],
  ['analytics', 'Amazon Redshift', 'A columnar data warehouse for SQL analytics at large scale.', { a: 'amazon-redshift', r1: 'data-warehouse', links: { tools: ['query-cost-estimator'] } }],
  ['analytics', 'Amazon Redshift Serverless', 'Redshift without a cluster to manage: you pay for the compute each query uses.', { a: 'amazon-redshift-serverless', icon: 'amazon-redshift' }],
  ['analytics', 'AWS Quick', 'AWS’s AI workspace for work; its Quick Sight part is the dashboards and BI tool once called QuickSight.', { a: 'amazon-quicksight', r1: 'business-intelligence', src: ['quick'], icon: 'amazon-quick', note: 'Renamed twice: Amazon QuickSight became Amazon Quick Suite in October 2025, then AWS Quick on 9 Nov 2026. The BI part is now AWS Quick Sight.' }],
  ['analytics', 'AWS Clean Rooms', 'Lets companies analyse their combined data without either side seeing the other’s raw records.', { a: 'aws-clean-rooms' }],
  ['analytics', 'AWS Data Exchange', 'A place to find, subscribe to and use third-party data sets in AWS.', { a: 'aws-data-exchange', life: S('28 Feb 2028', 'AWS suggests Data as a Service (DaaS) on AWS Marketplace.') }],
  ['analytics', 'AWS Data Pipeline', 'An older scheduler for moving and transforming data between AWS services.', { a: 'aws-data-pipeline', life: { text: 'Closed to new customers since 25 Jul 2025; existing customers can keep using it. AWS points to AWS Glue, Step Functions or Amazon MWAA instead.', src: ['dataPipeline'] } }],
  ['analytics', 'AWS Entity Resolution', 'Matches and links records about the same person or business across data sets.', { a: 'aws-entity-resolution' }],
  ['analytics', 'AWS Glue', 'Serverless data integration: crawlers, a data catalogue and Spark or Python jobs for ETL.', { a: 'aws-glue', r1: 'etl', note: 'Glue’s Ray jobs are closed to new customers (AWS maintenance list, 31 Mar 2026); Spark and Python shell jobs carry on.' }],
  ['analytics', 'AWS Glue DataBrew', 'A visual tool for cleaning and preparing data without writing code.', { extra: true, src: ['icons'] }],
  ['analytics', 'AWS Lake Formation', 'Sets up a data lake and controls who can see which databases, tables, rows and columns.', { a: 'aws-lake-formation' }],
  ['analytics', 'Amazon Managed Streaming for Apache Kafka (Amazon MSK)', 'Managed Apache Kafka clusters, provisioned or serverless.', { a: 'amazon-managed-streaming', r1: 'managed-kafka' }],
  ['analytics', 'Amazon SageMaker', 'AWS’s unified studio for data, analytics and AI work across its data and machine learning services.', { extra: true, src: ['icons'], note: 'Not the same as Amazon SageMaker AI, which is the machine learning platform (listed under Machine learning and AI).' }],

  // Application integration
  ['integration', 'AWS Step Functions', 'Visual workflows that call AWS services and your own code, with retries and error handling.', { a: 'aws-step-functions', r1: 'workflow-orchestration', links: { tools: ['integration-retry-builder'] } }],
  ['integration', 'Amazon AppFlow', 'Moves data between SaaS apps such as Salesforce and AWS services on a schedule or event.', { a: 'amazon-appflow', r1: 'saas-data-transfer' }],
  ['integration', 'AWS B2B Data Interchange', 'Turns EDI documents from trading partners (X12 and others) into JSON or XML and back.', { a: 'aws-b2b-data-interchange' }],
  ['integration', 'Amazon EventBridge', 'An event bus and scheduler that routes events from AWS, SaaS and your apps to targets.', { a: 'amazon-eventbridge', r1: 'event-routing' }],
  ['integration', 'Amazon Managed Workflows for Apache Airflow (MWAA)', 'Managed Apache Airflow for scheduling and running data workflows.', { a: 'amazon-mwaa', r1: 'managed-airflow' }],
  ['integration', 'Amazon MQ', 'Managed ActiveMQ and RabbitMQ brokers for apps that speak those protocols.', { a: 'amazon-mq', r1: 'message-broker' }],
  ['integration', 'Amazon Simple Notification Service (SNS)', 'Publish once and fan messages out to queues, functions, HTTP endpoints, email, SMS and mobile push.', { a: 'amazon-sns', r1: 'pub-sub', note: 'SNS Message Data Protection is closed to new customers (AWS maintenance list, 31 Mar 2026).' }],
  ['integration', 'Amazon Simple Queue Service (SQS)', 'Managed message queues, standard or FIFO, to decouple parts of an app.', { a: 'amazon-sqs', r1: 'message-queue', links: { tools: ['integration-retry-builder'] } }],
  ['integration', 'Amazon Simple Workflow Service (SWF)', 'An older service for coordinating long-running tasks; most new designs use Step Functions.', { a: 'amazon-swf', icon: false }],

  // Blockchain
  ['blockchain', 'Amazon Managed Blockchain', 'Managed Hyperledger Fabric networks and access to public blockchains such as Ethereum.', { life: S('29 Sep 2027', 'AWS suggests self-managed nodes, a third-party node provider, or Fabric run yourself on EC2 or EKS.') }],

  // Business applications
  ['business', 'AWS AppFabric', 'Connects SaaS apps such as Microsoft 365 and Slack to pull their audit logs into one place.', { a: 'aws-appfabric' }],
  ['business', 'Amazon Chime', 'AWS’s meetings and chat app.', { a: 'amazon-chime', life: X('20 Feb 2026') }],
  ['business', 'Amazon Chime SDK', 'Building blocks for adding voice, video and messaging to your own apps.', { a: 'amazon-chime-sdk', note: 'Several Chime SDK features are winding down: SIP media applications are closed to new customers, and calling name (CNAM) on Voice Connector ends on 15 Jan 2028 (AWS lifecycle pages).' }],
  ['business', 'Amazon Connect Customer', 'A cloud contact centre: phone, chat, routing, agent desktop and AI agents.', { a: 'amazon-connect', r1: 'contact-centre', icon: 'amazon-connect', note: 'Renamed in 2026: “Amazon Connect” is now a family of products, and the original contact centre is Amazon Connect Customer.' }],
  ['business', 'Amazon Pinpoint', 'Targeted email, SMS and push campaigns.', { a: 'amazon-pinpoint', life: X('30 Oct 2026') }],
  ['business', 'Amazon Simple Email Service (SES)', 'Sends and receives email at scale, with DKIM, dedicated IPs and deliverability tools.', { a: 'amazon-ses', r1: 'email-sending', links: { tools: ['email-auth-record-generator', 'mail-flow-troubleshooter'] } }],
  ['business', 'Amazon WorkDocs', 'AWS’s document storage and sharing service.', { a: 'amazon-workdocs', life: X('25 Apr 2025') }],
  ['business', 'Amazon WorkMail', 'Managed business email and calendars that work with Outlook.', { a: 'amazon-workmail', life: S('31 Mar 2027', 'AWS suggests a third-party email provider.') }],
  ['business', 'AWS End User Messaging', 'Sends SMS, voice, WhatsApp and push messages to customers from your apps.', { extra: true, src: ['icons'] }],
  ['business', 'AWS Supply Chain', 'Brings supply chain data together with insights, planning and collaboration.', { extra: true, src: ['icons'] }],
  ['business', 'AWS Wickr', 'End-to-end encrypted messaging and calling with retention controls for organisations.', { extra: true, src: ['icons'] }],

  // Cloud financial management
  ['cost', 'AWS Billing Conductor', 'Builds custom pro forma bills, for resellers and chargeback inside a business.', { a: 'aws-billing-conductor' }],
  ['cost', 'AWS Cost Explorer', 'Charts and filters your AWS spend and usage over time, with forecasts.', { a: 'aws-cost-explorer', r1: 'cost-management', links: { tools: ['cloud-cost-explorer'] } }],
  ['cost', 'AWS Budgets', 'Sets cost or usage budgets and alerts or acts when you go over.', { a: 'aws-budgets' }],
  ['cost', 'AWS Cost and Usage Report', 'The most detailed billing data, delivered to S3 (CUR 2.0 and FOCUS formats).', { a: 'aws-cost-usage', links: { tools: ['cloud-cost-explorer'] }, note: 'The older AWS Usage Report is closed to new customers (AWS maintenance list, 7 Oct 2025).' }],
  ['cost', 'Reserved Instance (RI) reporting', 'Shows how well your Reserved Instances are used and how much they cover.', { a: 'reserved-instance', icon: 'reserved-instance-reporting' }],
  ['cost', 'Savings Plans', 'A commitment to an hourly spend for one or three years in return for lower rates.', { a: 'savings-plans', links: { tools: ['reservation-breakeven'] } }],

  // Compute
  ['compute', 'Amazon EC2', 'Virtual servers in hundreds of sizes, with GPU, Arm and bare-metal options.', { a: 'amazon-ec2', r1: 'virtual-machines', links: { tools: ['vm-size-converter', 'vm-rightsizing-calculator'], guides: ['aws-ec2-session-manager'] } }],
  ['compute', 'Amazon EC2 Auto Scaling', 'Adds and removes EC2 instances to match demand, and replaces unhealthy ones.', { a: 'auto-scaling', r1: 'autoscaling' }],
  ['compute', 'Amazon EC2 Image Builder', 'Builds, tests and shares patched machine and container images on a schedule.', { a: 'ec2-image-builder' }],
  ['compute', 'Amazon Lightsail', 'Simple virtual servers, databases and storage at a fixed monthly price.', { a: 'amazon-lightsail-compute', r1: 'simple-vps' }],
  ['compute', 'Amazon Linux 2023', 'AWS’s own Linux distribution for EC2, supported and patched by AWS.', { a: 'amazon-linux-2023', icon: false }],
  ['compute', 'AWS App Runner', 'Runs a web app or API from source code or a container image, without managing servers.', { a: 'aws-app-runner', r1: 'serverless-containers', life: M('31 Mar 2026') }],
  ['compute', 'AWS Batch', 'Queues and runs batch jobs on EC2, Fargate or EKS, sizing the compute for you.', { a: 'aws-batch', r1: 'batch' }],
  ['compute', 'AWS Elastic Beanstalk', 'Deploys a web app and runs the servers, load balancer and scaling for you.', { a: 'aws-elastic-beanstalk', r1: 'web-app-platform' }],
  ['compute', 'AWS Fargate', 'Runs containers for ECS or EKS without servers to manage.', { a: 'aws-fargate', r1: 'kubernetes-hands-off' }],
  ['compute', 'AWS Lambda', 'Runs your code in response to events, paying only for the time it runs.', { a: 'aws-lambda', r1: 'functions' }],
  ['compute', 'AWS Serverless Application Repository', 'Find and deploy ready-made serverless applications.', { a: 'aws-serverlessrepo' }],
  ['compute', 'AWS Outposts', 'AWS-built racks and servers in your own data centre, run as part of an AWS Region.', { a: 'aws-outposts', r1: 'hybrid-infrastructure', icon: 'aws-outposts-family' }],
  ['compute', 'AWS Wavelength', 'AWS compute inside telecom 5G networks for very low latency to mobile devices.', { a: 'aws-wavelength' }],
  ['compute', 'VMware Cloud on AWS', 'VMware’s own cloud service, run by Broadcom on AWS hardware.', { a: 'vmware', icon: false, note: 'Sold by Broadcom, not AWS. AWS’s own VMware service is Amazon Elastic VMware Service.' }],
  ['compute', 'Amazon Elastic VMware Service (Amazon EVS)', 'Runs VMware Cloud Foundation on EC2 bare metal in your own VPC.', { extra: true, src: ['icons'], r1: 'vmware', links: { tools: ['vmware-exit-calculator'] } }],
  ['compute', 'Amazon DCV', 'A remote display protocol for streaming desktops and graphics-heavy apps securely.', { extra: true, src: ['icons'] }],
  ['compute', 'AWS Local Zones', 'AWS compute and storage in big cities, closer to users than the nearest Region.', { extra: true, src: ['icons'] }],
  ['compute', 'AWS Nitro Enclaves', 'Isolated environments inside an EC2 instance for handling very sensitive data.', { extra: true, src: ['icons'], r1: 'confidential-computing' }],
  ['compute', 'AWS ParallelCluster', 'An open-source tool for building HPC clusters with Slurm on AWS.', { extra: true, src: ['icons'], r1: 'hpc-clusters', icon: 'aws-parallel-cluster' }],
  ['compute', 'AWS Parallel Computing Service', 'Managed Slurm clusters for HPC, without running the scheduler yourself.', { extra: true, src: ['icons'] }],
  ['compute', 'Bottlerocket', 'A minimal Linux built only to run containers, with atomic updates.', { extra: true, src: ['icons'], r1: 'container-os' }],
  ['compute', 'Elastic Fabric Adapter', 'A network interface for EC2 that speeds up tightly coupled HPC and machine learning jobs.', { extra: true, src: ['icons'] }],

  // Customer enablement
  ['enablement', 'AWS Managed Services (AMS)', 'AWS runs your AWS infrastructure day to day: patching, backup, monitoring and changes.', { note: 'AMS Advanced is retiring on 30 Jun 2027 (AWS sunset list); AWS suggests AMS Accelerate, a support plan or a partner instead.', src: ['sunset'] }],
  ['enablement', 'AWS re:Post Private', 'A private question-and-answer site for your organisation, seeded with AWS knowledge.', { life: S('30 Jun 2027', 'AWS suggests Stack Overflow for Teams (now Stack Internal) for private Q&A.'), icon: 'aws-repost-private' }],
  ['enablement', 'AWS IQ', 'A marketplace for hiring AWS-certified freelancers.', { extra: true, life: X('20 May 2026') }],

  // Containers
  ['containers', 'Amazon Elastic Container Registry (ECR)', 'Private container image registry with scanning and replication.', { a: 'amazon-elastic-container-registry', r1: 'container-registry', links: { tools: ['dockerfile-generator'] } }],
  ['containers', 'Amazon Elastic Container Service (ECS)', 'AWS’s own container orchestrator, on EC2 or Fargate.', { a: 'amazon-elastic-container-service', r1: 'container-orchestration' }],
  ['containers', 'Amazon Elastic Kubernetes Service (EKS)', 'Managed Kubernetes control plane, with managed or automatic nodes.', { a: 'amazon-eks', r1: 'kubernetes', links: { tools: ['kubernetes-yaml-generator', 'k8s-cost-estimator'] } }],
  ['containers', 'AWS App2Container', 'A command-line tool that containerises existing .NET and Java apps.', { a: 'aws-app2container', r1: 'container-migration', icon: false }],
  ['containers', 'Red Hat OpenShift Service on AWS (ROSA)', 'Managed OpenShift, run jointly by Red Hat and AWS.', { a: 'red-hat-openshift-service-on-aws', icon: 'red-hat-openshift-service-on-aws' }],
  ['containers', 'Amazon ECS Anywhere', 'Runs ECS tasks on your own servers, managed from AWS.', { extra: true, src: ['icons'], r1: 'hybrid-kubernetes' }],
  ['containers', 'Amazon EKS Anywhere', 'Runs EKS-compatible Kubernetes clusters on your own infrastructure.', { extra: true, src: ['icons'], r1: 'hybrid-kubernetes' }],
  ['containers', 'Amazon EKS Distro', 'The same Kubernetes distribution EKS uses, for you to run anywhere.', { extra: true, src: ['icons'] }],

  // Databases
  ['databases', 'Amazon Aurora', 'MySQL- and PostgreSQL-compatible database built for the cloud, provisioned or serverless.', { a: 'amazon-aurora', r1: 'cloud-native-postgresql' }],
  ['databases', 'Amazon DynamoDB', 'Serverless key-value and document database with single-digit millisecond reads.', { a: 'amazon-dynamodb', r1: 'key-value-document' }],
  ['databases', 'Amazon ElastiCache', 'Managed Valkey, Redis OSS and Memcached caches.', { a: 'amazon-elasticache', r1: 'in-memory-cache' }],
  ['databases', 'Amazon Keyspaces (for Apache Cassandra)', 'Serverless Cassandra-compatible tables.', { a: 'amazon-keyspaces', r1: 'cassandra' }],
  ['databases', 'Amazon MemoryDB', 'A durable in-memory database compatible with Valkey and Redis OSS.', { a: 'amazon-memorydb-for-redis' }],
  ['databases', 'Amazon Neptune', 'Graph database for property graphs and RDF, plus Neptune Analytics.', { a: 'amazon-neptune', r1: 'graph' }],
  ['databases', 'Amazon Relational Database Service (RDS)', 'Managed MySQL, PostgreSQL, MariaDB, Oracle, SQL Server and Db2.', { a: 'amazon-rds', r1: 'managed-relational', icon: 'amazon-rds', note: 'RDS Custom for Oracle is retiring on 31 Mar 2027 (AWS sunset list); standard RDS for Oracle carries on.' }],
  ['databases', 'Amazon RDS for Db2', 'Managed IBM Db2 databases on RDS.', { a: 'amazon-rds-db2', icon: 'amazon-rds' }],
  ['databases', 'Amazon RDS on VMware', 'RDS-managed databases on your own vSphere.', { a: 'amazon-rds-vmware', icon: false, life: X('1 May 2022') }],
  ['databases', 'Amazon Timestream', 'Time-series databases, now mainly Timestream for InfluxDB.', { a: 'amazon-timestream', r1: 'time-series', note: 'Timestream for LiveAnalytics is closed to new customers (AWS maintenance list, 20 Jun 2025); AWS points to Timestream for InfluxDB.' }],
  ['databases', 'Amazon DocumentDB (with MongoDB compatibility)', 'Managed document database that works with MongoDB drivers.', { a: 'amazon-documentdb', r1: 'mongodb-compatible' }],
  ['databases', 'Amazon Lightsail managed databases', 'Simple MySQL and PostgreSQL databases at a fixed Lightsail price.', { a: 'amazon-lightsail-database', icon: 'amazon-lightsail' }],
  ['databases', 'AWS Database Migration Service (DMS)', 'Moves databases to AWS with ongoing replication, plus schema conversion.', { a: 'aws-database-migration-service', r1: 'database-migration', icon: 'aws-database-migration-service', note: 'DMS Fleet Advisor was shut down on 20 May 2026 (AWS full shutdown list).' }],
  ['databases', 'Oracle Database@AWS', 'Oracle Exadata and Autonomous Database run by Oracle inside AWS data centres.', { extra: true, src: ['icons'], r1: 'oracle-database', icon: 'oracle-database-at-aws' }],

  // Developer tools
  ['devtools', 'AWS Infrastructure Composer', 'A visual designer for serverless and CloudFormation templates.', { a: 'aws-application-composer', life: S('7 Dec 2026', 'Visual authoring carries on inside the AWS Toolkit for VS Code.') }],
  ['devtools', 'AWS Cloud9', 'A cloud-based IDE in the browser.', { a: 'aws-cloud9', r1: 'cloud-dev-environment', life: M('25 Jul 2024', 'AWS points to the IDE toolkits or AWS CloudShell.') }],
  ['devtools', 'AWS CloudShell', 'A browser shell already signed in to your account, with the AWS CLI installed.', { a: 'aws-cloudshell', r1: 'cloud-shell' }],
  ['devtools', 'AWS CodeArtifact', 'A private package repository for npm, PyPI, Maven, NuGet and more.', { a: 'aws-codeartifact' }],
  ['devtools', 'AWS CodeBuild', 'Runs builds and tests in managed containers, billed by the minute.', { a: 'aws-codebuild', r1: 'ci-cd', links: { tools: ['cicd-pipeline-generator'] } }],
  ['devtools', 'Amazon CodeCatalyst', 'An all-in-one software development service: repos, issues, workflows and environments.', { a: 'amazon-codecatalyst', life: M('7 Nov 2025') }],
  ['devtools', 'AWS CodeCommit', 'Private Git repositories hosted in AWS.', { a: 'aws-codecommit', r1: 'git-hosting', src: ['codeCommit'], note: 'Closed to new customers in July 2024, then opened to new customers again on 25 Nov 2025 (CodeCommit document history).' }],
  ['devtools', 'AWS CodeDeploy', 'Automates deployments to EC2, on-premises servers, Lambda and ECS.', { a: 'aws-codedeploy', r1: 'ci-cd' }],
  ['devtools', 'AWS CodePipeline', 'A release pipeline that chains source, build, test and deploy stages.', { a: 'aws-codepipeline', r1: 'ci-cd', links: { tools: ['cicd-pipeline-generator'] } }],
  ['devtools', 'Amazon Corretto', 'A free, long-term supported build of OpenJDK from AWS.', { a: 'amazon-corretto' }],
  ['devtools', 'AWS Fault Injection Service', 'Runs controlled chaos experiments, such as stopping instances, to test resilience.', { a: 'aws-fault-injection-simulator' }],
  ['devtools', 'Amazon Q Developer', 'AWS’s generative AI assistant for building on and operating AWS.', { a: 'amazon-q-developer', icon: 'amazon-q', note: 'Its IDE plugins are retiring on 30 Apr 2027 (AWS sunset list); AWS suggests Kiro.' }],
  ['devtools', 'AWS X-Ray', 'Traces requests through distributed apps to find slow or failing parts.', { a: 'aws-x-ray', r1: 'tracing-apm' }],
  ['devtools', 'AWS Cloud Development Kit (CDK)', 'Define infrastructure in TypeScript, Python, Java, C# or Go and deploy it through CloudFormation.', { extra: true, src: ['icons'], r1: 'infrastructure-as-code', links: { tools: ['iac-snippet-generator'] } }],
  ['devtools', 'AWS Command Line Interface (CLI)', 'One command-line tool for every AWS service.', { extra: true, src: ['icons'], r1: 'cli-sdks', links: { tools: ['powershell-bash-translator'] } }],
  ['devtools', 'AWS Cloud Control API', 'One consistent create, read, update, delete and list API for AWS resources.', { extra: true, src: ['icons'] }],

  // End user computing
  ['euc', 'Amazon WorkSpaces', 'Cloud Windows and Linux desktops, with Personal and Core options.', { r1: 'virtual-desktops', note: 'Two parts are retiring (AWS sunset list): the PCoIP protocol on 31 Oct 2027 (AWS suggests Amazon DCV) and WorkSpaces Pools on 31 Dec 2027 (AWS suggests WorkSpaces Applications).' }],
  ['euc', 'Amazon WorkSpaces Applications', 'Streams desktop applications to a browser, formerly Amazon AppStream 2.0.', { r1: 'virtual-desktops', icon: false }],
  ['euc', 'Amazon WorkSpaces Core', 'WorkSpaces infrastructure for partners’ virtual desktop software.', { icon: false }],
  ['euc', 'Amazon WorkSpaces Thin Client', 'An AWS-sold thin client device for WorkSpaces and other virtual desktops.', { icon: false, life: S('31 Mar 2027', 'AWS suggests partner thin clients that support WorkSpaces.') }],
  ['euc', 'Amazon WorkSpaces Secure Browser', 'A managed browser streamed from AWS for reaching internal sites safely.', { icon: false, life: M('29 Sep 2026') }],

  // Front-end web and mobile
  ['frontend', 'AWS Amplify', 'Build and host full-stack web and mobile apps, with sign-in, data and storage.', { a: 'aws-amplify', r1: 'static-hosting' }],
  ['frontend', 'AWS AppSync', 'Managed GraphQL and Pub/Sub APIs that connect apps to data sources.', { a: 'aws-appsync', icon: 'aws-appsync' }],
  ['frontend', 'AWS Device Farm', 'Tests apps on real phones and tablets and on desktop browsers in AWS.', { a: 'aws-device-farm' }],
  ['frontend', 'Amazon Location Service', 'Maps, places search, routes and geofencing for apps.', { a: 'amazon-location-service' }],

  // Game tech
  ['games', 'Amazon GameLift Servers', 'Hosts and scales dedicated multiplayer game servers.', {}],
  ['games', 'Amazon GameLift Streams', 'Streams games and 3D apps to a browser at up to 1080p and 60 frames a second.', { extra: true, src: ['icons'] }],

  // IoT
  ['iot', 'AWS IoT Analytics', 'Analytics for IoT data.', { a: 'aws-iot-analytics', icon: false, life: X('15 Dec 2025') }],
  ['iot', 'AWS IoT Button', 'A programmable button for simple IoT triggers (AWS IoT 1-Click).', { a: 'aws-iot-button', icon: false, life: X('29 Jan 2025') }],
  ['iot', 'AWS IoT Core', 'Connects devices securely over MQTT and routes their messages to AWS services.', { a: 'aws-iot-core', r1: 'iot-hub' }],
  ['iot', 'AWS IoT Device Defender', 'Audits device configurations and watches for unusual device behaviour.', { a: 'aws-iot-defender', note: 'Its Detect feature is closed to new customers (AWS maintenance list, 30 Jun 2026).' }],
  ['iot', 'AWS IoT Device Management', 'Registers, organises, updates and monitors fleets of devices.', { a: 'aws-iot-management' }],
  ['iot', 'AWS IoT Events', 'Detects and responds to events from IoT sensors.', { a: 'aws-iot-events', life: X('20 May 2026') }],
  ['iot', 'AWS IoT ExpressLink', 'Connectivity modules from partners that make it simpler to connect devices to AWS.', { a: 'aws-iot-expresslink' }],
  ['iot', 'AWS IoT FleetWise', 'Collects and sends vehicle data to the cloud.', { a: 'aws-iot-fleetwise', life: M('31 Mar 2026') }],
  ['iot', 'AWS IoT Greengrass', 'Runs AWS-managed software and your code on edge devices, working offline.', { a: 'aws-greengrass', r1: 'iot-edge', note: 'Greengrass V1 was shut down on 7 Oct 2026 (AWS full shutdown list); V2 carries on.' }],
  ['iot', 'AWS IoT SiteWise', 'Collects and models data from industrial equipment.', { a: 'aws-iot-sitewise', note: 'SiteWise Monitor and the Edge data processing pack are closed to new customers (AWS maintenance list, 7 Oct 2025).' }],
  ['iot', 'AWS IoT TwinMaker', 'Builds digital twins of real-world systems from existing data.', { a: 'aws-iot-twinmaker', r1: 'digital-twins' }],
  ['iot', 'AWS Partner Device Catalog', 'A catalogue of hardware qualified to work with AWS IoT.', { a: 'aws-devices', icon: false }],
  ['iot', 'FreeRTOS', 'An open-source real-time operating system for microcontrollers, with AWS libraries.', { a: 'amazon-free-rtos' }],

  // Machine learning and AI
  ['ai', 'Amazon Augmented AI (A2I)', 'Adds human review steps to machine learning predictions.', { a: 'amazon-augmented-ai', icon: 'amazon-augmented-ai-a2i', life: M('30 Jun 2026') }],
  ['ai', 'Amazon Bedrock', 'One API for foundation models from Amazon and others, with agents, guardrails and knowledge bases.', { a: 'amazon-bedrock', r1: 'generative-ai-platform', links: { tools: ['llm-cost-estimator', 'token-counter', 'tool-schema-builder'] }, note: 'Bedrock Agents Classic is closed to new customers (AWS maintenance list, 30 Jun 2026).' }],
  ['ai', 'Amazon CodeGuru', 'Machine learning code reviews and application performance profiling.', { a: 'amazon-codeguru', note: 'CodeGuru Reviewer is closed to new customers (AWS maintenance list, 7 Oct 2025).' }],
  ['ai', 'Amazon Comprehend', 'Finds entities, key phrases, sentiment and personal data in text.', { a: 'amazon-comprehend', r1: 'language-analysis', note: 'Topic modelling, event detection and prompt safety classification are closed to new customers (AWS maintenance list, 31 Mar 2026).' }],
  ['ai', 'Amazon DevOps Guru', 'Machine learning that spots unusual application behaviour and suggests fixes.', { a: 'amazon-devops-guru', life: S('29 Sep 2027', 'AWS suggests Amazon CloudWatch for anomaly detection and AWS Ops Agent for investigations.') }],
  ['ai', 'Amazon Forecast', 'Time-series forecasting with machine learning.', { a: 'amazon-forecast', life: M('29 Jul 2024', 'AWS points to SageMaker Canvas.') }],
  ['ai', 'Amazon Fraud Detector', 'Scores online events such as sign-ups and payments for fraud risk.', { a: 'fraud-detector', life: M('7 Oct 2025') }],
  ['ai', 'Amazon Comprehend Medical', 'Pulls medical conditions, medications and other health data out of clinical text.', { a: 'amazon-comprehend-medical' }],
  ['ai', 'Amazon Kendra', 'Enterprise search across documents and sites, ranked by machine learning.', { a: 'amazon-kendra', life: M('30 Jun 2026') }],
  ['ai', 'Amazon Lex', 'Builds chat and voice bots that understand intents.', { a: 'amazon-lex', r1: 'conversational-ai' }],
  ['ai', 'Amazon Lookout for Equipment', 'Predicts equipment failures from sensor data.', { a: 'amazon-lookout-equipment', life: X('7 Oct 2026') }],
  ['ai', 'Amazon Lookout for Metrics', 'Detects anomalies in business metrics.', { a: 'amazon-lookout-metrics', icon: false, life: X('10 Oct 2025') }],
  ['ai', 'Amazon Lookout for Vision', 'Spots defects in product images.', { a: 'amazon-lookout-vision', life: X('31 Oct 2025') }],
  ['ai', 'Amazon Monitron', 'Sensors and a service for predicting equipment failure.', { a: 'amazon-monitron', life: M('31 Oct 2024') }],
  ['ai', 'Amazon PartyRock', 'A free playground for building small generative AI apps.', { a: 'amazon-partyrock', icon: false }],
  ['ai', 'Amazon Personalize', 'Builds product and content recommendations from your users’ behaviour.', { a: 'amazon-personalize' }],
  ['ai', 'Amazon Polly', 'Turns text into natural-sounding speech.', { a: 'amazon-polly', r1: 'text-to-speech' }],
  ['ai', 'Amazon Q', 'AWS’s family of generative AI assistants for developers and businesses.', { a: 'amazon-q', note: 'Amazon Q Business is closed to new customers (AWS maintenance list, 30 Jun 2026).' }],
  ['ai', 'Amazon Rekognition', 'Finds objects, faces, text and unsafe content in images and video.', { a: 'amazon-rekognition', r1: 'image-analysis', note: 'Streaming events and batch image content moderation are closed to new customers (AWS maintenance list, 31 Mar 2026).' }],
  ['ai', 'Amazon SageMaker AI', 'Builds, trains, tunes and deploys machine learning models.', { a: 'amazon-sagemaker', r1: 'ml-platform', links: { tools: ['llm-vram-calculator'] }, note: 'Several SageMaker AI features are closed to new customers or retiring, including Clarify, Debugger, Ground Truth, Model Monitor and Studio Lab; Profiler retires on 30 Jun 2027 (AWS lifecycle pages).' }],
  ['ai', 'Amazon Textract', 'Pulls text, tables and form fields out of scanned documents.', { a: 'amazon-textract', r1: 'document-processing' }],
  ['ai', 'Amazon Transcribe', 'Turns speech into text, live or from recordings.', { a: 'amazon-transcribe', r1: 'speech-to-text' }],
  ['ai', 'Amazon Translate', 'Machine translation between dozens of languages.', { a: 'amazon-translate', r1: 'translation' }],
  ['ai', 'AWS DeepComposer', 'A musical keyboard for learning generative AI.', { a: 'aws-deepcomposer', icon: false, life: X('17 Sep 2025') }],
  ['ai', 'AWS DeepRacer', 'Teaches reinforcement learning by training a model car to race.', { a: 'aws-deepracer' }],
  ['ai', 'AWS HealthLake', 'Stores, transforms and queries health data in FHIR format.', { a: 'healthlake' }],
  ['ai', 'AWS HealthScribe', 'Turns patient-clinician conversations into transcripts and draft clinical notes.', { a: 'aws-healthscribe' }],
  ['ai', 'AWS Panorama', 'Ran computer vision on cameras at the edge.', { a: 'aws-panorama', life: X('20 May 2026') }],
  ['ai', 'Kiro', 'AWS’s agentic IDE that plans and writes code from specs.', { a: 'kiro', r1: 'ai-coding-assistant', icon: false }],
  ['ai', 'Amazon Bedrock AgentCore', 'Runs, secures and monitors AI agents built with any framework or model.', { extra: true, src: ['icons'] }],
  ['ai', 'Amazon Nova', 'Amazon’s own foundation models, available through Bedrock.', { extra: true, src: ['icons'] }],
  ['ai', 'AWS HealthImaging', 'Stores and serves medical images (DICOM) at scale.', { extra: true, src: ['icons'] }],
  ['ai', 'AWS HealthOmics', 'Stores and analyses genomic and other omics data.', { extra: true, src: ['icons'], note: 'Its variant and annotation stores are closed to new customers (AWS maintenance list, 7 Nov 2025).' }],
  ['ai', 'AWS Neuron', 'The SDK for running models on AWS Trainium and Inferentia chips.', { extra: true, src: ['icons'] }],
  ['ai', 'AWS Deep Learning AMIs', 'Machine images with deep learning frameworks and GPU drivers ready to go.', { extra: true, src: ['icons'] }],
  ['ai', 'AWS Deep Learning Containers', 'Container images with deep learning frameworks, tested on AWS.', { extra: true, src: ['icons'] }],

  // Management and governance
  ['management', 'AWS Auto Scaling', 'One place to set scaling plans across several resource types.', { a: 'aws-auto-scaling' }],
  ['management', 'AWS CloudFormation', 'Templates that create and update AWS resources as one stack.', { a: 'aws-cloudformation', r1: 'infrastructure-as-code', links: { tools: ['iac-snippet-generator'], guides: ['terraform-s3-remote-state'] } }],
  ['management', 'AWS CloudTrail', 'Records the API calls made in your accounts for audit and investigation.', { a: 'aws-cloudtrail', r1: 'audit-logging', note: 'CloudTrail Lake is closed to new customers (AWS maintenance list, 31 Mar 2026); trails and event history carry on.' }],
  ['management', 'Amazon CloudWatch', 'Metrics, logs, alarms, dashboards and application monitoring.', { a: 'amazon-cloudwatch', r1: 'monitoring', links: { tools: ['alert-rule-builder', 'log-query-translator'] } }],
  ['management', 'AWS Compute Optimizer', 'Recommends better sizes for EC2, EBS, Lambda and other resources from their usage.', { a: 'aws-compute-optimizer', links: { tools: ['vm-rightsizing-calculator'] } }],
  ['management', 'AWS Console Mobile Application', 'Check resources and alarms from a phone.', { a: 'aws-console-mobile', r1: 'mobile-console-app' }],
  ['management', 'AWS Control Tower', 'Sets up and governs a multi-account landing zone with guardrails.', { a: 'aws-control-tower', links: { guides: ['aws-new-account-lockdown'] } }],
  ['management', 'AWS Config', 'Records resource configuration over time and checks it against rules.', { a: 'aws-config', r1: 'policy-compliance' }],
  ['management', 'AWS Health', 'Tells you about AWS events and scheduled changes that affect your resources.', { a: 'aws-personal-health-dashboard', r1: 'service-health', icon: 'aws-health-dashboard' }],
  ['management', 'AWS Launch Wizard', 'Guided deployments of SAP, SQL Server, Active Directory and other software.', { a: 'aws-launch-wizard' }],
  ['management', 'AWS License Manager', 'Tracks software licences such as Windows Server and SQL Server and enforces limits.', { a: 'aws-license' }],
  ['management', 'Amazon Managed Grafana', 'Managed Grafana workspaces for dashboards.', { a: 'amazon-managed-grafana', r1: 'managed-grafana' }],
  ['management', 'Amazon Managed Service for Prometheus', 'Prometheus-compatible metrics storage without running Prometheus servers.', { a: 'amazon-managed-prometheus' }],
  ['management', 'AWS Organizations', 'Groups accounts, applies policies and consolidates billing.', { a: 'aws-organizations', r1: 'org-hierarchy', links: { guides: ['aws-new-account-lockdown'] } }],
  ['management', 'AWS OpsWorks', 'Managed Chef and Puppet.', { a: 'aws-opsworks', icon: false, life: X('1 May 2024') }],
  ['management', 'AWS Proton', 'Self-service templates for platform teams to deploy infrastructure and services.', { a: 'aws-proton', life: X('7 Oct 2026') }],
  ['management', 'Amazon Q Developer in chat applications', 'Get AWS alerts and run commands from Slack and Microsoft Teams (formerly AWS Chatbot).', { a: 'aws-chatbot', icon: 'aws-chatbot' }],
  ['management', 'AWS Service Catalog', 'Approved products that teams can launch themselves, with controls.', { a: 'aws-service-catalog', r1: 'service-catalog', note: 'Its AppRegistry feature is closed to new customers (AWS maintenance list, 30 Jun 2026).' }],
  ['management', 'AWS Systems Manager', 'Patching, Session Manager, Run Command, Parameter Store and other operations tools in one place.', { a: 'aws-systems-manager', r1: 'patch-management', links: { guides: ['aws-ec2-session-manager'] }, note: 'Change Manager, Incident Manager and Application Manager are closed to new customers (AWS maintenance list).' }],
  ['management', 'AWS Trusted Advisor', 'Checks your accounts against cost, security, resilience and limits best practices.', { a: 'aws-trusted-advisor', r1: 'best-practice-advisor' }],
  ['management', 'AWS User Notifications', 'One place to set up and see notifications from AWS services.', { a: 'aws-user-notifications' }],
  ['management', 'AWS Well-Architected Tool', 'Reviews a workload against the Well-Architected Framework and tracks fixes.', { a: 'aws-well-architected', icon: 'aws-well-architected-tool' }],
  ['management', 'AWS AppConfig', 'Feature flags and configuration rolled out safely, with automatic rollback.', { extra: true, src: ['icons'], r1: 'app-configuration' }],
  ['management', 'AWS Application Auto Scaling', 'Scaling for ECS, DynamoDB, Aurora, Lambda concurrency and other non-EC2 resources.', { extra: true, src: ['icons'] }],
  ['management', 'AWS Distro for OpenTelemetry', 'AWS’s supported build of OpenTelemetry for sending traces and metrics.', { extra: true, src: ['icons'] }],
  ['management', 'AWS Resilience Hub', 'Assesses an application’s resilience against recovery targets and suggests fixes.', { extra: true, src: ['icons'] }],
  ['management', 'AWS Resource Explorer', 'Searches for resources across Regions and accounts.', { extra: true, src: ['icons'] }],
  ['management', 'AWS Telco Network Builder', 'Deploys and manages telecom network functions on AWS.', { extra: true, src: ['icons'] }],
  ['management', 'AWS Backint Agent', 'Backs up SAP HANA and SAP ASE databases straight to Amazon S3.', { extra: true, src: ['icons'], note: 'The SAP ASE version is retiring on 29 Sep 2027 (AWS sunset list); AWS recommends SAP ASE’s own backup to Amazon S3.' }],
  ['management', 'AWS Ops Agent', 'An AI agent that investigates incidents, finds root causes and suggests ways to prevent them (formerly AWS DevOps Agent).', { extra: true, src: ['opsAgent'], icon: 'aws-devops-agent' }],
  ['management', 'AWS Service Management Connector', 'Connects ServiceNow and Jira Service Management to AWS.', { extra: true, src: ['icons'], life: S('31 Mar 2027', 'AWS suggests partner solutions, the AWS SDKs, or Security Hub’s built-in Jira and ServiceNow integrations.') }],

  // Media
  ['media', 'Amazon Elastic Transcoder', 'Converted media files into formats for playback.', { a: 'amazon-elastic-transcoder', icon: false, life: X('13 Nov 2025') }],
  ['media', 'Amazon Interactive Video Service (IVS)', 'Low-latency live streaming and real-time video for apps.', { a: 'amazon-interactive-video-service', icon: 'amazon-interactive-video-service' }],
  ['media', 'Amazon Nimble Studio', 'Cloud studios for visual effects and animation.', { a: 'amazon-nimble-studio', icon: false, life: X('30 Jun 2024') }],
  ['media', 'AWS Elemental Appliances and Software', 'On-premises video encoding hardware and software.', { a: 'aws-elemental-appliances-software', icon: 'aws-elemental-appliances-and-software' }],
  ['media', 'AWS Elemental MediaConnect', 'Moves live video into, around and out of AWS reliably.', { a: 'aws-media-connect' }],
  ['media', 'AWS Elemental MediaConvert', 'File-based video transcoding for broadcast and streaming.', { a: 'aws-media-convert', r1: 'video-transcoding' }],
  ['media', 'AWS Elemental MediaLive', 'Live video encoding for broadcast and streaming.', { a: 'aws-media-live', r1: 'live-video' }],
  ['media', 'AWS Elemental MediaPackage', 'Prepares and protects video for delivery to many device types.', { a: 'aws-media-package' }],
  ['media', 'AWS Elemental MediaStore', 'A media-optimised storage service.', { a: 'aws-media-store', life: X('12 Nov 2025') }],
  ['media', 'AWS Elemental MediaTailor', 'Inserts personalised ads into video streams server-side.', { a: 'aws-media-tailor' }],
  ['media', 'AWS Deadline Cloud', 'Managed render farms for film, TV and games.', { extra: true, src: ['icons'], note: 'The older AWS Thinkbox Deadline 10 is closed to new customers (AWS maintenance list, 7 Nov 2025).' }],

  // Migration and transfer
  ['migration', 'AWS Application Discovery Service', 'Collects server inventory and usage from your data centre to plan a migration.', { a: 'aws-application-discovery-service', life: M('7 Oct 2025') }],
  ['migration', 'AWS Transform MGN', 'Replicates servers block by block and cuts them over to EC2 (formerly AWS Application Migration Service).', { a: 'aws-mgn', r1: 'server-migration', src: ['mgn'], icon: 'aws-application-migration-service', note: 'Its agentless replication feature is retiring on 15 Dec 2027 (AWS sunset list); agent-based replication carries on.' }],
  ['migration', 'AWS Mainframe Modernization', 'Moves mainframe workloads to AWS by refactoring or replatforming.', { a: 'aws-mainframe-modernization', note: 'Its managed runtime and self-managed experiences are closed to new customers (AWS maintenance list).' }],
  ['migration', 'AWS Migration Hub', 'Tracked migration progress across tools in one place.', { a: 'aws-migration-hub', icon: false, life: M('7 Nov 2025') }],
  ['migration', 'AWS Snowball Edge', 'Rugged devices for moving large data sets offline and computing at the edge.', { a: 'aws-snow-family', r1: 'bulk-data-transfer', icon: 'aws-snowball-edge', life: { text: 'Closed to new customers since 7 Nov 2025, and AWS ends support for Snowball devices in all commercial Regions on 31 Dec 2026. AWS points to AWS DataSync, AWS Data Transfer Terminal or AWS Outposts.', src: ['snowball', 'snowballChange'] } }],
  ['migration', 'AWS DataSync', 'Copies files and objects online between storage systems and AWS, on a schedule.', { a: 'aws-datasync', r1: 'online-data-transfer' }],
  ['migration', 'AWS Transfer Family', 'Managed SFTP, FTPS, FTP and AS2 servers backed by S3 or EFS.', { a: 'aws-transfer' }],
  ['migration', 'AWS Transform', 'AWS’s agentic migration and modernisation service for VMware, Windows, .NET and mainframe.', { extra: true, src: ['icons'], r1: 'migration-planning' }],
  ['migration', 'AWS Data Transfer Terminal', 'Physical sites where you bring your own storage to upload data to AWS fast.', { extra: true, src: ['snowballChange'] }],

  // Networking and content delivery
  ['networking', 'Amazon API Gateway', 'Creates, secures and throttles REST, HTTP and WebSocket APIs.', { a: 'amazon-api-gateway', r1: 'api-management' }],
  ['networking', 'AWS App Mesh', 'A service mesh for microservices.', { a: 'aws-app-mesh', life: X('30 Sep 2026') }],
  ['networking', 'Amazon CloudFront', 'A content delivery network with edge functions and a free TLS certificate option.', { a: 'amazon-cloudfront', r1: 'cdn', links: { guides: ['aws-s3-cloudfront-static-site-oac'], tools: ['security-header-builder'] } }],
  ['networking', 'AWS Cloud Map', 'A registry that lets services find each other by name.', { a: 'aws-cloud-map', r1: 'service-discovery' }],
  ['networking', 'AWS Direct Connect', 'A private, dedicated line between your network and AWS.', { a: 'aws-direct-connect', r1: 'dedicated-connectivity' }],
  ['networking', 'Elastic Load Balancing', 'Application, Network and Gateway Load Balancers.', { a: 'elastic-load-balancing', r1: 'load-balancing' }],
  ['networking', 'AWS Global Accelerator', 'Static anycast IP addresses that route users over AWS’s network to the nearest healthy endpoint.', { a: 'aws-global-accelerator' }],
  ['networking', 'Integrated Private Wireless on AWS', 'Private 4G and 5G networks from telecom partners, integrated with AWS.', { a: 'integrated-private-wireless-on-aws', icon: false }],
  ['networking', 'AWS PrivateLink', 'Private endpoints in your VPC for AWS services and other companies’ services.', { a: 'aws-privatelink', r1: 'private-endpoints' }],
  ['networking', 'AWS Private 5G', 'A private mobile network as a managed service.', { a: 'aws-private5g', icon: false, life: X('20 May 2025') }],
  ['networking', 'Amazon Route 53', 'DNS hosting, domain registration, health checks and traffic routing.', { a: 'amazon-route-53', r1: 'dns', links: { tools: ['dns-lookup'], guides: ['cloudflare-move-dns'] } }],
  ['networking', 'AWS Transit Gateway', 'A hub that connects many VPCs and on-premises networks.', { a: 'aws-transit-gateway', r1: 'transit-hub' }],
  ['networking', 'AWS Verified Access', 'Zero-trust access to internal apps without a VPN, checked against identity and device.', { a: 'aws-verified-access', r1: 'zero-trust-app-access' }],
  ['networking', 'Amazon Virtual Private Cloud (VPC)', 'Your own isolated network in AWS: subnets, route tables, gateways and security groups.', { a: 'amazon-vpc', r1: 'virtual-network', links: { tools: ['cidr-subnet-planner'], guides: ['aws-vpc-public-private-subnets-nat'] } }],
  ['networking', 'Amazon VPC Lattice', 'Connects and secures service-to-service traffic across VPCs and accounts.', { a: 'amazon-vpc-lattice', r1: 'service-mesh' }],
  ['networking', 'AWS Site-to-Site VPN', 'IPsec tunnels between your network and AWS.', { a: 'aws-vpn', r1: 'site-to-site-vpn', icon: 'aws-site-to-site-vpn', links: { guides: ['fortigate-aws-site-to-site-vpn'] } }],
  ['networking', 'AWS Client VPN', 'A managed OpenVPN-based remote access VPN for people.', { extra: true, src: ['icons'] }],
  ['networking', 'AWS Cloud WAN', 'Builds and runs a global network across Regions and sites from one policy.', { extra: true, src: ['icons'] }],
  ['networking', 'Amazon Application Recovery Controller (ARC)', 'Coordinates failover between Regions and zones for recovery.', { extra: true, src: ['icons'], note: 'Its readiness check feature is closed to new customers (AWS maintenance list, 31 Mar 2026).' }],
  ['networking', 'AWS Interconnect', 'Private, high-speed links between AWS and other clouds.', { extra: true, src: ['interconnect'] }],
  ['networking', 'AWS RTB Fabric', 'A private, low-latency network for real-time bidding in advertising.', { extra: true, src: ['rtbFabric'] }],

  // Quantum
  ['quantum', 'Amazon Braket', 'Run quantum algorithms on simulators and real quantum hardware.', { r1: 'quantum' }],

  // Satellite
  ['satellite', 'AWS Ground Station', 'Controls satellites and downloads their data through AWS antennas.', {}],

  // Security, identity and compliance
  ['security', 'Amazon Cognito', 'Sign-up, sign-in and access control for your customers’ apps.', { a: 'amazon-cognito', r1: 'customer-identity', note: 'Cognito Sync is closed to new customers (AWS maintenance list, 30 Jun 2026).' }],
  ['security', 'Amazon Detective', 'Graphs security findings and logs together to speed up investigations.', { a: 'amazon-detective' }],
  ['security', 'Amazon GuardDuty', 'Threat detection from logs, network flows and runtime activity.', { a: 'amazon-guardduty', r1: 'posture-threat-detection' }],
  ['security', 'Amazon Inspector', 'Scans EC2, containers and Lambda for software vulnerabilities and exposure.', { a: 'amazon-inspector', r1: 'container-image-scanning', note: 'Inspector Classic was shut down on 20 May 2026 (AWS full shutdown list); the current Inspector carries on.' }],
  ['security', 'Amazon Macie', 'Finds sensitive data such as personal information in S3.', { a: 'amazon-macie', r1: 'sensitive-data-discovery' }],
  ['security', 'Amazon Security Lake', 'Collects security logs into your own data lake in OCSF format.', { a: 'amazon-security-lake', r1: 'siem' }],
  ['security', 'Amazon Verified Permissions', 'Fine-grained authorisation for your apps, written in the Cedar policy language.', { a: 'amazon-verified-permissions' }],
  ['security', 'AWS Artifact', 'Download AWS’s compliance reports and accept agreements.', { a: 'aws-artifact' }],
  ['security', 'AWS Audit Manager', 'Collects evidence for audits against frameworks.', { a: 'aws-audit-manager', life: M('31 Mar 2026') }],
  ['security', 'AWS Certificate Manager (ACM)', 'Free public TLS certificates for AWS services, renewed automatically.', { a: 'aws-certificate-manager', r1: 'certificates', links: { tools: ['ssl-certificate-csr-toolkit'] } }],
  ['security', 'AWS CloudHSM', 'Dedicated hardware security modules you control.', { a: 'aws-cloudhsm' }],
  ['security', 'AWS Directory Service', 'Managed Microsoft Active Directory and AD Connector.', { a: 'aws-directory-service', r1: 'managed-active-directory', note: 'Simple AD is closed to new customers (AWS maintenance list, 30 Jun 2026).' }],
  ['security', 'AWS Firewall Manager', 'Applies WAF, Shield, security group and Network Firewall rules across accounts.', { a: 'aws-firewall-manager' }],
  ['security', 'AWS Identity and Access Management (IAM)', 'Users, roles and policies that decide who can do what in AWS.', { a: 'aws-identity-and-access-management', r1: 'resource-permissions', links: { guides: ['aws-new-account-lockdown'] } }],
  ['security', 'AWS Key Management Service (KMS)', 'Creates and controls the keys that encrypt your data.', { a: 'aws-key-management-service', r1: 'key-management' }],
  ['security', 'AWS Network Firewall', 'A managed stateful firewall and intrusion prevention for VPCs.', { a: 'aws-network-firewall', r1: 'network-firewall', links: { tools: ['firewall-rule-translator'] } }],
  ['security', 'AWS Resource Access Manager (RAM)', 'Shares resources such as subnets and Transit Gateways with other accounts.', { a: 'aws-resource-access-manager' }],
  ['security', 'AWS Secrets Manager', 'Stores secrets and rotates them automatically.', { a: 'aws-secrets-manager', r1: 'secrets' }],
  ['security', 'AWS Security Hub', 'Pulls security findings together and checks your posture against standards (CSPM).', { a: 'aws-security-hub', r1: 'posture-threat-detection' }],
  ['security', 'AWS Shield', 'DDoS protection, Standard free for everyone and Advanced with a response team.', { a: 'aws-shield', r1: 'ddos' }],
  ['security', 'AWS IAM Identity Center', 'Single sign-on for people across your AWS accounts and apps.', { a: 'aws-single-sign-on', r1: 'workforce-identity' }],
  ['security', 'AWS WAF', 'A web application firewall for CloudFront, load balancers and API Gateway.', { a: 'aws-waf', r1: 'waf', note: 'WAF Classic was shut down on 7 Oct 2026 (AWS full shutdown list); the current AWS WAF carries on.' }],
  ['security', 'AWS WAF CAPTCHA', 'Puzzles and silent challenges in AWS WAF to stop bots.', { a: 'aws-waf-captcha', r1: 'bot-protection', icon: 'aws-waf' }],
  ['security', 'AWS Payment Cryptography', 'Managed payment HSM functions for card and PIN processing.', { extra: true, src: ['icons'] }],
  ['security', 'AWS Private Certificate Authority', 'Your own private CA in AWS for internal TLS and device certificates.', { extra: true, src: ['icons'], r1: 'private-ca' }],
  ['security', 'AWS Signer', 'Signs code and container images so you can check they haven’t changed.', { extra: true, src: ['icons'] }],
  ['security', 'AWS Security Agent', 'An AI agent that tests your applications the way a penetration tester would.', { extra: true, src: ['securityAgent'] }],
  ['security', 'AWS Security Incident Response', 'Triage, investigation and help from AWS’s responders during a security incident.', { extra: true, src: ['icons'] }],

  // Storage
  ['storage', 'AWS Backup', 'Central backup policies and vaults across EC2, EBS, RDS, S3 and more.', { a: 'aws-backup', r1: 'backup', links: { guides: ['aws-backup-plan-vault-lock'] } }],
  ['storage', 'Amazon Elastic Block Store (EBS)', 'Block volumes and snapshots for EC2.', { a: 'amazon-elastic-block-store', r1: 'block-storage' }],
  ['storage', 'AWS Elastic Disaster Recovery', 'Continuous replication of servers to AWS for fast recovery.', { a: 'aws-elastic-disaster-recovery' }],
  ['storage', 'Amazon Elastic File System (EFS)', 'Elastic NFS file systems for Linux.', { a: 'amazon-elastic-file-system', r1: 'file-storage-nfs', icon: 'amazon-efs' }],
  ['storage', 'Amazon File Cache', 'A high-speed cache in front of on-premises or S3 data for compute-heavy jobs.', { a: 'amazon-file-cache' }],
  ['storage', 'Amazon FSx for Lustre', 'Managed Lustre file systems for HPC and machine learning.', { a: 'amazon-fsx-lustre', r1: 'file-storage-lustre' }],
  ['storage', 'Amazon FSx for NetApp ONTAP', 'Managed NetApp ONTAP with NFS, SMB and iSCSI.', { a: 'amazon-fsx-netapp-ontap', r1: 'file-storage-netapp' }],
  ['storage', 'Amazon FSx for OpenZFS', 'Managed OpenZFS file systems over NFS.', { a: 'amazon-fsx-openzfs' }],
  ['storage', 'Amazon FSx for Windows File Server', 'Managed Windows file shares over SMB, joined to your Active Directory.', { a: 'amazon-fsx-windows', r1: 'file-storage-smb', icon: 'amazon-fsx-for-wfs', note: 'Amazon FSx File Gateway is closed to new customers (AWS maintenance list, 28 Oct 2024); AWS suggests reaching FSx for Windows File Server directly.' }],
  ['storage', 'Amazon Simple Storage Service (S3)', 'Object storage with many storage classes, from frequent access to deep archive.', { a: 'amazon-s3', r1: 'object-storage', links: { guides: ['aws-s3-cloudfront-static-site-oac', 'aws-s3-object-lock-immutable-backups'], tools: ['egress-cost-estimator'] }, note: 'S3 Select, S3 Glacier Select and S3 Object Lambda are closed to new customers (AWS maintenance list). The S3 Glacier storage classes carry on; the older vault-based Glacier API is closed to new customers (7 Oct 2025).' }],
  ['storage', 'AWS Storage Gateway', 'Connects on-premises apps to AWS storage through file, volume and tape gateways.', { a: 'aws-storage-gateway', r1: 'hybrid-file-sync' }],
]

// ---------- Building the catalogue ----------

const norm = (s: string) => s.toLowerCase().replace(/\(.*?\)/g, '').replace(/[^a-z0-9]+/g, ' ').trim()
const iconByName = new Map((awsIcons as { key: string; name: string; category: string }[]).filter((i) => !/\(resources\)|^Groups$|^General$/.test(i.category)).map((i) => [norm(i.name), i.key]))
const iconKeys = new Set((awsIcons as { key: string }[]).map((i) => i.key))

const r1Rows = new Map(r1.items.map((i) => [i.id, i]))
const r1Used = new Set<string>()
const slug = (s: string) => s.toLowerCase().replace(/\(.*?\)/g, '').replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

function iconFor(name: string, o: Opts): string | undefined {
  if (o.icon === false) return undefined
  if (o.icon) return iconKeys.has(o.icon) ? o.icon : undefined
  return iconByName.get(norm(name))
}

function equivalentsFor(rowId: string | undefined): Record<string, RefCell | null> | undefined {
  if (!rowId) return undefined
  const row = r1Rows.get(rowId)
  if (!row) throw new Error(`aws-services: unknown R1 row ${rowId}`)
  const out: Record<string, RefCell | null> = {}
  for (const p of ['azure', 'gcp', 'oci']) {
    const c = row.equivalents?.[p]
    if (!c) { out[p] = null; continue }
    c.src.forEach((k) => r1Used.add(k))
    out[p] = { ...c, src: c.src.map((k) => `r1-${k}`) }
  }
  return out
}

const catPage = new Map(CATEGORIES.map((c) => [c.id, c.page]))
const wpKey = (c: Cat) => `wp-${c}`

export const AWS_ROWS = ROWS

const items: CatalogueItem[] = ROWS.map(([cat, name, summary, o = {}]) => {
  const icon = iconFor(name, o)
  const src = [...new Set([...(o.extra ? [] : [wpKey(cat)]), ...(o.src ?? []), ...(o.life?.src ?? [])])]
  return {
    id: slug(name),
    name,
    category: cat,
    summary,
    ...(icon ? { icon: { pack: 'aws' as const, key: icon } } : {}),
    ...(o.r1 ? { equivalents: equivalentsFor(o.r1), links: { ...(o.links ?? {}), references: [...(o.links?.references ?? []), `cloud-service-equivalents#${o.r1}`] } } : o.links ? { links: o.links } : {}),
    ...(o.life ? { details: [{ label: 'Lifecycle', text: o.life.text }] } : {}),
    ...(o.note ? { note: o.note, noteSrc: o.note.includes('AWS sunset list') ? ['sunset'] : o.note.includes('maintenance list') ? ['maint'] : o.note.includes('full shutdown') ? ['shutdown'] : o.note.includes('lifecycle pages') ? ['maint', 'sunset'] : src } : {}),
    src,
  }
})

const sources: Record<string, RefSource> = {
  ...OWN_SOURCES,
  ...Object.fromEntries(CATEGORIES.map((c) => [wpKey(c.id), { title: `Overview of Amazon Web Services: ${c.name} (AWS whitepaper)`, url: `${WP}${catPage.get(c.id)}` }])),
  ...Object.fromEntries([...r1Used].map((k) => [`r1-${k}`, r1.sources[k]!])),
}

export const awsServices: CatalogueRef = {
  kind: 'catalogue',
  id: 'aws-services',
  group: 'cloud',
  title: 'AWS services: what each one does',
  shortName: 'AWS services',
  tagline: 'Every AWS service in AWS’s own groups, in one line each, with its Azure, Google Cloud and OCI equivalents and lifecycle status.',
  description: 'All AWS services by category, each in one plain line, with Azure, Google Cloud and OCI equivalents and which are retiring or closed to new customers.',
  inShort: `Every service in AWS’s own overview, grouped as AWS groups them, plus the services AWS has launched since, with one plain line on what each does. Where AWS has put a service into maintenance (closed to new customers), sunset (a published end date) or full shutdown, the row says so with the date, from AWS’s lifecycle pages. Equivalents on other clouds come from our cloud service equivalents reference, so the two always agree. Checked against AWS’s pages on ${CHECKED}.`,
  version: `AWS services overview (June 2026) and lifecycle pages, checked ${CHECKED}`,
  updated: CHECKED,
  faqs: [
    { question: 'How many services does AWS have?', answer: `This page lists ${ROWS.length} services and service families: those in AWS’s own “Overview of Amazon Web Services” plus services launched or renamed since. AWS counts differently in different places (it often quotes “over 200”), because some products are features of others and some families, such as FSx, have several members.` },
    { question: 'What do “closed to new customers”, “retiring” and “retired” mean here?', answer: 'They follow AWS’s own lifecycle stages. Maintenance means no new customers can sign up but existing ones carry on. Sunset means AWS has set a date when the service stops, usually about 12 months away. Full shutdown means the service is gone. Search the page for “retiring” or “closed” to see every service at each stage.' },
    { question: 'Where do the Azure, Google Cloud and OCI equivalents come from?', answer: 'From our cloud service equivalents reference, which takes each mapping from the providers’ own comparison pages. A dash means no official source maps one yet, not that there’s no equivalent.' },
    { question: 'Why do some services have no icon?', answer: 'Icons come from AWS’s official architecture icon set. Services without an icon in that set, and services AWS has retired, show their name only.' },
  ],
  sources,
  mainSources: ['wpHome', 'maint', 'sunset', 'shutdown'],
  notice: 'Amazon Web Services, AWS and the names of AWS services are trademarks of Amazon.com, Inc. or its affiliates. AWS service icons are from the AWS Architecture Icons and are used under AWS’s terms for them. Techies Help isn’t affiliated with or endorsed by AWS. Descriptions are our own words.',
  termSetName: 'AWS services',
  published: true,
  related: { references: ['cloud-service-equivalents'], tools: ['cloud-cost-explorer', 'vm-size-converter'] },
  providers: [
    { id: 'azure', name: 'Azure' },
    { id: 'gcp', name: 'Google Cloud' },
    { id: 'oci', name: 'OCI' },
  ],
  categories: CATEGORIES.map(({ id, name }) => ({ id, name })),
  itemNoun: { one: 'service', many: 'services' },
  items,
}
