import type { Scene } from '../types'

/**
 * No. 88 (handoff part 2 §3.4): a request through Azure Front Door, Application Gateway with WAF and App Service.
 * Global anycast edge with TLS and caching, a Front Door WAF policy, origins and health probes, locking the origin
 * to Front Door (AzureFrontDoor.Backend service tag and the X-Azure-FDID header), regional layer 7 routing with WAF,
 * and App Service reached through a private endpoint. Official Azure icons; names are fictional.
 */
const N = { w: 150, h: 104 }
export const azureFrontDoorAppGateway: Scene = {
  slug: 'azure-front-door-app-gateway',
  title: 'Front Door, Application Gateway WAF and App Service',
  summary: 'Follow a web request through Azure Front Door at the edge, Application Gateway with its web application firewall in a region, and on to App Service over a private endpoint, and see how each hop is locked to the one before.',
  category: 'cloud-infrastructure',
  notation: 'azure',
  canvas: { w: 1200, h: 620 },
  groups: [
    { id: 'region', kind: 'zone', label: 'UK South', x: 470, y: 30, w: 710, h: 560 },
    { id: 'vnet', kind: 'azure:virtual-network', label: 'vnet-shop', x: 500, y: 110, w: 420, h: 330 },
  ],
  nodes: [
    { id: 'user', kind: 'azure:users', label: 'Shoppers', x: 20, y: 230, ...N },
    { id: 'fd', kind: 'azure:front-door', label: 'Front Door', sublabel: 'global edge', x: 260, y: 230, ...N },
    { id: 'agw', kind: 'azure:application-gateway', label: 'Application Gateway', sublabel: 'WAF v2', x: 540, y: 230, ...N },
    { id: 'pe', kind: 'azure:private-endpoint', label: 'Private endpoint', sublabel: '10.20.2.5', x: 750, y: 230, ...N },
    { id: 'app', kind: 'azure:app-service', label: 'shop web app', sublabel: 'public access off', x: 990, y: 230, ...N },
    { id: 'nsg', kind: 'azure:nsg', label: 'NSG on the gateway subnet', x: 540, y: 460, w: 170, h: 110, hidden: true },
  ],
  edges: [
    { id: 'u-fd', from: 'user', to: 'fd', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'fd-agw', from: 'fd', to: 'agw', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'agw-pe', from: 'agw', to: 'pe', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'pe-app', from: 'pe', to: 'app', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'Private Link' },
    { id: 'nsg-agw', from: 'nsg', to: 'agw', kind: 'net:link', fromSide: 'top', toSide: 'bottom', route: 'straight', hidden: true },
  ],
  steps: [
    {
      id: 'edge', title: 'The nearest edge answers',
      caption: 'shop.contoso.com points to Azure Front Door, which is reached at Microsoft’s nearest edge location over anycast. TLS is terminated there, close to the shopper, and cacheable files can be served straight from the edge.',
      actions: [{ do: 'packet', edge: 'u-fd', label: 'HTTPS' }, { do: 'highlight', target: 'fd', colour: 'cyan', pulse: true, at: 900 }],
    },
    {
      id: 'fd-waf', title: 'A WAF at the edge',
      caption: 'A Front Door WAF policy, using Microsoft’s managed rule set plus custom rules such as rate limits, blocks common attacks before they cross the internet to the region.',
      actions: [{ do: 'badge', target: 'fd', text: 'WAF: SQL injection blocked', tone: 'fail' }, { do: 'packet', edge: 'u-fd', label: 'attack', colour: 'rose', at: 300 }],
    },
    {
      id: 'origin', title: 'On to the healthiest origin',
      caption: 'Front Door forwards the request to an origin, here the Application Gateway’s public IP in UK South. Health probes and origin groups let it fail over to another region if this one is down.',
      actions: [{ do: 'packet', edge: 'fd-agw', label: 'to origin' }],
    },
    {
      id: 'lock', title: 'Only Front Door may call the origin',
      caption: 'The gateway subnet’s NSG allows inbound HTTPS only from the AzureFrontDoor.Backend service tag, and the gateway checks the X-Azure-FDID header carries Contoso’s own Front Door ID, so other Front Door profiles are refused.',
      actions: [{ do: 'show', target: 'nsg' }, { do: 'draw', edge: 'nsg-agw', at: 300 }, { do: 'badge', target: 'agw', text: 'X-Azure-FDID matches', tone: 'ok', at: 900 }],
    },
    {
      id: 'agw', title: 'Regional layer 7 routing',
      caption: 'Application Gateway is a regional layer 7 load balancer: it routes by host and path to back-end pools and can run its own WAF. Some designs keep the WAF in only one place to avoid paying twice.',
      actions: [{ do: 'highlight', target: 'agw', colour: 'cyan', pulse: true }, { do: 'packet', edge: 'agw-pe', label: '/basket', at: 700 }],
    },
    {
      id: 'private', title: 'App Service over a private endpoint',
      caption: 'The web app has public network access turned off. The gateway reaches it through a private endpoint, a private IP in the virtual network, so the app can’t be reached from the internet directly.',
      actions: [{ do: 'packet', edge: 'pe-app', label: 'private', colour: 'lime' }, { do: 'badge', target: 'app', text: 'Not on the internet', tone: 'ok', at: 900 }],
    },
    {
      id: 'reply', title: 'The reply goes back the same way',
      caption: 'The response returns through the gateway and Front Door to the shopper. Front Door caches it if the caching rules allow, so the next shopper nearby may not reach the region at all.',
      actions: [{ do: 'packet', edge: 'pe-app', label: 'page', reverse: true, colour: 'lime' }, { do: 'packet', edge: 'agw-pe', reverse: true, colour: 'lime', at: 600 }, { do: 'packet', edge: 'fd-agw', reverse: true, colour: 'lime', at: 1200 }, { do: 'packet', edge: 'u-fd', label: 'page', reverse: true, colour: 'lime', at: 1800 }],
    },
    {
      id: 'choose', title: 'Do you need both?',
      caption: 'Front Door is global and at the edge; Application Gateway is regional and can reach private back ends. Many sites use one or the other; using both suits multi-region apps with private back ends.',
      actions: [{ do: 'highlight', target: ['fd', 'agw'], colour: 'amber' }],
    },
  ],
  transcript: 'Azure Front Door (anycast edge, TLS termination, caching, WAF policy with managed and custom rules, origin groups and health probes), restricting an origin with the AzureFrontDoor.Backend service tag and the X-Azure-FDID header, Azure Application Gateway WAF v2 (regional layer 7 routing) and Azure App Service with a private endpoint and public network access disabled, as documented by Microsoft. Explained in our own words with official Azure icons; names are fictional.',
  related: { tools: ['security-header-builder', 'load-balancer-health-check-planner', 'reverse-proxy-generator'], articles: ['http-status-codes-troubleshooting-502-504'], walkthroughs: ['private-endpoint-dns', 'aws-cloudfront-s3-oac', 'ddos-mitigation-layers'] },
}
