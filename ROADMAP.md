# Techies Help: tool roadmap

> Generated from `src/seed/roadmap.ts` (run `npm run roadmap`). The live version is at `/roadmap` on the site.

**47 tools in 8 categories.** 1 live · 5 in development · 41 planned.

Rules: one job per tool · runs in the browser unless stated · every tool page gets a guide, how-to and FAQs · planned tools are listed on /roadmap but not indexed until they ship.

## Delivery waves

### Wave 1 · Quick wins

_High search volume, fast to build, builds a returning audience._

- 🛠 In development **Log & Config Sanitizer** (Security & Compliance)
- ✅ Live **CIDR & Subnet Planner** (Networking & DNS)
- 🛠 In development **Robocopy & Rsync Command Builder** (Sysadmin & Command Builders)
- 🛠 In development **Cron & Scheduled Task Generator** (Sysadmin & Command Builders)
- 🛠 In development **JSON / YAML / XML Formatter & Converter** (Data & Developer Utilities)
- 🛠 In development **SLA & Downtime Calculator** (Microsoft 365 & Endpoint)

### Wave 2 · Security & trust

_Client-side security and M365 tools that build credibility, plus timely cost tools._

- 📋 Planned **Cloud Resource Naming Generator** (Architecture & Design)
- 📋 Planned **Phishing & Email Header Analyzer** (Security & Compliance)
- 📋 Planned **SSL/TLS Certificate & CSR Toolkit** (Security & Compliance)
- 📋 Planned **Security Header & CSP Builder** (Security & Compliance)
- 📋 Planned **VNet / VPC Address Overlap Checker** (Networking & DNS)
- 📋 Planned **SPF, DKIM & DMARC Record Generator** (Networking & DNS)
- 📋 Planned **M365 & Exchange PowerShell Builder** (Sysadmin & Command Builders)
- 📋 Planned **Microsoft 365 Licence Comparison** (Microsoft 365 & Endpoint)
- 📋 Planned **Windows Error Code & BSOD Translator** (Microsoft 365 & Endpoint)
- 📋 Planned **LLM Token & API Cost Estimator** (Cloud & FinOps)

### Wave 3 · Decision tools

_High-value planning tools that suit B2B vendor sponsorship._

- 📋 Planned **HA & DR Planner** (Architecture & Design)
- 📋 Planned **Architecture Decision Record (ADR) Generator** (Architecture & Design)
- 📋 Planned **Well-Architected Review Checklist** (Architecture & Design)
- 📋 Planned **Compliance Readiness Mapper** (Security & Compliance)
- 📋 Planned **Conditional Access Policy Planner** (Microsoft 365 & Endpoint)
- 📋 Planned **VMware Exit Calculator** (Cloud & FinOps)
- 📋 Planned **Cloud vs On-Premises TCO Estimator** (Cloud & FinOps)

### Wave 4 · Backlog

_Useful long-tail tools, prioritised by search demand and feedback._

- 📋 Planned **Cloud Architecture & Service Selector** (Architecture & Design)
- 📋 Planned **Database & Storage Decision Matrix** (Architecture & Design)
- 📋 Planned **API & Integration Pattern Advisor** (Architecture & Design)
- 📋 Planned **Identity & Access Blueprint Generator** (Architecture & Design)
- 📋 Planned **CVSS v4.0 / v3.1 Calculator** (Security & Compliance)
- 📋 Planned **Incident Response Triage Playbooks** (Security & Compliance)
- 📋 Planned **Firewall Rule & NAT Translator** (Networking & DNS)
- 📋 Planned **Port & Protocol Lookup** (Networking & DNS)
- 📋 Planned **IPv6 Address Planner** (Networking & DNS)
- 📋 Planned **chmod & umask Calculator** (Sysadmin & Command Builders)
- 📋 Planned **LDAP & AD Filter Builder** (Sysadmin & Command Builders)
- 📋 Planned **systemd Unit File Generator** (Sysadmin & Command Builders)
- 📋 Planned **RAID Capacity & Fault Tolerance Estimator** (Infrastructure & Capacity)
- 📋 Planned **Backup Retention & Bandwidth Calculator** (Infrastructure & Capacity)
- 📋 Planned **UPS Runtime & Power Load Estimator** (Infrastructure & Capacity)
- 📋 Planned **VM Consolidation & Right-sizing Calculator** (Infrastructure & Capacity)
- 📋 Planned **Regex Tester & IT Pattern Library** (Data & Developer Utilities)
- 📋 Planned **Diff & Config Comparison** (Data & Developer Utilities)
- 📋 Planned **JWT Decoder** (Data & Developer Utilities)
- 📋 Planned **Hash, Checksum & Encoding Suite** (Data & Developer Utilities)
- 📋 Planned **Password & API Key Generator** (Data & Developer Utilities)
- 📋 Planned **Timestamp & Time-zone Converter** (Data & Developer Utilities)
- 📋 Planned **Reservations & Savings Plan Break-even** (Cloud & FinOps)
- 📋 Planned **Cloud Egress Cost Estimator** (Cloud & FinOps)

