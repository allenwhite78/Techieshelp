/** Read-only scripts that list commonly wasted cloud resources. Pure functions. */

export type Cloud = 'azure' | 'aws' | 'gcp'
export type Shell = 'bash' | 'powershell'
export type CheckId = 'disks' | 'ips' | 'stopped' | 'snapshots' | 'images' | 'nics' | 'groups' | 'plans'

export const CHECKS: Record<Cloud, { id: CheckId; label: string; why: string }[]> = {
  azure: [
    { id: 'disks', label: 'Unattached managed disks', why: 'Disks are billed for their provisioned size whether or not a VM uses them.' },
    { id: 'ips', label: 'Unused public IP addresses', why: 'Standard public IPs are billed by the hour even when not associated.' },
    { id: 'stopped', label: 'VMs that aren’t running', why: '“Stopped” (not deallocated) VMs still bill for compute; deallocated ones still bill for disks.' },
    { id: 'snapshots', label: 'Old snapshots', why: 'Snapshots are often taken before a change and forgotten.' },
    { id: 'nics', label: 'Orphaned network interfaces', why: 'Free, but clutter that hides real problems and holds IP addresses.' },
    { id: 'groups', label: 'Empty resource groups', why: 'Free, but a sign of abandoned projects and confusing for cost reports.' },
    { id: 'plans', label: 'App Service plans with no apps', why: 'A plan bills for its instances even when no app runs on it.' },
  ],
  aws: [
    { id: 'disks', label: 'Unattached EBS volumes', why: 'Volumes in the “available” state are billed for their full size.' },
    { id: 'ips', label: 'Unassociated Elastic IPs', why: 'Every public IPv4 address is billed by the hour, attached or not.' },
    { id: 'stopped', label: 'Stopped EC2 instances', why: 'No compute charge, but their EBS volumes and Elastic IPs still bill.' },
    { id: 'snapshots', label: 'Old EBS snapshots', why: 'Snapshots outlive the volumes and AMIs they were for.' },
    { id: 'images', label: 'Old AMIs you own', why: 'Each AMI keeps its snapshots, which keep billing.' },
    { id: 'nics', label: 'Unattached network interfaces', why: 'Free, but they hold IP addresses and clutter VPCs.' },
  ],
  gcp: [
    { id: 'disks', label: 'Unattached persistent disks', why: 'Disks bill for their provisioned size with no VM attached.' },
    { id: 'ips', label: 'Reserved but unused IP addresses', why: 'Static external IPs that aren’t in use are billed.' },
    { id: 'stopped', label: 'Stopped (terminated) VMs', why: 'No vCPU or memory charge, but disks and reserved IPs still bill.' },
    { id: 'snapshots', label: 'Old snapshots', why: 'Snapshots outlive the disks they were for.' },
    { id: 'images', label: 'Old custom images', why: 'Custom images are billed for storage.' },
  ],
}

export type Spec = { cloud: Cloud; shell: Shell; days: number; allRegions: boolean; checks: CheckId[] }

const has = (s: Spec, id: CheckId) => s.checks.includes(id) && CHECKS[s.cloud].some((c) => c.id === id)
const days = (s: Spec) => Math.max(1, Math.round(s.days) || 90)

