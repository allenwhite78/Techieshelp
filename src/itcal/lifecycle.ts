/**
 * Product lifecycle pages (handoff §8, K5): `/end-of-support/<slug>`, one per product **only where we also have a
 * guide or tool** for it, so there are no thin generated pages. The dates come from the IT Calendar data; the page
 * lists only guides that are published at render time (drafts would 404).
 */
import { CERTAINTY_LABEL, MILESTONE_LABEL, displayDate, type ItEvent, type Milestone, type ProductInfo } from './model'

export type LifecyclePage = {
  slug: string
  /** IT Calendar product id. */
  product: string
  /** Display name, if it should differ from the calendar's. */
  name?: string
  /** Guide slugs that help with this product (shown only when published). */
  guides: string[]
  /** Tools that help. */
  tools?: { label: string; href: string }[]
  /** Articles that help. */
  articles?: { label: string; href: string }[]
  /** A sentence under the opening summary, where the dates need saying how far to trust them or what they cover. */
  note?: string
  /** Slugs of related lifecycle pages, linked under "Related products". */
  related?: string[]
}

export const LIFECYCLE_PAGES: LifecyclePage[] = [
  { slug: 'windows-server', product: 'windows-server', name: 'Windows Server', guides: ['windows-server-2016-upgrade-2025', 'windows-server-2016-esu-azure-arc', 'azure-arc-servers', 'domain-controller-upgrade', 'wsus-windows-updates'], articles: [{ label: 'IT end-of-support dates 2027', href: '/articles/it-end-of-support-dates' }] },
  { slug: 'windows', product: 'windows', name: 'Windows', guides: ['windows-11-24h2-feature-update-intune', 'intune-windows-update-rings-autopatch', 'intune-windows-autopilot'], tools: [{ label: 'Windows 11 readiness checker', href: '/apps/windows11-readiness' }] },
  { slug: 'sql-server', product: 'mssqlserver', name: 'SQL Server', guides: ['sql-server-2017-upgrade'] },
  { slug: 'exchange-server', product: 'msexchange', name: 'Exchange Server', guides: ['exchange-server-2016-2019-to-subscription-edition', 'exchange-hybrid'] },
  { slug: 'vmware-esxi', product: 'vmware-esxi', name: 'VMware ESXi', guides: ['vsphere-8-to-9-upgrade', 'vmware-to-proxmox-migration', 'hyper-v-first-vms'], tools: [{ label: 'VMware exit calculator', href: '/apps/vmware-exit-calculator' }], related: ['vmware-vcenter'] },
  { slug: 'proxmox-ve', product: 'proxmox-ve', name: 'Proxmox VE', guides: ['proxmox-cluster', 'vmware-to-proxmox-migration'] },
  { slug: 'proxmox-backup-server', product: 'proxmox-backup-server', guides: ['proxmox-backup-server'] },
  { slug: 'ubuntu', product: 'ubuntu', name: 'Ubuntu', guides: ['ubuntu-2204-to-2404-upgrade', 'ubuntu-server-hardening', 'docker-compose-ubuntu', 'wireguard-vpn-ubuntu', 'postgresql-ubuntu-automated-backups'] },
  { slug: 'debian', product: 'debian', name: 'Debian', guides: ['debian-12-to-13-upgrade'] },
  { slug: 'microsoft-office', product: 'office', name: 'Microsoft Office', guides: ['office-to-microsoft-365-apps'], tools: [{ label: 'Microsoft 365 licence comparison', href: '/apps/m365-license-matrix' }] },
  { slug: 'mysql', product: 'mysql', name: 'MySQL', guides: ['mysql-80-to-84-upgrade'], tools: [{ label: 'SQL formatter', href: '/apps/sql-formatter' }], related: ['azure-database-for-mysql'] },
  { slug: 'mongodb', product: 'mongodb', name: 'MongoDB', guides: ['mongodb-7-to-8-replica-set-upgrade'], tools: [{ label: 'JSON and YAML formatter', href: '/apps/json-yaml-formatter' }] },
  { slug: 'elasticsearch', product: 'elasticsearch', name: 'Elasticsearch', guides: ['elasticsearch-8-to-9-rolling-upgrade'], tools: [{ label: 'JSON and YAML formatter', href: '/apps/json-yaml-formatter' }] },
  { slug: 'amazon-rds-postgresql', product: 'amazon-rds-postgresql', name: 'Amazon RDS for PostgreSQL', guides: ['rds-postgresql-major-upgrade'], tools: [{ label: 'Database & Storage Decision Matrix', href: '/apps/database-storage-selector' }], note: 'After standard support ends, RDS Extended Support keeps a version running for up to three more years at extra cost.', related: ['postgresql'] },
  { slug: 'zabbix', product: 'zabbix', name: 'Zabbix', guides: ['zabbix-60-to-70-upgrade'], tools: [{ label: 'Alert Rule Builder', href: '/apps/alert-rule-builder' }] },
  { slug: 'redis', product: 'redis', name: 'Redis', guides: ['redis-62-to-valkey-migration'], tools: [{ label: 'Docker Compose Builder', href: '/apps/docker-compose-builder' }], note: 'These dates are for Redis Open Source. A Linux distribution may support its own Redis package for a different length of time.', related: ['amazon-elasticache-redis'] },
  { slug: 'php', product: 'php', name: 'PHP', guides: ['php-82-to-84-debian'], tools: [{ label: 'Regex tester', href: '/apps/regex-tester' }] },
  { slug: 'nodejs', product: 'nodejs', name: 'Node.js', guides: ['nodejs-to-26-lts'], tools: [{ label: 'Dockerfile generator', href: '/apps/dockerfile-generator' }], related: ['nextjs'] },
  { slug: 'nextjs', product: 'nextjs', name: 'Next.js', guides: ['nextjs-15-to-16-upgrade'], note: 'The Next.js team extended version 15 to 31 January 2027. It hasn’t published an end date for version 16, so the one here is worked out from its two-year policy.', related: ['nodejs'] },
  { slug: 'nextcloud', product: 'nextcloud', name: 'Nextcloud', guides: ['nextcloud-33-to-35-upgrade'], note: 'Nextcloud supports each major version for about a year and gives the month support ends, not the day. The dates here are the last day of that month, so plan to move a little earlier.' },
  { slug: 'splunk-enterprise', product: 'splunk', name: 'Splunk Enterprise', guides: ['splunk-enterprise-100-to-106-upgrade'], tools: [{ label: 'log query translator', href: '/apps/log-query-translator' }], note: 'Splunk supports each Splunk Enterprise version for 24 months. Versions 10.1, 10.3, 10.5, 10.7 and 10.8 weren’t released for your own servers, so they aren’t listed.' },
  { slug: 'azure-database-for-postgresql', product: 'azure-database-for-postgresql', name: 'Azure Database for PostgreSQL', guides: ['azure-postgresql-major-upgrade'], tools: [{ label: 'Database & Storage Decision Matrix', href: '/apps/database-storage-selector' }], note: 'When standard support ends, Azure moves servers still on that version into Extended Support, at extra cost. For version 14, that runs from 1 February 2027 to 11 November 2029.', related: ['postgresql'] },
  { slug: 'azure-database-for-mysql', product: 'azure-database-for-mysql', name: 'Azure Database for MySQL', guides: ['azure-mysql-80-to-84-upgrade'], tools: [{ label: 'Database & Storage Decision Matrix', href: '/apps/database-storage-selector' }], note: 'When standard support ends, Azure moves servers still on that version into Extended Support, which is charged per vCore.', related: ['mysql'] },
  { slug: 'dotnet-framework', product: 'dotnetfx', name: '.NET Framework', guides: ['dotnet-framework-462-to-48-upgrade'], articles: [{ label: 'IT end-of-support dates 2027', href: '/articles/it-end-of-support-dates' }], note: 'Versions 4.7 to 4.8.1 have no end date of their own. They’re supported for as long as the version of Windows they run on.', related: ['dotnet'] },
  { slug: 'github-actions-runners', product: 'github-actions-runner-images', name: 'GitHub Actions runner images', guides: ['github-actions-ubuntu-2204-runners'], tools: [{ label: 'CI/CD pipeline generator', href: '/apps/cicd-pipeline-generator' }], note: 'These dates are for GitHub’s own hosted runners. Before an image is removed, jobs that use it fail on a few announced days.' },
  { slug: 'haproxy', product: 'haproxy', name: 'HAProxy', guides: ['haproxy-26-to-32-upgrade'], tools: [{ label: 'load balancer health check planner', href: '/apps/load-balancer-health-check-planner' }], note: 'HAProxy gives a quarter, not a day. The dates here are the start of that quarter. A Linux distribution may support its own package for a different length of time.' },
  { slug: 'amazon-elasticache-redis', product: 'amazon-elasticache-redis', name: 'Amazon ElastiCache for Redis OSS', guides: ['elasticache-redis-6-to-valkey-upgrade'], articles: [{ label: 'IT end-of-support dates 2027', href: '/articles/it-end-of-support-dates' }], note: 'After standard support ends, AWS charges extra for Extended Support until the later date.', related: ['redis'] },
  { slug: 'azure-devops-server', product: 'azure-devops-server', name: 'Azure DevOps Server and TFS', guides: ['tfs-2017-to-azure-devops-server-upgrade'], articles: [{ label: 'IT end-of-support dates 2027', href: '/articles/it-end-of-support-dates' }], note: 'Team Foundation Server was renamed Azure DevOps Server in 2019. Each date applies to the last update of that version.' },
  { slug: 'hashicorp-vault', product: 'hashicorp-vault', name: 'HashiCorp Vault', guides: ['vault-1-to-2-upgrade'], articles: [{ label: 'IT end-of-support dates 2027', href: '/articles/it-end-of-support-dates' }], note: 'The longer dates for 1.19 and 1.21 apply to Vault Enterprise. The free Community edition doesn’t get that extra time.', related: ['terraform'] },
  { slug: 'apache-kafka', product: 'apache-kafka', name: 'Apache Kafka', guides: ['kafka-39-zookeeper-to-43-upgrade'], articles: [{ label: 'IT end-of-support dates 2027', href: '/articles/it-end-of-support-dates' }], note: 'The Apache project supports its three newest versions. The later dates are Confluent’s, for its own version of Kafka.', related: ['rabbitmq'] },
  { slug: 'omnissa-horizon', product: 'omnissa-horizon', name: 'Omnissa Horizon 8', guides: ['horizon-2312-to-2603-upgrade'], articles: [{ label: 'IT end-of-support dates 2027', href: '/articles/it-end-of-support-dates' }], note: 'Horizon was a VMware product until 2024. These dates are the end of general support. Technical guidance lasts a year longer.', related: ['citrix-virtual-apps-and-desktops'] },
  { slug: 'rabbitmq', product: 'rabbitmq', name: 'RabbitMQ', guides: ['rabbitmq-43-to-44-upgrade'], articles: [{ label: 'IT end-of-support dates 2027', href: '/articles/it-end-of-support-dates' }], note: 'These are the community support dates. Paid support from Broadcom lasts longer.', related: ['apache-kafka'] },
  { slug: 'f5-big-ip', product: 'big-ip', name: 'F5 BIG-IP', guides: ['f5-big-ip-17-1-upgrade'], tools: [{ label: 'load balancer health check planner', href: '/apps/load-balancer-health-check-planner' }], note: 'BIG-IP 21.x doesn’t run on iSeries or VIPRION hardware. The newest version for those is 17.5.' },
  { slug: 'aws-lambda', product: 'aws-lambda', name: 'AWS Lambda runtimes', guides: ['aws-lambda-old-runtimes-upgrade'], tools: [{ label: 'CI/CD pipeline generator', href: '/apps/cicd-pipeline-generator' }], note: 'After these dates a function keeps running, but AWS stops fixing its runtime. Later, AWS blocks new functions on it, and then updates.' },
  { slug: 'red-hat-openshift', product: 'red-hat-openshift', name: 'Red Hat OpenShift', guides: ['openshift-420-to-422-upgrade'], tools: [{ label: 'Kubernetes YAML Generator', href: '/apps/kubernetes-yaml-generator' }], note: 'Even-numbered 4.x versions also get Extended Update Support, depending on your subscription.', related: ['kubernetes'] },
  { slug: 'oracle-database', product: 'oracle-database', name: 'Oracle Database', guides: ['oracle-database-21c-to-26ai-upgrade'], tools: [{ label: 'Database & Storage Decision Matrix', href: '/apps/database-storage-selector' }], note: 'Version 23 here is the one Oracle now calls Oracle AI Database 26ai. 21c is an Innovation Release, so it has no Extended Support.' },
  { slug: 'python', product: 'python', name: 'Python', guides: ['python-310-to-313-upgrade'], tools: [{ label: 'systemd unit file generator', href: '/apps/systemd-unit-generator' }] },
  { slug: 'ruby', product: 'ruby', name: 'Ruby', guides: ['ruby-33-to-34-upgrade'], tools: [{ label: 'Dockerfile generator', href: '/apps/dockerfile-generator' }] },
  { slug: 'oracle-jdk', product: 'oracle-jdk', name: 'Oracle JDK', guides: ['java-17-to-25-lts'], tools: [{ label: 'Dockerfile generator', href: '/apps/dockerfile-generator' }] },
  { slug: 'tomcat', product: 'tomcat', name: 'Apache Tomcat', guides: ['tomcat-9-to-10-1-upgrade'], tools: [{ label: 'Dockerfile generator', href: '/apps/dockerfile-generator' }], note: 'Apache hasn’t announced end-of-support dates for Tomcat 10.1 or 11.0, so only 9.0 has a date here. Apache’s Tomcat 9.1 branch is supported until 31 December 2030.' },
  { slug: 'dotnet', product: 'dotnet', name: 'Microsoft .NET', guides: ['dotnet-8-to-10-lts'], tools: [{ label: 'Dockerfile generator', href: '/apps/dockerfile-generator' }], related: ['dotnet-framework'] },
  { slug: 'citrix-virtual-apps-and-desktops', product: 'citrix-vad', name: 'Citrix Virtual Apps and Desktops', guides: ['citrix-2203-to-2607-ltsr'], tools: [{ label: 'Change risk assessment', href: '/apps/change-risk-assessment' }], note: 'Long Term Service Releases (LTSR) get three years of support from release (2203 LTSR had five), with optional extended support; Current Releases reach End of Life 18 months after release.', related: ['omnissa-horizon'] },
  { slug: 'pan-os', product: 'pan-os', name: 'PAN-OS', guides: ['panos-11-to-12-1-upgrade'], tools: [{ label: 'Firewall rule translator', href: '/apps/firewall-rule-translator' }], note: 'Dates are the end of standard support. Palo Alto Networks offers extended support for some releases (11.1 and 11.2 to 31 August 2027), and supports a model’s last supported PAN-OS until that hardware’s own end of life.' },
  { slug: 'rhel', product: 'rhel', name: 'Red Hat Enterprise Linux', guides: ['rhel-9-to-10-leapp-upgrade', 'rhel-8-to-9-leapp-upgrade'], related: ['almalinux'] },
  { slug: 'postgresql', product: 'postgresql', name: 'PostgreSQL', guides: ['postgresql-major-upgrade-ubuntu', 'postgresql-ubuntu-automated-backups'], related: ['amazon-rds-postgresql', 'azure-database-for-postgresql'] },
  { slug: 'docker-engine', product: 'docker-engine', name: 'Docker Engine', guides: ['docker-compose-ubuntu', 'uptime-kuma-docker', 'prometheus-grafana-docker'] },
  { slug: 'kubernetes', product: 'kubernetes', name: 'Kubernetes', guides: ['kubeadm-minor-version-upgrade', 'k3s-cluster-ubuntu', 'aks-baseline-cluster'], related: ['azure-kubernetes-service', 'amazon-eks', 'google-kubernetes-engine', 'red-hat-openshift'] },
  { slug: 'terraform', product: 'terraform', name: 'Terraform', guides: ['terraform-s3-remote-state'], related: ['hashicorp-vault'] },
  { slug: 'ansible-core', product: 'ansible-core', name: 'Ansible (ansible-core)', guides: ['ansible-first-playbook-ubuntu'] },
  { slug: 'gitlab-runner', product: 'gitlab-runner', name: 'GitLab Runner', guides: ['gitlab-runner-docker-ubuntu'] },
  { slug: 'grafana', product: 'grafana', name: 'Grafana', guides: ['grafana-12-to-13-upgrade', 'prometheus-grafana-docker'] },
  { slug: 'prometheus', product: 'prometheus', name: 'Prometheus', guides: ['prometheus-grafana-docker'] },
  { slug: 'fortios', product: 'fortios', name: 'FortiOS (FortiGate)', guides: ['fortios-7-2-to-7-6-upgrade', 'fortigate-admin-hardening', 'fortigate-aws-site-to-site-vpn', 'fortigate-azure-site-to-site-vpn'] },
  { slug: 'cisco-ios-xe', product: 'cisco-ios-xe', name: 'Cisco IOS XE', guides: ['cisco-ios-xe-17-12-to-17-18-upgrade'], note: 'Every third 17.x release, such as 17.12, 17.15 and 17.18, gets longer support. Routine fixes end first, then security fixes.' },
  { slug: 'routeros', product: 'routeros', name: 'MikroTik RouterOS', guides: ['mikrotik-routeros-baseline'] },
  { slug: 'opnsense', product: 'opnsense', name: 'OPNsense', guides: ['opnsense-baseline'] },
  { slug: 'veeam-backup-and-replication', product: 'veeam-backup-and-replication', name: 'Veeam Backup & Replication', guides: ['veeam-backup-replication-12-to-13-upgrade', 'veeam-hardened-repository'] },
  // End-of-support pages batch 1 (master roadmap C1 item 3b, 15 Dec 2026): products with guides or tools we already have.
  { slug: 'vmware-vcenter', product: 'vmware-vcenter', name: 'VMware vCenter Server', guides: ['vsphere-8-to-9-upgrade', 'vmware-to-proxmox-migration'], tools: [{ label: 'VMware exit calculator', href: '/apps/vmware-exit-calculator' }], related: ['vmware-esxi'] },
  { slug: 'azure-kubernetes-service', product: 'azure-kubernetes-service', name: 'Azure Kubernetes Service (AKS)', guides: ['aks-cluster-upgrade', 'aks-baseline-cluster'], tools: [{ label: 'Kubernetes YAML Generator', href: '/apps/kubernetes-yaml-generator' }, { label: 'Kubernetes cost per namespace estimator', href: '/apps/k8s-cost-estimator' }], note: 'Microsoft publishes AKS version dates by month, so they are shown by month here.', related: ['kubernetes', 'amazon-eks', 'google-kubernetes-engine'] },
  { slug: 'amazon-eks', product: 'amazon-eks', name: 'Amazon EKS', guides: ['eks-cluster-version-upgrade'], tools: [{ label: 'Kubernetes YAML Generator', href: '/apps/kubernetes-yaml-generator' }, { label: 'Kubernetes cost per namespace estimator', href: '/apps/k8s-cost-estimator' }], related: ['kubernetes', 'azure-kubernetes-service', 'google-kubernetes-engine'] },
  { slug: 'google-kubernetes-engine', product: 'google-kubernetes-engine', name: 'Google Kubernetes Engine (GKE)', guides: ['gke-cluster-upgrade'], tools: [{ label: 'Kubernetes YAML Generator', href: '/apps/kubernetes-yaml-generator' }, { label: 'Kubernetes cost per namespace estimator', href: '/apps/k8s-cost-estimator' }], related: ['kubernetes', 'azure-kubernetes-service', 'amazon-eks'] },
  { slug: 'macos', product: 'macos', name: 'macOS', guides: ['intune-macos-enrolment'], note: 'Apple doesn’t publish end-of-support dates for macOS. In practice Apple has usually given security updates to the current release and the two before it, so the end dates here are inferred from that pattern and from when each release stopped getting updates.' },
  { slug: 'jira-service-management', product: 'jira-service-management', name: 'Jira Service Management', guides: ['jira-service-management-it-service-space'], note: 'These dates are for Jira Service Management Data Center, which Atlassian ends on 28 March 2029. Our guide covers Jira Service Management Cloud, where you’re always on the current version. If you run Data Center, upgrade it together with Jira.', related: ['jira-software', 'confluence'] },
  { slug: 'jira-software', product: 'jira-software', name: 'Jira Software', guides: ['jira-10-3-to-11-3-upgrade'], note: 'These dates are for Jira Data Center, which Atlassian ends on 28 March 2029. Jira Cloud is always on the current version.', related: ['jira-service-management', 'confluence'] },
  { slug: 'confluence', product: 'confluence', name: 'Confluence', guides: ['confluence-9-2-to-10-2-upgrade'], note: 'These dates are for Confluence Data Center, which Atlassian ends on 28 March 2029. Confluence Cloud is always on the current version.', related: ['jira-software', 'jira-service-management'] },
  { slug: 'almalinux', product: 'almalinux', name: 'AlmaLinux', guides: ['almalinux-9-to-10-elevate'], note: 'Active support brings new features and minor releases. After it ends, each version gets security fixes only until its end-of-support date.', related: ['rhel'] },
  { slug: 'openssl', product: 'openssl', name: 'OpenSSL', guides: ['automate-certificate-renewal'], tools: [{ label: 'SSL/TLS Certificate & CSR Toolkit', href: '/apps/ssl-certificate-csr-toolkit' }] },
]