## By category

### △ Architecture & Design

Decision tools for architects and tech leads: service selection, HA/DR, data stores, integration, identity and ADRs.

| Tool | What it does | Wave | Status | Also in | Tags |
|---|---|---|---|---|---|
| **Cloud Architecture & Service Selector** <br>`/apps/cloud-service-selector` | A guided decision tree that takes workload traits such as stateful or stateless, traffic spikes and latency needs, and recommends matching AWS, Azure and Google Cloud service patterns. | 4 | 📋 Planned | Cloud & FinOps | aws, azure, gcp |
| **HA & DR Planner** <br>`/apps/ha-dr-planner` | Enter your RPO and RTO targets and get recommended disaster recovery strategies (backup & restore, pilot light, warm standby, multi-region active-active), each rated for cost and complexity. | 3 | 📋 Planned | Infrastructure & Capacity | high-availability, backup, cost |
| **Database & Storage Decision Matrix** <br>`/apps/database-storage-selector` | An interactive filter comparing relational, NoSQL, time-series and object storage engines by read/write ratio, consistency needs, scale and cost. | 4 | 📋 Planned | Data & Developer Utilities | databases, storage |
| **API & Integration Pattern Advisor** <br>`/apps/integration-pattern-advisor` | Answer a few questions about consumers, latency and coupling, and get a recommended integration style (REST, GraphQL, gRPC, WebSockets, or event-driven with Kafka or RabbitMQ), with the trade-offs explained. | 4 | 📋 Planned | Data & Developer Utilities | api |
| **Identity & Access Blueprint Generator** <br>`/apps/iam-blueprint-generator` | Recommends an authentication and authorisation architecture (OIDC/OAuth 2.0, SAML 2.0, MFA, Zero Trust controls) from your user types, apps and compliance needs. | 4 | 📋 Planned | Security & Compliance | identity, compliance |
| **Architecture Decision Record (ADR) Generator** <br>`/apps/adr-generator` | A structured form for context, options, decision and consequences that outputs a clean Markdown ADR for Git repos, Confluence or SharePoint. | 3 | 📋 Planned |  | documentation |
| **Cloud Resource Naming Generator** <br>`/apps/cloud-naming-generator` | Builds a naming convention from your organisation, environment, region and workload, in line with Azure CAF and AWS tagging guidance, and generates names that fit each resource’s length and character rules. | 2 | 📋 Planned | Cloud & FinOps | azure, aws, automation |
| **Well-Architected Review Checklist** <br>`/apps/well-architected-checklist` | An interactive review covering reliability, security, cost, performance and operations, aligned to the AWS and Azure Well-Architected frameworks, with an exportable action list. | 3 | 📋 Planned | Cloud & FinOps | aws, azure, high-availability, cost |

### ⛨ Security & Compliance

Client-side triage, hardening and compliance tools. Nothing sensitive leaves your browser.

