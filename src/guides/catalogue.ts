/**
 * The setup guides plan (setup guides part 2 §3). Each wave's guides are added here as `planned` when the
 * wave starts and flipped to `live` as they publish; the roadmap and ROADMAP.md read this list. The guide
 * content itself lives in Payload, seeded from src/seed/guides/<slug>.ts.
 */
import type { GuideCategory, GuideType } from './types'

export type GuidePlanStatus = 'planned' | 'in-development' | 'live'
export type GuidePlan = {
  slug: string
  title: string
  /** D = deadline and 2027 guides, M = MCP guides, V = VMware exit and virtualisation guides (content plan, 12 Dec 2026), written ahead of the G waves. */
  wave: 'D' | 'M' | 'V' | 'G1' | 'G2' | 'G3' | 'G4' | 'G5' | 'G6' | 'G7' | 'G8'
  category: GuideCategory
  guideType: GuideType
  vendors: string[]
  status: GuidePlanStatus
  /** Lock-out risk (part 2 §2.3.2): stays a draft until Chalks approves it. */
  lockoutRisk?: boolean
  notation: 'azure' | 'aws' | 'network' | 'archimate'
}

export const GUIDE_PLAN: GuidePlan[] = [
  { slug: 'entra-id-tenant-security-baseline', title: 'Microsoft Entra ID tenant security baseline', wave: 'G1', category: 'identity', guideType: 'baseline', vendors: ['microsoft'], status: 'in-development', lockoutRisk: true, notation: 'azure' },
  { slug: 'entra-break-glass-accounts', title: 'Break-glass (emergency access) accounts in Microsoft Entra ID', wave: 'G1', category: 'identity', guideType: 'baseline', vendors: ['microsoft'], status: 'in-development', lockoutRisk: true, notation: 'azure' },
  { slug: 'conditional-access-baseline', title: 'Conditional Access baseline policy set', wave: 'G1', category: 'identity', guideType: 'baseline', vendors: ['microsoft'], status: 'in-development', lockoutRisk: true, notation: 'azure' },
  { slug: 'exchange-online-spf-dkim-dmarc', title: 'Exchange Online SPF, DKIM and DMARC', wave: 'G1', category: 'email', guideType: 'baseline', vendors: ['microsoft'], status: 'live', notation: 'azure' },
  { slug: 'aws-new-account-lockdown', title: 'AWS new-account lockdown', wave: 'G1', category: 'aws', guideType: 'baseline', vendors: ['aws'], status: 'live', notation: 'aws' },
  { slug: 'azure-hub-and-spoke-network', title: 'Azure hub-and-spoke network', wave: 'G1', category: 'azure', guideType: 'deploy', vendors: ['azure'], status: 'live', notation: 'azure' },
  { slug: 'opnsense-baseline', title: 'OPNsense firewall baseline', wave: 'G1', category: 'firewalls-vpn', guideType: 'baseline', vendors: ['opnsense'], status: 'in-development', lockoutRisk: true, notation: 'network' },
  { slug: 'fortigate-azure-site-to-site-vpn', title: 'FortiGate to Azure site-to-site VPN', wave: 'G1', category: 'firewalls-vpn', guideType: 'integrate', vendors: ['fortinet', 'azure'], status: 'live', notation: 'azure' },
  { slug: 'caddy-reverse-proxy-automatic-https', title: 'Caddy reverse proxy with automatic HTTPS', wave: 'G1', category: 'linux-devops', guideType: 'deploy', vendors: ['caddy'], status: 'live', notation: 'network' },
  { slug: 'github-actions-pull-only-deploy', title: 'GitHub Actions: build a container and deploy by pull-only', wave: 'G1', category: 'linux-devops', guideType: 'deploy', vendors: ['github'], status: 'live', notation: 'archimate' },
  // Wave G2: Microsoft depth (setup guides part 2 §3). Built in batches of five (GC4 onwards).
  { slug: 'entra-mfa-passkey-rollout', title: 'MFA and passkey rollout in Microsoft Entra ID', wave: 'G2', category: 'identity', guideType: 'deploy', vendors: ['microsoft'], status: 'in-development', lockoutRisk: true, notation: 'azure' },
  { slug: 'entra-privileged-identity-management', title: 'Privileged Identity Management (PIM) for Entra roles', wave: 'G2', category: 'identity', guideType: 'deploy', vendors: ['microsoft'], status: 'in-development', lockoutRisk: true, notation: 'azure' },
  { slug: 'entra-connect-cloud-sync', title: 'Microsoft Entra Cloud Sync', wave: 'G2', category: 'identity', guideType: 'deploy', vendors: ['microsoft'], status: 'live', notation: 'azure' },
  { slug: 'entra-self-service-password-reset', title: 'Self-service password reset (SSPR)', wave: 'G2', category: 'identity', guideType: 'deploy', vendors: ['microsoft'], status: 'live', notation: 'azure' },
  { slug: 'entra-saml-sso-enterprise-app', title: 'SAML single sign-on for an enterprise app', wave: 'G2', category: 'sso', guideType: 'integrate', vendors: ['microsoft'], status: 'live', notation: 'azure' },
  { slug: 'entra-b2b-guest-settings', title: 'Microsoft Entra B2B guest access settings', wave: 'G2', category: 'identity', guideType: 'baseline', vendors: ['microsoft'], status: 'live', notation: 'azure' },
  { slug: 'entra-access-reviews', title: 'Access reviews for groups, apps and roles', wave: 'G2', category: 'identity', guideType: 'operate', vendors: ['microsoft'], status: 'live', notation: 'azure' },
  { slug: 'entra-app-secret-certificate-rotation', title: 'App registration secret and certificate rotation', wave: 'G2', category: 'identity', guideType: 'operate', vendors: ['microsoft'], status: 'live', notation: 'azure' },
  { slug: 'entra-global-secure-access-private-access', title: 'Global Secure Access: Private Access basics', wave: 'G2', category: 'identity', guideType: 'deploy', vendors: ['microsoft'], status: 'live', notation: 'azure' },
  { slug: 'defender-office-365-preset-policies', title: 'Defender for Office 365 preset security policies', wave: 'G2', category: 'email', guideType: 'baseline', vendors: ['microsoft'], status: 'live', notation: 'azure' },
  { slug: 'sharepoint-onedrive-external-sharing', title: 'SharePoint and OneDrive external sharing lockdown', wave: 'G2', category: 'microsoft-365', guideType: 'baseline', vendors: ['microsoft'], status: 'live', notation: 'azure' },
  { slug: 'purview-sensitivity-labels', title: 'Microsoft Purview sensitivity labels', wave: 'G2', category: 'microsoft-365', guideType: 'deploy', vendors: ['microsoft'], status: 'live', notation: 'azure' },
  { slug: 'purview-data-loss-prevention', title: 'Microsoft Purview data loss prevention (DLP)', wave: 'G2', category: 'microsoft-365', guideType: 'deploy', vendors: ['microsoft'], status: 'live', notation: 'azure' },
  { slug: 'purview-retention-policies', title: 'Microsoft Purview retention policies', wave: 'G2', category: 'microsoft-365', guideType: 'deploy', vendors: ['microsoft'], status: 'live', notation: 'azure' },
  { slug: 'teams-external-access-guest-settings', title: 'Teams external access and guest settings', wave: 'G2', category: 'microsoft-365', guideType: 'baseline', vendors: ['microsoft'], status: 'live', notation: 'azure' },
  { slug: 'exchange-shared-room-mailboxes', title: 'Shared mailboxes and room and resource mailboxes', wave: 'G2', category: 'microsoft-365', guideType: 'deploy', vendors: ['microsoft'], status: 'live', notation: 'azure' },
  { slug: 'intune-windows-autopilot', title: 'Windows Autopilot with Intune', wave: 'G2', category: 'windows', guideType: 'deploy', vendors: ['microsoft'], status: 'live', notation: 'azure' },
  { slug: 'intune-compliance-conditional-access', title: 'Intune device compliance with Conditional Access', wave: 'G2', category: 'endpoint', guideType: 'integrate', vendors: ['microsoft'], status: 'in-development', lockoutRisk: true, notation: 'azure' },
  { slug: 'intune-bitlocker', title: 'BitLocker with Intune', wave: 'G2', category: 'windows', guideType: 'baseline', vendors: ['microsoft'], status: 'live', notation: 'azure' },
  { slug: 'intune-windows-laps', title: 'Windows LAPS with Intune', wave: 'G2', category: 'windows', guideType: 'baseline', vendors: ['microsoft'], status: 'live', notation: 'azure' },
  { slug: 'intune-windows-update-rings-autopatch', title: 'Windows update rings and Autopatch', wave: 'G2', category: 'windows', guideType: 'operate', vendors: ['microsoft'], status: 'live', notation: 'azure' },
  { slug: 'intune-app-protection-policies', title: 'iOS and Android app protection (MAM) policies', wave: 'G2', category: 'endpoint', guideType: 'baseline', vendors: ['microsoft'], status: 'live', notation: 'azure' },
  { slug: 'intune-macos-enrolment', title: 'macOS enrolment basics with Intune', wave: 'G2', category: 'endpoint', guideType: 'deploy', vendors: ['microsoft'], status: 'live', notation: 'azure' },
  { slug: 'defender-endpoint-onboarding-intune', title: 'Defender for Endpoint onboarding with Intune', wave: 'G2', category: 'endpoint-security', guideType: 'deploy', vendors: ['microsoft'], status: 'live', notation: 'azure' },
  { slug: 'defender-antivirus-asr-baseline', title: 'Microsoft Defender Antivirus and ASR rules baseline', wave: 'G2', category: 'windows', guideType: 'baseline', vendors: ['microsoft'], status: 'live', notation: 'azure' },
  { slug: 'active-directory-new-forest', title: 'A new Active Directory forest', wave: 'G2', category: 'windows-server', guideType: 'deploy', vendors: ['microsoft'], status: 'live', notation: 'network' },
  { slug: 'windows-server-dns-dhcp', title: 'DNS and DHCP on Windows Server', wave: 'G2', category: 'windows-server', guideType: 'deploy', vendors: ['microsoft'], status: 'live', notation: 'network' },
  { slug: 'group-policy-security-baseline', title: 'Group Policy security baseline', wave: 'G2', category: 'windows', guideType: 'baseline', vendors: ['microsoft'], status: 'in-development', lockoutRisk: true, notation: 'network' },
  { slug: 'ad-cs-two-tier-pki', title: 'Two-tier AD CS public key infrastructure', wave: 'G2', category: 'windows-server', guideType: 'deploy', vendors: ['microsoft'], status: 'live', notation: 'network' },
  { slug: 'wsus-windows-updates', title: 'WSUS for Windows updates', wave: 'G2', category: 'windows', guideType: 'deploy', vendors: ['microsoft'], status: 'live', notation: 'network' },
  { slug: 'hyper-v-failover-cluster', title: 'Hyper-V failover cluster', wave: 'G2', category: 'virtualisation', guideType: 'deploy', vendors: ['microsoft'], status: 'live', notation: 'network' },
  { slug: 'dfs-namespaces', title: 'DFS namespaces', wave: 'G2', category: 'windows-server', guideType: 'deploy', vendors: ['microsoft'], status: 'live', notation: 'network' },
  { slug: 'exchange-hybrid', title: 'Exchange hybrid with Exchange Online', wave: 'G2', category: 'email', guideType: 'integrate', vendors: ['microsoft'], status: 'live', notation: 'azure' },
  { slug: 'domain-controller-upgrade', title: 'Domain controller upgrade to a newer Windows Server', wave: 'G2', category: 'windows-server', guideType: 'migrate', vendors: ['microsoft'], status: 'in-development', lockoutRisk: true, notation: 'network' },
  { slug: 'azure-landing-zone-starter', title: 'Azure landing zone starter', wave: 'G2', category: 'azure', guideType: 'deploy', vendors: ['azure'], status: 'live', notation: 'azure' },
  { slug: 'azure-site-to-site-vpn-gateway', title: 'Azure site-to-site VPN gateway', wave: 'G2', category: 'azure', guideType: 'integrate', vendors: ['azure'], status: 'live', notation: 'azure' },
  { slug: 'azure-private-endpoint-dns', title: 'Azure private endpoint and private DNS', wave: 'G2', category: 'azure', guideType: 'deploy', vendors: ['azure'], status: 'live', notation: 'azure' },
  { slug: 'azure-bastion', title: 'Azure Bastion', wave: 'G2', category: 'azure', guideType: 'deploy', vendors: ['azure'], status: 'live', notation: 'azure' },
  { slug: 'azure-key-vault-managed-identity', title: 'Azure Key Vault with managed identity', wave: 'G2', category: 'azure', guideType: 'deploy', vendors: ['azure'], status: 'live', notation: 'azure' },
  { slug: 'azure-app-service-vnet-integration', title: 'App Service with virtual network integration', wave: 'G2', category: 'azure', guideType: 'deploy', vendors: ['azure'], status: 'live', notation: 'azure' },
  { slug: 'aks-baseline-cluster', title: 'AKS baseline cluster', wave: 'G2', category: 'azure', guideType: 'deploy', vendors: ['azure'], status: 'live', notation: 'azure' },
  { slug: 'azure-backup-vms', title: 'Azure Backup for virtual machines', wave: 'G2', category: 'backup', guideType: 'deploy', vendors: ['azure'], status: 'live', notation: 'azure' },
  { slug: 'azure-site-recovery', title: 'Azure Site Recovery', wave: 'G2', category: 'backup', guideType: 'deploy', vendors: ['azure'], status: 'live', notation: 'azure' },
  { slug: 'azure-budgets-cost-alerts', title: 'Azure budgets and cost alerts', wave: 'G2', category: 'azure', guideType: 'operate', vendors: ['azure'], status: 'live', notation: 'azure' },
  { slug: 'defender-for-cloud-baseline', title: 'Microsoft Defender for Cloud baseline', wave: 'G2', category: 'azure', guideType: 'baseline', vendors: ['azure'], status: 'live', notation: 'azure' },
  { slug: 'azure-log-analytics-alerts', title: 'Log Analytics workspace and alerts', wave: 'G2', category: 'monitoring', guideType: 'deploy', vendors: ['azure'], status: 'live', notation: 'azure' },
  { slug: 'azure-static-web-apps-entra-sign-in', title: 'Static Web Apps with Microsoft Entra sign-in', wave: 'G2', category: 'azure', guideType: 'deploy', vendors: ['azure'], status: 'live', notation: 'azure' },
  { slug: 'azure-arc-servers', title: 'Azure Arc-enabled servers', wave: 'G2', category: 'azure', guideType: 'deploy', vendors: ['azure'], status: 'live', notation: 'azure' },
  { slug: 'windows-server-2016-upgrade-2025', title: 'Windows Server 2016 end of support 2027: upgrade to 2025', wave: 'D', category: 'windows', guideType: 'migrate', vendors: ['microsoft'], status: 'live', notation: 'network' },
  { slug: 'windows-server-2016-esu-azure-arc', title: 'Windows Server 2016 ESUs in 2027 through Azure Arc', wave: 'D', category: 'windows', guideType: 'operate', vendors: ['microsoft', 'azure'], status: 'live', notation: 'azure' },
  { slug: 'secure-boot-2023-certificates', title: 'Secure Boot 2023 certificates: update managed Windows devices', wave: 'D', category: 'windows', guideType: 'operate', vendors: ['microsoft'], status: 'in-development', lockoutRisk: true, notation: 'network' },
  { slug: 'automate-certificate-renewal', title: 'Automate TLS certificate renewal before the 2027 100-day limit', wave: 'D', category: 'linux-devops', guideType: 'operate', vendors: ['lets-encrypt', 'azure'], status: 'live', notation: 'network' },
  { slug: 'sql-server-2017-upgrade', title: 'SQL Server 2017 end of support 2027: upgrade to SQL Server 2025', wave: 'D', category: 'windows-server', guideType: 'migrate', vendors: ['microsoft'], status: 'live', notation: 'network' },
  { slug: 'windows-11-24h2-feature-update-intune', title: 'Windows 11 24H2 end of servicing 2027: move Enterprise devices on with Intune', wave: 'D', category: 'windows', guideType: 'operate', vendors: ['microsoft'], status: 'live', notation: 'network' },
  { slug: 'vmware-to-proxmox-migration', title: 'Migrate VMware ESXi virtual machines to Proxmox VE', wave: 'V', category: 'virtualisation', guideType: 'migrate', vendors: ['proxmox'], status: 'live', notation: 'network' },
  { slug: 'proxmox-cluster', title: 'Build a Proxmox VE cluster', wave: 'V', category: 'virtualisation', guideType: 'deploy', vendors: ['proxmox'], status: 'live', notation: 'network' },
  { slug: 'proxmox-backup-server', title: 'Back up Proxmox VE with Proxmox Backup Server', wave: 'V', category: 'backup', guideType: 'deploy', vendors: ['proxmox'], status: 'live', notation: 'network' },
  { slug: 'hyper-v-first-vms', title: 'Hyper-V on Windows Server: first virtual switch and VMs', wave: 'V', category: 'virtualisation', guideType: 'deploy', vendors: ['microsoft'], status: 'live', notation: 'network' },
  // Wave G3 core (content plan section 2, wave 3): AWS first, then Cloudflare and Google Workspace.
  { slug: 'aws-vpc-public-private-subnets-nat', title: 'AWS VPC with public and private subnets and NAT gateways', wave: 'G3', category: 'aws', guideType: 'deploy', vendors: ['aws'], status: 'live', notation: 'aws' },
  { slug: 'aws-iam-identity-center-entra-id', title: 'AWS IAM Identity Center with Microsoft Entra ID (SAML and SCIM)', wave: 'G3', category: 'sso', guideType: 'integrate', vendors: ['aws', 'microsoft'], status: 'in-development', lockoutRisk: true, notation: 'aws' },
  { slug: 'aws-ec2-session-manager', title: 'EC2 without SSH: connect with AWS Systems Manager Session Manager', wave: 'G3', category: 'aws', guideType: 'deploy', vendors: ['aws'], status: 'live', notation: 'aws' },
  { slug: 'aws-s3-cloudfront-static-site-oac', title: 'Static website on S3 and CloudFront with Origin Access Control', wave: 'G3', category: 'aws', guideType: 'deploy', vendors: ['aws'], status: 'live', notation: 'aws' },
  { slug: 'cloudflare-move-dns', title: 'Move your domain’s DNS to Cloudflare without an outage', wave: 'G3', category: 'cloudflare', guideType: 'migrate', vendors: ['cloudflare'], status: 'live', notation: 'network' },
  { slug: 'cloudflare-tunnel-publish-app', title: 'Publish an internal web app with Cloudflare Tunnel and Access', wave: 'G3', category: 'cloudflare', guideType: 'deploy', vendors: ['cloudflare'], status: 'live', notation: 'network' },
  { slug: 'google-workspace-spf-dkim-dmarc', title: 'Google Workspace SPF, DKIM and DMARC', wave: 'G3', category: 'email', guideType: 'baseline', vendors: ['google'], status: 'live', notation: 'network' },
  // Backup and recovery wave (content plan order 4, G6 pulled forward; AWS Backup is a G3 guide).
  { slug: 'aws-backup-plan-vault-lock', title: 'AWS Backup: a tag-based backup plan with Vault Lock and restore testing', wave: 'G3', category: 'backup', guideType: 'deploy', vendors: ['aws'], status: 'live', notation: 'aws' },
  { slug: 'aws-s3-object-lock-immutable-backups', title: 'Immutable offsite backups in Amazon S3 with Object Lock', wave: 'G6', category: 'backup', guideType: 'deploy', vendors: ['aws'], status: 'live', notation: 'aws' },
  // Linux and self-hosting wave (content plan order 5, G7 pulled forward).
  { slug: 'ubuntu-server-hardening', title: 'Ubuntu Server hardening: SSH keys, ufw and automatic updates', wave: 'G7', category: 'linux', guideType: 'baseline', vendors: ['canonical'], status: 'in-development', lockoutRisk: true, notation: 'network' },
  { slug: 'docker-compose-ubuntu', title: 'Docker Engine and Compose on Ubuntu Server, set up safely', wave: 'G7', category: 'linux', guideType: 'deploy', vendors: ['docker'], status: 'live', notation: 'network' },
  { slug: 'wireguard-vpn-ubuntu', title: 'WireGuard remote access to your network with Ubuntu Server', wave: 'G7', category: 'linux', guideType: 'deploy', vendors: ['wireguard', 'canonical'], status: 'live', notation: 'network' },
  { slug: 'tailscale-acls-remote-admin', title: 'Tailscale for remote server admin: grants, tags and Tailscale SSH', wave: 'G7', category: 'linux', guideType: 'deploy', vendors: ['tailscale'], status: 'in-development', lockoutRisk: true, notation: 'network' },
  { slug: 'uptime-kuma-docker', title: 'Uptime Kuma: self-hosted uptime monitoring with Docker and Caddy', wave: 'G7', category: 'linux', guideType: 'deploy', vendors: ['uptime-kuma'], status: 'live', notation: 'network' },
  { slug: 'ollama-open-webui-docker', title: 'Ollama and Open WebUI: a private AI chat server with Docker', wave: 'G7', category: 'linux', guideType: 'deploy', vendors: ['ollama'], status: 'live', notation: 'network' },
  { slug: 'prometheus-grafana-docker', title: 'Prometheus, node_exporter and Grafana with Docker Compose', wave: 'G7', category: 'monitoring', guideType: 'deploy', vendors: ['prometheus', 'grafana'], status: 'live', notation: 'network' },
  { slug: 'postgresql-ubuntu-automated-backups', title: 'PostgreSQL on Ubuntu Server with automated, tested backups', wave: 'G7', category: 'linux', guideType: 'deploy', vendors: ['postgresql', 'canonical'], status: 'live', notation: 'network' },
  { slug: 'terraform-s3-remote-state', title: 'Terraform remote state in Amazon S3 with native locking', wave: 'G7', category: 'aws', guideType: 'deploy', vendors: ['hashicorp', 'aws'], status: 'live', notation: 'aws' },
  { slug: 'ansible-first-playbook-ubuntu', title: 'Ansible first playbook: patch Ubuntu servers safely', wave: 'G7', category: 'linux', guideType: 'operate', vendors: ['ansible', 'canonical'], status: 'live', notation: 'network' },
  { slug: 'k3s-cluster-ubuntu', title: 'k3s: a small Kubernetes cluster on Ubuntu Server', wave: 'G7', category: 'linux', guideType: 'deploy', vendors: ['k3s', 'canonical'], status: 'live', notation: 'network' },
  { slug: 'gitlab-runner-docker-ubuntu', title: 'GitLab Runner on Ubuntu with the Docker executor', wave: 'G7', category: 'linux-devops', guideType: 'deploy', vendors: ['gitlab', 'canonical'], status: 'live', notation: 'network' },
  { slug: 'private-rag-open-webui-ollama', title: 'A small private RAG stack with Open WebUI and Ollama', wave: 'G7', category: 'linux', guideType: 'deploy', vendors: ['ollama'], status: 'live', notation: 'network' },
  { slug: 'pfsense-baseline', title: 'pfSense firewall baseline', wave: 'G4', category: 'firewalls-vpn', guideType: 'baseline', vendors: ['netgate'], status: 'in-development', lockoutRisk: true, notation: 'network' },
  { slug: 'mikrotik-routeros-baseline', title: 'MikroTik RouterOS baseline: secure a new router', wave: 'G4', category: 'firewalls-vpn', guideType: 'baseline', vendors: ['mikrotik'], status: 'in-development', lockoutRisk: true, notation: 'network' },
  { slug: 'veeam-hardened-repository', title: 'Veeam hardened repository: immutable backups on Ubuntu', wave: 'G6', category: 'backup', guideType: 'deploy', vendors: ['veeam', 'canonical'], status: 'in-development', lockoutRisk: true, notation: 'network' },
  { slug: 'unifi-vlans-zone-firewall', title: 'UniFi VLANs and zone-based firewall rules', wave: 'G4', category: 'firewalls-vpn', guideType: 'baseline', vendors: ['ubiquiti'], status: 'in-development', lockoutRisk: true, notation: 'network' },
  { slug: 'fortigate-admin-hardening', title: 'FortiGate initial setup: harden administrative access', wave: 'G4', category: 'firewalls-vpn', guideType: 'baseline', vendors: ['fortinet'], status: 'in-development', lockoutRisk: true, notation: 'network' },
  { slug: 'fortigate-aws-site-to-site-vpn', title: 'FortiGate to AWS site-to-site VPN with BGP', wave: 'G4', category: 'firewalls-vpn', guideType: 'integrate', vendors: ['fortinet', 'aws'], status: 'live', notation: 'network' },
  { slug: 'google-workspace-sso-entra-id', title: 'Google Workspace single sign-on with Microsoft Entra ID', wave: 'G5', category: 'sso', guideType: 'integrate', vendors: ['microsoft', 'google'], status: 'in-development', lockoutRisk: true, notation: 'azure' },
  { slug: 'github-enterprise-sso-entra-id', title: 'GitHub Enterprise Cloud SAML SSO with Microsoft Entra ID', wave: 'G5', category: 'sso', guideType: 'integrate', vendors: ['microsoft', 'github'], status: 'in-development', lockoutRisk: true, notation: 'azure' },
  { slug: 'atlassian-cloud-sso-entra-id', title: 'Atlassian Cloud single sign-on with Microsoft Entra ID', wave: 'G5', category: 'sso', guideType: 'integrate', vendors: ['microsoft', 'atlassian'], status: 'in-development', lockoutRisk: true, notation: 'azure' },
  { slug: 'slack-sso-entra-id', title: 'Slack single sign-on with Microsoft Entra ID', wave: 'G5', category: 'sso', guideType: 'integrate', vendors: ['microsoft', 'slack'], status: 'in-development', lockoutRisk: true, notation: 'azure' },
  { slug: 'zoom-sso-entra-id', title: 'Zoom single sign-on with Microsoft Entra ID', wave: 'G5', category: 'sso', guideType: 'integrate', vendors: ['microsoft', 'zoom'], status: 'in-development', lockoutRisk: true, notation: 'azure' },
  { slug: 'okta-admin-security-baseline', title: 'Okta admin security baseline: phishing-resistant MFA and fewer super admins', wave: 'G5', category: 'identity', guideType: 'baseline', vendors: ['okta'], status: 'in-development', lockoutRisk: true, notation: 'network' },
  { slug: 'duo-rdp-windows-logon', title: 'Duo two-factor authentication for RDP on Windows Server', wave: 'G5', category: 'identity', guideType: 'deploy', vendors: ['duo'], status: 'in-development', lockoutRisk: true, notation: 'network' },
  { slug: 'gcp-organization-folders-projects', title: 'Google Cloud organisation, folders and projects: a clean starting structure', wave: 'G3', category: 'google-cloud', guideType: 'baseline', vendors: ['google'], status: 'live', notation: 'network' },
  { slug: 'gcp-iam-least-privilege', title: 'Google Cloud IAM least privilege: from Owner and Editor to the roles people need', wave: 'G3', category: 'google-cloud', guideType: 'baseline', vendors: ['google'], status: 'live', notation: 'network' },
  { slug: 'gcp-cloud-run-deploy', title: 'Deploy to Cloud Run privately, with its own service account and safe rollbacks', wave: 'G3', category: 'google-cloud', guideType: 'deploy', vendors: ['google'], status: 'live', notation: 'network' },
  { slug: 'gcp-vpc-private-subnets-nat', title: 'Google Cloud VPC with private subnets, Cloud NAT and SSH through IAP', wave: 'G3', category: 'google-cloud', guideType: 'deploy', vendors: ['google'], status: 'live', notation: 'network' },
  { slug: 'gcp-bigquery-dataset-access', title: 'BigQuery dataset set-up: location, table expiry and group access', wave: 'G3', category: 'google-cloud', guideType: 'deploy', vendors: ['google'], status: 'live', notation: 'network' },
  { slug: 'oci-compartments-iam-policies', title: 'OCI compartments and IAM policies: a tenancy structure with least privilege', wave: 'G3', category: 'oci', guideType: 'baseline', vendors: ['oracle'], status: 'live', notation: 'network' },
  { slug: 'oci-always-free-vm', title: 'OCI Always Free VM: an Ampere A1 instance with SSH locked to your IP address', wave: 'G3', category: 'oci', guideType: 'deploy', vendors: ['oracle'], status: 'live', notation: 'network' },
  { slug: 'oci-vault-secrets', title: 'OCI Vault: store application secrets with least-privilege access', wave: 'G3', category: 'oci', guideType: 'deploy', vendors: ['oracle'], status: 'live', notation: 'network' },
  { slug: 'oci-bastion-private-vm', title: 'OCI Bastion: SSH to a private VM with no public IP address', wave: 'G3', category: 'oci', guideType: 'deploy', vendors: ['oracle'], status: 'live', notation: 'network' },
  { slug: 'oci-autonomous-database-free', title: 'OCI Always Free Autonomous AI Database: locked down and connected from Python', wave: 'G3', category: 'oci', guideType: 'deploy', vendors: ['oracle'], status: 'live', notation: 'network' },
  { slug: 'switch-edr-defender-endpoint', title: 'Switch your EDR to Microsoft Defender for Endpoint without a gap', wave: 'G6', category: 'endpoint-security', guideType: 'migrate', vendors: ['microsoft'], status: 'live', notation: 'network' },
  { slug: 'power-bi-on-premises-data-gateway', title: 'Power BI on-premises data gateway: a resilient, least-privilege set-up', wave: 'G8', category: 'enterprise-apps', guideType: 'deploy', vendors: ['microsoft'], status: 'live', notation: 'network' },
  { slug: 'snaplogic-groundplex-linux', title: 'SnapLogic Groundplex on Linux: install, lock down and run as a service', wave: 'G8', category: 'enterprise-apps', guideType: 'deploy', vendors: ['snaplogic'], status: 'live', notation: 'network' },
  { slug: 'jira-service-management-it-service-space', title: 'Jira Service Management: an IT service space with access, request types and SLAs', wave: 'G8', category: 'enterprise-apps', guideType: 'baseline', vendors: ['atlassian'], status: 'live', notation: 'network' },
  { slug: 'servicenow-pdi-first-catalog-item', title: 'ServiceNow: a free developer instance and your first catalogue item', wave: 'G8', category: 'enterprise-apps', guideType: 'deploy', vendors: ['servicenow'], status: 'live', notation: 'network' },
  { slug: 'rhel-8-to-9-leapp-upgrade', title: 'Upgrade RHEL 8 to RHEL 9 in place with Leapp', wave: 'G7', category: 'linux', guideType: 'migrate', vendors: ['redhat'], status: 'live', notation: 'network' },
  { slug: 'debian-12-to-13-upgrade', title: 'Upgrade Debian 12 (bookworm) to Debian 13 (trixie) in place', wave: 'G7', category: 'linux', guideType: 'migrate', vendors: ['debian'], status: 'live', notation: 'network' },
  { slug: 'office-to-microsoft-365-apps', title: 'Move Office 2016, 2019 and 2021 to Microsoft 365 Apps with the Office Deployment Tool', wave: 'D', category: 'microsoft-365', guideType: 'migrate', vendors: ['microsoft'], status: 'live', notation: 'network' },
  { slug: 'mcp-server-claude-vscode', title: 'Add an MCP server to Claude Desktop, Claude Code and VS Code', wave: 'M', category: 'mcp', guideType: 'integrate', vendors: ['anthropic', 'microsoft'], status: 'live', notation: 'network' },
  { slug: 'mcp-servers-safely-organisation', title: 'Run MCP servers safely in an organisation', wave: 'M', category: 'mcp', guideType: 'baseline', vendors: ['anthropic', 'microsoft'], status: 'live', notation: 'network' },
  { slug: 'exchange-online-smtp-auth-basic', title: 'Exchange Online: move printers and apps off SMTP AUTH Basic authentication', wave: 'D', category: 'email', guideType: 'migrate', vendors: ['microsoft'], status: 'live', notation: 'network' },
]

export const guidePlan = (slug: string) => GUIDE_PLAN.find((g) => g.slug === slug)
