# Techies Help: tool roadmap

> Generated from `src/seed/roadmap.ts` (run `npm run roadmap`). The live version is at `/roadmap` on the site.

**85 tools in 8 categories.** 53 live · 0 in development · 32 planned.

Rules: one job per tool · runs in the browser unless stated · every tool page gets a guide, how-to and FAQs · planned tools are listed on /roadmap but not indexed until they ship.

## Delivery waves

### Wave 1 · Quick wins

_High search volume, fast to build, builds a returning audience._

- ✅ Live **Log & Config Sanitizer** (Security & Compliance)
- ✅ Live **CIDR & Subnet Planner** (Networking & DNS)
- ✅ Live **Robocopy & Rsync Command Builder** (Sysadmin & Command Builders)
- ✅ Live **Cron & Scheduled Task Generator** (Sysadmin & Command Builders)
- ✅ Live **JSON / YAML / XML Formatter & Converter** (Data & Developer Utilities)
- ✅ Live **SLA & Downtime Calculator** (Microsoft 365 & Endpoint)

### Wave 2 · Security & trust

_Client-side security and M365 tools that build credibility, plus timely cost tools._

- ✅ Live **Cloud Resource Naming Generator** (Architecture & Design)
- ✅ Live **Phishing & Email Header Analyzer** (Security & Compliance)
- ✅ Live **SSL/TLS Certificate & CSR Toolkit** (Security & Compliance)
- ✅ Live **Security Header & CSP Builder** (Security & Compliance)
- ✅ Live **VNet / VPC Address Overlap Checker** (Networking & DNS)
- ✅ Live **SPF, DKIM & DMARC Record Generator** (Networking & DNS)
- ✅ Live **M365 & Exchange PowerShell Builder** (Sysadmin & Command Builders)
- ✅ Live **Microsoft 365 Licence Comparison** (Microsoft 365 & Endpoint)
- ✅ Live **Windows Error Code & BSOD Translator** (Microsoft 365 & Endpoint)
- ✅ Live **LLM Token & API Cost Estimator** (Cloud & FinOps)

### Wave 3 · Decision tools

_High-value planning tools that suit B2B vendor sponsorship._

- ✅ Live **HA & DR Planner** (Architecture & Design)
- ✅ Live **Architecture Decision Record (ADR) Generator** (Architecture & Design)
- ✅ Live **Well-Architected Review Checklist** (Architecture & Design)
- ✅ Live **Compliance Readiness Mapper** (Security & Compliance)
- ✅ Live **Conditional Access Policy Planner** (Microsoft 365 & Endpoint)
- ✅ Live **VMware Exit Calculator** (Cloud & FinOps)
- ✅ Live **Cloud vs On-Premises TCO Estimator** (Cloud & FinOps)

### Wave 4 · Backlog

_Useful long-tail tools, prioritised by search demand and feedback._

- ✅ Live **Cloud Architecture & Service Selector** (Architecture & Design)
- ✅ Live **Database & Storage Decision Matrix** (Architecture & Design)
- ✅ Live **API & Integration Pattern Advisor** (Architecture & Design)
- ✅ Live **Identity & Access Blueprint Generator** (Architecture & Design)
- ✅ Live **CVSS v4.0 / v3.1 Calculator** (Security & Compliance)
- ✅ Live **Incident Response Triage Playbooks** (Security & Compliance)
- ✅ Live **Firewall Rule & NAT Translator** (Networking & DNS)
- ✅ Live **Port & Protocol Lookup** (Networking & DNS)
- ✅ Live **IPv6 Address Planner** (Networking & DNS)
- ✅ Live **chmod & umask Calculator** (Sysadmin & Command Builders)
- ✅ Live **LDAP & AD Filter Builder** (Sysadmin & Command Builders)
- ✅ Live **systemd Unit File Generator** (Sysadmin & Command Builders)
- ✅ Live **RAID Capacity & Fault Tolerance Estimator** (Infrastructure & Capacity)
- ✅ Live **Backup Retention & Bandwidth Calculator** (Infrastructure & Capacity)
- ✅ Live **UPS Runtime & Power Load Estimator** (Infrastructure & Capacity)
- ✅ Live **VM Consolidation & Right-sizing Calculator** (Infrastructure & Capacity)
- ✅ Live **Regex Tester & IT Pattern Library** (Data & Developer Utilities)
- ✅ Live **Diff & Config Comparison** (Data & Developer Utilities)
- ✅ Live **JWT Decoder** (Data & Developer Utilities)
- ✅ Live **Hash, Checksum & Encoding Suite** (Data & Developer Utilities)
- ✅ Live **Password & API Key Generator** (Data & Developer Utilities)
- ✅ Live **Timestamp & Time-zone Converter** (Data & Developer Utilities)
- ✅ Live **Reservations & Savings Plan Break-even** (Cloud & FinOps)
- ✅ Live **Cloud Egress Cost Estimator** (Cloud & FinOps)