| Tool | What it does | Wave | Status | Also in | Tags |
|---|---|---|---|---|---|
| **Phishing & Email Header Analyzer** <br>`/apps/email-header-analyzer` | Paste raw email headers to trace Received hops, read SPF/DKIM/DMARC results and spot spoofing. Everything is parsed in your browser. | 2 | 📋 Planned | Microsoft 365 & Endpoint | email-security, incident-response, exchange |
| **SSL/TLS Certificate & CSR Toolkit** <br>`/apps/ssl-certificate-csr-toolkit` | Decode PEM certificates and CSRs to check Subject Alternative Names, key strength and expiry, and build a complete SAN list and CSR config for multi-name services. _Includes the earlier "Certificate SAN Builder" idea._ | 2 | 📋 Planned | Networking & DNS | certificates, exchange |
| **Security Header & CSP Builder** <br>`/apps/security-header-builder` | Generates Content-Security-Policy, HSTS, Permissions-Policy and related headers, with ready-to-paste config for Nginx, Apache, Caddy, Cloudflare and IIS. | 2 | 📋 Planned | Networking & DNS | certificates |
| **CVSS v4.0 / v3.1 Calculator** <br>`/apps/cvss-calculator` | An interactive CVSS v4.0 and v3.1 calculator that produces the severity rating and vector string, with plain-English explanations of each metric. | 4 | 📋 Planned |  | incident-response, compliance |
| **Incident Response Triage Playbooks** <br>`/apps/incident-response-playbooks` | Interactive triage and containment checklists for ransomware, compromised Microsoft 365 accounts and phishing, with an exportable timestamped log of the actions taken. | 4 | 📋 Planned | Microsoft 365 & Endpoint | incident-response, microsoft-365 |
| **Compliance Readiness Mapper** <br>`/apps/compliance-readiness-mapper` | A gap assessment covering Cyber Essentials and Cyber Essentials Plus, ISO 27001, SOC 2 and NIST CSF, with shared controls mapped across frameworks and an exportable gap list. | 3 | 📋 Planned |  | compliance |
| **Log & Config Sanitizer** <br>`/apps/log-sanitizer` | Removes or consistently masks internal IPs, MAC addresses, hostnames, usernames and email addresses from logs and configs, so you can share them with vendor support safely. Runs entirely in your browser. | 1 | 🛠 In development | Data & Developer Utilities | troubleshooting, compliance |

### ⌗ Networking & DNS

Subnet maths, DNS and email-auth records, firewall rules and port lookups without the typos.

| Tool | What it does | Wave | Status | Also in | Tags |
|---|---|---|---|---|---|
| **CIDR & Subnet Planner** <br>`/apps/cidr-subnet-planner` | Enter an address space and the subnets you need. The planner sizes and packs them with no overlaps, allows for Azure’s and AWS’s reserved addresses, and exports CSV or Terraform. _Covers the "Subnet & CIDR Calculator". Next: a single-subnet mode with wildcard masks for ACLs._ | 1 | ✅ Live | Cloud & FinOps | subnetting, networking, azure, aws, terraform |
| **VNet / VPC Address Overlap Checker** <br>`/apps/address-overlap-checker` | Paste the address spaces of your VNets, VPCs, on-prem sites and VPN peers and see every overlap and conflict before you try to peer or connect them. | 2 | 📋 Planned | Cloud & FinOps | subnetting, azure, aws |
| **SPF, DKIM & DMARC Record Generator** <br>`/apps/email-auth-record-generator` | A guided builder for SPF, DKIM and DMARC TXT records, with lookup-limit checks and Microsoft 365 / Google Workspace presets, to stop your domain being spoofed. | 2 | 📋 Planned | Security & Compliance | dns, email-security, microsoft-365 |
| **Firewall Rule & NAT Translator** <br>`/apps/firewall-rule-translator` | Describe a rule in plain English and get the syntax for Cisco ASA, pfSense, iptables/nftables, Windows Firewall and cloud NSGs / security groups. | 4 | 📋 Planned | Security & Compliance | firewall |
| **Port & Protocol Lookup** <br>`/apps/port-lookup` | A fast, searchable directory of TCP and UDP ports, the services that use them, and whether the protocol is encrypted. | 4 | 📋 Planned |  | firewall, troubleshooting |
| **IPv6 Address Planner** <br>`/apps/ipv6-planner` | Plans IPv6 subnets from a /48 or /56 allocation by site, VLAN and function, with nibble-aligned boundaries and readable addressing. | 4 | 📋 Planned |  | subnetting, networking |

### ❯ Sysadmin & Command Builders

Checkbox-driven generators for the CLI flags and syntax nobody memorises.

