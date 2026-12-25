import type { Scene } from '../../walkthroughs/types'

/** Upgrade guide: TFS 2017 to Azure DevOps Server on new servers. Generic notation. */
export const tfsAzureDevopsServerScene: Scene = {
  slug: 'guide-tfs-azure-devops-server',
  title: 'TFS 2017 to Azure DevOps Server',
  summary: 'Rehearse with a copy, stop the old server, then restore and upgrade the databases on new servers. The old server stays unchanged as the way back.',
  category: 'cloud-infrastructure',
  notation: 'network',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'old', kind: 'net:server', label: 'Old server', sublabel: 'TFS 2017', x: 40, y: 90, w: 270, h: 104 },
    { id: 'share', kind: 'net:cloud', label: 'Network share', sublabel: 'backup set', x: 440, y: 90, w: 270, h: 104 },
    { id: 'new', kind: 'net:server', label: 'New server', sublabel: 'Azure DevOps Server', x: 840, y: 90, w: 270, h: 104 },
    { id: 'users', kind: 'net:client', label: 'Developers', sublabel: 'new address', x: 40, y: 340, w: 270, h: 104 },
    { id: 'agents', kind: 'net:server', label: 'Build agents', sublabel: 'new agent', x: 440, y: 340, w: 270, h: 104 },
    { id: 'sql', kind: 'net:database', label: 'SQL Server', sublabel: '2022 or 2025', x: 840, y: 340, w: 270, h: 104 },
  ],
  edges: [
    { id: 'b', from: 'old', to: 'share', kind: 'net:flow', route: 'straight', text: 'back up' },
    { id: 'r', from: 'share', to: 'new', kind: 'net:flow', route: 'straight', text: 'restore' },
    { id: 'd', from: 'new', to: 'sql', kind: 'net:flow', route: 'straight', text: 'upgrade' },
    { id: 'a', from: 'agents', to: 'new', kind: 'net:flow', route: 'straight', text: 'connect' },
  ],
  steps: [
    { id: 'try', title: 'Rehearse', caption: 'A restored copy shows problems while TFS still runs.', actions: [{ do: 'packet', edge: 'b', label: 'copy' }, { do: 'packet', edge: 'r', label: 'copy' }, { do: 'badge', target: 'new', text: 'rehearsed', tone: 'ok' }] },
    { id: 'stop', title: 'Stop and back up', caption: 'With TFS stopped, the final backup misses nothing.', actions: [{ do: 'badge', target: 'old', text: 'stopped', tone: 'warn', sticky: true }, { do: 'packet', edge: 'b', label: 'final' }] },
    { id: 'up', title: 'Restore and upgrade', caption: 'The wizard upgrades the databases on the new SQL Server.', actions: [{ do: 'packet', edge: 'r', label: 'final' }, { do: 'packet', edge: 'd', label: 'upgrade' }, { do: 'badge', target: 'sql', text: 'upgraded', tone: 'ok', sticky: true }] },
    { id: 'move', title: 'Move people and agents', caption: 'Everything connects to the new address.', actions: [{ do: 'packet', edge: 'a', label: 'build' }, { do: 'badge', target: 'users', text: 'working', tone: 'ok', sticky: true }] },
  ],
  related: { walkthroughs: ['cicd-pipeline-stages'] },
}
