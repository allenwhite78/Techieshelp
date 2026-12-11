/**
 * G2: Azure site-to-site VPN gateway, active-active and device-neutral (integrate). Sources checked 11 Dec 2026 against
 * Microsoft Learn: Tutorial: create a site-to-site VPN connection (GatewaySubnet /27 or larger; prefer an AZ SKU;
 * Enable active-active mode needs a second public IP; BGP off unless required; gateway creation often 45 minutes or
 * more; local network gateway by IP or FQDN with address space; connection Site-to-site (IPsec), shared key matching
 * the device, IKEv2, default IPsec/IKE policy, DPD 45 seconds; status Succeeded / Connected; device configuration
 * scripts), Create a VPN gateway (active-active, second public IP, zone-redundant public IPs; some devices don't support
 * active-active), Highly available connectivity (in active-active both instances build a tunnel to the on-premises
 * device, as part of one connection, and the device must accept two tunnels to the two public IPs; two on-premises
 * devices need BGP), and the Azure CLI references for vnet subnet, public-ip, vnet-gateway (--public-ip-addresses takes
 * two IPs for active-active; --sku values; --no-wait), local-gateway and vpn-connection.
 */
import type { GuideSeed } from '.'

const VPN = 'https://learn.microsoft.com/en-us/azure/vpn-gateway'
const CLI = 'https://learn.microsoft.com/en-us/cli/azure/network'
const S = {
  tutorial: { title: 'Tutorial: Create a site-to-site VPN connection in the Azure portal', url: `${VPN}/tutorial-site-to-site-portal` },
  createGw: { title: 'Create a VPN gateway', url: `${VPN}/tutorial-create-gateway-portal` },
  ha: { title: 'Design highly available gateway connectivity', url: `${VPN}/vpn-gateway-highlyavailable` },
  scripts: { title: 'Download VPN device configuration scripts', url: `${VPN}/vpn-gateway-download-vpndevicescript` },
  subnet: { title: 'az network vnet subnet', url: `${CLI}/vnet/subnet` },
  pip: { title: 'az network public-ip', url: `${CLI}/public-ip` },
  gw: { title: 'az network vnet-gateway', url: `${CLI}/vnet-gateway` },
  lng: { title: 'az network local-gateway', url: `${CLI}/local-gateway` },
  conn: { title: 'az network vpn-connection', url: `${CLI}/vpn-connection` },
}