function azureBash(s: Spec): string[] {
  const o: string[] = []
  if (has(s, 'snapshots')) o.push(`CUTOFF=$(date -u -d "-${days(s)} days" +%Y-%m-%dT%H:%M:%SZ 2>/dev/null || date -u -v-${days(s)}d +%Y-%m-%dT%H:%M:%SZ)`, '')
  if (has(s, 'disks')) o.push('echo "== Unattached managed disks"', `az disk list --query "[?diskState=='Unattached'].{name:name, resourceGroup:resourceGroup, sizeGb:diskSizeGb, sku:sku.name, created:timeCreated}" -o table`, '')
  if (has(s, 'ips')) o.push('echo "== Public IPs not associated with anything"', `az network public-ip list --query "[?ipConfiguration==null && natGateway==null].{name:name, resourceGroup:resourceGroup, sku:sku.name, ip:ipAddress}" -o table`, '')
  if (has(s, 'stopped')) o.push('echo "== VMs that are not running (\\"VM stopped\\" still bills for compute)"', `az vm list -d --query "[?powerState!='VM running'].{name:name, resourceGroup:resourceGroup, size:hardwareProfile.vmSize, state:powerState}" -o table`, '')
  if (has(s, 'snapshots')) o.push(`echo "== Snapshots older than ${days(s)} days"`, `az snapshot list --query "[?timeCreated<'$CUTOFF'].{name:name, resourceGroup:resourceGroup, sizeGb:diskSizeGb, created:timeCreated}" -o table`, '')
  if (has(s, 'nics')) o.push('echo "== Network interfaces not attached to a VM or private endpoint"', `az network nic list --query "[?virtualMachine==null && privateEndpoint==null].{name:name, resourceGroup:resourceGroup}" -o table`, '')
  if (has(s, 'plans')) o.push('echo "== App Service plans with no apps"', `az appservice plan list --query "[?numberOfSites==\\\`0\\\`].{name:name, resourceGroup:resourceGroup, sku:sku.name}" -o table`, '')
  if (has(s, 'groups')) o.push('echo "== Empty resource groups"', 'for rg in $(az group list --query "[].name" -o tsv); do', '  [ "$(az resource list -g "$rg" --query "length(@)")" = "0" ] && echo "$rg"', 'done', '')
  return o
}

function azurePs(s: Spec): string[] {
  const o: string[] = []
  if (has(s, 'snapshots')) o.push(`$cutoff = (Get-Date).AddDays(-${days(s)})`, '')
  if (has(s, 'disks')) o.push("'== Unattached managed disks'", "Get-AzDisk | Where-Object DiskState -eq 'Unattached' | Select-Object Name, ResourceGroupName, DiskSizeGB, @{n='Sku';e={$_.Sku.Name}}, TimeCreated | Format-Table", '')
  if (has(s, 'ips')) o.push("'== Public IPs not associated with anything'", 'Get-AzPublicIpAddress | Where-Object { -not $_.IpConfiguration -and -not $_.NatGateway } | Select-Object Name, ResourceGroupName, IpAddress | Format-Table', '')
  if (has(s, 'stopped')) o.push("'== VMs that are not running'", "Get-AzVM -Status | Where-Object PowerState -ne 'VM running' | Select-Object Name, ResourceGroupName, PowerState | Format-Table", '')
  if (has(s, 'snapshots')) o.push(`'== Snapshots older than ${days(s)} days'`, 'Get-AzSnapshot | Where-Object TimeCreated -lt $cutoff | Select-Object Name, ResourceGroupName, DiskSizeGB, TimeCreated | Format-Table', '')
  if (has(s, 'nics')) o.push("'== Network interfaces not attached to a VM or private endpoint'", 'Get-AzNetworkInterface | Where-Object { -not $_.VirtualMachine -and -not $_.PrivateEndpoint } | Select-Object Name, ResourceGroupName | Format-Table', '')
  if (has(s, 'plans')) o.push("'== App Service plans with no apps'", 'Get-AzAppServicePlan | Where-Object NumberOfSites -eq 0 | Select-Object Name, ResourceGroup, @{n=\'Sku\';e={$_.Sku.Name}} | Format-Table', '')
  if (has(s, 'groups')) o.push("'== Empty resource groups'", 'Get-AzResourceGroup | Where-Object { -not (Get-AzResource -ResourceGroupName $_.ResourceGroupName) } | Select-Object ResourceGroupName, Location | Format-Table', '')
  return o
}

