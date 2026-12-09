import type { Scene } from '../types'

/**
 * No. 95 (handoff part 2 §3.4): Azure Arc-enabled servers. The Connected Machine agent on an on-premises server,
 * outbound-only HTTPS, the server as an Azure resource with a managed identity, then Azure Policy machine
 * configuration, the Azure Monitor Agent, Defender for Servers and Azure Update Manager. Official Azure icons;
 * names are fictional.
 */
const N = { w: 160, h: 110 }
export const azureArcServers: Scene = {
  slug: 'azure-arc-servers',
  title: 'Azure Arc for on-premises servers',
  summary: 'How Azure Arc brings a server in your own data centre under Azure management: the Connected Machine agent, outbound-only connectivity, the server as an Azure resource, then policy, monitoring, Defender and patching.',
  category: 'cloud-infrastructure',
  notation: 'azure',
  canvas: { w: 1200, h: 640 },
  groups: [
    { id: 'dc', kind: 'zone', label: 'Contoso data centre', x: 20, y: 30, w: 330, h: 580 },
    { id: 'rg', kind: 'azure:resource-group', label: 'rg-arc-servers', x: 470, y: 30, w: 330, h: 580, hidden: true },
  ],
  nodes: [
    { id: 'srv', kind: 'net:server', label: 'FS01', sublabel: 'Windows Server, VMware', x: 105, y: 120, ...N },
    { id: 'agent', kind: 'azure:arc', label: 'Connected Machine agent', x: 105, y: 330, ...N, hidden: true },
    { id: 'res', kind: 'azure:arc-machines', label: 'FS01', sublabel: 'Azure resource', x: 555, y: 120, ...N, hidden: true },
    { id: 'policy', kind: 'azure:policy', label: 'Machine configuration', x: 900, y: 40, ...N, hidden: true },
    { id: 'law', kind: 'azure:log-analytics', label: 'Logs via Azure Monitor Agent', x: 900, y: 200, ...N, hidden: true },
    { id: 'def', kind: 'azure:defender', label: 'Defender for Servers', x: 900, y: 360, ...N, hidden: true },
    { id: 'upd', kind: 'azure:arc', label: 'Update Manager', sublabel: 'patch schedule', x: 555, y: 400, ...N, hidden: true },
  ],
  edges: [
    { id: 's-a', from: 'srv', to: 'agent', kind: 'net:link', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
    { id: 'a-r', from: 'agent', to: 'res', kind: 'net:flow', fromSide: 'right', toSide: 'left', text: 'HTTPS 443 out', hidden: true },
    { id: 'r-p', from: 'res', to: 'policy', kind: 'net:link', fromSide: 'right', toSide: 'left', hidden: true },
    { id: 'r-l', from: 'res', to: 'law', kind: 'net:flow', fromSide: 'right', toSide: 'left', hidden: true },
    { id: 'r-d', from: 'res', to: 'def', kind: 'net:link', fromSide: 'right', toSide: 'left', hidden: true },
    { id: 'u-r', from: 'upd', to: 'res', kind: 'net:flow', fromSide: 'top', toSide: 'bottom', route: 'straight', hidden: true },
  ],
  steps: [
    {
      id: 'problem', title: 'Servers Azure can’t see',
      caption: 'FS01 runs on VMware in Contoso’s data centre. Azure tools for policy, monitoring, security and patching only work on Azure resources, so on their own they can’t manage it.',
      actions: [{ do: 'highlight', target: 'srv', colour: 'amber' }],
    },
    {
      id: 'agent', title: 'Install the Connected Machine agent',
      caption: 'An admin installs the Azure Connected Machine agent and connects it, by hand or at scale with a script and a service principal. The agent manages the connection and runs extensions.',
      actions: [{ do: 'show', target: 'agent' }, { do: 'draw', edge: 's-a', at: 300 }, { do: 'highlight', target: 'agent', colour: 'violet', at: 600 }],
    },
    {
      id: 'outbound', title: 'Outbound only',
      caption: 'The agent only makes outbound HTTPS connections on port 443 to Azure, directly, through a proxy, or over a private endpoint with Azure Arc Private Link Scope. No inbound ports are opened.',
      actions: [{ do: 'show', target: 'rg' }, { do: 'draw', edge: 'a-r', at: 300 }, { do: 'packet', edge: 'a-r', label: 'register', at: 600 }],
    },
    {
      id: 'resource', title: 'The server becomes an Azure resource',
      caption: 'FS01 appears in a resource group as an Arc-enabled server. It can have tags, role assignments and its own managed identity, just like a VM in Azure.',
      actions: [{ do: 'show', target: 'res' }, { do: 'badge', target: 'res', text: 'Tags, RBAC, identity', tone: 'ok', at: 500 }],
    },
    {
      id: 'policy', title: 'Policy inside the server',
      caption: 'Azure Policy machine configuration checks settings inside the operating system, such as password rules or installed software, and reports compliance in Azure alongside cloud servers.',
      actions: [{ do: 'show', target: 'policy' }, { do: 'draw', edge: 'r-p', at: 300 }, { do: 'badge', target: 'policy', text: 'Audit OS settings', at: 800 }],
    },
    {
      id: 'monitor', title: 'Logs and security',
      caption: 'Extensions add the Azure Monitor Agent, sending logs to a Log Analytics workspace, and Microsoft Defender for Servers for threat protection, with no separate on-premises tooling.',
      actions: [{ do: 'show', target: ['law', 'def'] }, { do: 'draw', edge: 'r-l', at: 300 }, { do: 'draw', edge: 'r-d', at: 300 }, { do: 'packet', edge: 'r-l', label: 'events', at: 700 }],
    },
    {
      id: 'patch', title: 'Patch on a schedule',
      caption: 'Azure Update Manager assesses missing updates and installs them in maintenance windows, for Arc servers and Azure VMs from the same place. Some Arc services are charged separately per server.',
      actions: [{ do: 'show', target: 'upd' }, { do: 'draw', edge: 'u-r', at: 300 }, { do: 'packet', edge: 'u-r', label: 'install updates', colour: 'lime', at: 700 }],
    },
  ],
  transcript: 'Azure Arc-enabled servers as documented by Microsoft: the Azure Connected Machine agent, outbound-only HTTPS on port 443 directly, through a proxy or with Azure Arc Private Link Scope, the server as an Azure resource with tags, RBAC and a managed identity, Azure Policy machine configuration, VM extensions such as the Azure Monitor Agent, Microsoft Defender for Servers and Azure Update Manager. Explained in our own words with official Azure icons; names are fictional.',
  related: { tools: ['iac-snippet-generator', 'tag-strategy-builder'], articles: ['group-policy-to-intune-migration'], walkthroughs: ['azure-management-hierarchy', 'azure-policy-effects', 'vulnerability-management-lifecycle'] },
}
