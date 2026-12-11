/**
 * The starter topic hubs (navigation handoff §5.1). `npm run sync:topics` creates any that are missing and never
 * overwrites a topic an editor has created or changed. Rules reference tags, categories and vendors by slug; the
 * sync resolves them. Copy is curated house text.
 *
 * Microsoft 365, Networking and AI from the handoff's list are already tool categories with pages at the same
 * /topics/<slug> address, so they aren't created again here (existing URLs never change).
 */

export type StarterTopic = {
  slug: string
  name: string
  icon: string
  inShort: string
  description: string
  tags?: string[]
  categories?: string[]
  walkthroughCategories?: string[]
  walkthroughNotations?: string[]
  cheatSheetAreas?: string[]
  vendors?: string[]
  keywords?: string[]
  links?: { label: string; href: string }[]
  related?: string[]
}

export const STARTER_TOPICS: StarterTopic[] = [
  {
    slug: 'microsoft-entra-id',
    name: 'Microsoft Entra ID',
    icon: '⛨',
    inShort: 'Microsoft Entra ID (formerly Azure Active Directory) is Microsoft’s cloud identity service: it signs people in to Microsoft 365, Azure and thousands of other apps. This hub gathers our tools, walkthroughs and guides for Conditional Access, privileged roles, app registrations and hybrid identity.',
    description: 'Free tools, walkthroughs and setup guides for Microsoft Entra ID: Conditional Access, privileged roles, app registrations and hybrid identity.',
    keywords: ['Entra', 'Entra ID', 'Azure AD', 'Azure Active Directory', 'Conditional Access', 'PIM', 'Privileged Identity Management'],
    related: ['identity-and-access', 'azure'],
  },
  {
    slug: 'azure',
    name: 'Microsoft Azure',
    icon: '☁',
    inShort: 'Microsoft Azure is Microsoft’s public cloud. This hub brings together our Azure tools, architecture walkthroughs and step-by-step setup guides, from networking and landing zones to identity, cost control and backup.',
    description: 'Free Azure tools, architecture walkthroughs and setup guides: networking, landing zones, identity, cost control and backup.',
    tags: ['azure'],
    walkthroughNotations: ['azure'],
    vendors: ['azure'],
    keywords: ['Azure', 'AKS', 'Bicep'],
    related: ['microsoft-entra-id', 'aws', 'google-cloud'],
  },
  {
    slug: 'aws',
    name: 'Amazon Web Services (AWS)',
    icon: '☁',
    inShort: 'Amazon Web Services (AWS) is Amazon’s public cloud. This hub gathers our AWS tools, walkthroughs and guides, covering accounts and organisations, IAM, networking, security and cost.',
    description: 'Free AWS tools, walkthroughs and setup guides: accounts and organisations, IAM, VPC networking, security and cost.',
    tags: ['aws'],
    walkthroughNotations: ['aws'],
    vendors: ['aws'],
    keywords: ['AWS', 'Amazon Web Services', 'EKS', 'IAM Identity Center'],
    related: ['azure', 'google-cloud', 'kubernetes'],
  },
  {
    slug: 'google-cloud',
    name: 'Google Cloud',
    icon: '☁',
    inShort: 'Google Cloud is Google’s public cloud platform. This hub collects our Google Cloud tools, walkthroughs and guides on organisation set-up, IAM, networking and data services such as BigQuery.',
    description: 'Free Google Cloud tools, walkthroughs and setup guides: organisation set-up, IAM, networking and data services such as BigQuery.',
    tags: ['gcp'],
    keywords: ['Google Cloud', 'GCP', 'BigQuery', 'GKE'],
    related: ['aws', 'azure', 'kubernetes'],
  },
  {
    slug: 'oci',
    name: 'Oracle Cloud Infrastructure (OCI)',
    icon: '☁',
    inShort: 'Oracle Cloud Infrastructure (OCI) is Oracle’s public cloud. This hub gathers our OCI walkthroughs and setup guides for tenancies, compartments, networking and identity.',
    description: 'Free Oracle Cloud Infrastructure (OCI) walkthroughs and setup guides: tenancies, compartments, networking and identity.',
    keywords: ['OCI', 'Oracle Cloud Infrastructure'],
    related: ['oracle', 'aws', 'azure'],
  },
  {
    slug: 'dns',
    name: 'DNS',
    icon: '⌖',
    inShort: 'DNS turns names into addresses, and almost every outage investigation touches it at some point. This hub gathers our DNS lookup and zone tools, walkthroughs of resolution and caching, and guides on moving and securing DNS.',
    description: 'Free DNS tools, lookups and walkthroughs: records, zones, resolution, caching and TTLs, DNSSEC and encrypted DNS.',
    tags: ['dns'],
    keywords: ['DNS', 'DNSSEC', 'DoH', 'DNS over HTTPS', 'TTL', 'nameserver'],
    related: ['email-security'],
  },
  {
    slug: 'email-security',
    name: 'Email security',
    icon: '✉',
    inShort: 'Email is one of the most common ways attacks start. This hub collects our tools and walkthroughs for SPF, DKIM and DMARC, reading message headers, and spotting phishing, plus guides for locking down Microsoft 365 and Google Workspace mail.',
    description: 'Free email security tools and walkthroughs: SPF, DKIM and DMARC, header analysis, phishing checks and mail platform hardening.',
    tags: ['email-security'],
    walkthroughCategories: ['email'],
    keywords: ['SPF', 'DKIM', 'DMARC', 'BIMI', 'MTA-STS', 'phishing', 'email header', 'email headers'],
    related: ['dns', 'security-operations'],
  },
  {
    slug: 'security-operations',
    name: 'Security operations',
    icon: '⚑',
    inShort: 'Security operations is the day-to-day work of spotting, investigating and responding to attacks. This hub brings together our tools for detection queries, vulnerability scoring and incident response, with walkthroughs of how attacks and defences play out.',
    description: 'Free security operations tools and walkthroughs: detection queries, vulnerability scoring, threat frameworks and incident response.',
    tags: ['incident-response'],
    keywords: ['SIEM', 'SOC', 'Sentinel', 'KQL', 'MITRE', 'ATT&CK', 'CVE', 'CVSS', 'vulnerability', 'vulnerabilities', 'threat', 'ransomware', 'incident response', 'Defender'],
    related: ['identity-and-access', 'email-security', 'patch-management'],
  },
  {
    slug: 'identity-and-access',
    name: 'Identity and access',
    icon: '⚿',
    inShort: 'Identity and access management decides who can sign in to what, and with which permissions. This hub covers single sign-on, MFA, directories, Kerberos, OAuth and SAML, and least-privilege roles across Microsoft, AWS and Google.',
    description: 'Free identity and access tools, walkthroughs and guides: SSO, MFA, Active Directory, Kerberos, OAuth, SAML and least-privilege roles.',
    tags: ['identity', 'active-directory'],
    keywords: ['identity', 'SSO', 'single sign-on', 'SAML', 'OAuth', 'OpenID Connect', 'OIDC', 'Kerberos', 'MFA', 'RBAC', 'LAPS', 'Active Directory', 'JWT', 'passkey', 'passkeys'],
    related: ['microsoft-entra-id', 'security-operations'],
  },
  {
    slug: 'archimate',
    name: 'ArchiMate',
    icon: '◇',
    inShort: 'ArchiMate is The Open Group’s modelling language for enterprise architecture, linking business, applications and technology in one notation. This hub gathers our ArchiMate generator, reference, cheat sheet, templates and the animated walkthroughs drawn in ArchiMate.',
    description: 'Free ArchiMate tools, reference, cheat sheet, templates and animated walkthroughs for enterprise architects.',
    walkthroughNotations: ['archimate'],
    keywords: ['ArchiMate'],
    links: [{ label: 'ArchiMate reference', href: '/reference/archimate' }],
    related: ['c4-model', 'togaf'],
  },
  {
    slug: 'c4-model',
    name: 'C4 model',
    icon: '▣',
    inShort: 'The C4 model, created by Simon Brown, describes software architecture at four zoom levels: context, containers, components and code. This hub gathers our C4 diagram generator, reference, cheat sheet and walkthroughs.',
    description: 'Free C4 model tools, reference, cheat sheet and walkthroughs: context, container and component diagrams for software architecture.',
    walkthroughNotations: ['c4'],
    keywords: ['C4', 'C4 model'],
    links: [{ label: 'C4 model reference', href: '/reference/c4' }],
    related: ['archimate', 'togaf'],
  },
  {
    slug: 'togaf',
    name: 'TOGAF',
    icon: '◎',
    inShort: 'TOGAF is The Open Group’s framework for enterprise architecture, best known for its Architecture Development Method (ADM). This hub collects our TOGAF reference, cheat sheet, walkthroughs and the templates that fit each phase.',
    description: 'Free TOGAF reference, ADM cheat sheet, walkthroughs and templates for enterprise architecture work.',
    walkthroughNotations: ['togaf'],
    keywords: ['TOGAF', 'ADM', 'Architecture Development Method'],
    links: [{ label: 'TOGAF reference', href: '/reference/togaf' }],
    related: ['archimate', 'c4-model'],
  },
  {
    slug: 'data-platforms',
    name: 'Data platforms',
    icon: '▤',
    inShort: 'Data platforms move, store and serve data for reporting, analytics and AI. This hub gathers our tools and walkthroughs on pipelines, warehouses and lakehouses, streaming, integration patterns and SQL.',
    description: 'Free data platform tools and walkthroughs: pipelines, warehouses and lakehouses, streaming, integration and SQL.',
    tags: ['data-engineering', 'databases', 'sql'],
    walkthroughCategories: ['data-integration'],
    cheatSheetAreas: ['data'],
    keywords: ['data platform', 'data lake', 'lakehouse', 'data warehouse', 'Databricks', 'Snowflake', 'Microsoft Fabric', 'Kafka', 'ETL', 'ELT', 'medallion'],
    related: ['google-cloud', 'azure', 'aws'],
  },
  {
    slug: 'devops-ci-cd',
    name: 'DevOps and CI/CD',
    icon: '⟳',
    inShort: 'DevOps brings building, testing and releasing software into one automated flow. This hub collects our tools and walkthroughs for CI/CD pipelines, infrastructure as code, containers and deployment strategies.',
    description: 'Free DevOps and CI/CD tools and walkthroughs: pipelines, infrastructure as code, containers and deployment strategies.',
    tags: ['terraform', 'docker'],
    keywords: ['DevOps', 'CI/CD', 'GitHub Actions', 'Azure DevOps', 'GitOps', 'Terraform', 'Docker', 'Ansible', 'blue-green', 'canary'],
    related: ['kubernetes', 'aws', 'azure'],
  },
  {
    slug: 'kubernetes',
    name: 'Kubernetes',
    icon: '⎈',
    inShort: 'Kubernetes runs and scales containers across a cluster of machines. This hub gathers our Kubernetes tools and walkthroughs, from manifests and resource limits to networking, ingress and the managed services AKS, EKS and GKE.',
    description: 'Free Kubernetes tools and walkthroughs: manifests, resource limits, networking, ingress and managed AKS, EKS and GKE.',
    tags: ['kubernetes'],
    keywords: ['Kubernetes', 'K8s', 'AKS', 'EKS', 'GKE', 'kubectl', 'Helm', 'ingress'],
    related: ['devops-ci-cd', 'aws', 'azure', 'google-cloud'],
  },
  {
    slug: 'patch-management',
    name: 'Patch management',
    icon: '⟲',
    inShort: 'Patch management is keeping systems updated without breaking them: knowing what to patch first, testing, rolling out in rings and checking the result. This hub links our Patch Tuesday pages with the tools, guides and templates for planning and approving updates.',
    description: 'Free patch management resources: Microsoft Patch Tuesday summaries, update rings, change templates and tools for planning and approving updates.',
    keywords: ['Patch Tuesday', 'patch', 'patches', 'patching', 'WSUS', 'Windows Update', 'Windows Update for Business', 'update ring', 'update rings'],
    links: [{ label: 'Patch Tuesday', href: '/patch-tuesday' }],
    related: ['security-operations'],
  },
  {
    slug: 'sap',
    name: 'SAP',
    icon: '◫',
    inShort: 'SAP’s software runs finance, supply chain and HR for many large organisations. This hub gathers our SAP walkthroughs and tools on S/4HANA, the Business Technology Platform, integration and authorisations.',
    description: 'Free SAP walkthroughs and tools: S/4HANA, Business Technology Platform, integration and authorisations.',
    keywords: ['SAP', 'S/4HANA', 'BTP', 'Business Technology Platform', 'Fiori'],
    related: ['oracle', 'data-platforms'],
  },
  {
    slug: 'oracle',
    name: 'Oracle',
    icon: '◫',
    inShort: 'Oracle covers databases, the Fusion Cloud Applications suite for ERP and HCM, and Oracle Cloud Infrastructure. This hub gathers our Oracle walkthroughs and setup guides across Fusion, integration and OCI.',
    description: 'Free Oracle walkthroughs and setup guides: Fusion Cloud Applications, Oracle Integration and Oracle Cloud Infrastructure.',
    vendors: ['oracle'],
    keywords: ['Oracle', 'Fusion', 'OCI'],
    related: ['oci', 'sap'],
  },
]