function awsBash(s: Spec): string[] {
  const body: string[] = []
  if (has(s, 'disks')) body.push('echo "== $r: unattached EBS volumes"', `aws ec2 describe-volumes --region "$r" --filters Name=status,Values=available --query "Volumes[].[VolumeId,Size,VolumeType,CreateTime]" --output table`)
  if (has(s, 'ips')) body.push('echo "== $r: unassociated Elastic IPs"', `aws ec2 describe-addresses --region "$r" --query "Addresses[?AssociationId==null].[PublicIp,AllocationId]" --output table`)
  if (has(s, 'stopped')) body.push('echo "== $r: stopped instances"', `aws ec2 describe-instances --region "$r" --filters Name=instance-state-name,Values=stopped --query "Reservations[].Instances[].[InstanceId,InstanceType,LaunchTime,Tags[?Key=='Name']|[0].Value]" --output table`)
  if (has(s, 'snapshots')) body.push(`echo "== $r: snapshots older than ${days(s)} days"`, `aws ec2 describe-snapshots --region "$r" --owner-ids self --query "Snapshots[?StartTime<'$CUTOFF'].[SnapshotId,VolumeSize,StartTime,Description]" --output table`)
  if (has(s, 'images')) body.push(`echo "== $r: AMIs older than ${days(s)} days"`, `aws ec2 describe-images --region "$r" --owners self --query "Images[?CreationDate<'$CUTOFF'].[ImageId,Name,CreationDate]" --output table`)
  if (has(s, 'nics')) body.push('echo "== $r: unattached network interfaces"', `aws ec2 describe-network-interfaces --region "$r" --filters Name=status,Values=available --query "NetworkInterfaces[].[NetworkInterfaceId,VpcId,Description]" --output table`)
  const o: string[] = []
  if (has(s, 'snapshots') || has(s, 'images')) o.push(`CUTOFF=$(date -u -d "-${days(s)} days" +%Y-%m-%d 2>/dev/null || date -u -v-${days(s)}d +%Y-%m-%d)`)
  o.push(s.allRegions ? 'for r in $(aws ec2 describe-regions --query "Regions[].RegionName" --output text); do' : 'for r in "${AWS_REGION:-$(aws configure get region)}"; do', ...body.map((l) => `  ${l}`), 'done', '')
  return o
}

function awsPs(s: Spec): string[] {
  const body: string[] = []
  if (has(s, 'disks')) body.push('"== ${r}: unattached EBS volumes"', "Get-EC2Volume -Region $r -Filter @{ Name = 'status'; Values = 'available' } | Select-Object VolumeId, Size, VolumeType, CreateTime | Format-Table")
  if (has(s, 'ips')) body.push('"== ${r}: unassociated Elastic IPs"', 'Get-EC2Address -Region $r | Where-Object { -not $_.AssociationId } | Select-Object PublicIp, AllocationId | Format-Table')
  if (has(s, 'stopped')) body.push('"== ${r}: stopped instances"', "(Get-EC2Instance -Region $r -Filter @{ Name = 'instance-state-name'; Values = 'stopped' }).Instances | Select-Object InstanceId, InstanceType, LaunchTime | Format-Table")
  if (has(s, 'snapshots')) body.push(`"== \${r}: snapshots older than ${days(s)} days"`, 'Get-EC2Snapshot -Region $r -OwnerId self | Where-Object StartTime -lt $cutoff | Select-Object SnapshotId, VolumeSize, StartTime, Description | Format-Table')
  if (has(s, 'images')) body.push(`"== \${r}: AMIs older than ${days(s)} days"`, 'Get-EC2Image -Region $r -Owner self | Where-Object { [datetime]$_.CreationDate -lt $cutoff } | Select-Object ImageId, Name, CreationDate | Format-Table')
  if (has(s, 'nics')) body.push('"== ${r}: unattached network interfaces"', "Get-EC2NetworkInterface -Region $r -Filter @{ Name = 'status'; Values = 'available' } | Select-Object NetworkInterfaceId, VpcId, Description | Format-Table")
  const o = ['# Install-Module AWS.Tools.EC2 -Scope CurrentUser']
  if (has(s, 'snapshots') || has(s, 'images')) o.push(`$cutoff = (Get-Date).AddDays(-${days(s)})`)
  o.push(s.allRegions ? 'foreach ($r in (Get-EC2Region).RegionName) {' : 'foreach ($r in @((Get-DefaultAWSRegion).Region)) {', ...body.map((l) => `  ${l}`), '}', '')
  return o
}