| Tool | What it does | Wave | Status | Also in | Tags |
|---|---|---|---|---|---|
| **Robocopy & Rsync Command Builder** <br>`/apps/robocopy-rsync-builder` | Pick options for mirroring, retries, multithreading, logging and exclusions visually and get a correct Robocopy or rsync command, with an explanation of each flag. | 1 | 🛠 In development |  | windows, linux, backup |
| **Cron & Scheduled Task Generator** <br>`/apps/cron-task-generator` | Turn a plain-English schedule into cron syntax, or into a PowerShell command that creates a Windows scheduled task, and preview the next run times. | 1 | 🛠 In development |  | linux, windows, automation, powershell |
| **chmod & umask Calculator** <br>`/apps/chmod-calculator` | An interactive permission matrix that converts between numeric (755) and symbolic (rwxr-xr-x) permissions, including setuid, setgid, sticky bit and umask. | 4 | 📋 Planned |  | linux |
| **LDAP & AD Filter Builder** <br>`/apps/ldap-filter-builder` | Build LDAP filters for disabled accounts, nested group membership, OUs, password age and more, with matching Get-ADUser / Get-ADObject PowerShell. | 4 | 📋 Planned | Microsoft 365 & Endpoint | active-directory, powershell, identity |
| **M365 & Exchange PowerShell Builder** <br>`/apps/powershell-admin-builder` | Pick a task such as mailbox permissions, licence assignment or calendar delegation and get the right Exchange Online, Microsoft Graph or Entra PowerShell, with connection steps. | 2 | 📋 Planned | Microsoft 365 & Endpoint | powershell, exchange, microsoft-365, identity |
| **systemd Unit File Generator** <br>`/apps/systemd-unit-generator` | Generates systemd service and timer unit files with restart policies, sandboxing options and dependencies explained. | 4 | 📋 Planned |  | linux, automation |

### ▣ Infrastructure & Capacity

Storage, backup, power and compute sizing calculators.

| Tool | What it does | Wave | Status | Also in | Tags |
|---|---|---|---|---|---|
| **RAID Capacity & Fault Tolerance Estimator** <br>`/apps/raid-calculator` | Compares usable capacity, how many drive failures you can survive, and relative read/write performance across RAID 0, 1, 5, 6, 10 and ZFS layouts. | 4 | 📋 Planned |  | storage |
| **Backup Retention & Bandwidth Calculator** <br>`/apps/backup-retention-calculator` | Estimates backup storage and transfer windows from data volume, daily change rate, compression and retention policy (GFS or simple). | 4 | 📋 Planned | Cloud & FinOps | backup, storage, cost |
| **UPS Runtime & Power Load Estimator** <br>`/apps/ups-runtime-estimator` | Converts equipment load (W/VA) and battery ratings into estimated runtime during an outage, and suggests a UPS size with headroom. | 4 | 📋 Planned |  | high-availability |
| **VM Consolidation & Right-sizing Calculator** <br>`/apps/vm-rightsizing-calculator` | Sizes hosts for a VM estate from vCPU, RAM and storage totals, with consolidation ratios, N+1 headroom and licensing core counts. | 4 | 📋 Planned | Cloud & FinOps | vmware, cost |

### {} Data & Developer Utilities

Fast, zero-tracking formatters, decoders and testers for everyday engineering.

| Tool | What it does | Wave | Status | Also in | Tags |
|---|---|---|---|---|---|
| **JSON / YAML / XML Formatter & Converter** <br>`/apps/json-yaml-formatter` | Pretty-print, minify and validate JSON, YAML and XML, and convert between JSON and YAML, with clear error locations. Nothing leaves your browser. | 1 | 🛠 In development |  | json-yaml |
| **Regex Tester & IT Pattern Library** <br>`/apps/regex-tester` | A real-time regex matcher with a library of common IT patterns (IPv4/IPv6, MAC addresses, timestamps, GUIDs, UPNs) and an explanation of each part. | 4 | 📋 Planned |  | troubleshooting |
| **Diff & Config Comparison** <br>`/apps/config-diff` | A side-by-side diff for configuration files, with whitespace and ordering options and structural diffs for JSON and YAML. | 4 | 📋 Planned | Sysadmin & Command Builders | troubleshooting, json-yaml |
| **JWT Decoder** <br>`/apps/jwt-decoder` | Decodes JSON Web Token headers and payloads locally, explains standard claims and shows expiry, without sending the token anywhere. | 4 | 📋 Planned | Security & Compliance | identity, encoding |
| **Hash, Checksum & Encoding Suite** <br>`/apps/hash-encoding-suite` | Verify file checksums (SHA-256, SHA-1, MD5) in the browser, plus Base64, URL and hex encoders and decoders. | 4 | 📋 Planned | Security & Compliance | encoding |
| **Password & API Key Generator** <br>`/apps/password-key-generator` | Generates cryptographically strong passwords, passphrases, API keys and UUIDs in your browser, with an entropy estimate. | 4 | 📋 Planned | Security & Compliance | encoding, identity |
| **Timestamp & Time-zone Converter** <br>`/apps/timestamp-converter` | Converts between Unix epoch, ISO 8601, Windows FILETIME and common log formats across time zones, which helps when lining up logs from different systems. | 4 | 📋 Planned |  | troubleshooting |