export const lifecyclePage = (slug: string) => LIFECYCLE_PAGES.find((p) => p.slug === slug)
export const lifecyclePageFor = (product: string) => LIFECYCLE_PAGES.find((p) => p.product === product)

const COLUMNS: Milestone[] = ['ga', 'mainstream-end', 'end-of-support', 'extended-end', 'esu-end']

export type VersionRow = { cycle: string; label: string; dates: Partial<Record<Milestone, ItEvent>>; ended: boolean }

/** One row per version, newest first, with its milestone dates. Expected dates are left out: these pages state facts. */
export function versionRows(product: string, info: ProductInfo | undefined, events: ItEvent[], today: string): { rows: VersionRow[]; columns: Milestone[] } {
  const mine = events.filter((e) => e.product === product && e.kind !== 'recurring' && e.certainty !== 'expected')
  const cycles = info?.cycles.length ? info.cycles : [...new Set(mine.map((e) => e.cycle ?? ''))].map((id) => ({ id, label: id }))
  const rows: VersionRow[] = []
  for (const c of cycles) {
    const dates: Partial<Record<Milestone, ItEvent>> = {}
    for (const e of mine) if ((e.cycle ?? '') === c.id && COLUMNS.includes(e.milestone)) dates[e.milestone] ??= e
    if (!Object.keys(dates).length) continue
    const last = [dates['esu-end'], dates['extended-end'], dates['end-of-support']].find(Boolean)
    rows.push({ cycle: c.id, label: c.label.replace(/\s*\(\)\s*$/, ''), dates, ended: Boolean(last && last.date < today) })
  }
  const columns = COLUMNS.filter((m) => rows.some((r) => r.dates[m]))
  return { rows, columns }
}

/** The next deadline still ahead (not a release), for the page's opening sentence and FAQ. */
export function nextDeadline(rows: VersionRow[], today: string): { row: VersionRow; e: ItEvent } | undefined {
  let best: { row: VersionRow; e: ItEvent } | undefined
  for (const row of rows) for (const [m, e] of Object.entries(row.dates)) if (m !== 'ga' && e && e.date >= today && (!best || e.date < best.e.date)) best = { row, e }
  return best
}

export const describe = (e: ItEvent) => `${MILESTONE_LABEL[e.milestone].toLowerCase()} on ${displayDate(e)} (${CERTAINTY_LABEL[e.certainty].toLowerCase()})`
