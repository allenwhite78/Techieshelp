/**
 * AWS and Azure icon shapes for Diagram Studio (D3 part 2). The icons themselves are the official files, copied
 * unchanged by `npm run icons:studio` into public/icons/<vendor>/studio/, and drawn with <image> so they're never
 * recoloured, cropped or reshaped. Group frames (Region, VPC, subnet; subscription, resource group, VNet) are
 * drawn by Studio around them, with the group's icon in the corner. Icon terms: public/icons/<vendor>/README.md.
 */
export type CloudVendor = 'aws' | 'azure'
export type StudioIcon = { key: string; name: string; category: string }

const SAFE_KEY = /^[a-z0-9][a-z0-9-]{0,79}$/
/** The served path of an icon, or null for anything that isn't a plain icon key (project files are untrusted). */
export const iconHref = (vendor: CloudVendor, key: string): string | null => (SAFE_KEY.test(key) ? `/icons/${vendor}/studio/${key}.svg` : null)
export const manifestUrl = (vendor: CloudVendor) => `/icons/${vendor}/studio/manifest.json`

export type GroupStyle = { label: string; stroke: string; fill?: string; dash?: boolean; icon?: string }

/**
 * AWS group frames, in the colours of the AWS Architecture Icons group guidance. `icon` is the group icon from
 * the package; Availability Zone and the generic group have none, as in AWS's own diagrams.
 */
export const AWS_GROUPS: Record<string, GroupStyle> = {
  'group-aws-cloud': { label: 'AWS Cloud', stroke: '#242F3E', icon: 'group-aws-cloud' },
  'group-aws-account': { label: 'AWS Account', stroke: '#E7157B', icon: 'group-aws-account' },
  'group-region': { label: 'Region', stroke: '#00A4A6', dash: true, icon: 'group-region' },
  'group-availability-zone': { label: 'Availability Zone', stroke: '#00A4A6', dash: true },
  'group-virtual-private-cloud-vpc': { label: 'VPC', stroke: '#8C4FFF', icon: 'group-virtual-private-cloud-vpc' },
  'group-public-subnet': { label: 'Public subnet', stroke: '#7AA116', fill: '#F2F6E8', icon: 'group-public-subnet' },
  'group-private-subnet': { label: 'Private subnet', stroke: '#00A4A6', fill: '#E6F6F7', icon: 'group-private-subnet' },
  'group-security-group': { label: 'Security group', stroke: '#DD344C' },
  'group-auto-scaling-group': { label: 'Auto Scaling group', stroke: '#ED7100', dash: true, icon: 'group-auto-scaling-group' },
  'group-corporate-data-center': { label: 'Corporate data center', stroke: '#7D8998', icon: 'group-corporate-data-center' },
  'group-ec2-instance-contents': { label: 'EC2 instance contents', stroke: '#ED7100', icon: 'group-ec2-instance-contents' },
  'group-server-contents': { label: 'Server contents', stroke: '#7D8998', icon: 'group-server-contents' },
  'group-spot-fleet': { label: 'Spot Fleet', stroke: '#ED7100', icon: 'group-spot-fleet' },
  'group-aws-iot-greengrass-deployment': { label: 'AWS IoT Greengrass Deployment', stroke: '#7AA116', icon: 'group-aws-iot-greengrass-deployment' },
  'group-generic': { label: 'Group', stroke: '#7D8998', dash: true },
}

/** Azure frames: Microsoft publishes no group style, so these are plain frames with the service's own icon. */
export const AZURE_GROUPS: Record<string, GroupStyle> = {
  'frame-management-groups': { label: 'Management group', stroke: '#5C2D91', dash: true, icon: 'management-groups' },
  'frame-subscriptions': { label: 'Subscription', stroke: '#D6A300', dash: true, icon: 'subscriptions' },
  'frame-resource-groups': { label: 'Resource group', stroke: '#7A7A7A', dash: true, icon: 'resource-groups' },
  'frame-virtual-networks': { label: 'Virtual network', stroke: '#0078D4', icon: 'virtual-networks' },
  'frame-subnet': { label: 'Subnet', stroke: '#50A0E0', fill: '#F0F7FD', dash: true, icon: 'subnet' },
  'frame-region': { label: 'Region', stroke: '#0078D4', dash: true, icon: 'region-management' },
  'frame-on-premises': { label: 'On-premises', stroke: '#7A7A7A' },
  'frame-generic': { label: 'Group', stroke: '#7A7A7A', dash: true },
}

export const groupStyle = (vendor: string, type: string): GroupStyle | undefined =>
  vendor === 'aws' ? AWS_GROUPS[type] : vendor === 'azure' ? AZURE_GROUPS[type] : undefined
export const isCloudGroup = (vendor: string, type: string) => Boolean(groupStyle(vendor, type))

export const VENDOR_LABEL: Record<CloudVendor, string> = { aws: 'AWS', azure: 'Azure' }