## By category

### △ Architecture & Design

Decision tools for architects and tech leads: service selection, HA/DR, data stores, integration, identity and ADRs.

| Tool | What it does | Wave | Status | Also in | Tags |
|---|---|---|---|---|---|
| **Cloud Architecture & Service Selector** <br>`/apps/cloud-service-selector` | A guided decision tree that takes workload traits such as stateful or stateless, traffic spikes and latency needs, and recommends matching AWS, Azure and Google Cloud service patterns. | 4 | ✅ Live | Cloud & FinOps | aws, azure, gcp |
| **HA & DR Planner** <br>`/apps/ha-dr-planner` | Enter your RPO and RTO targets and get recommended disaster recovery strategies (backup & restore, pilot light, warm standby, multi-region active-active), each rated for cost and complexity. | 3 | ✅ Live | Infrastructure & Capacity | high-availability, backup, cost |
| **Database & Storage Decision Matrix** <br>`/apps/database-storage-selector` | An interactive filter comparing relational, NoSQL, time-series and object storage engines by read/write ratio, consistency needs, scale and cost. | 4 | ✅ Live | Data & Developer Utilities | databases, storage |
| **API & Integration Pattern Advisor** <br>`/apps/integration-pattern-advisor` | Answer a few questions about consumers, latency and coupling, and get a recommended integration style (REST, GraphQL, gRPC, WebSockets, or event-driven with Kafka or RabbitMQ), with the trade-offs explained. | 4 | ✅ Live | Data & Developer Utilities | api |
| **Identity & Access Blueprint Generator** <br>`/apps/iam-blueprint-generator` | Recommends an authentication and authorisation architecture (OIDC/OAuth 2.0, SAML 2.0, MFA, Zero Trust controls) from your user types, apps and compliance needs. | 4 | ✅ Live | Security & Compliance | identity, compliance |
| **Architecture Decision Record (ADR) Generator** <br>`/apps/adr-generator` | A structured form for context, options, decision and consequences that outputs a clean Markdown ADR for Git repos, Confluence or SharePoint. | 3 | ✅ Live |  | documentation |
| **Cloud Resource Naming Generator** <br>`/apps/cloud-naming-generator` | Builds a naming convention from your organisation, environment, region and workload, in line with Azure CAF and AWS tagging guidance, and generates names that fit each resource’s length and character rules. | 2 | ✅ Live | Cloud & FinOps | azure, aws, automation |
| **Well-Architected Review Checklist** <br>`/apps/well-architected-checklist` | An interactive review covering operations, security, reliability, performance, cost and sustainability, aligned to the AWS and Azure Well-Architected frameworks, with an exportable action list. | 3 | ✅ Live | Cloud & FinOps | aws, azure, high-availability, cost |
| **C4 & ArchiMate Diagram Generator** <br>`/apps/architecture-diagram-generator` | Describe actors, systems, containers, technology and relationships as simple text, and get C4 diagrams as Mermaid and C4-PlantUML plus ArchiMate as PlantUML, Open Group Exchange XML and draw.io, with a live preview. | 5 | 📋 Planned |  | documentation |
| **RACI Matrix Builder** <br>`/apps/raci-matrix-builder` | Build a RACI matrix for a project or service, with checks for missing or multiple Accountables, and export it to CSV, Markdown or Excel-ready tables. | 5 | 📋 Planned |  | governance, documentation |
| **Application Capacity Planner** <br>`/apps/capacity-planner` | Turns users, activity and peak factors into requests per second, concurrency and the number of instances or pods you need, with headroom and N+1. | 5 | 📋 Planned | Infrastructure & Capacity | high-availability, cost |
| **Migration Wave Planner** <br>`/apps/migration-wave-planner` | List your applications, pick a 7 Rs strategy for each with guidance, record dependencies, and get migration waves that keep dependent apps together. | 5 | 📋 Planned | Cloud & FinOps | azure, aws, cost |
| **Risk Register & RAID Log** <br>`/apps/raid-log-generator` | Capture risks, assumptions, issues and dependencies with likelihood-impact scoring, a heat map and owners, and export to CSV or Markdown. | 5 | 📋 Planned |  | governance, documentation |

