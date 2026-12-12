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
]

export const vendorBySlug = (slug: string) => VENDORS.find((v) => v.slug === slug)
