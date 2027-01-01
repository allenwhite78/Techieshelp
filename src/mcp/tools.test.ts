import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { SAMPLE_HEADERS } from '../apps/HeaderAnalyzer.logic'
import { SAMPLE_CERT, SAMPLE_CSR } from '../apps/CertToolkit.samples'
import { MCP_TOOLS, clockIn } from './tools'
import { SAMPLE as TEAMS_SAMPLE } from '../apps/TeamsPolicy.data'
import * as Secrets from '../apps/SecretsScanner.logic'

/** One realistic call per tool, through the same input schema the MCP server uses (so defaults apply). */
const CASES: Record<string, [Record<string, unknown>, (string | RegExp)[]]> = {
  subnet_info: [{ cidr: '192.168.1.77/26' }, ['192.168.1.64', '192.168.1.127', 'Private']],
  plan_subnets: [{ addressSpace: '10.20.0.0/16', platform: 'azure', subnets: [{ name: 'app', hosts: 200 }, { name: 'data', hosts: 50 }] }, ['10.20.0.0/24', 'azurerm_subnet']],
  check_address_overlaps: [{ ranges: 'hub 10.0.0.0/16\nspoke 10.0.5.0/24\nonprem 192.168.0.0/24', suggestPrefix: 24 }, ['1 overlap', 'contains', 'Free /24']],
  summarise_routes: [{ networks: '10.1.0.0/24, 10.1.1.0/24, 10.1.2.0/24, 10.1.3.0/24' }, ['10.1.0.0/22']],
  ipv6_address_info: [{ address: '2001:0db8:0000:0000:0000:0000:0000:0001' }, ['2001:db8::1', 'Expanded']],
  mtu_mss: [{ baseMtu: 1500, layers: ['pppoe'] }, ['Effective MTU: 1492', 'IPv4 1452']],
  transfer_time: [{ solve: 'time', size: 1, sizeUnit: 'TB', speed: 1, speedUnit: 'Gbit/s', overheadPct: 0 }, ['Time:']],
  tcp_throughput: [{ rttMs: 100, linkMbps: 1000, windowKB: 64, lossPct: 0 }, ['window', 'Bandwidth-delay product']],
  dscp_lookup: [{ value: 'EF' }, ['DSCP 46', 'ToS byte: 184']],
  port_lookup: [{ query: '3389' }, ['3389']],
  build_dns_zone: [{ domain: 'contoso.com', records: [{ type: 'A', name: '@', value: '203.0.113.10' }, { type: 'CNAME', name: 'www', value: 'contoso.com.' }] }, ['203.0.113.10', 'az network dns']],
  check_spf: [{ record: 'v=spf1 include:spf.protection.outlook.com -all' }, ['DNS lookups: 1/10']],
  build_dmarc: [{ domain: 'contoso.com', policy: 'quarantine', rua: 'dmarc@contoso.com' }, ['_dmarc', 'p=quarantine']],
  sla_downtime: [{ availability: '99.9' }, ['99.9', 'Per month: 43m']],
  slo_error_budget: [{ slo: 99.9, requests: 1_000_000, badSoFar: 200, elapsedDays: 10 }, ['Budget: 1,000 failed requests', 'Verdict']],
  raid_capacity: [{ level: 'raid6', drives: 8, driveTB: 10 }, ['Usable: 60 TB']],
  it_upcoming_deadlines: [{ product: 'Windows Server', within_days: 3660 }, ['Windows Server', 'Dates as of']],
  it_product_lifecycle: [{ product: 'PostgreSQL' }, ['PostgreSQL', 'Dates as of']],
  redact_text: [{ text: 'Jo Bloggs (jo.bloggs@contoso.com) asked about NI QQ 12 34 56 C.', always: ['Jo Bloggs'] }, ['[PERSON-1]', '[EMAIL-1]', 'Checked: no redacted value']],
  standardise_values: [{ values: ['13/04/2026', '3 May 2026', 'soon'], kind: 'date' }, ['2 of 3 value(s) fit, read day first', '13/04/2026 -> 2026-04-13', 'soon -> unchanged']],
  choose_mailbox_type: [{ replyAsSharedAddress: true, sharedInbox: true }, ['Best fit: Shared mailbox', 'New-Mailbox -Shared']],
  check_windows11_readiness: [{ devices: [{ name: 'PC1', processor: 'Intel Core i5-7500', tpm: '2.0', secureBoot: 'yes', ramGB: 8, diskGB: 256 }, { name: 'PC2', processor: 'Intel Core i7-8650U', tpm: '2.0', secureBoot: 'yes', ramGB: 16, diskGB: 512 }] }, ['1 ready, 1 not ready', 'PC1: NOT READY', 'PC2: READY']],
  estimate_hybrid_benefit: [{ vms: [{ name: 'Web', vcpu: 4, count: 6 }], ownedWindowsCores: 24 }, ['48 core licences needed, 24 short', 'licenseType=Windows_Server']],
  plan_rag_system: [{ documents: 1000 }, ['Chunks: 9,000 (9 a document)', '3,000 tokens']],
  estimate_ai_roi: [{ product: 'm365-ent', users: 200, hourlyCost: 32 }, ['Pays back in month', 'Break-even']],
  compare_iot_platform_cost: [{ devices: 2000, messagesPerDeviceDay: 288, commandsPerDeviceDay: 2 }, ['AWS IoT Core: $', '2 × Standard S1', '| Free | 73 | $0 |']],
  choose_iot_protocol: [{ range: 'site', power: 'years' }, ['1. LoRaWAN', 'Ruled out: Bluetooth Low Energy', 'Not answered']],
  choose_data_integration_pattern: [{ direction: 'in', source: 'db', latency: 'minutes', changes: 'all', sourceLoad: 'fragile' }, ['1. Change data capture']],
  build_retention_schedule: [{ owner: 'DPO', datasets: [{ name: 'Invoices', category: 'vat', location: 'fin.invoices', dateColumn: 'issued_at', action: 'archive' }] }, ['| Invoices | VAT records and invoices | 6 years |', 'not legal advice']],
  build_data_quality_rules: [{ table: 'sales.orders', rules: 'order_id: not_null, unique', output: 'sql' }, ['FROM sales.orders WHERE order_id IS NULL', 'No freshness check']],
  estimate_observability_cost: [{ hosts: 40, logsGBPerDay: 20 }, ['Datadog', 'Azure Monitor', 'list prices']],
  compare_day_rate_salary: [{ dayRate: 500, matchSalary: 75000 }, ['£110,000 a year', 'Umbrella company', 'To match a £75,000 salary']],
  classify_ai_act_risk: [{ name: 'Screening', highRiskAreas: ['employment'], profilesPeople: true }, ['High-risk', 'Art. 26(7)']],
  decode_email_bounce: [{ bounce: '550 5.7.509 Access denied' }, ['DMARC rejected', 'The sender’s email admin']],
  build_mcp_config: [{ client: 'claude-code', servers: [{ type: 'github' }] }, ['"Authorization": "Bearer ${GITHUB_PERSONAL_ACCESS_TOKEN}"', "--header 'Authorization: Bearer ${GITHUB"]],
  name_azure_resources: [{ workload: 'payments', environment: 'prod', resources: ['rg', 'st', 'vm'] }, ['`rg-payments-prod-uks-001`', '`stpaymentsproduks001`', 'PROBLEM: 24 characters; the limit is 15']],
  plan_health_checks: [{ platform: 'aws-nlb', protocol: 'tcp', port: 443, intervalSeconds: 5, timeoutSeconds: 3 }, ['dropped after 13 to 18 s', 'aws elbv2 modify-target-group', 'WARN: A TCP check']],
  estimate_spot_savings: [{ workloads: [{ name: 'ETL', kind: 'batch', instances: 10, hourlyPrice: 1, hoursPerMonth: 100, checkpoints: true }, { name: 'SQL', kind: 'database', instances: 1, hourlyPrice: 1 }] }, ['from $1,730 on demand', '| ETL | good |', '| SQL | avoid | $730 | not counted |']],
  plan_partitions: [{ table: 'web_events', format: 'hive', gbPerDay: 12, retentionDays: 730, secondKey: 'region', secondKeyValues: 6, queriesFilteredBySecondKeyPct: 60 }, ['Partition by day', "'projection.enabled' = 'true'", 'region has 6 values']],
  compare_file_formats: [{ rows: 1e8 }, ['| CSV |', '| Parquet + Snappy |', 'Estimates, not measurements']],
  design_mqtt_topics: [{ topics: [{ pattern: 'contoso/{site}/{device}/telemetry', publishers: ['device'], subscribers: ['backend'] }], testTopic: 'contoso/leeds/s1/telemetry' }, ['pattern write contoso/+/%c/telemetry', 'topic read contoso/+/+/telemetry', 'would reach: backend']],
  allocate_kubernetes_cost: [{ nodePools: [{ nodes: 2, vcpu: 4, memoryGiB: 16, hourlyPrice: 0.5 }], namespaces: 'kube-system, 500m, 1Gi\npayments, 2, 8Gi' }, ['Cluster: £730 a month', 'Requested: 2.5 of 8 cores, 9 of 32 GiB', '| payments |', '| Idle capacity |', 'Shared services: kube-system']],
  build_alert_rule: [{ alert: 'latency', service: 'checkout-api', platform: 'all' }, ['- alert: checkout-api-latency', '--extended-statistic p95', 'avg HttpResponseTime > 0.5', '--window-size 15m --evaluation-frequency 1m', 'uses 15 minutes instead of 10', 'runbook link']],
  build_tag_strategy: [{ organisation: 'Contoso', preset: 'minimum', clouds: ['azure', 'gcp'] }, ['# Contoso tagging standard', '`cost-centre`', '`cost_centre`']],
  build_cloud_budget: [{ cloud: 'azure', name: 'platform', amount: 5000, startMonth: '2027-01', emails: ['finops@contoso.com'], format: 'bicep' }, ["'Microsoft.Consumption/budgets@", '- 80% spent: GBP 4,000', 'doesn’t stop spending']],
  build_vpn_tunnel: [{ siteA: { name: 'hub', platform: 'azure', publicIp: '203.0.113.10', networks: ['10.10.0.0/16'] }, siteB: { name: 'leeds', platform: 'fortigate', publicIp: '198.51.100.20', networks: ['192.168.10.0/24'] } }, ['New-AzIpsecPolicy', 'config vpn ipsec phase1-interface', '<pre-shared key>', 'don’t paste it into a chat']],
  estimate_query_cost: [{ tables: [{ name: 'events', gb: 1000, format: 'csv', columns: 40, daysOfData: 365 }], queries: [{ name: 'Daily', table: 'events', columnsRead: 5, daysRead: 1, runsPerDay: 1 }] }, ['Amazon Athena: $152.20 a month', 'Convert events to Parquet', 'Partition events by date', 'All together']],
  plan_synthetic_checks: [{ checks: [{ name: 'Home', target: 'https://www.contoso.com/', everyMinutes: 1, locations: 3, critical: true, expect: '200' }] }, ['Runs a month: 129,600', '| Home | 129,600 | 2 min |', '- Datadog: $65']],
  build_retry_policy: [{ safeToRepeat: false, attempts: 3, jitter: 'none' }, ['| 3 | 2 s |', 'Retries on: timeouts, network errors, 408, 429, 502, 503, 504', 'isn’t idempotent']],
  build_ai_tool_schema: [{ name: 'get_user', description: 'Look up one employee by email address. Read-only; use before changing an account.', parameters: [{ name: 'email', description: 'Work email', format: 'email' }, { name: 'include', type: 'object', description: 'Extras', required: false, fields: [{ name: 'groups', type: 'boolean', description: 'Group names' }] }], sampleCall: '{"email":"nope"}' }, ['"input_schema"', '"groups"', '- email isn’t an email address']],
  check_ot_segmentation: [{ site: 'Contoso Water', zones: [{ name: 'Corporate', level: 4, assets: ['ERP'] }, { name: 'Control', level: 1, assets: ['PLC'] }], flows: [{ from: 'Corporate', to: 'Control', protocol: 'modbus', purpose: 'Energy report' }] }, ['# Zones and conduits: Contoso Water', 'crosses between IT and OT directly', 'no industrial DMZ', 'Not allowed']],
  explain_cron: [{ expression: '0 9 * * 1-5' }, ['Next runs', 'OnCalendar']],
  chmod: [{ mode: '755' }, ['rwxr-xr-x']],
  test_regex: [{ pattern: '(\\d+)-(\\d+)', flags: 'g', text: 'a 10-20 b 30-40' }, ['2 match', '"10-20"']],
  decode_jwt: [{ token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkNvbnRvc28iLCJpYXQiOjE1MTYyMzkwMjJ9.c2lnbmF0dXJl' }, ['"sub": "1234567890"', 'not been verified']],
  hash_or_encode: [{ action: 'hash', text: 'abc' }, ['ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad']],
  convert_timestamp: [{ value: '1700000000', timeZone: 'Europe/London' }, ['2023-11-14']],
  uuid_ulid: [{ action: 'decode', value: '01890a5d-ac96-774b-bcce-b302099a8057' }, ['Version 7']],
  semver_range: [{ range: '^1.2.3', versions: ['1.2.0', '1.9.9', '2.0.0'] }, ['Highest match: 1.9.9']],
  convert_data_size: [{ number: '0xFF' }, ['Decimal: 255']],
  http_reference: [{ query: '502' }, ['502']],
  windows_error: [{ code: '0x80070005' }, ['0x80070005']],
  windows_event_id: [{ query: '4625' }, ['4625', 'Get-WinEvent']],
  cvss31_score: [{ vector: 'CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H' }, ['Base score: 9.8 (Critical)']],
  storage_iops: [{ iops: 10000, readPct: 70, raid: 'raid5', disk: 'hdd10', capacityTb: 10, diskTb: 2 }, ['Back-end IOPS: 19,000', 'Drives: 136', 'limited by iops']],
  rack_power_cooling: [{ items: [{ name: '2U server', qty: 10, watts: 600 }], loadPct: 50, growthPct: 0, pf: 1, supply: 'uk1', pduAmps: 32, redundant: true }, ['3,000 W', 'BTU/h', 'PDUs: 2']],
  check_password_policy: [{ minLength: 8, mfa: 'none', complexity: true, expiryDays: 90, blocklist: false }, ['Score:', 'Against guidance']],
  extract_iocs: [{ excludePrivate: false, text: 'Beacon to hxxps://evil-contoso[.]example/payload and 198.51.100.23, hash 44d88612fea8a8f36de82e1278abb02f, see CVE-2024-3400 and T1059.001' }, ['198[.]51[.]100[.]23', 'CVE-2024-3400', '44d88612fea8a8f36de82e1278abb02f']],
  scan_for_secrets: [{ text: Secrets.sample() }, ['Found:', 'Line ']],
  sanitize_log: [{ text: '2026-11-30 02:14:07 INFO Connecting to sql01.corp.contoso.com (10.20.4.15:1433) as CONTOSO\\svc-backup user jane.doe@contoso.com' }, ['Replaced:', 'Check the result']],
  build_ldap_filter: [{ objectType: 'user', conditions: [{ key: 'enabled' }, { key: 'pwdNeverExpires' }] }, ['Filter: (&', 'Get-ADUser']],
  check_homebridge_config: [{ config: '{"bridge":{"name":"Contoso Home","username":"0E:4A:2B:9C:11:7D","port":51826,"pin":"111-11-111"},"platforms":[{"platform":"config","port":51826}]}', generate: true }, ['HomeKit refuses', 'both use port 51826', /New username: [0-9A-F:]{17}/, /New setup code \(pin\): \d{3}-\d{2}-\d{3}/]],
  analyze_email_headers: [{ headers: SAMPLE_HEADERS }, ['Hops (oldest first)', 'mta-17.mailer.example.net', /Replies go to a different domain/, 'SCL']],
  decode_certificate: [{ pem: `${SAMPLE_CERT}\n${SAMPLE_CSR}` }, ['## 1. Certificate: CN=mail.contoso.com', '(self-signed)', 'DNS:autodiscover.contoso.com', 'SHA-256 fingerprint: ', '## 2. CSR']],
  build_csr: [{ cn: 'www.contoso.com', sans: 'contoso.com' }, ['Names: www.contoso.com, contoso.com', 'subjectAltName', 'openssl req', 'certreq -new']],
  build_security_headers: [{ server: 'caddy' }, ['# Caddyfile', 'Strict-Transport-Security', 'Content-Security-Policy-Report-Only', 'Report-only mode']],
  translate_firewall_rule: [{ targets: ['ufw', 'nsg'], ports: '22', src: '192.0.2.0/24', name: 'ssh-from-office' }, ['## ufw', 'ufw allow proto tcp from 192.0.2.0/24 to 10.0.1.10 port 22', '## Azure NSG', '--destination-port-ranges 22']],
  find_entra_role: [{ task: 'reset passwords', pimFor: 'alice@contoso.com' }, ['Least privilege: Password Administrator', 'Privileged Authentication Administrator', 'New-MgRoleManagementDirectoryRoleEligibilityScheduleRequest']],
  find_graph_permission: [{ query: 'list users', type: 'application' }, ['GET /users', 'Application: User.Read.All (needs admin consent)', 'Connect-MgGraph']],
  build_linux_acl: [{ path: '/srv/finance', entries: 'group:finance:rwX,user:bob:rX:d' }, ['setfacl -R -m g:finance:rwX', '/srv/finance', '# getfacl afterwards', 'group:finance:rwx']],
  build_m365_powershell: [{ task: 'full-access', values: { mailbox: 'shared@contoso.com', user: 'bob@contoso.com', automap: 'true' } }, ['Connect-ExchangeOnline', "Add-MailboxPermission -Identity 'shared@contoso.com' -User 'bob@contoso.com' -AccessRights FullAccess", '-WhatIf']],
  build_copy_command: [{ tool: 'rsync', rsync: { del: true } }, ['rsync -a', '--delete', 'Dry run', 'removes destination files']],
  size_virtualisation_hosts: [{ vms: 50, vcpus: 200, ramGB: 800 }, [/^Hosts: \d+/, 'Physical cores:', 'Windows Server']],
  compare_reservations: [{ hourly: 0.1, instances: 2 }, ['Compared over 3 years:', 'On-demand / pay-as-you-go: $5,256', '3-year commitment', 'pays off above']],
  compare_vmware_exit: [{}, ['VMware cores billed: 192', '## Stay on VMware (VVF)', '## Hyper-V', '## Proxmox']],
  compare_cloud_onprem_tco: [{ years: 3 }, ['Year 1: on-premises', 'Year 3:', 'After 3 years:']],
  estimate_shutdown_savings: [{}, ['On 60 hours a week, off 108.', 'saves £1,802 a month', '## Azure', '## AWS']],
  plan_storage_tiering: [{ cloud: 'aws' }, ['all hot', 'Data by tier (GB)', '# Lifecycle policy', '# Apply']],
  estimate_backup_storage: [{}, ['Repository: ', '33 restore points', 'Off-site copy', 'Transfer: a full takes']],
  estimate_egress_cost: [{ internetTB: 1, crossZoneTB: 0, interRegionTB: 0, natTB: 0 }, ['last checked', /^AWS: \$\d/m, /^Azure: \$\d/m]],
  estimate_llm_cost: [{ providers: ['Anthropic'] }, ['last checked', '- Anthropic Claude', 'a month']],
  estimate_llm_vram: [{}, ['Llama 3.1 8B at q4_k_m', 'Memory: 6.4 GB', 'fits with', 'Longest context that fits']],
  count_tokens: [{ text: 'The quick brown fox jumps over the lazy dog. '.repeat(50) }, ['About 501 tokens', '450 words', 'Exact count: tiktoken']],
  convert_vm_size: [{ name: 'Standard_D4s_v5' }, ['4 vCPU, 16 GiB', '## AWS', 'm7i.xlarge', '## Google Cloud']],
  size_ups: [{ devices: [{ name: 'Server', watts: 350, qty: 2 }, { name: 'Switch', watts: 60 }] }, ['Load: 760 W', 'next standard size 1,500 VA', 'about 6 minutes']],
  format_sql: [{ sql: 'select a,b from t where a=1 and b=2', dialect: 'postgres' }, ['SELECT', 'FROM t', 'WHERE']],
  diff_text: [{ left: '{"a":1,"b":{"c":2}}', right: 'a: 1\nb:\n  c: 3\nd: true', mode: 'structure' }, ['2 difference(s)', 'b.c: changed 2 → 3', 'd: added true']],
  build_docker_compose: [{ project: 'shop', services: [{ name: 'web', image: 'nginx:1.27', ports: '8080:80', dependsOn: 'db' }, { name: 'db', image: 'postgres:17', env: 'POSTGRES_PASSWORD=changeme', volumes: 'pg:/var/lib/postgresql/data' }] }, ['services:', 'nginx:1.27', 'postgres:17', 'depends_on']],
  generate_dockerfile: [{ stack: 'python' }, ['FROM python:', 'USER', 'HEALTHCHECK', '# .dockerignore']],
  generate_kubernetes_yaml: [{ name: 'shop', image: 'ghcr.io/contoso/shop:1.4.2', env: 'LOG_LEVEL=info' }, ['kind: Deployment', 'kind: Service', 'ghcr.io/contoso/shop:1.4.2', 'kind: ConfigMap', 'kubectl apply -f shop.yaml']],
  generate_systemd_unit: [{ name: 'backup', timer: true }, ['[Service]', '[Timer]', 'systemctl']],
  build_ssh_config: [{ hosts: [{ alias: 'bastion', hostname: 'bastion.contoso.com', user: 'alice' }, { alias: 'web1', hostname: '10.0.1.10', jump: 'bastion' }] }, ['Host bastion', 'ProxyJump bastion', 'ssh-keygen']],
  build_sudoers: [{ file: 'webops', rules: [{ who: '%webops', commands: '/usr/bin/systemctl restart nginx', nopasswd: true }, { who: 'bob', commands: '/usr/bin/vim', nopasswd: false }] }, ['%webops', 'NOPASSWD', 'visudo', /WARN|ERROR/]],
  build_fstab_mount: [{ kind: 'nfs', server: 'nas01.contoso.local', share: '/exports/projects', mountpoint: '/mnt/projects' }, ['# /etc/fstab', 'nas01.contoso.local:/exports/projects', 'nfs  vers=4.2', 'nofail']],
  generate_logrotate: [{ name: 'shop', paths: '/var/log/shop/*.log' }, ['/var/log/shop/*.log {', 'rotate 14', 'logrotate --debug /etc/logrotate.d/shop']],
  generate_reverse_proxy: [{ server: 'caddy', domain: 'app.contoso.com' }, ['app.contoso.com', 'reverse_proxy']],
  generate_tls_config: [{ server: 'nginx', level: 'modern' }, ['ssl_protocols TLSv1.3', '# Test']],
  generate_cicd_pipeline: [{ platform: 'github', stack: 'node' }, ['on:', 'actions/checkout', 'dependabot']],
  generate_ansible_playbook: [{ family: 'debian' }, ['hosts:', 'ansible.builtin.apt', 'ansible-playbook']],
  generate_iac_snippet: [{ target: 'bicep', workload: 'shop' }, ['param', 'shop']],
  check_home_assistant_yaml: [{ yaml: 'alias: Hall light\ntrigger:\n  - platform: state\n    entity_id: binary_sensor.hall_motion\n    to: "on"\naction:\n  - service: light.turn_on\n    target:\n      entity_id: light.hall\n' }, ['Upgraded:', 'triggers:', 'action: light.turn_on']],
  build_esphome_config: [{ board: 'esp32dev', name: 'hall-sensor' }, ['esphome:', '!secret', '# secrets.yaml']],
  translate_powershell_bash: [{ query: 'list processes' }, ['PowerShell:', 'Bash:', 'Get-Process']],
  run_jq: [{ json: '{"users":[{"name":"ann","admin":true},{"name":"bob","admin":false}]}', query: '.users[] | select(.admin) | .name' }, ['"ann"']],
  write_adr: [{ title: 'Use PostgreSQL for orders', options: [{ name: 'PostgreSQL', pros: ['Open source'], cons: ['New skills'] }, { name: 'MySQL' }], chosen: 'mysql', rationale: 'the team knows it' }, ['0001-use-postgresql-for-orders.md', 'Chosen option: **MySQL**', 'Good, because open source', 'Still missing']],
  check_raci: [{ roles: ['Ops', 'Security'], tasks: [{ name: 'Patch', codes: ['R', 'A'] }, { name: 'Audit', codes: ['A', 'A'] }] }, ['| Patch | R | A |', 'ERROR', '2 Accountable']],
  score_decision: [{ criteria: [{ name: 'Cost', weight: 5 }, { name: 'Risk', weight: 4 }], options: [{ name: 'Buy', scores: [2, 5] }, { name: 'Build', scores: [4, 2] }] }, ['**66.7%** (#1)', 'A near tie: the gap is 4.4 points', 'With “Cost” counting double, Build would win.']],
  build_raid_log: [{ project: 'Contoso move', today: '2026-12-22', items: [{ kind: 'risk', title: 'Supplier late', likelihood: 4, impact: 4, due: '2026-12-01' }] }, ['R01', '16 Critical', 'has no owner', 'overdue']],
  write_incident_update: [{ service: 'online checkout', organisation: 'Contoso', severity: 'SEV1', stage: 'identified', impact: 'some card payments fail', audiences: ['status', 'exec'] }, ['## Status page', '## Executive update', 'Subject: SEV1', 'Some card payments fail']],
  write_postmortem: [{ title: 'Checkout outage', timeline: [{ at: '2026-12-22T09:00', kind: 'start', text: 'Certificate expired' }, { at: '2026-12-22T09:12', kind: 'detect', text: 'Alert' }], factors: [{ kind: 'Process', text: 'Human error during renewal' }] }, ['**Time to detect** | 12 min', '“Human error” sounds like blame']],
  assess_change_risk: [{ title: 'Upgrade VPN gateway', service: 'A business-critical service', users: 'The whole organisation', outage: 'None', complexity: 'One setting or component', experience: 'Never', testing: 'Not tested', backout: 'No backout possible', timing: 'Business hours', plan: ['Back up', 'Upgrade'] }, ['**Type** | Normal', '- Testing: Not tested', '- How complex is it? One setting', '2. Upgrade']],
  incident_priority: [{ usersAffected: 'organisation', criticalService: true }, ['Priority: P1 (Critical), treat as a major incident', 'respond in 15 min']],
  plan_migration_waves: [{ perWave: 2, apps: [{ name: 'Intranet', criticality: 1, complexity: 1 }, { name: 'Shop', criticality: 3, dependsOn: ['ShopDB'] }, { name: 'ShopDB', criticality: 3 }, { name: 'HR', dependsOn: ['Payroll'] }] }, ['## Pilot', '- Shop (rehost) + ShopDB (rehost)', '“Payroll”, which isn’t in the list']],
  build_capture_filter: [{ hosts: ['192.0.2.10'], ports: '443', protocol: 'tcp', excludeSsh: true }, ['tcp and host 192.0.2.10 and port 443 and not port 22', 'tcp.port == 443', 'pktmon filter add']],
  infer_schema: [{ sample: '[{"orderId":1,"placedAt":"2026-12-22T09:00:00Z"},{"orderId":2,"placedAt":"2026-12-22T10:00:00Z","note":"x"}]', name: 'orders', output: 'sqlserver' }, ['CREATE TABLE [dbo].[orders]', '[placed_at] datetimeoffset NOT NULL', 'Inferred from 2 record(s)']],
  plan_oncall_rota: [{ start: '2026-12-21', weeks: 3, people: [{ name: 'Ann', away: ['2026-12-24..2026-12-28'] }, { name: 'Bo' }, { name: 'Cy' }], weekdayAllowance: 20 }, ['| 2026-12-21 | 2026-12-27 | Bo |', '## Fairness']],
  build_business_case: [{ title: 'Replace file servers', options: [{ name: 'Do nothing', runPerYear: 50000 }, { name: 'SharePoint', upfront: 40000, runPerYear: 20000, benefitPerYear: 10000 }] }, ['We recommend **SharePoint**', '£106,923', 'optimism bias']],
  write_log_query: [{ source: 'web_access', filters: [{ field: 'status', op: '>=', value: '500' }], calculate: 'count', groupBy: 'host', timeBucket: '5m' }, ['| summarize Result = count() by bin(TimeGenerated, 5m), host', 'by bin(5m) as time, host', '| sort time asc', 'FROM web_access']],
  estimate_battery_life: [{ battery: 'cr2032', targetYears: 5 }, ['Estimated life:', 'By reporting interval:', '(peak current is too high for it)', /For 5 years|isn’t possible/]],
  lorawan_airtime: [{ payloadBytes: 12, sendEveryMinutes: 15 }, ['EU868 (Europe, UK): 12 bytes', '| DR5 SF7/125 | 61.7 ms |', '| DR0 SF12/125 | 1,482.8 ms |', 'over TTN fair use']],
  rf_link_budget: [{ radio: 'ble1m', environment: 'office', distanceMetres: 500, walls: { brick: 2 } }, ['the link won’t work', 'including 16 dB for walls', 'UK/EU limit for this band: 20 dBm']],
  estimate_iot_data: [{ devices: 100, interval: 10, proto: 'mqtt-tcp' }, ['100 device(s), a reading every 10 s', 'Same data over each protocol', 'clear text']],
  decode_modbus: [{ registers: '0x0000 0x4148', expected: 12.5 }, ['| CDAB | 12.5 |', 'Matches 12.5: float32 in CDAB order']],
  build_modbus_request: [{ reference: 40108, quantity: 3, unit: 17 }, ['Function 3 (Read holding registers), unit 17, wire address 107', 'RTU: 11 03 00 6B 00 03 76 87', 'TCP: 00 01 00 00 00 06 11 03 00 6B 00 03']],
  fibre_link_budget: [{ optic: '10g-sr', fibre: 'OM3', metres: 280, connectors: 4 }, ['Over budget by 0.24 dB', 'against a limit of 2.6 dB', '280 m of 300 m', '1000BASE-SX']],
  plan_capacity: [{ users: 20000, azs: 3 }, ['Instances:', 'in each of 3 zone(s)', 'if a zone fails', 'minReplicas:', 'Assumed, because you didn’t say']],
  rank_automation: [{ tasks: [{ name: 'Starter accounts', timesPerMonth: 25, minutesEach: 45, hoursToAutomate: 40 }, { name: 'Yearly report', timesPerMonth: 0.08, minutesEach: 60, hoursToAutomate: 40 }] }, ['| 1 | Starter accounts |', 'Not worth automating on time alone: Yearly report']],
  cloud_unit_cost: [{ unit: 'order', volumePerMonth: 1000, growthPctPerMonth: 10, targetPerUnit: 1.5, costs: [{ service: 'Compute', monthly: 1000, fixedPct: 50 }, { service: 'Support', monthly: 1000, fixedPct: 100 }] }, ['£2.00 per order now (£1.50 fixed, £0.50 variable), from £2,000.00 a month', '1,500 orders', '| 12 |']],
  build_sla: [{ service: 'Customer portal', teams: [{ name: 'Web team', kind: 'resolver', priorities: { P1: { responseMinutes: 15, resolveHours: 6 }, P2: { responseMinutes: 30, resolveHours: 5 }, P3: { responseMinutes: 60, resolveHours: 8 }, P4: { responseMinutes: 60, resolveHours: 40 } } }] }, ['# Service Level Agreement: Customer portal', '# Operational Level Agreement: Web team', 'P1: the OLAs add up to 6.25 hours but the SLA promises 4 hours']],
  build_data_contract: [{ name: 'Store orders', schema: 'CREATE TABLE orders (order_id uuid PRIMARY KEY, email text NOT NULL, total numeric(10,2))', owner: 'Retail', ownerEmail: 'data@contoso.example.com', columns: [{ name: 'total', description: 'Order total in GBP' }], rules: [{ kind: 'unique', column: 'order_id' }] }, ['apiVersion: v3.2.0', 'store_orders', 'Order total in GBP', 'Marked as personal data, partly from column names: email']],
  generate_gitignore: [{ templates: ['node', 'python'], extra: '*.secret' }, ['node_modules/', '__pycache__/', '# Project-specific', '*.secret']],
  plan_disaster_recovery: [{ workloads: [{ name: 'Payments', rto: '15m', rpo: '0' }, { name: 'Intranet', rto: '2d', rpo: '1d' }], components: [{ name: 'SQL', sla: 99.9 }] }, ['Payments (RTO 15 min, RPO zero): Multi-site active/active', 'Intranet (RTO 2 days, RPO 1 day): Backup and restore', '99.9% available']],
  plan_wifi: [{ floors: 1, areaPerFloor: 1000, users: 80 }, ['**4 access points**', '| AP-1-01 | 1 | 1 |']],
  compare_teams_policies: [{ policies: TEAMS_SAMPLE, reference: 'Global', target: 'Contoso-Sales' }, ['# Meeting policy comparison', 'Who can bypass the lobby', "Set-CsTeamsMeetingPolicy -Identity 'Contoso-Sales' @settings"]],
  build_intune_compliance: [{ platforms: ['windows'], level: 'strict' }, ['graph.microsoft.com/beta/', '"signatureOutOfDate": true', '"tpmRequired": true']],
  build_m365_governance: [{ org: 'Contoso', tenant: 'contoso', creatorsGroup: 'Teams Creators', expiryContact: 'it@contoso.com' }, ['Only members of **Teams Creators**', "throw 'Group not found: Teams Creators'", 'contoso-admin.sharepoint.com']],
  build_nfrs: [{ system: 'Portal', attributes: ['availability'], values: { cost: { monthly: '£900' } } }, ['NFR-AV-01', 'shall not exceed £900 a month']],
  build_high_level_design: [{ name: 'Portal', purpose: 'Let customers see orders' }, ['# Portal: high-level design', 'Let customers see orders', '**TODO:**']],
  screen_dpia: [{ project: 'CCTV', applies: ['e3', 'e5'] }, ['A DPIA is likely to be required', '- [x] Systematic monitoring']],
  joiner_mover_leaver_checklist: [{ stage: 'leaver', powershell: true }, ['Block sign-in', 'DeviceManagementManagedDevices.PrivilegedOperations.All', 'I have left the organisation']],
  plan_purview_labels: [{ org: 'Contoso', sensitivity: [{ name: 'Confidential', tooltip: 'x' }, { name: 'Staff', group: 'Confidential', tooltip: 'y' }], retention: [{ name: 'Finance', years: 7 }] }, ['| Confidential › Staff |', '-IsLabelGroup', '-Labels "Confidential-Staff"', '-RetentionDuration 2555']],
  build_agent_instructions: [{ target: 'claude', name: 'Shop', test: 'npm test' }, ['File: CLAUDE.md', '`npm test`']],
  build_ai_use_policy: [{ org: 'Contoso', tools: [{ name: 'Copilot' }] }, ['# Contoso AI Acceptable Use Policy', 'These are not allowed:', '| Copilot | Approved | Internal |']],
  build_data_product_canvas: [{ name: 'Orders', outputs: 'orders: table: db.orders', format: 'odps' }, ['kind: DataProduct', 'name: Orders', '% complete']],
  build_kb_article: [{ title: 'Printer offline', steps: ['Navigate to Settings', 'Restart it'] }, ['1. Navigate to Settings', 'navigate to → go to']],
  check_psti_readiness: [{ product: 'Sensor', answers: { 'pw-counter': 'no' } }, ['[Missing] No universal default passwords: Unique passwords are not based on incremental counters', '[Not assessed] No universal default passwords: Every password']],
  build_golden_signals: [{ service: 'check out: a' }, ['service: "check out: a"', 'or vector(0)) == 0']],
  build_ai_vendor_questionnaire: [{ vendor: 'Fabrikam AI' }, ['# AI supplier questionnaire: Fabrikam AI', 'Red flag:']],
  build_supplier_security_questionnaire: [{ supplier: 'Fabrikam' }, ['**Risk tier 2**', '**GOV-1.**']],
}

describe('MCP tools', () => {
  it('has a test case for every tool', () => {
    expect(MCP_TOOLS.map((t) => t.name).filter((n) => !(n in CASES))).toEqual([])
  })
  for (const t of MCP_TOOLS) {
    it(`${t.name} returns the expected result`, async () => {
      const [args, expects] = CASES[t.name]!
      const parsed = z.object(t.input).parse(args)
      const out = await t.run(parsed)
      expect(out).not.toMatch(/^Error:/)
      for (const e of expects) expect(out).toMatch(typeof e === 'string' ? new RegExp(e.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')) : e)
    })
  }
})

describe('document builders explain bad input', () => {
  const call = (name: string, args: Record<string, unknown>) => { const t = MCP_TOOLS.find((x) => x.name === name)!; return t.run(z.object(t.input).parse(args)) }
  it('names the row that doesn’t fit', async () => {
    expect(await call('score_decision', { criteria: [{ name: 'Cost', weight: 5 }], options: [{ name: 'Buy', scores: [2, 5] }, { name: 'Build', scores: [4] }] })).toBe('Error: "Buy" has 2 score(s) for 1 criteria')
    expect(await call('check_raci', { roles: ['Ops'], tasks: [{ name: 'Patch', codes: ['R', 'A'] }] })).toMatch(/^Error: "Patch" has 2 code/)
    expect(await call('write_adr', { title: 'x', options: [{ name: 'A' }], chosen: 'B' })).toMatch(/^Error: chosen "B"/)
    expect(await call('infer_schema', { sample: 'hello' })).toMatch(/^Error:/)
  })
  it('says what is wrong with engineering inputs', async () => {
    expect(await call('build_modbus_request', { reference: 30001, values: [1] })).toBe('Error: input registers are read-only')
    expect(await call('build_modbus_request', { address: 0, values: [70000] })).toBe('Error: 70000 doesn’t fit in uint16')
    expect(await call('build_modbus_request', { address: 0, functionCode: 6, values: [1, 2] })).toMatch(/use 16 for 2/)
    expect(await call('decode_modbus', {})).toBe('Error: give registers or a frame')
    expect(await call('decode_modbus', { frame: '11 03 00 6B 00 03 76 88' })).toMatch(/CRC doesn’t match/)
    expect(await call('build_data_contract', { name: 'x', schema: 'create table t (a int)', columns: [{ name: 'b' }] })).toBe('Error: "b" isn’t a column in the schema: a')
    expect(await call('plan_capacity', { cpuMsPerRequest: 0 })).toMatch(/^Error:/)
    expect(await call('estimate_battery_life', { reportEveryMinutes: 0.001 })).toMatch(/awake for longer/)
  })
})

describe('batch 6 refuses what won’t work', () => {
  const call = (name: string, args: Record<string, unknown>) => { const t = MCP_TOOLS.find((x) => x.name === name)!; return t.run(z.object(t.input).parse(args)) }
  it('says why instead of writing configuration', async () => {
    const side = (name: string, net: string) => ({ name, platform: 'azure', publicIp: '203.0.113.10', networks: [net] })
    expect(await call('build_vpn_tunnel', { siteA: side('a', '10.0.0.0/8'), siteB: side('b', '10.1.0.0/16') })).toMatch(/won’t work[\s\S]*overlap/)
    await expect(async () => call('build_vpn_tunnel', { siteA: side('a"; rm', '10.0.0.0/8'), siteB: side('b', '10.1.0.0/16') })).rejects.toThrow()
    expect(await call('design_mqtt_topics', { topics: [{ pattern: '$SYS/x' }] })).toMatch(/No rules were written/)
    expect(await call('build_cloud_budget', { cloud: 'gcp', name: 'a', amount: 1, startMonth: '2027-01', format: 'bicep' })).toMatch(/Bicep is Azure only/)
    expect(await call('estimate_query_cost', { tables: [{ name: 'a', gb: 1, format: 'csv', columns: 1, daysOfData: 1 }], queries: [{ name: 'q', table: 'b', daysRead: 1, runsPerDay: 1 }] })).toMatch(/isn’t in the tables: a/)
    expect(await call('allocate_kubernetes_cost', { nodePools: [{ nodes: 1, vcpu: 1, memoryGiB: 1, hourlyPrice: 1 }], namespaces: 'nothing here' })).not.toMatch(/NaN/)
  })
})

describe('batch 7 says what is missing', () => {
  const call = (name: string, args: Record<string, unknown>) => { const t = MCP_TOOLS.find((x) => x.name === name)!; return t.run(z.object(t.input).parse(args)) }
  it('asks for it instead of guessing', async () => {
    expect(await call('choose_iot_protocol', {})).toMatch(/^Error: answer at least one question: range, /)
    expect(await call('estimate_ai_roi', { product: 'claude-team', users: 5, hourlyCost: 30 })).toMatch(/^Error: Claude Team .* listed in \$/)
    expect(await call('compare_day_rate_salary', {})).toMatch(/^Error: give a dayRate/)
    expect(await call('build_mcp_config', { client: 'vscode', servers: [{ type: 'git' }] })).toBe('Error: git needs a repository')
    expect(await call('build_data_quality_rules', { table: 'a', rules: 'x: nonsense' })).toMatch(/^Error: .*Unknown check/)
    expect(await call('decode_email_bounce', { bounce: 'hello there' })).toMatch(/^No status code found/)
    await expect(async () => call('build_mcp_config', { client: 'claude-code', servers: [{ type: 'custom-http', url: 'https://x.example/$(id)' }] })).rejects.toThrow()
  })
})

describe('batch 8 refuses what it can’t do properly', () => {
  const call = (name: string, args: Record<string, unknown>) => { const t = MCP_TOOLS.find((x) => x.name === name)!; return t.run(z.object(t.input).parse(args)) }
  it('says why', async () => {
    expect(await call('plan_disaster_recovery', { workloads: [{ name: 'X', rto: 'soon', rpo: '1h' }] })).toBe('Error: "X": write times like 15m, 4h or 2d')
    expect(await call('plan_wifi', { floors: 50, areaPerFloor: 100_000, users: 10 })).toMatch(/^Error: this needs about 20,000/)
    expect(await call('compare_teams_policies', { policies: 'Name : x\nFoo : y' })).toMatch(/^Error: none of these settings/)
    expect(await call('compare_teams_policies', { policies: TEAMS_SAMPLE, reference: 'Global', target: 'Nope' })).toMatch(/^Error: policy not found; .*Contoso-Sales/)
    expect(await call('build_m365_governance', { org: 'C', tenant: 'c' })).toMatch(/^Error: Name the security group/)
    expect(await call('build_nfrs', { check: ['The system must be fast', 'Respond in 300 ms'] })).toMatch(/^VAGUE \("fast"\)[\s\S]*\nOK: Respond/)
    expect(await call('build_nfrs', { values: { cost: { weekly: '1' } } })).toBe('Error: cost has no field "weekly"; use monthly')
    expect(await call('plan_purview_labels', { org: 'C', retention: [{ name: 'A, B', years: 1 }] })).toMatch(/ERROR: “A, B”: leave commas out[\s\S]*No PowerShell was written/)
    expect(await call('check_psti_readiness', { product: 'X', output: 'securityTxt' })).toMatch(/^Error:/)
  })
})

describe('clocks', () => {
  it('reads the time in the zone the caller names, and leaves other labels alone', () => {
    const now = new Date('2026-07-01T20:30:00Z')
    expect([clockIn('UTC', now), clockIn('Europe/London', now)].map((d) => d.getHours())).toEqual([20, 21])
    expect(clockIn('UK time', now)).toBe(now)
    expect(clockIn('Not/AZone', now)).toBe(now)
  })
})
