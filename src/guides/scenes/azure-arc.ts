import type { Scene } from '../../walkthroughs/types'

/** G2 Azure Arc servers: an on-premises server installs the Connected Machine agent and appears as an Arc machine in a resource group. Azure icons + generic nodes. */
export const azureArcScene: Scene = {
  slug: 'guide-azure-arc',
  title: 'Azure Arc-enabled servers',
  summary: 'An on-premises server runs the onboarding script, installs the Connected Machine agent and connects over outbound HTTPS. It then appears as an Azure Arc machine in its resource group, ready for tags, policy and monitoring. At scale, a narrowly scoped service principal does the onboarding.',
  category: 'cloud-infrastructure',
  notation: 'azure',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'server', kind: 'net:server', label: 'On-premises server', sublabel: 'Connected Machine agent', x: 40, y: 200, w: 230, h: 104 },
    { id: 'azure', kind: 'azure:arc', label: 'Azure Arc', sublabel: 'outbound HTTPS', x: 440, y: 200, w: 220, h: 104 },
    { id: 'rg', kind: 'azure:resource-group', label: '{{rg}}', sublabel: 'Arc machines', x: 860, y: 200, w: 240, h: 104 },
    { id: 'sp', kind: 'azure:app-registrations', label: 'Onboarding service principal', sublabel: 'Onboarding role · {{rg}} only', x: 440, y: 30, w: 220, h: 104, hidden: true },
  ],
  edges: [
    { id: 'connect', from: 'server', to: 'azure', kind: 'net:flow', route: 'straight', text: 'HTTPS 443' },
    { id: 'register', from: 'azure', to: 'rg', kind: 'net:flow', route: 'straight', text: 'Arc machine' },
    { id: 'scale', from: 'sp', to: 'azure', kind: 'net:link', fromSide: 'bottom', toSide: 'top', route: 'straight', text: 'at scale', hidden: true },
  ],
  steps: [
    { id: 'connect', title: 'The agent connects out', caption: 'The onboarding script installs the Connected Machine agent, which connects to Azure over outbound HTTPS.', actions: [{ do: 'packet', edge: 'connect', label: 'connect' }] },
    { id: 'resource', title: 'The server becomes an Azure resource', caption: 'It appears in {{rg}} as an Arc machine you can tag, govern with Azure Policy and monitor.', actions: [{ do: 'packet', edge: 'register', label: 'machine' }, { do: 'badge', target: 'rg', text: 'Connected', tone: 'ok', sticky: true, at: 700 }] },
    { id: 'scale', title: 'The rest, without a person', caption: 'A service principal with only the onboarding role on {{rg}} lets a deployment tool onboard the others.', actions: [{ do: 'show', target: ['sp', 'scale'] }] },
  ],
  related: { walkthroughs: ['azure-landing-zone'] },
}