export const azureSiteToSiteVpnGateway: GuideSeed = {
  slug: 'azure-site-to-site-vpn-gateway',
  title: 'Azure site-to-site VPN gateway',
  summary: 'Connect an on-premises network to Azure with a zone-redundant, active-active VPN gateway, whatever VPN device you have: a GatewaySubnet, two zone-redundant public IPs, a VpnGw AZ gateway, a local network gateway for your site, and an IKEv2 connection with the shared key typed at a prompt. Then configure your device for two tunnels, one to each gateway instance.',
  outcome: 'By the end your site has two IPsec tunnels into Azure, one to each instance of an active-active, zone-redundant VPN gateway, and the connection shows Connected.',
  inShort: 'To build an Azure site-to-site VPN, add a /27 GatewaySubnet to the virtual network, create two zone-redundant Standard public IPs, and create a route-based VPN gateway with a SKU ending in AZ and both IPs (that makes it active-active; allow 45 minutes or more). Create a local network gateway with your site’s public IP and address ranges, then a connection with IKEv2 and a shared key entered at a prompt. Configure your on-premises device with two tunnels, one to each gateway public IP, and check the connection shows Connected.',
  keyPoints: [
    { point: 'The gateway subnet must be called GatewaySubnet; Microsoft recommends /27 or larger.' },
    { point: 'Pick a SKU ending in AZ so the gateway survives a zone failure.' },
    { point: 'Active-active needs two public IPs, and your device must build a tunnel to each.' },
    { point: 'Type the shared key at a prompt; never put it in a script or a variable you save.' },
    { point: 'Two on-premises devices, or more than one tunnel per site, need BGP.' },
  ],
  guideType: 'integrate',
  category: 'azure',
  vendors: ['azure'],
  product: 'Azure VPN Gateway',
  difficulty: 'intermediate',
  timeMinutes: 120,
  costNote: 'The VPN gateway and its public IPs are billed hourly while they exist, plus outbound data; see the Azure pricing calculator for your SKU and Region',
  costGbp: null,
  freeToTry: false,
  worksWith: 'Azure CLI 2.x, any IKEv2 route-based VPN device that supports two tunnels (December 2026)',
  licences: 'No licence; Azure consumption charges apply.',
  roles: [{ role: 'Network Contributor on {{resourceGroup}}' }],
  prerequisites: [
    { item: 'A virtual network ({{vnetName}}) with a free /27 range for the GatewaySubnet ({{gatewaySubnet}}), such as the hub from the hub-and-spoke guide.' },
    { item: 'Your on-premises VPN device’s static public IP ({{onPremPublicIp}}) and internal ranges ({{onPremPrefix}}), not overlapping Azure.' },
    { item: 'A device that supports route-based IKEv2 and two tunnels to two peers (check with the vendor).' },
    { item: 'A strong pre-shared key generated and stored in your password manager.' },
  ],
  blastRadius: 'Traffic between {{onPremPrefix}} and the virtual network. Creating the gateway doesn’t affect existing traffic; routes appear once the connection comes up.',
  productionWarning: 'Once connected, Azure routes {{onPremPrefix}} through the tunnels. Make sure no other route (an existing VPN or ExpressRoute) already advertises the same ranges.',
  sceneSlug: 'guide-azure-s2s-vpn',
  variables: [
    { key: 'resourceGroup', label: 'Resource group', default: 'rg-hub-uks-001', pattern: '^[A-Za-z0-9._()-]{1,90}$' },
    { key: 'location', label: 'Azure region', default: 'uksouth', pattern: '^[a-z0-9]{3,30}$' },
    { key: 'vnetName', label: 'Virtual network', default: 'vnet-hub-uks-001', pattern: '^[A-Za-z0-9._-]{2,64}$' },
    { key: 'gatewaySubnet', label: 'GatewaySubnet range', default: '10.1.255.0/27', pattern: '^\\d{1,3}(\\.\\d{1,3}){3}/(2[0-7]|1\\d)$' },
    { key: 'gatewayName', label: 'VPN gateway name', default: 'vpng-hub-uks-001', pattern: '^[A-Za-z0-9._-]{2,80}$' },
    { key: 'sku', label: 'Gateway SKU', default: 'VpnGw1AZ', pattern: '^VpnGw[1-5]AZ$' },
    { key: 'onPremPublicIp', label: 'On-premises device public IP', default: '203.0.113.10', pattern: '^\\d{1,3}(\\.\\d{1,3}){3}$' },
    { key: 'onPremPrefix', label: 'On-premises address range', default: '192.168.0.0/16', pattern: '^\\d{1,3}(\\.\\d{1,3}){3}/\\d{1,2}$' },
  ],
  steps: [
    {
      key: 'subnet',
      title: 'In Azure: add the GatewaySubnet',
      diagramFocus: ['vnet'],
      why: 'The gateway’s VMs live in a subnet that must be named GatewaySubnet; /27 or larger leaves room for later features.',
      cli: { tool: 'az', code: 'az network vnet subnet create --resource-group {{resourceGroup}} --vnet-name {{vnetName}} --name GatewaySubnet --address-prefixes {{gatewaySubnet}}' },
      verify: { shell: 'bash', code: 'az network vnet subnet show --resource-group {{resourceGroup}} --vnet-name {{vnetName}} --name GatewaySubnet --query addressPrefix -o tsv', expected: '{{gatewaySubnet}}' },
      rollback: 'az network vnet subnet delete --resource-group {{resourceGroup}} --vnet-name {{vnetName}} --name GatewaySubnet',
      sources: [S.tutorial, S.subnet],
    },
    {
      key: 'pips',
      title: 'In Azure: create two zone-redundant public IPs',
      diagramFocus: ['pip1', 'pip2'],
      why: 'Active-active gives each gateway instance its own public IP; spreading them across zones keeps the gateway up through a zone failure.',
      cli: { tool: 'az', code: 'az network public-ip create --resource-group {{resourceGroup}} --name {{gatewayName}}-pip1 --location {{location}} --sku Standard --zone 1 2 3\naz network public-ip create --resource-group {{resourceGroup}} --name {{gatewayName}}-pip2 --location {{location}} --sku Standard --zone 1 2 3' },
      verify: { shell: 'bash', code: 'az network public-ip list --resource-group {{resourceGroup}} --query "[?starts_with(name, \'{{gatewayName}}\')].{name:name, zones:zones}" -o table', expected: 'Both IPs are listed with zones 1, 2 and 3.' },
      rollback: 'az network public-ip delete for each (only before the gateway uses them).',
      sources: [S.createGw, S.pip],
    },
    {
      key: 'gateway',
      title: 'In Azure: create the active-active VPN gateway',
      diagramFocus: ['gateway', 'pip1', 'pip2'],
      why: 'Passing two public IPs makes the gateway active-active; an AZ SKU makes it zone-redundant.',
      cli: { tool: 'az', code: 'az network vnet-gateway create --resource-group {{resourceGroup}} --name {{gatewayName}} --location {{location}} --vnet {{vnetName}} --public-ip-addresses {{gatewayName}}-pip1 {{gatewayName}}-pip2 --gateway-type Vpn --vpn-type RouteBased --sku {{sku}} --no-wait' },
      watchOut: 'Creating a gateway often takes 45 minutes or more. Billing starts as soon as it exists.',
      verify: { shell: 'bash', code: 'az network vnet-gateway show --resource-group {{resourceGroup}} --name {{gatewayName}} --query "{state:provisioningState, activeActive:activeActive, sku:sku.name}" -o table', expected: 'Succeeded, activeActive true, {{sku}}.' },
      rollback: 'az network vnet-gateway delete --resource-group {{resourceGroup}} --name {{gatewayName}}',
      sources: [S.tutorial, S.createGw, S.gw],
    },
    {
      key: 'lng',
      title: 'In Azure: describe your site with a local network gateway',
      diagramFocus: ['lng'],
      why: 'The local network gateway tells Azure where your device is and which ranges sit behind it.',
      cli: { tool: 'az', code: 'az network local-gateway create --resource-group {{resourceGroup}} --name lng-onprem-001 --location {{location}} --gateway-ip-address {{onPremPublicIp}} --local-address-prefixes {{onPremPrefix}}' },
      verify: { shell: 'bash', code: 'az network local-gateway show --resource-group {{resourceGroup}} --name lng-onprem-001 --query "{ip:gatewayIpAddress, prefixes:localNetworkAddressSpace.addressPrefixes}" -o json', expected: '{{onPremPublicIp}} and {{onPremPrefix}}.' },
      rollback: 'az network local-gateway delete --resource-group {{resourceGroup}} --name lng-onprem-001',
      sources: [S.tutorial, S.lng],
    },
    {
      key: 'connection',
      title: 'In Azure: create the connection, with the key typed at a prompt',
      diagramFocus: ['gateway', 'lng'],
      why: 'The connection joins the gateway to your site with IKEv2 and the shared key. Reading the key at a hidden prompt keeps it out of your shell history.',
      cli: { tool: 'az', code: 'read -rsp "Shared key (from your password manager): " PSK; echo\naz network vpn-connection create --resource-group {{resourceGroup}} --name cn-onprem-001 --location {{location}} --vnet-gateway1 {{gatewayName}} --local-gateway2 lng-onprem-001 --shared-key "$PSK" --output none\nunset PSK' },
      watchOut: 'The default IPsec/IKE policy is fine for most devices. If your device needs specific algorithms, set a custom policy on both sides to match.',
      verify: { shell: 'bash', code: 'az network vpn-connection show --resource-group {{resourceGroup}} --name cn-onprem-001 --query "{state:provisioningState, status:connectionStatus}" -o table', expected: 'Succeeded. Status stays Unknown or NotConnected until the device is configured.' },
      rollback: 'az network vpn-connection delete --resource-group {{resourceGroup}} --name cn-onprem-001',
      sources: [S.tutorial, S.conn],
    },
    {
      key: 'device',
      title: 'On-premises: configure two tunnels on your device',
      diagramFocus: ['device', 'pip1', 'pip2'],
      why: 'In active-active, both gateway instances build a tunnel to your device as part of the same connection, so the device must accept one to each public IP.',
      cli: { tool: 'az', code: 'az network public-ip show --resource-group {{resourceGroup}} --name {{gatewayName}}-pip1 --query ipAddress -o tsv\naz network public-ip show --resource-group {{resourceGroup}} --name {{gatewayName}}-pip2 --query ipAddress -o tsv' },
      portal: {
        breadcrumb: [{ item: 'Your VPN device' }],
        settings: [
          { setting: 'Peers', value: 'Both Azure public IPs above, one tunnel each, with the same shared key' },
          { setting: 'IKE', value: 'IKEv2, route-based (VTI), matching the Azure default policy or your custom one' },
          { setting: 'Remote network', value: 'The virtual network’s address space, routed over both tunnels' },
          { setting: 'Vendor scripts', value: 'The connection’s Download configuration may have a script for your device' },
        ],
      },
      verify: { shell: 'bash', code: 'az network vpn-connection show --resource-group {{resourceGroup}} --name cn-onprem-001 --query connectionStatus -o tsv', expected: 'Connected, with both tunnels up on the device and a test VM in the virtual network reachable from {{onPremPrefix}}.' },
      rollback: 'Disable the tunnels on the device.',
      sources: [S.ha, S.scripts],
    },
  ],
  teardown: 'Delete the connection, then the gateway (it bills hourly), the local network gateway and the two public IPs, and remove the tunnels from your device. Delete GatewaySubnet only if nothing else needs it.',
  related: {
    tools: ['vpn-tunnel-builder', 'cidr-subnet-planner', 'address-overlap-checker'],
    walkthroughs: ['azure-hub-spoke-packet-path', 'active-active-vs-passive'],
    articles: ['site-to-site-ipsec-vpn-settings', 'mtu-mss-clamping-vpn-tunnels'],
    cheatSheets: ['azure-cli'],
    guides: ['azure-hub-and-spoke-network', 'fortigate-azure-site-to-site-vpn'],
  },
  nextSteps: [
    { label: 'FortiGate to Azure site-to-site VPN', href: '/guides/fortigate-azure-site-to-site-vpn' },
    { label: 'VPN Tunnel Builder', href: '/apps/vpn-tunnel-builder' },
  ],
  faqs: [
    { question: 'What size should the Azure GatewaySubnet be?', answer: 'Microsoft recommends /27 or larger, and the subnet must be named GatewaySubnet.' },
    { question: 'What does active-active mean for an Azure VPN gateway?', answer: 'Both gateway instances have their own public IP and each builds a tunnel to your device, as part of the same connection. Your device must accept two tunnels.' },
    { question: 'How long does an Azure VPN gateway take to create?', answer: 'Often 45 minutes or more.' },
    { question: 'Do I need BGP?', answer: 'Not for one device with an active-active gateway. You do need BGP when two on-premises devices connect to the same network.' },
  ],
  status: 'published',
  reviewIntervalDays: 180,
  reviewNotes: 'Written 11 Dec 2026 from Microsoft Learn: the site-to-site tutorial, create a VPN gateway, highly available connectivity, device scripts and the Azure CLI references. Device-neutral on purpose: vendor-specific settings live in the FortiGate guide and future G4 pairs. The shared key is read with read -rs and unset afterwards.',
}
