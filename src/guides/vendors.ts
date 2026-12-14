/**
 * Vendor hubs (setup guides part 2 §4): the seed for the `vendors` collection. Summaries are our own words.
 * No logos anywhere: vendor names as text only (§2.5). `npm run sync:guides` creates missing vendors and
 * never overwrites a summary edited in the admin panel.
 */
import type { VendorData } from './types'

export const trademarkLine = (vendor: string, products: string[] = []) => {
  const names = products.filter((p) => p !== vendor)
  const subject = names.length ? `${vendor} and ${names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0]} are trademarks of their respective owners` : `${vendor} is a trademark of its owner`
  return `${subject}. Techies Help is independent and not affiliated with or endorsed by ${vendor}.`
}

export const VENDORS: VendorData[] = [
  { slug: 'microsoft', name: 'Microsoft', website: 'https://www.microsoft.com', products: ['Microsoft Entra ID', 'Microsoft 365', 'Exchange Online', 'Microsoft Intune', 'Microsoft Defender', 'Windows Server', 'Azure'], summary: 'Step-by-step setup for Microsoft Entra ID, Microsoft 365, Exchange Online, Intune, Defender and Windows Server, with least-privilege roles, staged rollouts and a way back at every step.' },
  { slug: 'azure', name: 'Microsoft Azure', website: 'https://azure.microsoft.com', products: ['Virtual Network', 'Azure Firewall', 'VPN Gateway', 'Azure Bastion', 'Key Vault'], summary: 'Azure networking, security and landing-zone builds with portal, Azure CLI, PowerShell, Bicep and Terraform steps, plus teardown so lab costs stop when you’re done.' },
  { slug: 'aws', name: 'Amazon Web Services', website: 'https://aws.amazon.com', products: ['AWS Organizations', 'IAM Identity Center', 'Amazon VPC', 'AWS CloudTrail', 'Amazon GuardDuty'], summary: 'AWS account security, networking and governance set up with the console, AWS CLI and Terraform, starting from a locked-down account.' },
  { slug: 'google', name: 'Google', website: 'https://cloud.google.com', products: ['Google Cloud', 'Google Workspace'], summary: 'Google Cloud organisation, IAM and networking, and Google Workspace email and single sign-on, set up step by step.' },
  { slug: 'oracle', name: 'Oracle', website: 'https://www.oracle.com', products: ['Oracle Cloud Infrastructure', 'Oracle Fusion Cloud Applications', 'Oracle Integration'], summary: 'OCI tenancy, networking and identity, and generic Oracle Fusion Cloud Applications set-up tasks, written from Oracle’s public documentation with fictional examples.' },
  { slug: 'cloudflare', name: 'Cloudflare', website: 'https://www.cloudflare.com', products: ['Cloudflare DNS', 'Cloudflare Tunnel', 'Cloudflare Zero Trust'], summary: 'Moving DNS to Cloudflare, publishing internal apps through Cloudflare Tunnel and putting Zero Trust Access in front of them.' },
  { slug: 'fortinet', name: 'Fortinet', website: 'https://www.fortinet.com', products: ['FortiGate', 'FortiOS'], summary: 'FortiGate set-up, hardening and site-to-site VPNs to Azure and AWS, with checks on both sides of every tunnel.' },
  { slug: 'palo-alto-networks', name: 'Palo Alto Networks', website: 'https://www.paloaltonetworks.com', products: ['PAN-OS', 'Next-Generation Firewall'], summary: 'PAN-OS initial set-up, first security policies and site-to-site VPNs to the major clouds.' },
  { slug: 'opnsense', name: 'OPNsense', website: 'https://opnsense.org', products: ['OPNsense'], summary: 'OPNsense from install to a hardened, default-deny firewall with VLANs, encrypted DNS, WireGuard and cloud VPNs.' },
  { slug: 'netgate', name: 'Netgate', website: 'https://www.netgate.com', products: ['pfSense'], summary: 'pfSense baselines, WireGuard and site-to-site VPNs to Azure and AWS.' },
  { slug: 'caddy', name: 'Caddy', website: 'https://caddyserver.com', products: ['Caddy'], summary: 'Caddy as a reverse proxy with automatic HTTPS, security headers and rate limiting, run in Docker Compose.' },
  { slug: 'lets-encrypt', name: 'Let’s Encrypt', website: 'https://letsencrypt.org', products: ['Certbot', 'win-acme'], summary: 'Free, automated public TLS certificates over ACME: issuing and renewing them with Certbot on Linux and win-acme on Windows and IIS, testing renewals and alerting when one fails.' },
  { slug: 'proxmox', name: 'Proxmox', website: 'https://www.proxmox.com', products: ['Proxmox VE', 'Proxmox Backup Server'], summary: 'Open-source virtualisation and backup: moving VMs off VMware ESXi with the import wizard, building Proxmox VE clusters and backing them up with Proxmox Backup Server.' },
  { slug: 'anthropic', name: 'Anthropic', website: 'https://www.anthropic.com', products: ['Claude Desktop', 'Claude Code'], summary: 'Connecting MCP servers to Claude Desktop and Claude Code, and running them safely across an organisation with allowlists and managed configuration.' },
  { slug: 'github', name: 'GitHub', website: 'https://github.com', products: ['GitHub Actions', 'GitHub Container Registry'], summary: 'GitHub Actions pipelines that build containers into a private registry and deploy to servers safely, with rollback by tag.' },
  { slug: 'atlassian', name: 'Atlassian', website: 'https://www.atlassian.com', products: ['Atlassian Cloud', 'Atlassian Guard'], summary: 'Atlassian Cloud (Jira, Confluence and the rest) behind your identity provider: SAML single sign-on with Atlassian Guard, rolled out through authentication policies.' },
  { slug: 'slack', name: 'Slack', website: 'https://slack.com', products: ['Slack'], summary: 'Slack workspaces signed in through your identity provider: SAML single sign-on tested before it’s required, with owners kept on a password route.' },
  { slug: 'zoom', name: 'Zoom', website: 'https://www.zoom.com', products: ['Zoom Workplace'], summary: 'Zoom accounts signed in through your identity provider: SAML single sign-on on your vanity URL, enforced for your domain with an admin kept as the way back in.' },
  { slug: 'canonical', name: 'Canonical (Ubuntu)', website: 'https://ubuntu.com', products: ['Ubuntu Server'], summary: 'Ubuntu Server set up safely: admin accounts, SSH keys, the ufw firewall, automatic security updates and WireGuard, from Ubuntu’s own documentation.' },
  { slug: 'docker', name: 'Docker', website: 'https://www.docker.com', products: ['Docker Engine', 'Docker Compose'], summary: 'Docker Engine and Compose on Linux servers, installed from Docker’s own repository, with log rotation and ports that don’t bypass your firewall by accident.' },
  { slug: 'wireguard', name: 'WireGuard', website: 'https://www.wireguard.com', products: ['WireGuard'], summary: 'WireGuard VPNs on Linux: remote access into a home or office network, keys kept out of config files, and peers added without dropping tunnels.' },
  { slug: 'tailscale', name: 'Tailscale', website: 'https://tailscale.com', products: ['Tailscale'], summary: 'Tailscale for private admin access: servers tagged by role, grants that open only the ports admins need, Tailscale SSH with re-authentication, and no SSH on the open internet.' },
  { slug: 'uptime-kuma', name: 'Uptime Kuma', website: 'https://github.com/louislam/uptime-kuma', products: ['Uptime Kuma'], summary: 'Uptime Kuma, the self-hosted uptime monitor: run it in Docker behind a reverse proxy, add monitors and alerts, and publish a status page.' },
  { slug: 'ollama', name: 'Ollama and Open WebUI', website: 'https://ollama.com', products: ['Ollama', 'Open WebUI'], summary: 'Local language models with Ollama and a private chat interface with Open WebUI, kept off the internet and on your own hardware.' },
  { slug: 'prometheus', name: 'Prometheus', website: 'https://prometheus.io', products: ['Prometheus', 'node_exporter'], summary: 'Prometheus metrics and node_exporter host monitoring, run in Docker on 127.0.0.1 and drawn in Grafana.' },
  { slug: 'grafana', name: 'Grafana', website: 'https://grafana.com', products: ['Grafana'], summary: 'Grafana dashboards for your metrics: provisioned data sources, a changed admin password and HTTPS through a reverse proxy.' },
  { slug: 'postgresql', name: 'PostgreSQL', website: 'https://www.postgresql.org', products: ['PostgreSQL'], summary: 'PostgreSQL on Ubuntu Server, kept local, with nightly pg_dump backups on a systemd timer and a tested restore.' },
  { slug: 'hashicorp', name: 'HashiCorp (Terraform)', website: 'https://developer.hashicorp.com/terraform', products: ['Terraform'], summary: 'Terraform set up safely: remote state in S3 with native locking, least-privilege access and recovery of earlier state.' },
  { slug: 'ansible', name: 'Ansible', website: 'https://docs.ansible.com', products: ['Ansible', 'ansible-core'], summary: 'Ansible from a Linux or WSL control node: inventories, check-mode dry runs and playbooks that patch servers one at a time.' },
  { slug: 'k3s', name: 'K3s', website: 'https://docs.k3s.io', products: ['K3s'], summary: 'K3s, the lightweight Kubernetes distribution: a small cluster on Ubuntu Server with the node ports kept off the internet.' },
  { slug: 'gitlab', name: 'GitLab', website: 'https://docs.gitlab.com', products: ['GitLab Runner', 'GitLab CI/CD'], summary: 'GitLab CI/CD on your own runners: GitLab Runner with the Docker executor, authentication tokens and unprivileged jobs.' },
  { slug: 'mikrotik', name: 'MikroTik', website: 'https://mikrotik.com', products: ['RouterOS'], summary: 'MikroTik RouterOS set up safely: updates, your own admin account, management services limited to your network, and the default firewall kept.' },
  { slug: 'veeam', name: 'Veeam', website: 'https://www.veeam.com', products: ['Veeam Backup & Replication'], summary: 'Veeam Backup & Replication set up for ransomware resilience: hardened Linux repositories with immutable backups and single-use credentials.' },
  { slug: 'ubiquiti', name: 'Ubiquiti (UniFi)', website: 'https://ui.com', products: ['UniFi Network'], summary: 'UniFi networks segmented properly: VLANs on the right ports and SSIDs, and zone-based firewall policies between them.' },
]

export const vendorBySlug = (slug: string) => VENDORS.find((v) => v.slug === slug)
