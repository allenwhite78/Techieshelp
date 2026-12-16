/** Terraform (AzureRM, AWS) and Bicep for common resources, with secure defaults. Pure functions. */

export type Target = 'azurerm' | 'bicep' | 'aws'
export type Resource = 'network' | 'storage' | 'keys' | 'logs' | 'vm'

export type Spec = {
  target: Target
  workload: string
  env: string
  region: string
  addressSpace: string
  subnetPrefix: number
  subnets: number
  resources: Resource[]
  owner: string
  costCentre: string
  logRetentionDays: number
  vmSize: string
}

/** The example spec the tool opens with (also the MCP tool's defaults). */
export const SAMPLE: Spec = {
  target: 'azurerm', workload: 'payments', env: 'prod', region: 'uksouth', addressSpace: '10.20.0.0/16', subnetPrefix: 24, subnets: 3,
  resources: ['network', 'storage', 'keys', 'logs'], owner: 'platform-team', costCentre: 'CC1234', logRetentionDays: 90, vmSize: 'Standard_B2s',
}

export const RESOURCE_LABELS: Record<Target, Record<Resource, string>> = {
  azurerm: { network: 'Virtual network + subnets + NSG', storage: 'Storage account', keys: 'Key vault', logs: 'Log Analytics workspace', vm: 'Linux VM (no public IP)' },
  bicep: { network: 'Virtual network + subnets + NSG', storage: 'Storage account', keys: 'Key vault', logs: 'Log Analytics workspace', vm: 'Linux VM (no public IP)' },
  aws: { network: 'VPC + private subnets', storage: 'S3 bucket', keys: 'KMS key', logs: 'CloudWatch log group', vm: 'EC2 instance (IMDSv2)' },
}

export const REGIONS: Record<'azure' | 'aws', string[]> = {
  azure: ['uksouth', 'ukwest', 'northeurope', 'westeurope', 'eastus', 'eastus2', 'westus2', 'centralus', 'australiaeast', 'southeastasia'],
  aws: ['eu-west-2', 'eu-west-1', 'eu-central-1', 'us-east-1', 'us-east-2', 'us-west-2', 'ap-southeast-2', 'ap-southeast-1'],
}

export const DEFAULT_SIZE: Record<'azure' | 'aws', string> = { azure: 'Standard_B2s', aws: 't3.small' }

/** Lower-case letters and digits, joined by hyphens. */
export const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
/** Letters and digits only (storage account names). */
const alnum = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '')

export function parseCidr(s: string): { ip: number; prefix: number } | null {
  const m = s.trim().match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})\/(\d{1,2})$/)
  if (!m) return null
  const o = m.slice(1, 5).map(Number)
  const prefix = Number(m[5])
  if (o.some((x) => x > 255) || prefix > 32) return null
  return { ip: ((o[0] << 24) >>> 0) + (o[1] << 16) + (o[2] << 8) + o[3], prefix }
}

export function validate(s: Spec): string[] {
  const errs: string[] = []
  if (!slug(s.workload)) errs.push('Enter a workload name (letters and digits).')
  if (!slug(s.env)) errs.push('Enter an environment, such as prod or dev.')
  if (s.resources.length === 0) errs.push('Choose at least one resource.')
  if (s.resources.includes('network') || s.resources.includes('vm')) {
    const c = parseCidr(s.addressSpace)
    if (!c) errs.push('Address space must be a CIDR block, such as 10.20.0.0/16.')
    else {
      const mask = c.prefix === 0 ? 0 : (~0 << (32 - c.prefix)) >>> 0
      if ((c.ip & mask) >>> 0 !== c.ip) errs.push(`${s.addressSpace} is not a network address: the host bits must be zero.`)
      if (s.subnetPrefix <= c.prefix || s.subnetPrefix > 29) errs.push(`Subnet size must be smaller than the address space (between /${c.prefix + 1} and /29).`)
      else if (s.subnets > 2 ** (s.subnetPrefix - c.prefix)) errs.push(`Only ${2 ** (s.subnetPrefix - c.prefix)} /${s.subnetPrefix} subnets fit in ${s.addressSpace}.`)
    }
    if (s.subnets < 1 || s.subnets > 16) errs.push('Choose between 1 and 16 subnets.')
  }
  if (s.resources.includes('logs') && (s.logRetentionDays < 1 || s.logRetentionDays > 3650)) errs.push('Log retention must be between 1 and 3650 days.')
  return errs
}