### ⛨ Security & Compliance

Client-side triage, hardening and compliance tools. Nothing sensitive leaves your browser.

| Tool | What it does | Wave | Status | Also in | Tags |
|---|---|---|---|---|---|
| **Phishing & Email Header Analyzer** <br>`/apps/email-header-analyzer` | Paste raw email headers to trace Received hops, read SPF/DKIM/DMARC results and spot spoofing. Everything is parsed in your browser. | 2 | ✅ Live | Microsoft 365 & Endpoint | email-security, incident-response, exchange |
| **SSL/TLS Certificate & CSR Toolkit** <br>`/apps/ssl-certificate-csr-toolkit` | Decode PEM certificates and CSRs to check Subject Alternative Names, key strength and expiry, and build a complete SAN list and CSR config for multi-name services. _Includes the earlier "Certificate SAN Builder" idea._ | 2 | ✅ Live | Networking & DNS | certificates, exchange |
| **Security Header & CSP Builder** <br>`/apps/security-header-builder` | Generates Content-Security-Policy, HSTS, Permissions-Policy and related headers, with ready-to-paste config for Nginx, Apache, Caddy, Cloudflare and IIS. | 2 | ✅ Live | Networking & DNS | certificates |
| **CVSS v4.0 / v3.1 Calculator** <br>`/apps/cvss-calculator` | An interactive CVSS v4.0 and v3.1 calculator that produces the severity rating and vector string, with plain-English explanations of each metric. | 4 | ✅ Live |  | incident-response, compliance |
| **Incident Response Triage Playbooks** <br>`/apps/incident-response-playbooks` | Interactive triage and containment checklists for ransomware, compromised Microsoft 365 accounts and phishing, with an exportable timestamped log of the actions taken. | 4 | ✅ Live | Microsoft 365 & Endpoint | incident-response, microsoft-365 |
| **Compliance Readiness Mapper** <br>`/apps/compliance-readiness-mapper` | Answer 24 common security controls once and see your readiness for Cyber Essentials, ISO 27001, SOC 2, NIST CSF 2.0, NIS2 and GDPR, with clause references and an exportable gap list. | 3 | ✅ Live |  | compliance |
| **Log & Config Sanitizer** <br>`/apps/log-sanitizer` | Removes or consistently masks internal IPs, MAC addresses, hostnames, usernames and email addresses from logs and configs, so you can share them with vendor support safely. Runs entirely in your browser. | 1 | ✅ Live | Data & Developer Utilities | troubleshooting, compliance |
| **Phishing Triage Checklist** <br>`/apps/phishing-triage-checklist` | Walk through sender, header, link and attachment checks for a reported email and get a verdict (safe, spam, phishing) with the next steps and a ticket note. | 5 | 📋 Planned | Microsoft 365 & Endpoint | email-security, incident-response |
| **IT Security Policy Generator** <br>`/apps/security-policy-generator` | Generates editable IT policies (acceptable use, passwords and MFA, BYOD, remote working, data handling) tailored to your organisation and aligned to Cyber Essentials and ISO 27001. | 5 | 📋 Planned |  | compliance, governance |
| **Password Policy Checker (NIST & NCSC)** <br>`/apps/password-policy-checker` | Enter your current password rules and see how they compare with NIST SP 800-63B and NCSC guidance, with what to change and the Entra ID or AD settings to do it. | 5 | 📋 Planned |  | identity, compliance |
| **IOC Extractor & URL Defanger** <br>`/apps/ioc-extractor` | Extracts indicators of compromise (IPs, domains, URLs, emails, hashes, CVEs and ATT&CK techniques) from logs, emails or reports, defangs or refangs them for safe sharing, and exports to CSV or JSON. | 5 | ✅ Live | Data & Developer Utilities | incident-response, email-security |