### ⊞ Microsoft 365 & Endpoint

Licensing, Windows errors and endpoint tools for helpdesk and M365 admins.

| Tool | What it does | Wave | Status | Also in | Tags |
|---|---|---|---|---|---|
| **Microsoft 365 Licence Comparison** <br>`/apps/m365-license-matrix` | A filterable matrix that matches the features you need, such as Intune, Defender, Entra ID P1/P2 and desktop apps, to the most cost-effective Microsoft 365 plan or add-on. | 2 | 📋 Planned | Cloud & FinOps | microsoft-365, cost, identity |
| **Windows Error Code & BSOD Translator** <br>`/apps/windows-error-translator` | A searchable lookup for Windows hex error codes, Windows Update errors and stop codes, with likely causes and the commands to check each one. An optional AI explainer covers codes that aren’t in the database. _Includes the earlier "Error Code Explainer" idea._ | 2 | 📋 Planned |  | windows, troubleshooting |
| **SLA & Downtime Calculator** <br>`/apps/sla-downtime-calculator` | Converts availability percentages into allowed downtime per day, month and year, and calculates the combined SLA of dependent services. | 1 | 🛠 In development | Architecture & Design | high-availability |
| **Conditional Access Policy Planner** <br>`/apps/conditional-access-planner` | Builds a baseline set of Microsoft Entra Conditional Access policies (MFA, legacy authentication, device compliance, risk) from your licensing and requirements, with break-glass accounts covered. | 3 | 📋 Planned | Security & Compliance | identity, microsoft-365 |

### ☁ Cloud & FinOps

Cloud cost, migration and TCO tools: know the bill before you commit.

| Tool | What it does | Wave | Status | Also in | Tags |
|---|---|---|---|---|---|
| **VMware Exit Calculator** <br>`/apps/vmware-exit-calculator` | Models your estate’s cores, VMs and storage and compares the multi-year cost and effort of staying on VMware or moving to Hyper-V, Proxmox or the public cloud. | 3 | 📋 Planned | Infrastructure & Capacity | vmware, cost, azure, aws |
| **Cloud vs On-Premises TCO Estimator** <br>`/apps/cloud-vs-onprem-tco` | A side-by-side comparison of hardware capex, power, space and licensing against monthly cloud spend for the same workload, over three to five years. | 3 | 📋 Planned | Infrastructure & Capacity | cost, azure, aws |
| **LLM Token & API Cost Estimator** <br>`/apps/llm-cost-estimator` | Estimates token usage and monthly cost for AI features from prompt sizes, request volumes and caching, so you can compare model options before you build. | 2 | 📋 Planned | Data & Developer Utilities | ai, cost, api |
| **Reservations & Savings Plan Break-even** <br>`/apps/reservation-breakeven` | Compares on-demand, reserved instance and savings plan pricing over one and three years, showing the break-even point and the risk if usage drops. | 4 | 📋 Planned |  | cost, azure, aws |
| **Cloud Egress Cost Estimator** <br>`/apps/egress-cost-estimator` | Estimates data transfer charges between regions, zones, the internet and on-premises for AWS and Azure, which helps when designing replication and hybrid connectivity. | 4 | 📋 Planned | Networking & DNS | cost, azure, aws, networking |

## How to ship a tool

Every tool follows [APP_PRINCIPLES.md](APP_PRINCIPLES.md) and its Definition of Done checklist.

1. Build `src/apps/<Name>.tsx` (client component, shared `.tool` styles) and register it in `src/apps/registry.tsx` + `src/apps/options.ts`.
2. In the admin, open the tool (already created from this roadmap), set **Component**, add features, how-to steps, guide and FAQs.
3. Change status to **Live** (or Beta). It then appears in listings, the sitemap, `llms.txt` and is auto-linked from articles.
4. Update the status here in `roadmap.ts` and run `npm run roadmap`.