export function names(s: Spec) {
  const w = slug(s.workload) || 'app'
  const e = slug(s.env) || 'dev'
  const r = s.target === 'aws' ? s.region : s.region.replace(/[^a-z0-9]/g, '')
  return {
    rg: `rg-${w}-${e}-${r}`,
    vnet: `vnet-${w}-${e}-${r}`,
    nsg: `nsg-${w}-${e}-${r}`,
    // Storage accounts: 3–24 lower-case letters and digits, globally unique.
    st: `st${alnum(w)}${alnum(e)}`.slice(0, 20),
    // Key vaults: 3–24 characters, globally unique.
    kv: `kv-${w}-${e}`.slice(0, 19).replace(/-+$/, ''),
    log: `log-${w}-${e}-${r}`,
    vm: `vm-${w}-${e}-01`.slice(0, 64),
    prefix: `${w}-${e}`,
  }
}

const tfTags = (s: Spec) => [
  `    Workload    = "${slug(s.workload)}"`,
  `    Environment = "${slug(s.env)}"`,
  s.owner.trim() && `    Owner       = "${esc(s.owner.trim())}"`,
  s.costCentre.trim() && `    CostCentre  = "${esc(s.costCentre.trim())}"`,
  `    ManagedBy   = "terraform"`,
].filter(Boolean).join('\n')

