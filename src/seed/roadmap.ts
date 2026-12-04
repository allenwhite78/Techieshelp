/**
 * The Techies Help tool roadmap — single source of truth.
 * Used by the seed script (creates categories, tags and every tool) and by
 * scripts/roadmap-md.ts (regenerates ROADMAP.md). Edit here, then re-run both.
 *
 * Status:  live | beta | coming-soon (in development, listed) | planned (roadmap page only, not indexed)
 * Wave:    1 Quick wins · 2 Security & trust · 3 Decision tools for sponsors · 4 Backlog
 */

export type Wave = '1' | '2' | '3' | '4'
export type Status = 'live' | 'beta' | 'coming-soon' | 'planned'

export const CATEGORIES = [
  { slug: 'architecture', name: 'Architecture & Design', icon: '△', accent: 'violet', description: 'Decision tools for architects and tech leads: service selection, HA/DR, data stores, integration, identity and ADRs.' },
  { slug: 'security', name: 'Security & Compliance', icon: '⛨', accent: 'rose', description: 'Client-side triage, hardening and compliance tools. Nothing sensitive leaves your browser.' },
  { slug: 'networking', name: 'Networking & DNS', icon: '⌗', accent: 'cyan', description: 'Subnet maths, DNS and email-auth records, firewall rules and port lookups without the typos.' },
  { slug: 'sysadmin', name: 'Sysadmin & Command Builders', icon: '❯', accent: 'lime', description: 'Checkbox-driven generators for the CLI flags and syntax nobody memorises.' },
  { slug: 'infrastructure', name: 'Infrastructure & Capacity', icon: '▣', accent: 'amber', description: 'Storage, backup, power and compute sizing calculators.' },
  { slug: 'dev-utilities', name: 'Data & Developer Utilities', icon: '{}', accent: 'blue', description: 'Fast, zero-tracking formatters, decoders and testers for everyday engineering.' },
  { slug: 'microsoft-365', name: 'Microsoft 365 & Endpoint', icon: '⊞', accent: 'blue', description: 'Licensing, Windows errors and endpoint tools for helpdesk and M365 admins.' },
  { slug: 'cloud-finops', name: 'Cloud & FinOps', icon: '☁', accent: 'cyan', description: 'Cloud cost, migration and TCO tools: know the bill before you commit.' },
] as const

export type CategorySlug = (typeof CATEGORIES)[number]['slug']

export const TAGS: [slug: string, name: string, description: string][] = [
  ['aws', 'AWS', 'Amazon Web Services.'],
  ['azure', 'Azure', 'Microsoft Azure.'],
  ['gcp', 'Google Cloud', 'Google Cloud Platform.'],
  ['networking', 'Networking', 'IP addressing, routing and connectivity.'],
  ['subnetting', 'Subnetting', 'CIDR notation, subnet sizing and IP address planning.'],
  ['dns', 'DNS', 'DNS records, zones and resolution.'],
  ['email-security', 'Email security', 'SPF, DKIM, DMARC, headers and phishing.'],
  ['certificates', 'Certificates', 'TLS/SSL certificates, SANs and CSRs.'],
  ['firewall', 'Firewalls', 'Firewall rules, NAT and ACLs.'],
  ['identity', 'Identity', 'Authentication, SSO, OAuth/OIDC, SAML and Entra ID.'],
  ['compliance', 'Compliance', 'Cyber Essentials, ISO 27001, SOC 2 and NIST.'],
  ['incident-response', 'Incident response', 'Triage, containment and recovery.'],
  ['high-availability', 'High availability', 'HA, DR, RPO and RTO.'],
  ['databases', 'Databases', 'SQL, NoSQL, time-series and object storage.'],
  ['api', 'APIs & integration', 'REST, GraphQL, gRPC, events and queues.'],
  ['microsoft-365', 'Microsoft 365', 'Microsoft 365 licensing and administration.'],
  ['exchange', 'Exchange', 'Exchange Server and Exchange Online.'],
  ['windows', 'Windows', 'Windows Server and desktop.'],
  ['linux', 'Linux', 'Linux administration.'],
  ['powershell', 'PowerShell', 'PowerShell scripting and admin.'],
  ['active-directory', 'Active Directory', 'AD, LDAP and group policy.'],
  ['vmware', 'VMware', 'vSphere, licensing and alternatives.'],
  ['storage', 'Storage', 'RAID, ZFS and storage sizing.'],
  ['backup', 'Backup', 'Backup, retention and recovery.'],
  ['cost', 'Cost', 'Licensing, cloud spend and TCO.'],
  ['automation', 'Automation', 'Scheduling, scripting and infrastructure as code.'],
  ['terraform', 'Terraform', 'Infrastructure as code with Terraform.'],
  ['json-yaml', 'JSON & YAML', 'Config and data formats.'],
  ['encoding', 'Encoding & hashing', 'Base64, hashes, checksums and tokens.'],
  ['troubleshooting', 'Troubleshooting', 'Diagnosing and fixing errors.'],
  ['ai', 'AI', 'AI services, LLMs and their costs.'],
  ['documentation', 'Documentation', 'ADRs, runbooks and architecture docs.'],
]

