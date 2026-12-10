import type { Scene } from '../../walkthroughs/types'

/** G2 Log Analytics + alerts: VMs send data through a DCR to a workspace; a heartbeat alert emails through an action group. Azure icons. */
export const azureLogAnalyticsScene: Scene = {
  slug: 'guide-azure-log-analytics',
  title: 'Log Analytics and alerts',
  summary: 'A data collection rule installs the Azure Monitor Agent on the VMs and sends their events, counters and syslog to the workspace. A log search alert checks the Heartbeat table every five minutes and emails the team through an action group when a VM goes quiet.',
  category: 'cloud-infrastructure',
  notation: 'azure',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'vms', kind: 'azure:virtual-machine', label: 'VMs', sublabel: 'Azure Monitor Agent', x: 40, y: 200, w: 200, h: 104 },
    { id: 'dcr', kind: 'azure:monitor', label: 'dcr-vm-baseline', sublabel: 'data collection rule', x: 300, y: 200, w: 220, h: 104 },
    { id: 'workspace', kind: 'azure:log-analytics', label: '{{workspace}}', sublabel: '{{retentionDays}} days', x: 580, y: 200, w: 220, h: 104 },
    { id: 'alert', kind: 'azure:monitor', label: 'Heartbeat alert', sublabel: 'every 5 min · by Computer', x: 580, y: 30, w: 220, h: 104, hidden: true },
    { id: 'actionGroup', kind: 'azure:monitor', label: 'ag-ops-email', sublabel: '{{alertEmail}}', x: 880, y: 30, w: 230, h: 104, hidden: true },
  ],
  edges: [
    { id: 'collect', from: 'vms', to: 'dcr', kind: 'net:flow', route: 'straight', text: 'events, perf' },
    { id: 'deliver', from: 'dcr', to: 'workspace', kind: 'net:flow', route: 'straight' },
    { id: 'query', from: 'alert', to: 'workspace', kind: 'net:link', fromSide: 'bottom', toSide: 'top', route: 'straight', text: 'query', hidden: true },
    { id: 'notify', from: 'alert', to: 'actionGroup', kind: 'net:flow', route: 'straight', text: 'fired', hidden: true },
  ],
  steps: [
    { id: 'collect', title: 'Data flows to the workspace', caption: 'The data collection rule installs the agent on each VM and sends only the data you chose to {{workspace}}.', actions: [{ do: 'packet', edge: 'collect', label: 'heartbeat' }, { do: 'packet', edge: 'deliver', label: 'logs', at: 700 }] },
    { id: 'alert', title: 'A heartbeat alert', caption: 'Every five minutes the alert asks which computers haven’t sent a heartbeat for 15 minutes.', actions: [{ do: 'show', target: ['alert', 'query'] }] },
    { id: 'fire', title: 'A quiet VM alerts the team', caption: 'A VM that stops reporting gets its own alert, emailed to {{alertEmail}} through the action group.', actions: [{ do: 'badge', target: 'vms', text: 'silent', tone: 'fail', sticky: true }, { do: 'show', target: ['actionGroup', 'notify'] }, { do: 'packet', edge: 'notify', label: 'email', colour: 'lime', at: 600 }] },
  ],
  related: { walkthroughs: ['azure-landing-zone'] },
}