const esc = (v: string) => v.replace(/\\/g, '\\\\').replace(/"/g, '\\"')
const bicepEsc = (v: string) => v.replace(/\\/g, '\\\\').replace(/'/g, "\\'")
const has = (s: Spec, r: Resource) => s.resources.includes(r)
const newbits = (s: Spec) => s.subnetPrefix - (parseCidr(s.addressSpace)?.prefix ?? 16)

function azurerm(s: Spec): string {
  const n = names(s)
  const out: string[] = []
  out.push(`terraform {
  required_version = ">= 1.6"
  required_providers {
    azurerm = {
      source  = "hashicorp/azurerm"
      version = "~> 4.0"
    }${has(s, 'storage') || has(s, 'keys') ? `
    random = {
      source  = "hashicorp/random"
      version = "~> 3.6"
    }` : ''}
  }
}

provider "azurerm" {
  features {}
  # subscription_id = "00000000-0000-0000-0000-000000000000" # required by AzureRM 4.x, or set ARM_SUBSCRIPTION_ID
}

locals {
  location = "${s.region}"
  tags = {
${tfTags(s)}
  }
}

data "azurerm_client_config" "current" {}

resource "azurerm_resource_group" "main" {
  name     = "${n.rg}"
  location = local.location
  tags     = local.tags
}`)
  if (has(s, 'storage') || has(s, 'keys')) out.push(`# Storage account and key vault names are global, so add a short random suffix.
resource "random_string" "suffix" {
  length  = 4
  upper   = false
  special = false
}`)
  if (has(s, 'network') || has(s, 'vm')) out.push(`variable "address_space" {
  type    = string
  default = "${s.addressSpace}"
}

resource "azurerm_virtual_network" "main" {
  name                = "${n.vnet}"
  location            = local.location
  resource_group_name = azurerm_resource_group.main.name
  address_space       = [var.address_space]
  tags                = local.tags
}

# One NSG shared by the subnets. Azure allows VNet-internal traffic and denies inbound from the internet by default.
resource "azurerm_network_security_group" "main" {
  name                = "${n.nsg}"
  location            = local.location
  resource_group_name = azurerm_resource_group.main.name
  tags                = local.tags
}

resource "azurerm_subnet" "main" {
  count                           = ${s.subnets}
  name                            = "snet-${n.prefix}-\${count.index + 1}"
  resource_group_name             = azurerm_resource_group.main.name
  virtual_network_name            = azurerm_virtual_network.main.name
  address_prefixes                = [cidrsubnet(var.address_space, ${newbits(s)}, count.index)] # /${s.subnetPrefix}
  default_outbound_access_enabled = false # no implicit internet egress; add a NAT gateway if you need it
}

resource "azurerm_subnet_network_security_group_association" "main" {
  count                     = ${s.subnets}
  subnet_id                 = azurerm_subnet.main[count.index].id
  network_security_group_id = azurerm_network_security_group.main.id
}`)
  if (has(s, 'storage')) out.push(`resource "azurerm_storage_account" "main" {
  name                            = "${n.st}\${random_string.suffix.result}"
  resource_group_name             = azurerm_resource_group.main.name
  location                        = local.location
  account_tier                    = "Standard"
  account_replication_type        = "ZRS"
  account_kind                    = "StorageV2"
  min_tls_version                 = "TLS1_2"
  https_traffic_only_enabled      = true
  allow_nested_items_to_be_public = false # no anonymous blob access
  shared_access_key_enabled       = false # Entra ID auth only; set true if an app still needs keys
  public_network_access_enabled   = true  # set false and add a private endpoint for sensitive data

  blob_properties {
    versioning_enabled = true
    delete_retention_policy {
      days = 14
    }
    container_delete_retention_policy {
      days = 14
    }
  }

  tags = local.tags
}`)
  if (has(s, 'keys')) out.push(`resource "azurerm_key_vault" "main" {
  name                       = "${n.kv}-\${random_string.suffix.result}"
  location                   = local.location
  resource_group_name        = azurerm_resource_group.main.name
  tenant_id                  = data.azurerm_client_config.current.tenant_id
  sku_name                   = "standard"
  enable_rbac_authorization  = true # Azure RBAC instead of access policies
  purge_protection_enabled   = true
  soft_delete_retention_days = 90
  tags                       = local.tags
}

# Let whoever runs Terraform manage secrets.
resource "azurerm_role_assignment" "kv_admin" {
  scope                = azurerm_key_vault.main.id
  role_definition_name = "Key Vault Secrets Officer"
  principal_id         = data.azurerm_client_config.current.object_id
}`)
  if (has(s, 'logs')) out.push(`resource "azurerm_log_analytics_workspace" "main" {
  name                = "${n.log}"
  location            = local.location
  resource_group_name = azurerm_resource_group.main.name
  sku                 = "PerGB2018"
  retention_in_days   = ${Math.max(30, Math.min(730, s.logRetentionDays))} # 30–730 days interactive retention
  tags                = local.tags
}`)
  if (has(s, 'vm')) out.push(`resource "azurerm_network_interface" "vm" {
  name                = "nic-${n.vm}"
  location            = local.location
  resource_group_name = azurerm_resource_group.main.name

  ip_configuration {
    name                          = "internal"
    subnet_id                     = azurerm_subnet.main[0].id
    private_ip_address_allocation = "Dynamic" # no public IP: reach it through Bastion or a VPN
  }

  tags = local.tags
}

resource "azurerm_linux_virtual_machine" "main" {
  name                            = "${n.vm}"
  resource_group_name             = azurerm_resource_group.main.name
  location                        = local.location
  size                            = "${s.vmSize}"
  admin_username                  = "azureuser"
  disable_password_authentication = true
  network_interface_ids           = [azurerm_network_interface.vm.id]
  secure_boot_enabled             = true
  vtpm_enabled                    = true
  encryption_at_host_enabled      = false # set true once the EncryptionAtHost feature is registered

  admin_ssh_key {
    username   = "azureuser"
    public_key = file("~/.ssh/id_ed25519.pub")
  }

  os_disk {
    caching              = "ReadWrite"
    storage_account_type = "Premium_LRS"
  }

  source_image_reference {
    publisher = "Canonical"
    offer     = "ubuntu-24_04-lts"
    sku       = "server"
    version   = "latest"
  }

  identity {
    type = "SystemAssigned"
  }

  tags = local.tags
}`)
  return out.join('\n\n') + '\n'
}

function bicep(s: Spec): string {
  const n = names(s)
  const out: string[] = []
  const tags = [
    `  Workload: '${slug(s.workload)}'`,
    `  Environment: '${slug(s.env)}'`,
    s.owner.trim() && `  Owner: '${bicepEsc(s.owner.trim())}'`,
    s.costCentre.trim() && `  CostCentre: '${bicepEsc(s.costCentre.trim())}'`,
    `  ManagedBy: 'bicep'`,
  ].filter(Boolean).join('\n')
  out.push(`// Deploy to an existing resource group:
//   az group create -n ${n.rg} -l ${s.region}
//   az deployment group create -g ${n.rg} -f main.bicep${has(s, 'vm') ? ' -p sshPublicKey="$(cat ~/.ssh/id_ed25519.pub)"' : ''}

param location string = resourceGroup().location
${has(s, 'network') || has(s, 'vm') ? `param addressSpace string = '${s.addressSpace}'\n` : ''}${has(s, 'vm') ? `@description('SSH public key for azureuser')\nparam sshPublicKey string\n` : ''}
var tags = {
${tags}
}
// Storage account and key vault names are global, so add a short unique suffix.
var suffix = take(uniqueString(resourceGroup().id), 4)`)
  if (has(s, 'network') || has(s, 'vm')) out.push(`resource nsg 'Microsoft.Network/networkSecurityGroups@2024-01-01' = {
  name: '${n.nsg}'
  location: location
  tags: tags
  properties: {
    securityRules: [] // Azure allows VNet-internal traffic and denies inbound from the internet by default
  }
}

resource vnet 'Microsoft.Network/virtualNetworks@2024-01-01' = {
  name: '${n.vnet}'
  location: location
  tags: tags
  properties: {
    addressSpace: {
      addressPrefixes: [addressSpace]
    }
    subnets: [for i in range(0, ${s.subnets}): {
      name: 'snet-${n.prefix}-\${i + 1}'
      properties: {
        addressPrefix: cidrSubnet(addressSpace, ${s.subnetPrefix}, i)
        networkSecurityGroup: {
          id: nsg.id
        }
        defaultOutboundAccess: false // no implicit internet egress; add a NAT gateway if you need it
      }
    }]
  }
}`)
  if (has(s, 'storage')) out.push(`resource storage 'Microsoft.Storage/storageAccounts@2023-05-01' = {
  name: '${n.st}\${suffix}'
  location: location
  tags: tags
  kind: 'StorageV2'
  sku: {
    name: 'Standard_ZRS'
  }
  properties: {
    minimumTlsVersion: 'TLS1_2'
    supportsHttpsTrafficOnly: true
    allowBlobPublicAccess: false // no anonymous blob access
    allowSharedKeyAccess: false // Entra ID auth only; set true if an app still needs keys
    publicNetworkAccess: 'Enabled' // set 'Disabled' and add a private endpoint for sensitive data
  }
}

resource blobService 'Microsoft.Storage/storageAccounts/blobServices@2023-05-01' = {
  parent: storage
  name: 'default'
  properties: {
    isVersioningEnabled: true
    deleteRetentionPolicy: {
      enabled: true
      days: 14
    }
    containerDeleteRetentionPolicy: {
      enabled: true
      days: 14
    }
  }
}`)
  if (has(s, 'keys')) out.push(`resource keyVault 'Microsoft.KeyVault/vaults@2023-07-01' = {
  name: '${n.kv}-\${suffix}'
  location: location
  tags: tags
  properties: {
    tenantId: subscription().tenantId
    sku: {
      family: 'A'
      name: 'standard'
    }
    enableRbacAuthorization: true // Azure RBAC instead of access policies
    enablePurgeProtection: true
    enableSoftDelete: true
    softDeleteRetentionInDays: 90
  }
}`)
  if (has(s, 'logs')) out.push(`resource logs 'Microsoft.OperationalInsights/workspaces@2023-09-01' = {
  name: '${n.log}'
  location: location
  tags: tags
  properties: {
    sku: {
      name: 'PerGB2018'
    }
    retentionInDays: ${Math.max(30, Math.min(730, s.logRetentionDays))} // 30–730 days interactive retention
  }
}`)
  if (has(s, 'vm')) out.push(`resource nic 'Microsoft.Network/networkInterfaces@2024-01-01' = {
  name: 'nic-${n.vm}'
  location: location
  tags: tags
  properties: {
    ipConfigurations: [
      {
        name: 'internal'
        properties: {
          subnet: {
            id: vnet.properties.subnets[0].id
          }
          privateIPAllocationMethod: 'Dynamic' // no public IP: reach it through Bastion or a VPN
        }
      }
    ]
  }
}

resource vm 'Microsoft.Compute/virtualMachines@2024-07-01' = {
  name: '${n.vm}'
  location: location
  tags: tags
  identity: {
    type: 'SystemAssigned'
  }
  properties: {
    hardwareProfile: {
      vmSize: '${s.vmSize}'
    }
    securityProfile: {
      securityType: 'TrustedLaunch'
      uefiSettings: {
        secureBootEnabled: true
        vTpmEnabled: true
      }
    }
    osProfile: {
      computerName: '${n.vm}'
      adminUsername: 'azureuser'
      linuxConfiguration: {
        disablePasswordAuthentication: true
        ssh: {
          publicKeys: [
            {
              path: '/home/azureuser/.ssh/authorized_keys'
              keyData: sshPublicKey
            }
          ]
        }
      }
    }
    storageProfile: {
      imageReference: {
        publisher: 'Canonical'
        offer: 'ubuntu-24_04-lts'
        sku: 'server'
        version: 'latest'
      }
      osDisk: {
        createOption: 'FromImage'
        managedDisk: {
          storageAccountType: 'Premium_LRS'
        }
      }
    }
    networkProfile: {
      networkInterfaces: [
        {
          id: nic.id
        }
      ]
    }
  }
}`)
  return out.join('\n\n') + '\n'
}

function aws(s: Spec): string {
  const n = names(s)
  const out: string[] = []
  out.push(`terraform {
  required_version = ">= 1.6"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.0"
    }
  }
}

provider "aws" {
  region = "${s.region}"
  # Every resource this provider creates gets these tags.
  default_tags {
    tags = {
${tfTags(s).replace(/^ {4}/gm, '      ')}
    }
  }
}

data "aws_caller_identity" "current" {}`)
  if (has(s, 'network') || has(s, 'vm')) out.push(`variable "address_space" {
  type    = string
  default = "${s.addressSpace}"
}

data "aws_availability_zones" "available" {
  state = "available"
}

resource "aws_vpc" "main" {
  cidr_block           = var.address_space
  enable_dns_support   = true
  enable_dns_hostnames = true
  tags                 = { Name = "vpc-${n.prefix}" }
}

# Private subnets spread across availability zones. Add an internet gateway, public subnets and a NAT gateway if you need egress.
resource "aws_subnet" "private" {
  count                   = ${s.subnets}
  vpc_id                  = aws_vpc.main.id
  cidr_block              = cidrsubnet(var.address_space, ${newbits(s)}, count.index) # /${s.subnetPrefix}
  availability_zone       = data.aws_availability_zones.available.names[count.index % length(data.aws_availability_zones.available.names)]
  map_public_ip_on_launch = false
  tags                    = { Name = "snet-${n.prefix}-private-\${count.index + 1}" }
}

# Lock down the default security group so nothing uses it by accident.
resource "aws_default_security_group" "default" {
  vpc_id = aws_vpc.main.id
}`)
  if (has(s, 'keys')) out.push(`resource "aws_kms_key" "main" {
  description             = "${n.prefix} data key"
  enable_key_rotation     = true
  deletion_window_in_days = 30
}

resource "aws_kms_alias" "main" {
  name          = "alias/${n.prefix}"
  target_key_id = aws_kms_key.main.key_id
}`)
  if (has(s, 'storage')) out.push(`resource "aws_s3_bucket" "main" {
  # Bucket names are global: the account ID keeps this one unique.
  bucket = "${n.prefix}-data-\${data.aws_caller_identity.current.account_id}"
}

resource "aws_s3_bucket_public_access_block" "main" {
  bucket                  = aws_s3_bucket.main.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_s3_bucket_ownership_controls" "main" {
  bucket = aws_s3_bucket.main.id
  rule {
    object_ownership = "BucketOwnerEnforced" # ACLs disabled
  }
}

resource "aws_s3_bucket_versioning" "main" {
  bucket = aws_s3_bucket.main.id
  versioning_configuration {
    status = "Enabled"
  }
}

resource "aws_s3_bucket_server_side_encryption_configuration" "main" {
  bucket = aws_s3_bucket.main.id
  rule {
    apply_server_side_encryption_by_default {
${has(s, 'keys') ? `      sse_algorithm     = "aws:kms"
      kms_master_key_id = aws_kms_key.main.arn` : `      sse_algorithm = "AES256"`}
    }${has(s, 'keys') ? '\n    bucket_key_enabled = true' : ''}
  }
}

# Refuse anything that isn't HTTPS.
resource "aws_s3_bucket_policy" "tls_only" {
  bucket = aws_s3_bucket.main.id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Sid       = "DenyInsecureTransport"
      Effect    = "Deny"
      Principal = "*"
      Action    = "s3:*"
      Resource  = [aws_s3_bucket.main.arn, "\${aws_s3_bucket.main.arn}/*"]
      Condition = { Bool = { "aws:SecureTransport" = "false" } }
    }]
  })
  depends_on = [aws_s3_bucket_public_access_block.main]
}`)
  if (has(s, 'logs')) out.push(`resource "aws_cloudwatch_log_group" "main" {
  name              = "/${slug(s.workload) || 'app'}/${slug(s.env) || 'dev'}"
  retention_in_days = ${nearestCwRetention(s.logRetentionDays)}${has(s, 'keys') ? '\n  # kms_key_id      = aws_kms_key.main.arn # needs a key policy that allows CloudWatch Logs' : ''}
}`)
  if (has(s, 'vm')) out.push(`# Latest Amazon Linux 2023 AMI.
data "aws_ssm_parameter" "al2023" {
  name = "/aws/service/ami-amazon-linux-latest/al2023-ami-kernel-default-x86_64"
}

resource "aws_security_group" "vm" {
  name        = "sg-${n.prefix}-vm"
  description = "${n.prefix} instance: no inbound, all outbound"
  vpc_id      = aws_vpc.main.id

  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }
}

# Reach the instance with Session Manager instead of SSH.
resource "aws_iam_role" "vm" {
  name = "role-${n.prefix}-vm"
  assume_role_policy = jsonencode({
    Version   = "2012-10-17"
    Statement = [{ Effect = "Allow", Principal = { Service = "ec2.amazonaws.com" }, Action = "sts:AssumeRole" }]
  })
}

resource "aws_iam_role_policy_attachment" "ssm" {
  role       = aws_iam_role.vm.name
  policy_arn = "arn:aws:iam::aws:policy/AmazonSSMManagedInstanceCore"
}

resource "aws_iam_instance_profile" "vm" {
  name = "profile-${n.prefix}-vm"
  role = aws_iam_role.vm.name
}

resource "aws_instance" "main" {
  ami                         = data.aws_ssm_parameter.al2023.value
  instance_type               = "${s.vmSize}"
  subnet_id                   = aws_subnet.private[0].id
  vpc_security_group_ids      = [aws_security_group.vm.id]
  iam_instance_profile        = aws_iam_instance_profile.vm.name
  associate_public_ip_address = false

  metadata_options {
    http_tokens   = "required" # IMDSv2 only
    http_endpoint = "enabled"
  }

  root_block_device {
    volume_type = "gp3"
    encrypted   = true${has(s, 'keys') ? '\n    kms_key_id  = aws_kms_key.main.arn' : ''}
  }

  tags = { Name = "${n.vm}" }
}`)
  return out.join('\n\n') + '\n'
}

/** CloudWatch Logs only accepts certain retention values. */
export const CW_RETENTION = [1, 3, 5, 7, 14, 30, 60, 90, 120, 150, 180, 365, 400, 545, 731, 1096, 1827, 2192, 2557, 2922, 3288, 3653]
export function nearestCwRetention(days: number): number {
  return CW_RETENTION.find((d) => d >= days) ?? 3653
}

export function generate(s: Spec): string {
  if (s.target === 'bicep') return bicep(s)
  if (s.target === 'aws') return aws(s)
  return azurerm(s)
}

export const filename = (t: Target) => (t === 'bicep' ? 'main.bicep' : 'main.tf')