### ⌗ Networking & DNS

Subnet maths, DNS and email-auth records, firewall rules and port lookups without the typos.

| Tool | What it does | Wave | Status | Also in | Tags |
|---|---|---|---|---|---|
| **CIDR & Subnet Planner** <br>`/apps/cidr-subnet-planner` | Enter an address space and the subnets you need. The planner sizes and packs them with no overlaps, allows for Azure’s and AWS’s reserved addresses, and exports CSV or Terraform. _Covers the "Subnet & CIDR Calculator" (planner + single-subnet mode with wildcard masks)._ | 1 | ✅ Live | Cloud & FinOps | subnetting, networking, azure, aws, terraform |
| **VNet / VPC Address Overlap Checker** <br>`/apps/address-overlap-checker` | Paste the address spaces of your VNets, VPCs, on-prem sites and VPN peers and see every overlap and conflict before you try to peer or connect them. | 2 | ✅ Live | Cloud & FinOps | subnetting, azure, aws |
| **SPF, DKIM & DMARC Record Generator** <br>`/apps/email-auth-record-generator` | A guided builder for SPF, DKIM and DMARC TXT records, with lookup-limit checks and Microsoft 365 / Google Workspace presets, to stop your domain being spoofed. | 2 | ✅ Live | Security & Compliance | dns, email-security, microsoft-365 |
| **Firewall Rule & NAT Translator** <br>`/apps/firewall-rule-translator` | Fill in one rule (and an optional port forward) and get the syntax for iptables, nftables, ufw, Windows Firewall, Cisco ASA, pfSense, Azure NSGs and AWS security groups. | 4 | ✅ Live | Security & Compliance | firewall |
| **Port & Protocol Lookup** <br>`/apps/port-lookup` | A fast, searchable directory of TCP and UDP ports, the services that use them, and whether the protocol is encrypted. | 4 | ✅ Live |  | firewall, troubleshooting |
| **IPv6 Address Planner** <br>`/apps/ipv6-planner` | Plans IPv6 subnets from a /48 or /56 allocation by site, VLAN and function, with nibble-aligned boundaries and readable addressing. | 4 | ✅ Live |  | subnetting, networking |
| **Wi-Fi Channel & Capacity Planner** <br>`/apps/wifi-planner` | Plans 2.4, 5 and 6 GHz channels without overlap, and estimates how many access points you need for the area, users and devices. | 5 | 📋 Planned |  | wifi, networking |
| **MTU & MSS Calculator** <br>`/apps/mtu-mss-calculator` | Works out the effective MTU and the TCP MSS to clamp for IPsec, GRE, VXLAN, WireGuard, PPPoE and other encapsulations, with the commands for common devices. | 5 | ✅ Live |  | networking, troubleshooting |
| **Bandwidth & Transfer Time Calculator** <br>`/apps/bandwidth-calculator` | Converts between data size, link speed and time, with protocol overhead and utilisation, so you can plan migrations, backups and replication windows. | 5 | ✅ Live | Infrastructure & Capacity | networking, backup |
| **DNS Record & Zone File Generator** <br>`/apps/dns-record-generator` | Builds correct A, AAAA, CNAME, MX, TXT, SRV, CAA and other records, with Microsoft 365 and Google presets, and outputs a BIND zone file, PowerShell or Azure DNS commands. | 5 | 📋 Planned |  | dns, email-security |

### ❯ Sysadmin & Command Builders

Checkbox-driven generators for the CLI flags and syntax nobody memorises.