export type RoadmapTool = {
  slug: string
  name: string
  icon: string
  categories: CategorySlug[] // first = primary
  tags: string[]
  wave: Wave
  status: Status
  tagline: string
  summary: string
  audience?: string
  linkKeywords?: string[]
  processing?: 'browser' | 'ai'
  note?: string // roadmap-only note (e.g. merged items)
}

export const TOOLS: RoadmapTool[] = [
  // ───────────── 1. Architecture & Design ─────────────
  { slug: 'cloud-service-selector', name: 'Cloud Architecture & Service Selector', icon: '◈', categories: ['architecture', 'cloud-finops'], tags: ['aws', 'azure', 'gcp'], wave: '4', status: 'planned', tagline: 'Match your workload to the right AWS, Azure or GCP pattern', summary: 'A guided decision tree that takes workload traits such as stateful or stateless, traffic spikes and latency needs, and recommends matching AWS, Azure and Google Cloud service patterns.', audience: 'architects & tech leads' },
  { slug: 'ha-dr-planner', name: 'HA & DR Planner', icon: '⟲', categories: ['architecture', 'infrastructure'], tags: ['high-availability', 'backup', 'cost'], wave: '3', status: 'live', tagline: 'Turn RPO and RTO targets into a DR strategy', summary: 'Enter your RPO and RTO targets and get recommended disaster recovery strategies (backup & restore, pilot light, warm standby, multi-region active-active), each rated for cost and complexity.', audience: 'architects', linkKeywords: ['disaster recovery', 'RPO and RTO'] },
  { slug: 'database-storage-selector', name: 'Database & Storage Decision Matrix', icon: '⛁', categories: ['architecture', 'dev-utilities'], tags: ['databases', 'storage'], wave: '4', status: 'planned', tagline: 'SQL, NoSQL, time-series or object storage?', summary: 'An interactive filter comparing relational, NoSQL, time-series and object storage engines by read/write ratio, consistency needs, scale and cost.', audience: 'architects & developers' },
  { slug: 'integration-pattern-advisor', name: 'API & Integration Pattern Advisor', icon: '⇄', categories: ['architecture', 'dev-utilities'], tags: ['api'], wave: '4', status: 'planned', tagline: 'REST, GraphQL, gRPC, WebSockets or events?', summary: 'Answer a few questions about consumers, latency and coupling, and get a recommended integration style (REST, GraphQL, gRPC, WebSockets, or event-driven with Kafka or RabbitMQ), with the trade-offs explained.', audience: 'architects & integration engineers', linkKeywords: ['integration pattern'] },
  { slug: 'iam-blueprint-generator', name: 'Identity & Access Blueprint Generator', icon: '⚿', categories: ['architecture', 'security'], tags: ['identity', 'compliance'], wave: '4', status: 'planned', tagline: 'OIDC, SAML, MFA and Zero Trust, matched to your users', summary: 'Recommends an authentication and authorisation architecture (OIDC/OAuth 2.0, SAML 2.0, MFA, Zero Trust controls) from your user types, apps and compliance needs.', audience: 'architects & security engineers' },
  { slug: 'adr-generator', name: 'Architecture Decision Record (ADR) Generator', icon: '✎', categories: ['architecture'], tags: ['documentation'], wave: '3', status: 'live', tagline: 'Structured ADRs, ready to paste into Git or your wiki', summary: 'A structured form for context, options, decision and consequences that outputs a clean Markdown ADR for Git repos, Confluence or SharePoint.', audience: 'architects & tech leads', linkKeywords: ['architecture decision record', 'ADR'] },
  { slug: 'cloud-naming-generator', name: 'Cloud Resource Naming Generator', icon: '⌁', categories: ['architecture', 'cloud-finops'], tags: ['azure', 'aws', 'automation'], wave: '2', status: 'live', tagline: 'Consistent names for every cloud resource', summary: 'Builds a naming convention from your organisation, environment, region and workload, in line with Azure CAF and AWS tagging guidance, and generates names that fit each resource’s length and character rules.', audience: 'cloud engineers', linkKeywords: ['naming convention'] },
  { slug: 'well-architected-checklist', name: 'Well-Architected Review Checklist', icon: '☑', categories: ['architecture', 'cloud-finops'], tags: ['aws', 'azure', 'high-availability', 'cost'], wave: '3', status: 'live', tagline: 'Score a workload against the six pillars', summary: 'An interactive review covering operations, security, reliability, performance, cost and sustainability, aligned to the AWS and Azure Well-Architected frameworks, with an exportable action list.', audience: 'architects' },

  // ───────────── 2. Security & Compliance ─────────────
  { slug: 'email-header-analyzer', name: 'Phishing & Email Header Analyzer', icon: '✉', categories: ['security', 'microsoft-365'], tags: ['email-security', 'incident-response', 'exchange'], wave: '2', status: 'live', tagline: 'Trace the hops and spot spoofing, locally', summary: 'Paste raw email headers to trace Received hops, read SPF/DKIM/DMARC results and spot spoofing. Everything is parsed in your browser.', audience: 'security analysts & sysadmins', linkKeywords: ['email headers'] },
  { slug: 'ssl-certificate-csr-toolkit', name: 'SSL/TLS Certificate & CSR Toolkit', icon: '🔐', categories: ['security', 'networking'], tags: ['certificates', 'exchange'], wave: '2', status: 'live', tagline: 'Decode certificates and CSRs, and build the right SANs', summary: 'Decode PEM certificates and CSRs to check Subject Alternative Names, key strength and expiry, and build a complete SAN list and CSR config for multi-name services.', audience: 'sysadmins', linkKeywords: ['Subject Alternative Name', 'CSR'], note: 'Includes the earlier "Certificate SAN Builder" idea.' },
  { slug: 'security-header-builder', name: 'Security Header & CSP Builder', icon: '⛉', categories: ['security', 'networking'], tags: ['certificates'], wave: '2', status: 'live', tagline: 'Hardened CSP, HSTS and Permissions-Policy headers', summary: 'Generates Content-Security-Policy, HSTS, Permissions-Policy and related headers, with ready-to-paste config for Nginx, Apache, Caddy, Cloudflare and IIS.', audience: 'web & platform engineers', linkKeywords: ['Content-Security-Policy', 'security headers'] },
  { slug: 'cvss-calculator', name: 'CVSS v4.0 / v3.1 Calculator', icon: '⚠', categories: ['security'], tags: ['incident-response', 'compliance'], wave: '4', status: 'planned', tagline: 'Score vulnerabilities and get the vector string', summary: 'An interactive CVSS v4.0 and v3.1 calculator that produces the severity rating and vector string, with plain-English explanations of each metric.', audience: 'security teams', linkKeywords: ['CVSS'] },
  { slug: 'incident-response-playbooks', name: 'Incident Response Triage Playbooks', icon: '⚑', categories: ['security', 'microsoft-365'], tags: ['incident-response', 'microsoft-365'], wave: '4', status: 'planned', tagline: 'Ransomware, compromised M365 accounts and phishing checklists', summary: 'Interactive triage and containment checklists for ransomware, compromised Microsoft 365 accounts and phishing, with an exportable timestamped log of the actions taken.', audience: 'IT & security responders' },
  { slug: 'compliance-readiness-mapper', name: 'Compliance Readiness Mapper', icon: '✓', categories: ['security'], tags: ['compliance'], wave: '3', status: 'live', tagline: 'Gap-check Cyber Essentials, ISO 27001, SOC 2, NIST CSF and NIS2', summary: 'Answer 24 common security controls once and see your readiness for Cyber Essentials, ISO 27001, SOC 2, NIST CSF 2.0, NIS2 and GDPR, with clause references and an exportable gap list.', audience: 'IT managers & GRC', linkKeywords: ['Cyber Essentials'] },
  { slug: 'log-sanitizer', name: 'Log & Config Sanitizer', icon: '⌫', categories: ['security', 'dev-utilities'], tags: ['troubleshooting', 'compliance'], wave: '1', status: 'live', tagline: 'Strip IPs, hostnames and emails before you share a log', summary: 'Removes or consistently masks internal IPs, MAC addresses, hostnames, usernames and email addresses from logs and configs, so you can share them with vendor support safely. Runs entirely in your browser.', audience: 'sysadmins & support engineers', linkKeywords: ['sanitise logs', 'anonymise logs'] },

  // ───────────── 3. Networking & DNS ─────────────
  { slug: 'cidr-subnet-planner', name: 'CIDR & Subnet Planner', icon: '⌗', categories: ['networking', 'cloud-finops'], tags: ['subnetting', 'networking', 'azure', 'aws', 'terraform'], wave: '1', status: 'live', tagline: 'Plan Azure, AWS and on-prem subnets in seconds', summary: 'Enter an address space and the subnets you need. The planner sizes and packs them with no overlaps, allows for Azure’s and AWS’s reserved addresses, and exports CSV or Terraform.', audience: 'cloud & network engineers', linkKeywords: ['subnet planning', 'subnet planner', 'CIDR'], note: 'Covers the "Subnet & CIDR Calculator" (planner + single-subnet mode with wildcard masks).' },
  { slug: 'address-overlap-checker', name: 'VNet / VPC Address Overlap Checker', icon: '⧉', categories: ['networking', 'cloud-finops'], tags: ['subnetting', 'azure', 'aws'], wave: '2', status: 'live', tagline: 'Catch overlapping ranges before peering or VPN fails', summary: 'Paste the address spaces of your VNets, VPCs, on-prem sites and VPN peers and see every overlap and conflict before you try to peer or connect them.', audience: 'network & cloud engineers', linkKeywords: ['overlapping address'] },
  { slug: 'email-auth-record-generator', name: 'SPF, DKIM & DMARC Record Generator', icon: '✓', categories: ['networking', 'security'], tags: ['dns', 'email-security', 'microsoft-365'], wave: '2', status: 'live', tagline: 'Valid email-authentication DNS records, first time', summary: 'A guided builder for SPF, DKIM and DMARC TXT records, with lookup-limit checks and Microsoft 365 / Google Workspace presets, to stop your domain being spoofed.', audience: 'sysadmins', linkKeywords: ['SPF record', 'DMARC'] },
  { slug: 'firewall-rule-translator', name: 'Firewall Rule & NAT Translator', icon: '⛫', categories: ['networking', 'security'], tags: ['firewall'], wave: '4', status: 'planned', tagline: 'Plain-English rules to ASA, pfSense, iptables and Windows', summary: 'Describe a rule in plain English and get the syntax for Cisco ASA, pfSense, iptables/nftables, Windows Firewall and cloud NSGs / security groups.', audience: 'network engineers' },
  { slug: 'port-lookup', name: 'Port & Protocol Lookup', icon: '⊡', categories: ['networking'], tags: ['firewall', 'troubleshooting'], wave: '4', status: 'planned', tagline: 'Every TCP/UDP port, searchable instantly', summary: 'A fast, searchable directory of TCP and UDP ports, the services that use them, and whether the protocol is encrypted.', audience: 'network & security engineers', linkKeywords: ['port number'] },
  { slug: 'ipv6-planner', name: 'IPv6 Address Planner', icon: '⁶', categories: ['networking'], tags: ['subnetting', 'networking'], wave: '4', status: 'planned', tagline: 'Carve up an IPv6 allocation sensibly', summary: 'Plans IPv6 subnets from a /48 or /56 allocation by site, VLAN and function, with nibble-aligned boundaries and readable addressing.', audience: 'network engineers', linkKeywords: ['IPv6'] },

  // ───────────── 4. Sysadmin & Command Builders ─────────────
  { slug: 'robocopy-rsync-builder', name: 'Robocopy & Rsync Command Builder', icon: '⇉', categories: ['sysadmin'], tags: ['windows', 'linux', 'backup'], wave: '1', status: 'live', tagline: 'Mirror, retry, multithread and exclude without the man page', summary: 'Pick options for mirroring, retries, multithreading, logging and exclusions visually and get a correct Robocopy or rsync command, with an explanation of each flag.', audience: 'sysadmins', linkKeywords: ['Robocopy', 'rsync'] },
  { slug: 'cron-task-generator', name: 'Cron & Scheduled Task Generator', icon: '⏱', categories: ['sysadmin'], tags: ['linux', 'windows', 'automation', 'powershell'], wave: '1', status: 'live', tagline: 'Plain-English schedules to cron or Task Scheduler', summary: 'Turn a plain-English schedule into cron syntax, or into a PowerShell command that creates a Windows scheduled task, and preview the next run times.', audience: 'sysadmins & developers', linkKeywords: ['cron expression', 'scheduled task'] },
  { slug: 'chmod-calculator', name: 'chmod & umask Calculator', icon: '⚙', categories: ['sysadmin'], tags: ['linux'], wave: '4', status: 'live', tagline: 'rwx boxes in, 755 out (and back again)', summary: 'An interactive permission matrix that converts between numeric (755) and symbolic (rwxr-xr-x) permissions, including setuid, setgid, sticky bit and umask.', audience: 'Linux admins', linkKeywords: ['chmod'] },
  { slug: 'ldap-filter-builder', name: 'LDAP & AD Filter Builder', icon: '⌕', categories: ['sysadmin', 'microsoft-365'], tags: ['active-directory', 'powershell', 'identity'], wave: '4', status: 'planned', tagline: 'Error-free Active Directory queries', summary: 'Build LDAP filters for disabled accounts, nested group membership, OUs, password age and more, with matching Get-ADUser / Get-ADObject PowerShell.', audience: 'Windows admins', linkKeywords: ['LDAP filter'] },
  { slug: 'powershell-admin-builder', name: 'M365 & Exchange PowerShell Builder', icon: '❯', categories: ['sysadmin', 'microsoft-365'], tags: ['powershell', 'exchange', 'microsoft-365', 'identity'], wave: '2', status: 'live', tagline: 'Common admin tasks as ready-to-run PowerShell', summary: 'Pick a task such as mailbox permissions, licence assignment or calendar delegation and get the right Exchange Online, Microsoft Graph or Entra PowerShell, with connection steps.', audience: 'M365 admins', linkKeywords: ['Exchange Online PowerShell'] },
  { slug: 'systemd-unit-generator', name: 'systemd Unit File Generator', icon: '⚙', categories: ['sysadmin'], tags: ['linux', 'automation'], wave: '4', status: 'planned', tagline: 'Services and timers without the guesswork', summary: 'Generates systemd service and timer unit files with restart policies, sandboxing options and dependencies explained.', audience: 'Linux admins', linkKeywords: ['systemd'] },

  // ───────────── 5. Infrastructure & Capacity ─────────────
  { slug: 'raid-calculator', name: 'RAID Capacity & Fault Tolerance Estimator', icon: '▤', categories: ['infrastructure'], tags: ['storage'], wave: '4', status: 'planned', tagline: 'Usable space, failure tolerance and speed across RAID and ZFS', summary: 'Compares usable capacity, how many drive failures you can survive, and relative read/write performance across RAID 0, 1, 5, 6, 10 and ZFS layouts.', audience: 'infrastructure engineers', linkKeywords: ['RAID'] },
  { slug: 'backup-retention-calculator', name: 'Backup Retention & Bandwidth Calculator', icon: '⟳', categories: ['infrastructure', 'cloud-finops'], tags: ['backup', 'storage', 'cost'], wave: '4', status: 'planned', tagline: 'How much storage and how long will it take?', summary: 'Estimates backup storage and transfer windows from data volume, daily change rate, compression and retention policy (GFS or simple).', audience: 'infrastructure & backup admins', linkKeywords: ['backup retention'] },
  { slug: 'ups-runtime-estimator', name: 'UPS Runtime & Power Load Estimator', icon: '⚡', categories: ['infrastructure'], tags: ['high-availability'], wave: '4', status: 'planned', tagline: 'How long will the lights stay on?', summary: 'Converts equipment load (W/VA) and battery ratings into estimated runtime during an outage, and suggests a UPS size with headroom.', audience: 'infrastructure engineers' },
  { slug: 'vm-rightsizing-calculator', name: 'VM Consolidation & Right-sizing Calculator', icon: '▦', categories: ['infrastructure', 'cloud-finops'], tags: ['vmware', 'cost'], wave: '4', status: 'planned', tagline: 'Hosts, vCPU ratios and headroom for your estate', summary: 'Sizes hosts for a VM estate from vCPU, RAM and storage totals, with consolidation ratios, N+1 headroom and licensing core counts.', audience: 'virtualisation engineers' },

  // ───────────── 6. Data & Developer Utilities ─────────────
  { slug: 'json-yaml-formatter', name: 'JSON / YAML / XML Formatter & Converter', icon: '{}', categories: ['dev-utilities'], tags: ['json-yaml'], wave: '1', status: 'live', tagline: 'Format, validate and convert configs locally', summary: 'Pretty-print, minify and validate JSON, YAML and XML, and convert between JSON and YAML, with clear error locations. Nothing leaves your browser.', audience: 'engineers & developers', linkKeywords: ['JSON formatter', 'YAML'] },
  { slug: 'regex-tester', name: 'Regex Tester & IT Pattern Library', icon: '.*', categories: ['dev-utilities'], tags: ['troubleshooting'], wave: '4', status: 'live', tagline: 'Test regex against real logs, with IT patterns built in', summary: 'A real-time regex matcher with a library of common IT patterns (IPv4/IPv6, MAC addresses, timestamps, GUIDs, UPNs) and an explanation of each part.', audience: 'engineers', linkKeywords: ['regex'] },
  { slug: 'config-diff', name: 'Diff & Config Comparison', icon: '±', categories: ['dev-utilities', 'sysadmin'], tags: ['troubleshooting', 'json-yaml'], wave: '4', status: 'planned', tagline: 'Spot what changed between two configs', summary: 'A side-by-side diff for configuration files, with whitespace and ordering options and structural diffs for JSON and YAML.', audience: 'engineers' },
  { slug: 'jwt-decoder', name: 'JWT Decoder', icon: '⚿', categories: ['dev-utilities', 'security'], tags: ['identity', 'encoding'], wave: '4', status: 'live', tagline: 'Read token headers, claims and expiry, offline', summary: 'Decodes JSON Web Token headers and payloads locally, explains standard claims and shows expiry, without sending the token anywhere.', audience: 'developers & identity engineers', linkKeywords: ['JWT'] },
  { slug: 'hash-encoding-suite', name: 'Hash, Checksum & Encoding Suite', icon: '#', categories: ['dev-utilities', 'security'], tags: ['encoding'], wave: '4', status: 'live', tagline: 'SHA-256 file checks, Base64, URL, hex and HTML', summary: 'Verify file checksums (SHA-256, SHA-512, SHA-1, MD5) in the browser against the published value, hash text, and encode or decode Base64, URL, hex and HTML entities.', audience: 'engineers', linkKeywords: ['checksum', 'Base64'] },
  { slug: 'password-key-generator', name: 'Password & API Key Generator', icon: '✱', categories: ['dev-utilities', 'security'], tags: ['encoding', 'identity'], wave: '4', status: 'live', tagline: 'Strong passwords, passphrases and UUIDs, generated locally', summary: 'Generates cryptographically strong passwords, passphrases, API keys and UUIDs in your browser, with an entropy estimate.', audience: 'everyone in IT' },
  { slug: 'timestamp-converter', name: 'Timestamp & Time-zone Converter', icon: '◷', categories: ['dev-utilities'], tags: ['troubleshooting'], wave: '4', status: 'live', tagline: 'Epoch, ISO 8601 and log timestamps across time zones', summary: 'Converts between Unix epoch, ISO 8601, Windows FILETIME and common log formats across time zones, which helps when lining up logs from different systems.', audience: 'engineers', linkKeywords: ['epoch time', 'Unix timestamp'] },

  // ───────────── 7. Microsoft 365 & Endpoint ─────────────
  { slug: 'm365-license-matrix', name: 'Microsoft 365 Licence Comparison', icon: '⊞', categories: ['microsoft-365', 'cloud-finops'], tags: ['microsoft-365', 'cost', 'identity'], wave: '2', status: 'live', tagline: 'Find the cheapest plan that has what you need', summary: 'A filterable matrix that matches the features you need, such as Intune, Defender, Entra ID P1/P2 and desktop apps, to the most cost-effective Microsoft 365 plan or add-on.', audience: 'IT managers & M365 admins', linkKeywords: ['Microsoft 365 licence', 'M365 licensing'] },
  { slug: 'windows-error-translator', name: 'Windows Error Code & BSOD Translator', icon: '⚡', categories: ['microsoft-365'], tags: ['windows', 'troubleshooting'], wave: '2', status: 'live', tagline: 'What does 0x80070005 actually mean?', summary: 'A searchable lookup for Windows hex error codes, Windows Update errors and stop codes, with likely causes and the commands to check each one, and decodes the structure of any HRESULT or NTSTATUS so unknown codes still point somewhere useful.', audience: 'helpdesk & sysadmins', linkKeywords: ['error code', 'BSOD', 'stop code'], note: 'Includes the earlier "Error Code Explainer" idea. An opt-in, labelled AI explainer for unknown codes is a possible later addition.' },
  { slug: 'sla-downtime-calculator', name: 'SLA & Downtime Calculator', icon: '%', categories: ['microsoft-365', 'architecture'], tags: ['high-availability'], wave: '1', status: 'live', tagline: '99.9% vs 99.99% in real minutes', summary: 'Converts availability percentages into allowed downtime per day, month and year, and calculates the combined SLA of dependent services.', audience: 'architects, IT managers & service owners', linkKeywords: ['SLA', 'uptime', 'composite SLA'] },
  { slug: 'conditional-access-planner', name: 'Conditional Access Policy Planner', icon: '⛨', categories: ['microsoft-365', 'security'], tags: ['identity', 'microsoft-365'], wave: '3', status: 'live', tagline: 'A sensible baseline of Entra Conditional Access policies', summary: 'Builds a baseline set of Microsoft Entra Conditional Access policies (MFA, legacy authentication, device compliance, risk) from your licensing and requirements, with break-glass accounts covered.', audience: 'M365 & identity admins', linkKeywords: ['Conditional Access'] },

  // ───────────── 8. Cloud & FinOps ─────────────
  { slug: 'vmware-exit-calculator', name: 'VMware Exit Calculator', icon: '⇄', categories: ['cloud-finops', 'infrastructure'], tags: ['vmware', 'cost', 'azure', 'aws'], wave: '3', status: 'live', tagline: 'Compare staying, Hyper-V, Proxmox or cloud', summary: 'Models your estate’s cores, VMs and storage and compares the multi-year cost and effort of staying on VMware or moving to Hyper-V, Proxmox or the public cloud.', audience: 'infrastructure leads', linkKeywords: ['VMware exit', 'leaving VMware'] },
  { slug: 'cloud-vs-onprem-tco', name: 'Cloud vs On-Premises TCO Estimator', icon: '⚖', categories: ['cloud-finops', 'infrastructure'], tags: ['cost', 'azure', 'aws'], wave: '3', status: 'live', tagline: 'Hardware capex vs monthly cloud spend, side by side', summary: 'A side-by-side comparison of hardware capex, power, space and licensing against monthly cloud spend for the same workload, over three to five years.', audience: 'IT managers & architects', linkKeywords: ['TCO', 'total cost of ownership'] },
  { slug: 'llm-cost-estimator', name: 'LLM Token & API Cost Estimator', icon: '✦', categories: ['cloud-finops', 'dev-utilities'], tags: ['ai', 'cost', 'api'], wave: '2', status: 'live', tagline: 'What will that AI feature cost per month?', summary: 'Estimates token usage and monthly cost for AI features from prompt sizes, request volumes and caching, so you can compare model options before you build.', audience: 'architects & developers', linkKeywords: ['token cost', 'LLM cost'] },
  { slug: 'reservation-breakeven', name: 'Reservations & Savings Plan Break-even', icon: '⏳', categories: ['cloud-finops'], tags: ['cost', 'azure', 'aws'], wave: '4', status: 'planned', tagline: 'When does committing actually pay off?', summary: 'Compares on-demand, reserved instance and savings plan pricing over one and three years, showing the break-even point and the risk if usage drops.', audience: 'FinOps & cloud engineers', linkKeywords: ['reserved instances', 'savings plan'] },
  { slug: 'egress-cost-estimator', name: 'Cloud Egress Cost Estimator', icon: '⇡', categories: ['cloud-finops', 'networking'], tags: ['cost', 'azure', 'aws', 'networking'], wave: '4', status: 'planned', tagline: 'The data-transfer line on the bill, before it arrives', summary: 'Estimates data transfer charges between regions, zones, the internet and on-premises for AWS and Azure, which helps when designing replication and hybrid connectivity.', audience: 'cloud architects', linkKeywords: ['egress'] },
]

export const WAVES: Record<Wave, { name: string; goal: string }> = {
  '1': { name: 'Wave 1 · Quick wins', goal: 'High search volume, fast to build, builds a returning audience.' },
  '2': { name: 'Wave 2 · Security & trust', goal: 'Client-side security and M365 tools that build credibility, plus timely cost tools.' },
  '3': { name: 'Wave 3 · Decision tools', goal: 'High-value planning tools that suit B2B vendor sponsorship.' },
  '4': { name: 'Wave 4 · Backlog', goal: 'Useful long-tail tools, prioritised by search demand and feedback.' },
}