function gcp(s: Spec): string[] {
  const ps = s.shell === 'powershell'
  const o: string[] = []
  const proj = ps ? '--project=$project' : '--project="$PROJECT"'
  o.push(ps ? "$project = (gcloud config get-value project)" : 'PROJECT=$(gcloud config get-value project)')
  if (has(s, 'snapshots') || has(s, 'images')) o.push(ps ? `$cutoff = (Get-Date).ToUniversalTime().AddDays(-${days(s)}).ToString('yyyy-MM-dd')` : `CUTOFF=$(date -u -d "-${days(s)} days" +%Y-%m-%d 2>/dev/null || date -u -v-${days(s)}d +%Y-%m-%d)`)
  o.push('')
  const say = (t: string) => (ps ? `'== ${t}'` : `echo "== ${t}"`)
  const cut = ps ? '$cutoff' : '$CUTOFF'
  if (has(s, 'disks')) o.push(say('Unattached persistent disks'), `gcloud compute disks list ${proj} --filter="-users:*" --format="table(name, zone.basename(), sizeGb, type.basename(), creationTimestamp)"`, '')
  if (has(s, 'ips')) o.push(say('Reserved IP addresses not in use'), `gcloud compute addresses list ${proj} --filter="status=RESERVED" --format="table(name, address, region.basename(), addressType)"`, '')
  if (has(s, 'stopped')) o.push(say('Stopped VMs'), `gcloud compute instances list ${proj} --filter="status=TERMINATED" --format="table(name, zone.basename(), machineType.basename(), lastStopTimestamp)"`, '')
  if (has(s, 'snapshots')) o.push(say(`Snapshots older than ${days(s)} days`), `gcloud compute snapshots list ${proj} --filter="creationTimestamp<'${cut}'" --format="table(name, diskSizeGb, sourceDisk.basename(), creationTimestamp)"`, '')
  if (has(s, 'images')) o.push(say(`Custom images older than ${days(s)} days`), `gcloud compute images list ${proj} --no-standard-images --filter="creationTimestamp<'${cut}'" --format="table(name, diskSizeGb, creationTimestamp)"`, '')
  return o
}

export function script(s: Spec): string {
  const ps = s.shell === 'powershell'
  const head = ps
    ? ['# Read-only: lists resources, changes nothing.', s.cloud === 'azure' ? '# Needs the Az module and Connect-AzAccount; runs against the current subscription (Set-AzContext to change).' : s.cloud === 'aws' ? '# Needs AWS credentials with ec2:Describe* permissions.' : '# Runs gcloud from PowerShell; needs compute.*.list permissions.', '']
    : ['#!/usr/bin/env bash', '# Read-only: lists resources, changes nothing.', s.cloud === 'azure' ? '# Runs against the current subscription (az account set -s <id> to change).' : s.cloud === 'aws' ? '# Needs AWS credentials with ec2:Describe* permissions.' : '# Needs compute.*.list permissions on the project.', 'set -uo pipefail', '']
  const body = s.cloud === 'azure' ? (ps ? azurePs(s) : azureBash(s)) : s.cloud === 'aws' ? (ps ? awsPs(s) : awsBash(s)) : gcp(s)
  return [...head, ...body].join('\n').replace(/\n+$/, '') + '\n'
}

export const filename = (s: Spec) => `find-idle-${s.cloud}.${s.shell === 'powershell' ? 'ps1' : 'sh'}`