| Tool | What it does | Wave | Status | Also in | Tags |
|---|---|---|---|---|---|
| **Robocopy & Rsync Command Builder** <br>`/apps/robocopy-rsync-builder` | Pick options for mirroring, retries, multithreading, logging and exclusions visually and get a correct Robocopy or rsync command, with an explanation of each flag. | 1 | ✅ Live |  | windows, linux, backup |
| **Cron & Scheduled Task Generator** <br>`/apps/cron-task-generator` | Turn a plain-English schedule into cron syntax, or into a PowerShell command that creates a Windows scheduled task, and preview the next run times. | 1 | ✅ Live |  | linux, windows, automation, powershell |
| **chmod & umask Calculator** <br>`/apps/chmod-calculator` | An interactive permission matrix that converts between numeric (755) and symbolic (rwxr-xr-x) permissions, including setuid, setgid, sticky bit and umask. | 4 | ✅ Live |  | linux |
| **LDAP & AD Filter Builder** <br>`/apps/ldap-filter-builder` | Build LDAP filters for disabled accounts, nested group membership, OUs, password age and more, with matching Get-ADUser / Get-ADObject PowerShell. | 4 | ✅ Live | Microsoft 365 & Endpoint | active-directory, powershell, identity |
| **M365 & Exchange PowerShell Builder** <br>`/apps/powershell-admin-builder` | Pick a task such as mailbox permissions, licence assignment or calendar delegation and get the right Exchange Online, Microsoft Graph or Entra PowerShell, with connection steps. | 2 | ✅ Live | Microsoft 365 & Endpoint | powershell, exchange, microsoft-365, identity |
| **systemd Unit File Generator** <br>`/apps/systemd-unit-generator` | Generates systemd service and timer unit files with restart policies, sandboxing options and dependencies explained. | 4 | ✅ Live |  | linux, automation |
| **Group Policy to Intune Mapper** <br>`/apps/gpo-intune-mapper` | Look up common Group Policy settings and see the matching Intune settings catalog or CSP path, with notes on what has no equivalent. | 5 | 📋 Planned | Microsoft 365 & Endpoint | intune, active-directory, windows |
| **Windows Event ID Lookup** <br>`/apps/windows-event-id-lookup` | A searchable reference of important Windows security, system and application event IDs, with what they mean, what to look for and ready-made PowerShell to query them. | 5 | 📋 Planned | Security & Compliance | windows, troubleshooting, active-directory |
| **logrotate Config Generator** <br>`/apps/logrotate-generator` | Generates logrotate configs with rotation schedule, size limits, compression, retention and post-rotate commands, each option explained. | 5 | 📋 Planned |  | linux, automation |
| **Linux ACL (setfacl) Builder** <br>`/apps/linux-acl-builder` | Builds setfacl commands for users, groups, masks and default ACLs, and explains getfacl output line by line. | 5 | 📋 Planned |  | linux |

### ▣ Infrastructure & Capacity

Storage, backup, power and compute sizing calculators.

| Tool | What it does | Wave | Status | Also in | Tags |
|---|---|---|---|---|---|
| **RAID Capacity & Fault Tolerance Estimator** <br>`/apps/raid-calculator` | Compares usable capacity, how many drive failures you can survive, and relative read/write performance across RAID 0, 1, 5, 6, 10 and ZFS layouts. | 4 | ✅ Live |  | storage |
| **Backup Retention & Bandwidth Calculator** <br>`/apps/backup-retention-calculator` | Estimates backup storage and transfer windows from data volume, daily change rate, compression and retention policy (GFS or simple). | 4 | ✅ Live | Cloud & FinOps | backup, storage, cost |
| **UPS Runtime & Power Load Estimator** <br>`/apps/ups-runtime-estimator` | Converts equipment load (W/VA) and battery ratings into estimated runtime during an outage, and suggests a UPS size with headroom. | 4 | ✅ Live |  | high-availability |
| **VM Consolidation & Right-sizing Calculator** <br>`/apps/vm-rightsizing-calculator` | Sizes hosts for a VM estate from vCPU, RAM and storage totals, with consolidation ratios, N+1 headroom and licensing core counts. | 4 | ✅ Live | Cloud & FinOps | vmware, cost |
| **Terraform & Bicep Snippet Generator** <br>`/apps/iac-snippet-generator` | Generates Terraform (AzureRM and AWS) and Bicep for common resources such as networks, storage, key vaults and VMs, with secure defaults and tags. | 5 | 📋 Planned | Cloud & FinOps | terraform, azure, aws, automation |
| **Kubernetes YAML Generator** <br>`/apps/kubernetes-yaml-generator` | Builds Kubernetes manifests (Deployment, Service, Ingress, HPA, ConfigMap, PodDisruptionBudget) with probes, resource limits and a hardened security context. | 5 | ✅ Live | Data & Developer Utilities | kubernetes, automation |
| **Docker Compose Builder** <br>`/apps/docker-compose-builder` | Builds docker-compose.yml from a form, with healthchecks, restart policies, volumes, networks and environment variables, plus presets for common stacks. | 5 | 📋 Planned | Data & Developer Utilities | docker, automation |
| **Cloud VM Size Converter** <br>`/apps/vm-size-converter` | Enter vCPU, memory and workload type (or an instance name) and see the closest equivalent sizes in AWS, Azure and Google Cloud. | 5 | 📋 Planned | Cloud & FinOps | azure, aws, gcp, cost |
| **Storage IOPS & Throughput Calculator** <br>`/apps/storage-iops-calculator` | Converts between IOPS, throughput and block size, applies RAID write penalties, and compares cloud disk tiers for the performance you need. | 5 | 📋 Planned |  | storage, azure, aws |
| **Server Room Power & Cooling Calculator** <br>`/apps/power-cooling-calculator` | Adds up rack equipment to give total power in watts and kVA, cooling in BTU/h and kW, and the current per phase and per PDU. | 5 | 📋 Planned |  | high-availability |

### {} Data & Developer Utilities

Fast, zero-tracking formatters, decoders and testers for everyday engineering.

| Tool | What it does | Wave | Status | Also in | Tags |
|---|---|---|---|---|---|
| **JSON / YAML / XML Formatter & Converter** <br>`/apps/json-yaml-formatter` | Pretty-print, minify and validate JSON, YAML and XML, and convert between JSON and YAML, with clear error locations. Nothing leaves your browser. | 1 | ✅ Live |  | json-yaml |
| **Regex Tester & IT Pattern Library** <br>`/apps/regex-tester` | A real-time regex matcher with a library of common IT patterns (IPv4/IPv6, MAC addresses, timestamps, GUIDs, UPNs) and an explanation of each part. | 4 | ✅ Live |  | troubleshooting |
| **Diff & Config Comparison** <br>`/apps/config-diff` | A side-by-side diff for configuration files, with whitespace and ordering options and structural diffs for JSON and YAML. | 4 | ✅ Live | Sysadmin & Command Builders | troubleshooting, json-yaml |
| **JWT Decoder** <br>`/apps/jwt-decoder` | Decodes JSON Web Token headers and payloads locally, explains standard claims and shows expiry, without sending the token anywhere. | 4 | ✅ Live | Security & Compliance | identity, encoding |
| **Hash, Checksum & Encoding Suite** <br>`/apps/hash-encoding-suite` | Verify file checksums (SHA-256, SHA-512, SHA-1, MD5) in the browser against the published value, hash text, and encode or decode Base64, URL, hex and HTML entities. | 4 | ✅ Live | Security & Compliance | encoding |
| **Password & API Key Generator** <br>`/apps/password-key-generator` | Generates cryptographically strong passwords, passphrases, API keys and UUIDs in your browser, with an entropy estimate. | 4 | ✅ Live | Security & Compliance | encoding, identity |
| **Timestamp & Time-zone Converter** <br>`/apps/timestamp-converter` | Converts between Unix epoch, ISO 8601, Windows FILETIME and common log formats across time zones, which helps when lining up logs from different systems. | 4 | ✅ Live |  | troubleshooting |
| **UUID & ULID Generator and Decoder** <br>`/apps/uuid-ulid-tool` | Generates UUID v4 and v7 and ULIDs in bulk, and decodes any UUID or ULID to show its version, variant and embedded timestamp. | 5 | ✅ Live |  | encoding |
| **.gitignore & .editorconfig Generator** <br>`/apps/gitignore-generator` | Combines .gitignore rules for languages, frameworks, IDEs and operating systems, and builds a matching .editorconfig. | 5 | 📋 Planned |  | automation |
| **SQL Formatter & Explainer** <br>`/apps/sql-formatter` | Formats SQL for T-SQL, PostgreSQL and MySQL, and explains the query in plain English: tables, joins, filters and common performance pitfalls. | 5 | 📋 Planned |  | databases |
| **HTTP Status Code & Header Reference** <br>`/apps/http-reference` | A searchable reference of HTTP status codes and headers, with common causes and which side to look at, and an explainer for pasted response headers. Includes IIS, Nginx and Cloudflare codes. | 5 | ✅ Live | Networking & DNS | http, troubleshooting, api |

### ⊞ Microsoft 365 & Endpoint

Licensing, Windows errors and endpoint tools for helpdesk and M365 admins.

| Tool | What it does | Wave | Status | Also in | Tags |
|---|---|---|---|---|---|
| **Microsoft 365 Licence Comparison** <br>`/apps/m365-license-matrix` | A filterable matrix that matches the features you need, such as Intune, Defender, Entra ID P1/P2 and desktop apps, to the most cost-effective Microsoft 365 plan or add-on. | 2 | ✅ Live | Cloud & FinOps | microsoft-365, cost, identity |
| **Windows Error Code & BSOD Translator** <br>`/apps/windows-error-translator` | A searchable lookup for Windows hex error codes, Windows Update errors and stop codes, with likely causes and the commands to check each one, and decodes the structure of any HRESULT or NTSTATUS so unknown codes still point somewhere useful. _Includes the earlier "Error Code Explainer" idea. An opt-in, labelled AI explainer for unknown codes is a possible later addition._ | 2 | ✅ Live |  | windows, troubleshooting |
| **SLA & Downtime Calculator** <br>`/apps/sla-downtime-calculator` | Converts availability percentages into allowed downtime per day, month and year, and calculates the combined SLA of dependent services. | 1 | ✅ Live | Architecture & Design | high-availability |
| **Conditional Access Policy Planner** <br>`/apps/conditional-access-planner` | Builds a baseline set of Microsoft Entra Conditional Access policies (MFA, legacy authentication, device compliance, risk) from your licensing and requirements, with break-glass accounts covered. | 3 | ✅ Live | Security & Compliance | identity, microsoft-365 |
| **Teams Policy Comparer** <br>`/apps/teams-policy-comparer` | Paste the output of Get-CsTeamsMeetingPolicy (or messaging and calling policies) and compare policies side by side, with each setting explained. | 5 | 📋 Planned |  | teams, microsoft-365, powershell |
| **SharePoint Permission Planner** <br>`/apps/sharepoint-permission-planner` | Plan SharePoint sites, libraries and permission levels, spot broken inheritance and over-sharing risks, and export the plan with PnP PowerShell. | 5 | 📋 Planned |  | sharepoint, governance |
| **Email Delivery Troubleshooter** <br>`/apps/mail-flow-troubleshooter` | A guided troubleshooter for bounces, spam foldering and spoofing, that decodes NDR codes and checks MX, SPF, DKIM and DMARC for a domain (opt-in DNS lookup). | 5 | 📋 Planned | Networking & DNS | email-security, dns, exchange |
| **Intune Compliance Baseline Generator** <br>`/apps/intune-compliance-baseline` | Generates Intune compliance policies for Windows, macOS, iOS and Android from a few choices, as JSON and a Graph PowerShell script. | 5 | 📋 Planned | Security & Compliance | intune, compliance |
| **Microsoft 365 Copilot Readiness Checklist** <br>`/apps/copilot-readiness-checklist` | A readiness assessment for Microsoft 365 Copilot covering licensing, oversharing, sensitivity labels, DLP and adoption, with a prioritised action plan. | 5 | 📋 Planned | Security & Compliance | microsoft-365, ai, governance |
| **M365 Naming & Governance Policy Generator** <br>`/apps/m365-governance-generator` | Builds a governance policy for Teams, Microsoft 365 groups and SharePoint: naming conventions, who can create, guest access, expiry and retention, with the settings to apply them. | 5 | 📋 Planned |  | governance, teams, sharepoint |

### ☁ Cloud & FinOps

Cloud cost, migration and TCO tools: know the bill before you commit.

| Tool | What it does | Wave | Status | Also in | Tags |
|---|---|---|---|---|---|
| **VMware Exit Calculator** <br>`/apps/vmware-exit-calculator` | Models your estate’s cores, VMs and storage and compares the multi-year cost and effort of staying on VMware or moving to Hyper-V, Proxmox or the public cloud. | 3 | ✅ Live | Infrastructure & Capacity | vmware, cost, azure, aws |
| **Cloud vs On-Premises TCO Estimator** <br>`/apps/cloud-vs-onprem-tco` | A side-by-side comparison of hardware capex, power, space and licensing against monthly cloud spend for the same workload, over three to five years. | 3 | ✅ Live | Infrastructure & Capacity | cost, azure, aws |
| **LLM Token & API Cost Estimator** <br>`/apps/llm-cost-estimator` | Estimates token usage and monthly cost for AI features from prompt sizes, request volumes and caching, so you can compare model options before you build. | 2 | ✅ Live | Data & Developer Utilities | ai, cost, api |
| **Reservations & Savings Plan Break-even** <br>`/apps/reservation-breakeven` | Compares on-demand, reserved instance and savings plan pricing over one and three years, showing the break-even point and the risk if usage drops. | 4 | ✅ Live |  | cost, azure, aws |
| **Cloud Egress Cost Estimator** <br>`/apps/egress-cost-estimator` | Estimates data transfer charges between regions, zones, the internet and on-premises for AWS and Azure, which helps when designing replication and hybrid connectivity. | 4 | ✅ Live | Networking & DNS | cost, azure, aws, networking |
| **Cloud Tagging Strategy Builder** <br>`/apps/tag-strategy-builder` | Designs a tagging standard for cost allocation and ownership, and generates Azure Policy and AWS tag policy definitions to enforce it. | 5 | 📋 Planned |  | cost, azure, aws, governance |
| **Idle Cloud Resource Finder** <br>`/apps/idle-resource-finder` | Generates read-only CLI and PowerShell scripts that find unattached disks, idle IPs, stopped VMs, old snapshots and empty resource groups in AWS, Azure and GCP. | 5 | 📋 Planned |  | cost, azure, aws, gcp |
| **Kubernetes Cost per Namespace Estimator** <br>`/apps/k8s-cost-estimator` | Splits node costs across namespaces from their CPU and memory requests or usage, including idle capacity and shared services. | 5 | 📋 Planned | Infrastructure & Capacity | kubernetes, cost |
| **Cloud Budget & Alert Generator** <br>`/apps/budget-alert-generator` | Creates budgets and threshold alerts for Azure, AWS and GCP as CLI commands, Terraform or Bicep, with sensible forecast and actual thresholds. | 5 | 📋 Planned |  | cost, azure, aws, automation |
| **SaaS Licence & Spend Tracker** <br>`/apps/saas-spend-tracker` | List your SaaS subscriptions, seats and renewal dates, and see overlapping tools, unused seats and upcoming renewals. Kept in your browser. | 5 | 📋 Planned |  | cost, microsoft-365 |

## How to ship a tool

Every tool follows [APP_PRINCIPLES.md](APP_PRINCIPLES.md) and its Definition of Done checklist.

1. Build `src/apps/<Name>.tsx` (client component, shared `.tool` styles) and register it in `src/apps/registry.tsx` + `src/apps/options.ts`.
2. In the admin, open the tool (already created from this roadmap), set **Component**, add features, how-to steps, guide and FAQs.
3. Change status to **Live** (or Beta). It then appears in listings, the sitemap, `llms.txt` and is auto-linked from articles.
4. Update the status here in `roadmap.ts` and run `npm run roadmap`.
